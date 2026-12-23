import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import "./sites-env.mjs";
const config = "dist/server/wrangler.json";
const db = JSON.parse(readFileSync("wrangler.json", "utf8")).d1_databases[0];
const built = JSON.parse(readFileSync(config, "utf8")).d1_databases[0];
if (
  !db.database_id ||
  db.database_id.startsWith("00000000-0000-") ||
  db.database_id !== built.database_id
)
  throw Error("Set your real D1 database_id in wrangler.json and rebuild.");
const secret = ".dev.vars.production";
if (!/^PORTFOLIO_ADMIN=[a-f0-9]{32}:[a-f0-9]{64}\s*$/.test(readFileSync(secret, "utf8")))
  throw Error(
    "Use npm run password:production first. The production file must contain only PORTFOLIO_ADMIN.",
  );
function wrangler(...args) {
  const result = spawnSync(process.execPath, ["node_modules/wrangler/bin/wrangler.js", ...args], {
    stdio: "inherit",
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
wrangler("d1", "migrations", "apply", "DB", "--remote", "--config", "wrangler.json");
wrangler("deploy", "--config", config, "--secrets-file", secret);
