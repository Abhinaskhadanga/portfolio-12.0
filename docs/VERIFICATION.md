# Verification notes

All checks below used a local production build on Linux, an isolated local database and a temporary owner password. The archive includes neither the test data nor the password.

| Check | Result |
| --- | --- |
| Dependency lock, TypeScript, production build and release checks | Passed |
| Node tests against isolated SQLite | 9 passed, including read-only access, owner identity, expiry, revocation, validation, draft isolation, stale revisions and the optional inbox |
| Browser viewport checks | Chromium, Firefox and WebKit at 320, 360, 390, 430, 480, 481, 600, 768, 820, 1024, 1025, 1366, 1440, 1920 and 2560 CSS pixels |
| Visitor checks | No editor or enabled contentEditable nodes on the public page. Private API requests denied. Direct editor URL redirected to the login. |
| Owner flows | Correct and incorrect password, update and restore profile, create, edit and delete projects, search, public preview, saved draft isolation, publication, JSON download, unpublish, delete and logout |
| Mobile checks | Opened all 19 workspace tools, menu, contact dialog, chat and search at 320 pixels. Checked layout bounds, touch sizes and input type sizes. |
| Color contrast | No automated axe color-contrast violations in the tested Chromium home view for Cinematic, Light, Cyberpunk or Recruiter, or in the tested profile editor |
| Offline | Loaded the cached contact page in Chromium after taking the browser offline |
| Deployment | Local Wrangler dry run verified Worker bundling, assets and bindings. No real Cloudflare account or remote database was modified. |

These are browser engine tests. Actual Windows, macOS, Android, iOS, Edge and Samsung Internet device testing, a full manual WCAG audit, externally hosted GitHub and Pyodide availability, and live production authentication remain unverified. Fonts use local Latin variable files. Other scripts can fall back to operating system fonts.

## Repeat the checks

After the local setup, run `npm test`, `npm run check` and `npm run build`. Then start the local Worker.

1. Open two separate browser profiles. Sign into /admin in only one of them. Check that the other can read the homepage and cannot access /admin/achievements.
2. Save an achievement draft, then refresh the second browser. Publish the entry and refresh again. Only the published version should appear.
3. Open a project, update its title and publish. Confirm the new title in portfolio search. Test the live preview and check the downloaded JSON for the same title.
4. Log out. Reopening the editor should require the password. Confirm that the other browser has no content-editing controls.
5. In a narrow window test each theme, the menu, contact dialog, search and lab launcher. Inspect the page again at desktop width. For offline testing first allow the service worker to install and then reload the homepage offline.
