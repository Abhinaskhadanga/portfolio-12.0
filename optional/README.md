# Optional interview inbox and aggregate visits

Skip this setup to keep the default email-draft and device-only count behavior. The main Worker never accepts guest submissions. This optional Worker accepts new interview requests and opt-in visit events in a separate D1 database. It cannot read or edit the portfolio database. It has no public listing, editing or deletion API. The signed-in dashboard can review and dismiss requests. The inbox cleanup runs when the owner opens the dashboard and removes requests older than 30 days.

## Enable the original hosted workflow

First deploy the main site and confirm its exact HTTPS origin. Run all commands below from the project root.

1. Create an independent database. Never supply the main portfolio database ID here.

   ```powershell
   npx.cmd wrangler d1 create portfolio-inbox --update-config=false
   ```

2. In optional/wrangler.json, replace the placeholder ID with the new inbox database ID. Set PORTFOLIO_ORIGIN to the portfolio origin including https and without a trailing slash.
3. Create the tables and publish the intake service.

   ```powershell
   npx.cmd wrangler d1 execute INBOX --remote --config optional/wrangler.json --file optional/inbox.sql
   npx.cmd wrangler deploy --config optional/wrangler.json
   ```

4. In the root wrangler.json, keep the existing DB object first. Append the following second object to the d1_databases array. Change its ID to the same separate inbox ID used in step 2.

   ```json
   {
     "binding": "INBOX",
     "database_name": "portfolio-inbox",
     "database_id": "REPLACE_WITH_INBOX_ID"
   }
   ```

5. Add a top-level vars object to the root configuration with the new intake service HTTPS URL printed in step 3.

   ```json
   "vars": { "INTAKE_URL": "https://portfolio-inbox.REPLACE.workers.dev" }
   ```

6. Run `npm.cmd run deploy`. Test using the production origin configured in step 2. Submit a test request with consent, sign in and open **Profile & portfolio → Requests & visits**. Remove the test request.

Treat incoming data as untrusted. The origin check restricts browser use but does not protect a public intake endpoint from spam. Consider a rate-limit rule and abuse protection on this separate service. Use appropriate privacy disclosures for the information you collect. A manually cleared cookie or a new browser can submit additional opt-in events. The count is not a unique visitor metric.

To disable new submissions, remove INTAKE_URL from the main config, redeploy and disable the separate intake Worker in Cloudflare. Leave the INBOX binding if you need to review previous requests. Keep the database separate when backing up or migrating.
