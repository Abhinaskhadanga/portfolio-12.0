import fs from "node:fs";
import assert from "node:assert/strict";
import path from "node:path";
for (const folder of ["dist/client", "dist/server"]) {
  for (const name of fs.readdirSync(folder, { recursive: true })) {
    const file = path.join(folder, name);
    if (!fs.statSync(file).isFile()) continue;
    assert.ok(!/layout-qa|\.env|\.dev\.vars|\.sqlite/.test(name));
    if (!/\.(m?js|html|css)$/.test(name)) continue;
    const src = fs.readFileSync(file, "utf8");
    assert.ok(!/local-studio-fixture|owner@example\.test|LOCAL TEST FIXTURE/.test(src), name);
    if (folder === "dist/client")
      assert.ok(
        !/PORTFOLIO_ADMIN|admin_sessions|PORTFOLIO_OWNER_EMAIL|owner_binding|SELECT id,published|oai-authenticated-user-id/.test(
          src,
        ),
        name,
      );
  }
}
for (const file of [
  "portrait.webp",
  "Abhinas_Resume.pdf",
  ...fs.readdirSync("public/credentials").map((v) => "credentials/" + v),
]) {
  assert.ok(fs.readFileSync("dist/client/" + file).equals(fs.readFileSync("public/" + file)), file);
}
assert.ok(fs.existsSync("dist/.openai/drizzle/0000_studio.sql"));
console.log(
  "Release checks passed. No preview identity, private configuration or test page in client assets. Original portrait, résumé, certificate scans and PDFs match.",
);
