import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { portfolioAPI, owner } from "../worker/api.mjs";
import { parseNote } from "../components/parse.mjs";
import { createHash, randomBytes } from "node:crypto";
import intake from "../optional/intake.mjs";
async function fixture(auth = true) {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync("drizzle/0000_studio.sql", "utf8"));
  db.exec(readFileSync("drizzle/0001_owner.sql", "utf8"));
  const proof = randomBytes(32).toString("hex");
  const env = {
    PORTFOLIO_ADMIN:
      randomBytes(16).toString("hex") +
      ":" +
      createHash("sha256").update(Buffer.from(proof, "hex")).digest("hex"),
    DB: {
      prepare(sql) {
        const stmt = db.prepare(sql);
        let params = [];
        return {
          bind(...args) {
            params = args;
            return this;
          },
          run() {
            return stmt.run(...params);
          },
          first() {
            return stmt.get(...params);
          },
          all() {
            return { results: stmt.all(...params) };
          },
        };
      },
    },
  };
  let cookie = "";
  async function call(body, override = {}, url = "/api/admin/achievements") {
    const headers = {
      cookie,
      origin: "https://portfolio.test",
      "sec-fetch-site": "same-origin",
      "x-portfolio-action": "edit",
      "content-type": "application/json",
      "oai-authenticated-user-id": "test-1",
      "oai-authenticated-user-email": "owner@example.test",
      ...override,
    };
    const req = new Request("https://portfolio.test" + url, {
      headers,
      method: body ? "POST" : "GET",
      body: body ? JSON.stringify(body) : undefined,
    });
    const r = await portfolioAPI(req, env);
    assert.match(r.headers.get("cache-control"), /no-store/);
    return { status: r.status, body: await r.json(), setCookie: r.headers.get("set-cookie") };
  }
  const login = async () => {
    const r = await call({ proof }, {}, "/api/session/login");
    if (r.setCookie) cookie = r.setCookie.split(";")[0];
    return r;
  };
  if (auth) assert.equal((await login()).status, 200);
  return {
    db,
    env,
    call,
    login,
    publicView: async () =>
      (
        await call(
          undefined,
          { "oai-authenticated-user-email": "visitor@example.test" },
          "/api/public/achievements",
        )
      ).body,
  };
}
const entry = parseNote(
  "I earned the Cloud Developer certification from Example Institute on 22 April 2026. https://example.org/proof",
);
test("Dates, title, issuer, categories and evidence from prose", () => {
  assert.equal(entry.when, "2026-04-22");
  assert.equal(entry.link, "https://example.org/proof");
  assert.equal(entry.organization, "Example Institute");
  assert.equal(entry.title, "Cloud Developer certification");
  assert.equal(entry.kind, "Certification");
  const award = parseNote("I won first place at CodeFest in May 2026 using React and Python.");
  assert.equal(award.title, "First place");
  assert.equal(award.kind, "Award");
  assert.equal(award.when, "2026-05");
  assert.deepEqual(award.tags.sort(), ["Python", "React"]);
  const role = parseNote("I joined Example Labs as a Software Engineer in July 2026.");
  assert.equal(role.title, "Software Engineer");
  assert.equal(role.organization, "Example Labs");
  assert.equal(parseNote("Completed a Python course on September 3, 2025").when, "2025-09-03");
  assert.equal(parseNote("I launched an app.").when, "");
});
test("Owner only with a bound subject, no registration from arbitrary users", async () => {
  const { call, db, env, login } = await fixture(false);
  env.PORTFOLIO_OWNER_EMAIL = "owner@example.test";
  const input = { entry, action: "publish" };
  for (const hdr of [
    { "oai-authenticated-user-email": "" },
    { "oai-authenticated-user-id": "" },
    { "oai-authenticated-user-email": "wrong@example.test" },
  ]) {
    assert.equal((await call(input, hdr)).status, 403);
    assert.equal((await call(null, hdr)).status, 403);
    assert.equal((await call(null, hdr, "/api/admin/portfolio")).status, 403);
  }
  assert.equal(db.prepare("select count(*) n from owner_binding").get().n, 0);
  assert.equal((await login()).status, 200);
  assert.equal((await call()).status, 200);
  assert.equal((await call(input, { "oai-authenticated-user-id": "other-account" })).status, 403);
  delete env.PORTFOLIO_ADMIN;
  assert.equal((await call()).status, 403);
});
test("Rejects other origins, incorrect formats and unsafe links", async () => {
  const { call } = await fixture();
  const payload = { entry, action: "publish" };
  for (const hdr of [
    { origin: "https://other.test" },
    { "sec-fetch-site": "cross-site" },
    { "x-portfolio-action": "" },
    { "content-type": "text/plain" },
  ])
    assert.equal((await call(payload, hdr)).status, 403);
  for (const patch of [
    { link: "javascript:alert(1)" },
    { link: "https://user:pass@example.org" },
    { title: " " },
    { kind: "unknown" },
    { when: "2025-02-30" },
    { tags: ["x".repeat(33)] },
    { privateNote: "leak" },
  ])
    assert.equal((await call({ ...payload, entry: { ...entry, ...patch } })).status, 400);
});
test("Draft, reload, publish, private revision, conflict check, republish, unpublish and remove", async () => {
  const { call, publicView } = await fixture();
  const { id } = (await call({ action: "save", entry })).body.record;
  assert.equal((await call()).body.records[0].draft.title, entry.title);
  assert.deepEqual((await publicView()).entries, []);
  assert.equal((await call({ action: "publish", entry, id, revision: 1 })).status, 200);
  assert.equal((await call({ action: "delete", id, revision: 2 })).status, 409);
  assert.deepEqual((await publicView()).entries, [{ id, ...entry }]);
  const v2 = { ...entry, title: "Private new version" };
  await call({ action: "save", entry: v2, id, revision: 2 });
  assert.ok(!JSON.stringify(await publicView()).includes("Private new version"));
  assert.equal((await call({ action: "publish", entry: v2, id, revision: 2 })).status, 409);
  const restored = (await call({ action: "revert", id, revision: 3 })).body.record;
  assert.deepEqual(restored.draft, entry);
  await call({ action: "publish", entry: v2, id, revision: 4 });
  assert.deepEqual((await publicView()).entries, [{ id, ...v2 }]);
  await call({ action: "unpublish", id, revision: 5 });
  assert.deepEqual((await publicView()).entries, []);
  await call({ action: "delete", id, revision: 6 });
  assert.deepEqual((await call()).body.records, []);
});
test("Anonymous requests cannot publish or use old submission routes, even with host headers", async () => {
  const { call, db } = await fixture(false);
  for (const path of ["/api/admin/achievements", "/api/admin/portfolio", "/api/admin/export"]) {
    assert.equal((await call(null, {}, path)).status, 403);
    assert.equal((await call({ action: "publish", entry }, {}, path)).status, 403);
  }
  for (const path of ["/api/public/platform", "/api/public/achievements", "/api/public/github"]) {
    assert.equal((await call({ action: "visit" }, {}, path)).status, 403);
  }
  assert.equal(db.prepare("SELECT count(*) AS n FROM portfolio_settings").get().n, 0);
});
test("Session is HttpOnly, expires, is revocable, and does not survive credential rotation", async () => {
  const { call, login, env, db } = await fixture(false);
  assert.equal((await call({ proof: "invalid" }, {}, "/api/session/login")).status, 401);
  const r = await login();
  assert.match(
    r.setCookie,
    /^__Host-portfolio=.*Path=\/; HttpOnly; SameSite=Strict; Max-Age=14400; Secure/,
  );
  assert.equal((await call()).status, 200);
  assert.equal(
    (await call({ logout: true }, { origin: "https://other.test" }, "/api/session/logout")).status,
    403,
  );
  assert.equal((await call({ logout: true }, {}, "/api/session/logout")).status, 200);
  assert.equal((await call()).status, 403);
  await login();
  db.exec("UPDATE admin_sessions SET expires=0");
  assert.equal((await call()).status, 403);
  await login();
  env.PORTFOLIO_ADMIN = randomBytes(16).toString("hex") + ":" + randomBytes(32).toString("hex");
  assert.equal((await call()).status, 403);
  delete env.PORTFOLIO_ADMIN;
  assert.equal((await login()).status, 503);
});
test("Repeated failed logins are throttled", async () => {
  const { call } = await fixture(false);
  for (let i = 0; i < 9; i++)
    assert.equal(
      (await call({ proof: "invalid" }, {}, "/api/session/login")).status,
      i === 8 ? 429 : 401,
    );
});
test("Profile and project updates are validated and revision-checked. Export excludes private records", async () => {
  const { call, publicView, db } = await fixture();
  const path = "/api/admin/portfolio";
  db.exec(
    `INSERT INTO portfolio_settings(name,content) VALUES('page','{"availability":"Open","announcement":"Legacy","posts":[]}')`,
  );
  const { settings, revision } = (await call(null, {}, path)).body;
  assert.equal(settings.announcement, "Legacy");
  assert.equal(settings.profile.linkedin, "https://www.linkedin.com/in/abhinas-khadanga");
  assert.equal(settings.projects.length, 10);
  // Check the published order and the repository belonging to each project independently.
  const defaults = JSON.parse(readFileSync("content/defaults.json", "utf8"));
  assert.deepEqual(settings.projects.map((p) => p.id), defaults.projects.map((p) => p.id));
  const repos = new Map([
    ["ml-lab", "ML-LAB"], ["peoplelens", "hr_attrition_Dashoard_Random_Forest"],
    ["svm", "SVM"], ["gradient-boosting", "hr_attrition_app"], ["layout", "OPMES"],
    ["vynk", "Vynk"], ["react-login", "react-login-portfolio"], ["tic-tac-toe", "TIC-TAC-TOC"],
  ]);
  assert.equal(settings.projects.filter((p) => p.github).length, repos.size);
  for (const [id, repo] of repos) {
    const project = settings.projects.find((p) => p.id === id);
    assert.equal(project?.github, "https://github.com/Abhinaskhadanga/" + repo);
  }
  for (const patch of [
    { avatar: "javascript:alert(1)" },
    { resume: "//example.org" },
    { linkedin: "http://example.org" },
    { email: "bad" },
    { admin: true },
  ]) {
    const data = { ...settings, profile: { ...settings.profile, ...patch } };
    assert.equal((await call({ settings: data, revision }, {}, path)).status, 400);
  }
  settings.profile.name = "Example Name";
  settings.posts.push({ id: "first", title: "Note", body: "Public" });
  const added = { ...settings.projects[0], id: "project-test", title: "New project" };
  settings.projects.push(added);
  assert.equal((await call({ settings, revision }, {}, path)).status, 200);
  assert.equal((await call({ settings, revision }, {}, path)).status, 409);
  assert.deepEqual((await publicView()).settings, settings);
  added.title = "Edited project";
  assert.equal((await call({ settings, revision: 1 }, {}, path)).status, 200);
  assert.equal((await publicView()).settings.projects.at(-1).title, added.title);
  settings.projects.pop();
  assert.equal((await call({ settings, revision: 2 }, {}, path)).status, 200);
  await call({ action: "save", entry: { ...entry, title: "Hidden draft" } });
  db.prepare("INSERT INTO appointments VALUES(?,?,?)").run(
    crypto.randomUUID(),
    '{"name":"Private contact"}',
    new Date().toISOString(),
  );
  const data = (await call(null, {}, "/api/admin/export")).body;
  assert.deepEqual(data.settings, settings);
  assert.deepEqual(data.entries, []);
  assert.doesNotMatch(JSON.stringify(data), /Hidden draft|Private contact|verifier|token_digest/);
});
test("Optional inbox remains separate from portfolio and supports owner dismissal", async () => {
  const { call, env, publicView } = await fixture(),
    other = await fixture(false);
  env.INBOX = other.env.DB;
  const origin = "https://portfolio.test";
  async function send(body) {
    const raw = JSON.stringify(body);
    return intake.fetch(
      new Request("https://mail.test", {
        method: "POST",
        headers: { origin, "content-type": "application/json", "content-length": String(raw.length) },
        body: raw,
      }),
      { INBOX: env.INBOX, PORTFOLIO_ORIGIN: origin },
    );
  }
  assert.equal(
    (
      await send({
        action: "appointment",
        name: "Example",
        email: "demo@example.com",
        slot: "Wednesday 4 PM",
        note: "Private text",
        consent: true,
      })
    ).status,
    200,
  );
  assert.equal((await send({ action: "visit" })).status, 200);
  const path = "/api/admin/portfolio";
  const row = (await call(null, {}, path)).body;
  assert.equal(row.visits, 1);
  assert.equal(row.requests.length, 1);
  assert.ok(!JSON.stringify(await publicView()).includes("Private text"));
  await call({ action: "dismiss", id: row.requests[0].id }, {}, path);
  assert.equal((await call(null, {}, path)).body.requests.length, 0);
});
