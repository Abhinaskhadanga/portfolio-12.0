# Portfolio 11.1 and Private Achievement Dashboard

Abhinas Khadanga • Intelligent Digital Twin Edition

The portfolio and editor are two routes in the same application. Keep the extracted folder together. Both routes use one server and the same database so publishing an achievement updates the portfolio.

## Use the private version

Sign in with the owner’s ChatGPT account to open the [portfolio](https://abhinas-digital-twin-11.crispfrost2048.chatgpt.site/) or [achievement dashboard](https://abhinas-digital-twin-11.crispfrost2048.chatgpt.site/admin/achievements). These links work independently of this source archive.

In the dashboard, select **New achievement**, enter a description, then select **Fill details**. Review the extracted fields and use **Save draft** or **Preview**. Confirm **Publish achievement** to show the entry under **About**. Your original public Lovable website is separate.

## Source map

| Component | Location |
| --- | --- |
| Portfolio at / | app/page.tsx and components/portfolio/Portfolio.tsx |
| Dashboard at /admin/achievements | app/admin/achievements/page.tsx and components/Studio.tsx |
| Published achievement cards and refresh | components/Entries.tsx |
| English description extraction | components/parse.mjs |
| Access checks and database operations | worker/index.ts and worker/api.mjs |
| Database schema | drizzle/0000_studio.sql |
| Portfolio profile and credentials | components/portfolio/data.ts and credentials.ts in the same directory |
| Digital Twin and interactive labs | components/portfolio/v11/ |
| Portrait, résumé, certificate images and PDFs | public/ |
| Tests | tests/ |

## Run a local copy on Windows

1. Extract the ZIP. Open the **Portfolio-11.1** folder containing package.json in PowerShell.
2. Use Node.js 24 with npm. Install dependencies and build the application.

```powershell
npm.cmd ci
npm.cmd run build
```

3. Initialize the empty local D1 database once per new working copy.

```powershell
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_studio.sql
```

4. Start the local preview. Open the local URL printed in the terminal. Press Ctrl+C to stop.

```powershell
npm.cmd start
```

For development, use `npm.cmd run dev` after setup. The local database is separate from the hosted one.

## Owner sign-in and deployment

The hosted dashboard uses a verified ChatGPT identity and an owner binding in D1. A plain local preview has no hosted login and denies access to the dashboard by design. Use the private dashboard link above for real edits. You can test the workflow offline with the automated tests below.

A separate deployment needs a compatible Worker runtime, a D1 binding called `DB`, the schema migration, a trusted sign-in service and the server-only `PORTFOLIO_OWNER_EMAIL` setting. Keep it private. The original project identifier in `.openai/hosting.json` is included for reference. Configure a separate destination before deploying a copy. Never accept identity headers from a browser or put secrets in client code.

This archive is a source snapshot. It excludes login credentials, environment secrets, live database contents, private drafts, appointment records, generated builds, dependency folders and Git history. Original portfolio media contains your professional and contact details. Keep the ZIP private.

## Verify the copy

Run these commands after installation and build. The first test uses an isolated, in-memory database.

```powershell
node --test tests/achievements.test.mjs
node node_modules/typescript/bin/tsc --noEmit
node tests/release.mjs
```

The source matches the deployed revision `1952bf6c0e741e8315bb01f79294239276ea136a`. The included SHA256SUMS.txt covers the source files and this guide.
