import { z } from "zod";

import { owner, sessionEnd, loginSalt, login, logout } from "./session.mjs";
import { https, loadPage, savePage, settingsSchema, published } from "./content.mjs";
export { owner };
const key = z.string().uuid();
const record = z
  .object({
    title: z.string().trim().min(1).max(140),
    organization: z.string().trim().max(120),
    kind: z.enum([
      "Award",
      "Certification",
      "Course",
      "Project",
      "Experience",
      "Education",
      "Publication",
      "Other",
    ]),
    when: z
      .string()
      .refine(
        (s) =>
          !s ||
          (/^\d{4}(?:-(?:0[1-9]|1[0-2])(?:-\d{2})?)?$/.test(s) &&
            (s.length !== 10 ||
              (!isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s))),
      ),
    detail: z.string().trim().max(1000),
    link: https,
    tags: z.array(z.string().trim().min(1).max(32)).max(8),
  })
  .strict();
const change = z
  .object({
    id: key.optional(),
    revision: z.number().int().min(1).optional(),
    action: z.enum(["save", "publish", "unpublish", "delete", "revert"]),
    entry: record.optional(),
  })
  .strict()
  .refine(
    (data) =>
      Boolean(data.id) === Boolean(data.revision) &&
      (["save", "publish"].includes(data.action)
        ? Boolean(data.entry)
        : Boolean(data.id) && !data.entry),
  );
const json = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
const error = (status, message) => json({ error: message }, status);
const bad = () => error(400, "Check the entry, date and HTTPS link, then try again.");
const conflict = () =>
  error(409, "This entry has changed. Reload the studio to see the latest version before editing.");
const deny = () => error(403, "Owner access required.");
function privateRow(r) {
  return {
    id: r.id,
    revision: r.revision,
    draft: JSON.parse(r.draft),
    published: r.published ? JSON.parse(r.published) : null,
    updated: r.updated_at,
  };
}
async function edit(db, body) {
  const input = change.safeParse(body);
  if (!input.success) return bad();
  const { action, id, revision, entry } = input.data;
  const date = new Date().toISOString();
  const draft = entry ? JSON.stringify(entry) : null;
  let saved;
  if (!id) {
    saved = await db
      .prepare("INSERT INTO achievements(id,draft,published,updated_at) VALUES(?,?,?,?) RETURNING *")
      .bind(crypto.randomUUID(), draft, action === "publish" ? draft : null, date)
      .first();
  } else if (action === "delete") {
    const removed = await db
      .prepare("DELETE FROM achievements WHERE id=? AND revision=? AND published IS NULL RETURNING id")
      .bind(id, revision)
      .first();
    return removed ? json({ deleted: id }) : conflict();
  } else {
    const [fields, values, guard] = {
      save: ["draft=?", [draft], ""],
      publish: ["draft=?,published=?", [draft, draft], ""],
      unpublish: ["published=NULL", [], " AND published IS NOT NULL"],
      revert: ["draft=published", [], " AND published IS NOT NULL"],
    }[action];
    saved = await db
      .prepare(
        "UPDATE achievements SET " +
          fields +
          ",updated_at=?,revision=revision+1 WHERE id=? AND revision=?" +
          guard +
          " RETURNING *",
      )
      .bind(...values, date, id, revision)
      .first();
  }
  return saved ? json({ record: privateRow(saved) }) : conflict();
}
function sameOrigin(req, url) {
  return (
    req.headers.get("origin") === url.origin &&
    (!req.headers.has("sec-fetch-site") || req.headers.get("sec-fetch-site") === "same-origin") &&
    req.headers.get("x-portfolio-action") === "edit" &&
    req.headers.get("content-type")?.split(";")[0] === "application/json"
  );
}
async function readBody(req, max) {
  if (!req.body || Number(req.headers.get("content-length")) > max) throw Error("Too large");
  const reader = req.body.getReader(),
    decoder = new TextDecoder();
  let text = "",
    size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw Error("Too large");
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}
async function mailbox(db) {
  const cutoff = new Date(Date.now() - 30 * 86400000).toISOString();
  await db.prepare("DELETE FROM appointments WHERE created_at < ?").bind(cutoff).run();
  const { results } = await db
    .prepare("SELECT id,details,created_at FROM appointments ORDER BY created_at DESC")
    .all();
  const counter = await db.prepare("SELECT content FROM portfolio_settings WHERE name='visits'").first();
  return {
    visits: Number(counter?.content || 0),
    requests: results.map((r) => ({ id: r.id, ...JSON.parse(r.details), created: r.created_at })),
  };
}
export async function portfolioAPI(req, env) {
  const url = new URL(req.url),
    path = url.pathname,
    db = env.DB;
  const get = req.method === "GET";
  if (!get && (req.method !== "POST" || !sameOrigin(req, url))) return deny();
  if (get && path === "/api/owner") {
    const expires = await sessionEnd(req, env);
    return json({ owner: !!expires, expires, salt: loginSalt(env) });
  }
  // Public content is GET only. No appointment, telemetry or generic write route.
  if (path.startsWith("/api/public/")) {
    if (!get) return deny();
    if (path === "/api/public/achievements") return json(await published(db));
    if (path === "/api/public/github") return github((await loadPage(db)).settings.profile.github);
    return error(404, "Page unavailable.");
  }
  const isLogin = path === "/api/session/login",
    isLogout = path === "/api/session/logout";
  if (!isLogin && !isLogout && !(await owner(req, env))) return deny();
  if (get) {
    if (path === "/api/admin/achievements") {
      const { results } = await db.prepare("SELECT * FROM achievements ORDER BY updated_at DESC").all();
      return json({ records: results.map(privateRow) });
    }
    if (path === "/api/admin/portfolio") {
      const page = await loadPage(db),
        legacy = await mailbox(db);
      const additional = env.INBOX ? await mailbox(env.INBOX) : { visits: 0, requests: [] };
      return json({
        ...page,
        visits: legacy.visits + additional.visits,
        requests: [...additional.requests, ...legacy.requests],
      });
    }
    if (path === "/api/admin/export")
      return json({ version: 1, exportedAt: new Date().toISOString(), ...(await published(db)) });
  } else {
    if (isLogout) {
      const reply = json({ owner: false });
      reply.headers.set("Set-Cookie", await logout(req, env));
      return reply;
    }
    let body;
    try {
      body = await readBody(req, isLogin ? 512 : path === "/api/admin/portfolio" ? 900000 : 16000);
    } catch {
      return error(400, "Invalid JSON or request too large.");
    }
    if (isLogin) {
      const result = await login(req, env, body);
      if (!result.cookie) return error(result.status, result.error);
      const reply = json({ owner: true, expires: result.expires });
      reply.headers.set("Set-Cookie", result.cookie);
      return reply;
    }
    if (path === "/api/admin/achievements") return edit(db, body);
    if (path === "/api/admin/portfolio") {
      if (body?.action === "dismiss" && key.safeParse(body.id).success) {
        await db.prepare("DELETE FROM appointments WHERE id=?").bind(body.id).run();
        if (env.INBOX)
          await env.INBOX.prepare("DELETE FROM appointments WHERE id=?").bind(body.id).run();
        return json({ saved: true });
      }
      const input = z
        .object({ revision: z.number().int().nonnegative(), settings: settingsSchema })
        .strict()
        .safeParse(body);
      if (!input.success) {
        const issue = input.error.issues[0];
        return error(400, "Check " + issue.path.slice(1).join(" / ") + ". " + issue.message);
      }
      const { revision, settings } = input.data;
      return (await savePage(db, revision, settings))
        ? json({ saved: true, revision: revision + 1, settings })
        : conflict();
    }
  }
  return error(404, "Page unavailable.");
}
async function github(link) {
  try {
    const username = /^https:\/\/(?:www\.)?github\.com\/([a-z0-9-]{1,39})\/?$/i.exec(link)?.[1];
    if (!username) throw Error();
    const rows = await Promise.all(
      ["", "/repos?sort=updated&per_page=12&type=owner"].map(async (suffix) => {
        const res = await fetch("https://api.github.com/users/" + username + suffix, {
          headers: { "User-Agent": "Portfolio", Accept: "application/vnd.github+json" },
          signal: AbortSignal.timeout(8000),
          cf: { cacheTtl: 600 },
        });
        if (!res.ok) throw new Error();
        return res.json();
      }),
    );
    return json({
      repositories: rows[0].public_repos,
      followers: rows[0].followers,
      recent: rows[1]
        .filter((r) => !r.private && r.html_url.startsWith("https://github.com/"))
        .map((r) => ({
          name: r.name,
          url: r.html_url,
          stars: r.stargazers_count,
          updated: r.updated_at,
          language: r.language,
        })),
    });
  } catch {
    return error(503, "GitHub is unavailable.");
  }
}
