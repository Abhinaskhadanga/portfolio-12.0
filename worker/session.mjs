import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";

const ttl = 60 * 60 * 4;
const digest = (value) => createHash("sha256").update(value).digest("hex");
const pattern = /^([a-f0-9]{32}):([a-f0-9]{64})$/;
const parts = (env) => pattern.exec(env.PORTFOLIO_ADMIN || "");
const local = (url) =>
  url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
const name = (url) => (local(url) ? "portfolio_local" : "__Host-portfolio");
const cookie = (url, token) =>
  name(url) +
  "=" +
  token +
  "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
  (token ? ttl : 0) +
  (local(url) ? "" : "; Secure");
const readToken = (req) => {
  const prefix = name(new URL(req.url)) + "=";
  const token = req.headers
    .get("cookie")
    ?.split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith(prefix))
    ?.slice(prefix.length);
  return token && /^[0-9a-f]{64}$/.test(token) ? digest(token) : null;
};
const keyId = (env) => digest(env.PORTFOLIO_ADMIN);
export const loginSalt = (env) => parts(env)?.[1] ?? null;

// The original private host may additionally require its bound identity.
// Headers alone NEVER grant access, including on a public workers.dev URL.
async function hostedIdentity(req, env, bind = false) {
  if (!env.PORTFOLIO_OWNER_EMAIL) return true;
  const id = req.headers.get("oai-authenticated-user-id")?.trim();
  const mail = req.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  if (!id || !mail || mail !== env.PORTFOLIO_OWNER_EMAIL.trim().toLowerCase()) return false;
  if (bind)
    await env.DB.prepare("INSERT OR IGNORE INTO owner_binding(singleton,subject) VALUES(1,?)")
      .bind(id)
      .run();
  const row = await env.DB.prepare("SELECT subject FROM owner_binding WHERE singleton=1").first();
  return row?.subject === id;
}
export async function sessionEnd(req, env) {
  const token = readToken(req);
  if (!token || !parts(env)) return 0;
  const row = await env.DB.prepare(
    "SELECT expires FROM admin_sessions WHERE token_digest=? AND key_id=? AND expires>?",
  )
    .bind(token, keyId(env), Date.now())
    .first();
  return row && (await hostedIdentity(req, env)) ? row.expires : 0;
}
export const owner = async (req, env) => Boolean(await sessionEnd(req, env));

// Limit attempts per source without recording the address in the database.
async function allowed(req, env) {
  const now = Date.now(),
    bucket = digest(env.PORTFOLIO_ADMIN + "|" + (req.headers.get("CF-Connecting-IP") || "local"));
  await env.DB.prepare("DELETE FROM login_windows WHERE expires<=?").bind(now).run();
  const r = await env.DB.prepare(
    `INSERT INTO login_windows(bucket,attempts,expires) VALUES (?,1,?)
    ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts`,
  )
    .bind(bucket, now + 15 * 60000)
    .first();
  return r.attempts <= 8 ? bucket : null;
}
export async function login(req, env, body) {
  const url = new URL(req.url),
    config = parts(env);
  if (!config) return { status: 503, error: "Owner access has not been configured." };
  if (!local(url) && url.protocol !== "https:") return { status: 403, error: "Use HTTPS to sign in." };
  const bucket = await allowed(req, env);
  if (!bucket) return { status: 429, error: "Too many attempts. Try again in 15 minutes." };
  // The browser performs PBKDF2. The stored verifier is an additional hash,
  // so knowing the public salt or submitting the verifier cannot sign in.
  if (
    typeof body?.proof !== "string" ||
    !/^[0-9a-f]{64}$/.test(body.proof) ||
    !timingSafeEqual(
      Buffer.from(digest(Buffer.from(body.proof, "hex")), "hex"),
      Buffer.from(config[2], "hex"),
    ) ||
    !(await hostedIdentity(req, env, true))
  )
    return { status: 401, error: "Sign-in failed. Check your password and try again." };
  const token = randomBytes(32).toString("hex"),
    expires = Date.now() + ttl * 1000;
  await env.DB.prepare("DELETE FROM login_windows WHERE bucket=?").bind(bucket).run();
  await env.DB.prepare("DELETE FROM admin_sessions WHERE expires<=? OR token_digest=? OR key_id<>?")
    .bind(Date.now(), readToken(req) || "", keyId(env))
    .run();
  await env.DB.prepare("INSERT INTO admin_sessions(token_digest,key_id,expires) VALUES (?,?,?)")
    .bind(digest(token), keyId(env), expires)
    .run();
  return { status: 200, cookie: cookie(url, token), expires };
}
export async function logout(req, env) {
  const token = readToken(req);
  if (token) await env.DB.prepare("DELETE FROM admin_sessions WHERE token_digest=?").bind(token).run();
  return cookie(new URL(req.url), "");
}
