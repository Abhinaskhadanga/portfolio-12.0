# Portfolio 12.0 and owner studio

The public portfolio is at **/**. Sign in privately at **/admin**. The live portfolio reads from a Cloudflare Worker and D1 database. Publish the whole Worker project to make your saved changes visible to visitors. The older ChatGPT-hosted site and Lovable project stay separate.

## 1. Run on Windows

Extract the ZIP first. Open the folder containing package.json in PowerShell. Use Node.js 24 and npm. On macOS or Linux, use `npm` and `npx` in place of `npm.cmd` and `npx.cmd`.

```powershell
npm.cmd ci
npm.cmd run password
npm.cmd run db:local
npm.cmd run build
npm.cmd start
```

- Enter a unique password of 15–128 characters twice. The prompt hides what you type. No default password ships with this project. Use a password manager.
- When Wrangler asks to apply the two local database migrations, confirm. Keep the terminal open while using the site.
- Open [the local portfolio](http://127.0.0.1:8787/) and [owner sign-in](http://127.0.0.1:8787/admin). If the terminal shows a different port, use that port for both. Use the same hostname for sign-in and editing.
- Press Ctrl+C to stop. Changing the local password requires restarting the local server.

**Local and live databases are separate.** Use the local site for testing. Enter final edits on the deployed site. If you change the D1 ID after testing, Wrangler may use separate local state for the new ID. Run the local migration command again if needed.

## 2. Publish to Cloudflare

For the production portfolio, push reviewed changes to `main`. Cloudflare Workers Builds runs `npm run build:cloudflare` followed by `npm run deploy:cloudflare`. Check the [deployed commit](https://abhinas-portfolio.abhinaskhadanga.workers.dev/version.json) against the latest commit on GitHub. Apply new D1 migrations separately before deploying code that requires them. Keep the existing admin secret in Cloudflare.

### Check the GitHub-connected site

1. Open the [live portfolio](https://abhinas-portfolio.abhinaskhadanga.workers.dev/) and check the project cards.
2. Sign in to the [owner studio](https://abhinas-portfolio.abhinaskhadanga.workers.dev/admin) using the password for this installation. The earlier site has separate credentials and storage.
3. After a push, check the build status and compare the commit IDs using [the deployment guide](README.md#verify-an-automatic-deployment). If a build fails, inspect its log and push a fix to `main`. The previous successful deployment stays available.

### Manual setup for a separate installation

1. Review the public documents in the public folder, including the résumé, contact card, QR code, credential scans and PDFs. Anyone with the live URL can see public files. Edit or replace them before deployment if needed. Built-in files remain downloadable by path even after you remove a card from the page.
2. Sign in and create one database from the project folder.

   ```powershell
   npx.cmd wrangler login
   npx.cmd wrangler d1 create portfolio-data --update-config=false
   ```

3. Open the root **wrangler.json**. Replace the production database_id with the ID printed by the command. Keep the binding named DB. Use a unique Worker name in the top-level name field if you already have a Worker called abhinas-portfolio. Keep the database name aligned with the database you created. If you intend to reuse an existing 11.1 D1 database, read the upgrade notes in README.md before this step.
4. Set a separate production password and deploy.

   ```powershell
   npm.cmd run password:production
   npm.cmd run deploy
   ```

5. Confirm the target database and the pending migrations when prompted. The deploy script rebuilds the app, checks the output, applies the migrations and sends the production verifier as a Worker secret. Save the HTTPS URL printed by Wrangler.
6. Visit the URL in a private browser window. Check that the portfolio is visible and that adding **/admin/achievements** sends you to the owner login. Sign in at **/admin** in your normal browser. Publish one change and reload the private window. Use **Log Out** and verify that reopening the editor asks for your password.

For later manual updates of a separate installation, run `npm.cmd run deploy` from the same folder. Ordinary portfolio edits need no redeployment. The app retains the original search-engine exclusion setting. Anyone with the address can read the site. The search-engine setting is independent of login protection.

## 3. Edit and export

| Task | In the owner studio |
| --- | --- |
| Profile | Select **Profile & portfolio → Profile**. Edit name, role, tagline, bio, about text, contact invitation, email, phone, location, GitHub, LinkedIn, avatar or résumé. Use a direct HTTPS image link or keep /portrait.webp. |
| Portfolio items | Choose Projects, Experience, Education, Skills, Credentials or Blog posts. Expand a row to edit it. Use the add button, move arrows or delete action. Choose **Save & publish** after reviewing all changes. |
| Project walkthroughs | Enter technologies separated by commas. Enter one capability per line. Each walkthrough line uses `Title \| Detail`, with a space on each side of the vertical bar. Walkthroughs, demo and repository links are optional. |
| Announcements and training | Choose **Announcements** for availability and site news, or **DevOps training** to update the training card. |
| Achievements | Select **Achievements → New achievement**. Describe it and choose **Fill details**, or enter fields manually. **Save draft** keeps it private. **Preview → Review & publish → Publish achievement** makes it public under About. |
| Change a published achievement | Select the entry and save a draft to keep the previous public version. Publish changes when ready. Use **Restore published** to discard draft changes. To delete, first unpublish and then delete the draft. |
| Preview | **Preview Public View** shows the actual live page with saved publications only. **Edit Mode** returns to the same form. Unsaved edits stay in this tab until it closes or locks. |
| Export | **Export JSON** downloads portfolio-published.json with the saved profile, portfolio collections, posts and published achievements. It omits private drafts, requests, session information and credentials used for login. |
| Finish | Save first, then select **Log Out**. The session ends and the public portfolio opens. If a network failure prevents revocation, reconnect and choose **Retry log out**. |

All edits in **Profile & portfolio** publish together. Changes to achievements follow their separate draft workflow. If another tab has already published a newer version, copy your pending edits before reloading. Tabs refresh published content on focus, when notified, or within 30 seconds while visible.

## 4. Reset a password or recover access

- Run `npm.cmd run password:production` again and then `npm.cmd run deploy` to rotate the live password. You need deployment access to the Cloudflare account. Rotation invalidates the old sessions. The old password cannot be recovered from the verifier.
- Keep .dev.vars and .dev.vars.production private. They hold distinct salted verifiers. Never place them in public, a client bundle, Git or a shared ZIP. Do not paste your password into code or chat.
- If login is unavailable, check the DB binding, both migrations and the PORTFOLIO_ADMIN secret. On standalone Cloudflare, leave PORTFOLIO_OWNER_EMAIL unset. It only applies to a trusted host with verified identity forwarding.
- A login limit is applied after eight attempts per source in a 15-minute window. Sessions expire after four hours. Save frequently.
- If you use a static-only host, the owner routes and live data will not work. Deploy the Worker with its server bundle, assets and D1 binding as above.

## Contact and privacy

By default the main website accepts no guest content writes. Interview requests open a prepared email draft and the optional visit counter stays on the visitor’s device. Appointments and historical counts already in D1 stay in the owner inbox. See optional/README.md to enable the separate hosted intake service without granting visitor access to portfolio data.

The original website links and historical setup notes are archived under docs/archive. Follow this guide for version 12.
