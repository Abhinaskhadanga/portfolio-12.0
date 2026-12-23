import "./sites-env.mjs";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
// Wrangler resolves dotenv paths relative to the built config. Use an absolute
// path so the local verifier stays out of dist and off the command line.
const args = [
  "node_modules/wrangler/wrangler-dist/cli.js",
  "dev",
  "--config",
  "dist/server/wrangler.json",
  "--local",
  "--persist-to",
  ".wrangler/state",
  "--ip",
  "127.0.0.1",
  "--inspector-port",
  "0",
];
if (existsSync(".dev.vars")) args.push("--env-file", resolve(".dev.vars"));
const result = spawnSync(process.execPath, [...args, ...process.argv.slice(2)], { stdio: "inherit" });
process.exitCode = result.status ?? 1;
