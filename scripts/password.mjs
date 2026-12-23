// Interactive only. The password and browser login proof are never written to disk.
import { createHash, pbkdf2Sync, randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { readFileSync, writeFileSync } from "node:fs";

if (!process.stdin.isTTY) throw Error("Run in an interactive terminal.");
const destination = process.argv.includes("--production") ? ".dev.vars.production" : ".dev.vars";
const out = new Writable({
  write(chunk, encoding, done) {
    done();
  },
});
const prompt = createInterface({ input: process.stdin, output: out, terminal: true, historySize: 0 });
async function ask(label) {
  process.stdout.write(label);
  const result = await prompt.question("");
  process.stdout.write("\n");
  return result;
}
try {
  const password = await ask(
    "New " +
      (destination.endsWith("production") ? "production" : "local") +
      " admin password (15–128 characters, hidden) > ",
  );
  if (password.trim().length < 15 || password.length > 128)
    throw Error("Choose a password with 15–128 characters.");
  if (password !== (await ask("Repeat password > ")))
    throw Error("Passwords did not match. Nothing changed.");
  const salt = randomBytes(16).toString("hex");
  const proof = pbkdf2Sync(password, salt, 600000, 32, "sha256");
  const verifier = createHash("sha256").update(proof).digest("hex");
  let previous = "";
  try {
    previous = readFileSync(destination, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const keep = previous.split(/\r?\n/).filter((line) => line && !/^\s*PORTFOLIO_ADMIN\s*=/.test(line));
  writeFileSync(destination, [...keep, "PORTFOLIO_ADMIN=" + salt + ":" + verifier, ""].join("\n"), {
    mode: 0o600,
  });
  console.log("Saved a salted verifier in " + destination + ". Keep this file private.");
} finally {
  prompt.close();
}
