# Abhinas Khadanga · Portfolio 11.1

This private edition adapts the original Lovable portfolio components, including the profile, navigation, search, project walkthroughs, credential records, and contact flows. Media, PDF files, contact card and offline assets come from the 11.0 archive. The Skills workspace brings the engineering labs and evidence tools together. The assistant and draft parser use portfolio facts and local matching. No model credentials are required.

## Owner access

The private host supplies the signed-in identity to the Worker. The runtime secret PORTFOLIO_OWNER_EMAIL must match the owner. The first matching identity is bound to the stable site-specific subject in D1. Missing configuration, missing identity or a different account fails closed. Never serve the Worker behind a proxy that lets clients set identity headers. Leave the deployment owner-only. Local preview has no production identity.

## Publishing workflow

Visit /admin/achievements with the owner account. Write an English description and choose Fill details, or fill the form manually. Review the title, date, issuer, link, and tags. Use Save draft to keep work private. Preview and confirm Publish to show the entry under About. A saved draft of a published record leaves the existing version in place. Unpublish removes that version while keeping the draft. Only unpublished drafts can be deleted. Changes use revision checks. Reload before reapplying an edit if another tab updated the same record.

The portfolio reads published snapshots on load, on focus, every 30 seconds while visible, and on a same-origin update signal. Drafts, request details and owner identity are excluded from visitor records and offline caching. Approving a portfolio entry has no effect on the public Lovable project, original PDFs or the site audience.

## Checks

Use Node 24 and the locked dependency set. Run node --test tests/achievements.test.mjs for parser, SQLite workflow, access controls and isolation checks. Run node node_modules/typescript/bin/tsc --noEmit to check types. Build with the Sites build helper. Run node tests/release.mjs on the built output. Only the hosted service can validate an actual ChatGPT account session.
