# Abhinas Khadanga · Data science and machine learning

[Visit the portfolio](https://abhinas-portfolio.abhinaskhadanga.workers.dev/) · [Try ML Lab](https://ml-lab.abhinaskhadanga631.workers.dev/#models) · [GitHub profile](https://github.com/Abhinaskhadanga) · [Local setup](START-HERE.md)

I build tools that help people compare models and inspect errors. This repository powers my public portfolio and the private publishing studio behind it. The site uses React, TypeScript, Cloudflare Workers and D1.

## Selected work

| Project | What to look for |
| --- | --- |
| [ML Lab](https://github.com/Abhinaskhadanga/ML-LAB) | Change a straight line to a curve and compare regression errors on the same five test inputs. |
| [PeopleLens](https://github.com/Abhinaskhadanga/hr_attrition_Dashoard_Random_Forest) | See how a random forest can score 87.41% accuracy while detecting only three of 39 departures. |
| [Support vector machines](https://github.com/Abhinaskhadanga/SVM) | Run a scikit-learn pipeline with preprocessing inside each cross-validation fold. |
| [Gradient boosting](https://github.com/Abhinaskhadanga/hr_attrition_app) | Adjust the classification threshold and inspect the change in precision and recall. |
| [Projex](https://github.com/Abhinaskhadanga/OPMES) | Trace a student submission through review and certification in React, Spring Boot and MySQL. |
| [Vynk](https://github.com/Abhinaskhadanga/Vynk) | Follow a WebRTC call and compare measured browser performance across two releases. |

## How the portfolio works

The [homepage](app/page.tsx) loads the public snapshot for the first render. The [React feed](components/Entries.tsx) refreshes published content when a visitor returns to the tab. The [Worker](worker/api.mjs) separates public reads from owner edits, and [revision checks](worker/content.mjs) protect changes when two editing sessions overlap.

Run the project with [the Windows or terminal setup guide](START-HERE.md). Use the [owner dashboard](https://abhinas-portfolio.abhinaskhadanga.workers.dev/admin) for content already saved in D1. The repository defaults seed new installations and supply missing collections.

## Production deployment

[Check the deployed revision](https://abhinas-portfolio.abhinaskhadanga.workers.dev/version.json)

Cloudflare Workers Builds watches `main` for production updates. Preview builds are disabled. The build runs tests, TypeScript checks and the production build with its release checks. The deployment uses the repository's pinned Wrangler version, the existing `portfolio-data` database and the `PORTFOLIO_ADMIN` secret stored in Cloudflare. Keep credentials out of Git. Review and apply database migrations separately.

| Setting | Value |
| --- | --- |
| Worker | `abhinas-portfolio` |
| Root | `/` |
| Build | `npm run build:cloudflare` |
| Deploy | `npm run deploy:cloudflare` |

### Verify an automatic deployment

After a push to `main`, open **Workers & Pages → abhinas-portfolio → Deployments** in Cloudflare. Check that the build succeeded, then compare the commit in [version.json](https://abhinas-portfolio.abhinaskhadanga.workers.dev/version.json) with the latest GitHub commit. To check the live revision in PowerShell, run the following command.

```powershell
(Invoke-RestMethod 'https://abhinas-portfolio.abhinaskhadanga.workers.dev/version.json').commit
```

The earlier site at `abhinas-portfolio.abhinaskhadanga631.workers.dev` has its own database and deployment history. Studio edits on one site stay on that site.

## What changed

- The original owner check depended on a private host and an email binding. A standalone deployment now has an owner password, revocable sessions and server checks on every private request. There is no public registration or client-side admin flag.
- The previous profile, project stories, search, assistant responses and contact details had separate hard-coded values. The published snapshot now supplies the live components, search, digital twin, business card, QR code, local assistant and text résumé builder. The résumé includes the updated LinkedIn link. The original certificate documents remain unchanged.
- D1 persists the editable collections. A revision check prevents a stale tab from overwriting newer portfolio edits. Published achievement records remain separate from drafts. Empty achievement lists show links to actual portfolio counts until the first highlight is published.
- Public endpoints accept reads only. The old appointment and visit POST route is closed. The optional service uses its own database. Contact, search, practice tools and lab inputs never change portfolio content.
- Plus Jakarta Sans, Inter and JetBrains Mono load locally with swap and system fallbacks. The variable Latin font files and SIL licenses are in public/fonts. The layouts account for safe areas, browser bars, reduced motion, form zoom, wrapping and touch targets.

## Application map

| File | Responsibility |
| --- | --- |
| app/page.tsx and components/Entries.tsx | Render the current public snapshot, refresh and display achievements |
| components/portfolio/ | Portfolio, search, career evidence, assistant, credentials and contact tools |
| components/portfolio/v11/ | All 19 digital twin and lab applications, including Python and SQL |
| content/defaults.json | Initial public settings when D1 has no page record |
| components/Login.tsx and components/OwnerSession.tsx | Sign-in, session checks, public preview, logout and JSON download |
| components/Studio.tsx and components/PortfolioEditor.tsx | Achievement drafts, publication and portfolio collection forms |
| worker/index.ts and worker/api.mjs | Routing, authorization, method checks, private actions and export |
| worker/session.mjs | Session cookies, login limits and optional legacy identity binding |
| worker/content.mjs | Validation, public projection and atomic revision checks |
| drizzle/ | Idempotent table creation and additive owner migration |
| app/design.css and public/fonts/type.css | Mobile-first styles, tokens and font faces shared across the project |
| optional/ | Independent appointment and opt-in count service |
| scripts/ | Build, local start, password setup and deployment helpers |

## Security model

The login page requests a public random salt. The browser uses Web Crypto PBKDF2-HMAC-SHA256 with 600,000 iterations and sends the derived login value over HTTPS. The server compares its SHA-256 digest with the server-only verifier using a timing-safe comparison. Treat the transmitted login value as sensitive as a password. Do not log request bodies. The interactive setup script stores only the salt and verifier. The manual setup uses Wrangler's secrets file support. Automated builds preserve the deployed secret.

A successful sign-in generates an opaque, random 32-byte session token. D1 stores only a digest and expiry bound to the current verifier. The production cookie is host-only, Secure, HttpOnly and SameSite=Strict. The HTTP exception is restricted to loopback development. Mutations require same-origin JSON requests with a custom header. Admin responses use no-store. Service worker caching excludes admin and API routes. Local storage contains display preferences, an optional local visit count and a limited public offline summary. It grants no rights.

The original private-host identity check can operate as an additional requirement when PORTFOLIO_OWNER_EMAIL is configured behind a trusted identity proxy. The password and session remain mandatory. Standalone deployments must leave the email binding unset. The old host’s project metadata is retained for reference and is not used by the Wrangler deploy script.

A person can change how a page looks in their own browser. They cannot publish those changes without a valid server session. Anyone holding the owner password or an active session can act as the owner. Use a unique password, HTTPS, a trusted device and Log Out. For additional protection, restrict the owner routes with a separate identity provider at the edge.

## Existing data and backups

The attached ZIP contained SQL schemas and source content. It contained no live D1 records. A new D1 database starts with the supplied profile, ten projects, eight credentials, three blog posts and the other original bundled sections. It has no personal drafts or previous submissions.

For a database you control, export a backup first. Use its real name in place of portfolio-data if different. Store the SQL privately, outside the repository.

```powershell
npx.cmd wrangler d1 export portfolio-data --remote --output ../portfolio-backup.sql
```

To upgrade an existing compatible 11.1 D1 database, use its name and ID for DB in wrangler.json. Check the pending migration names before confirming deployment. Existing tables are created only when absent. The next migration adds session and throttle tables. Existing achievements, settings, appointments and owner bindings remain. For hosted data outside your Cloudflare account, obtain an authorized export from that host first. This ZIP cannot access the original service’s private database.

Published JSON exports are portable content snapshots, not full database backups. Editing content/defaults.json affects initial values before a settings record exists. After the first save, the D1 record wins. Change the profile and collections through the studio. Archive or replace original PDFs, pictures, manifest icons, QR image and vCard separately if your public documents change. Cached materials may remain on devices that have already visited.

## Development and checks

Use Node 24. After installing dependencies and applying the local migrations as described in START-HERE.md, run these commands.

```powershell
npm.cmd test
npm.cmd run check
npm.cmd run build
npm.cmd start
```

The test suite uses isolated in-memory SQLite. The build removes the Cloudflare plugin's local preview secret copy and runs the release checks. For development, `npm.cmd run dev` starts the Vite workflow. Use `npm.cmd start` after a build for the production-style local Worker. Never expose the development server publicly. The Python and SQLite browser labs download Pyodide on demand. Live GitHub activity and external certificate links also require connectivity.

## References

- [Cloudflare D1 setup](https://developers.cloudflare.com/d1/get-started/)
- [Cloudflare Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP session management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
