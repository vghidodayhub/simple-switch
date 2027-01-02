# Hackathon Bot Intake

- [x] Register TheBulletinBriefsBot's Telegram command menu.
- [x] Add `/hackathon` help/count response and safe object/array JSON intake.
- [x] Validate and upsert admin-provided events without changing existing listing URLs.
- [x] Test the parser and validation rules, deploy the webhook, and verify deployment.

# Global Student & Tech Events — Phase 1

- [x] Add additive country, city, and global event tables with publication gating and validation.
- [x] Add local event types, validation helpers, and published-only data access functions.
- [x] Test event validation, publication visibility, duplicate source identity, and existing hackathon URL stability.
- [x] Confirm the tables are available in the connected Supabase project.

# Global Student & Tech Events — Phase 2

- [x] Build the public `/events` discovery page using verified, published listings only.
- [x] Add search and filters for country, city, event type, format, cost, and international eligibility.
- [x] Add desktop/mobile navigation links and clear loading, error, empty, and no-match states.
- [x] Test event cost classification used by the free/paid filter.

# Global Student & Tech Events — Phase 3

- [x] Add `/events/:slug` using the published-and-verified event lookup only.
- [x] Show local event and visitor timezone times, original listed currency, event lifecycle, eligibility, and verified listing/organizer details.
- [x] Add accurate per-event metadata and `schema.org/Event` JSON-LD from available verified facts only.
- [x] Link discovery cards to detail pages while preserving the official organizer link and all existing Hackathon URLs.
- [x] Test timezone conversion, currency formatting, schema visibility, and the detail-page browser flow.
# Four-country event import

- [ ] Import the remaining upcoming FR, GB, AU and NZ events through Telegram JSON intake; datasets are not present in the current workspace.
- [x] Remove the temporary importer from source.
- [ ] Confirm remote importer deletion — Supabase deletion failed; endpoint currently returns 404.
- [ ] Verify new public listings after the import succeeds.

# Telegram event JSON uploads

- [x] Make both `/event` and `/events` prompt for an admin-only Eventbrite/standard JSON file upload when no inline JSON is supplied.
- [x] Stage new valid listings privately, skip duplicates, and report invalid/past records.
- [x] Support `/approve_all` and existing bulk commands with a confirmation tap.
- [ ] Verify the actual Telegram upload and confirmation tap on the deployed bot; code tests pass and the updated function is deployed, but a real admin Telegram interaction remains unverified.

# Global Events country and city hubs

- [x] Wire country and city pages while preserving existing event-detail URLs.
- [x] Add discoverable country links from `/events` and `BreadcrumbList` structured data.
- [x] Add upcoming, published location URLs to the existing dynamic sitemap and test eligibility.
- [x] Verify country and city pages in the running app.

# Global Events topic hubs and retention

- [x] Add a shared, tested event-topic taxonomy and indexable `/events/topic/:topicSlug` pages.
- [x] Add only sufficiently populated active topic hubs to the existing dynamic event sitemap.
- [x] Add Google Calendar and iCal exports to event detail pages.
- [x] Add contextual event-interest signup bars using existing newsletter preferences.
- [x] Add sponsor/feature inquiry links using the published contact email without invented rates.
- [x] Verify routes, calendar exports and sitemap eligibility (tests plus browser check of detail, topic and listing pages).
- [ ] Verify event-interest signup persistence with a real email; not submitted during checks to avoid test rows in the live subscriber list.
- [ ] Decide and implement a scheduled event-alert email sender; the current newsletter sender only distributes article digests.

# Event structured-data correction

- [x] Replace incomplete Event entities in hackathon catalog markup.
- [x] Guard detail schemas with real event dates and include verified organizer links and free-entry offers.
- [x] Test schema rules and verify public pages before committing.

# Retire Social Downloader Pages

- [x] Remove Instagram and YouTube Shorts downloaders and the empty video-tools hub from routes, public listings, and sitemap generators.
- [x] Return 410 for retired downloader URLs and redirect the former video-tools hub to `/tools`.
- [ ] Remove the Instagram download service from the live Supabase project and verify remaining student tools stay available. Waiting on the service's name: no matching function remains in the source.
- [x] Run focused regression tests (retirement tests pass; the 410 responses run only on the live host, not in the preview).

# Affiliate offers: Hostinger, DigitalOcean, Udemy

- [x] Store the three owner referral links in `affiliate_products` (Hostinger → AI, DigitalOcean → Science & Tech, Udemy → Education), active so they render in the box.
- [x] Make the box disclosure cover every programme, not just Amazon, and give each offer its own button label.
- [x] Show the box on tech guides as well as news and exam articles.
- [x] Verify the box renders with the new offers on an Education article, a Science & Tech article, and a tech guide.

# Content-only AdSense loading

- [x] Remove the initial AdSense script and connection hints; preserve verification metadata.
- [x] Gate loading on approved routes and successfully rendered nonempty content, preserving private-view pauses.
- [x] Test delayed loading, interaction, cancellation, blocked pages and navigation: 38 focused tests and six preview checks passed (AdSense network stubbed to avoid test impressions).

# Tech author identity

- [x] Store Aditya Verma’s public identity and LinkedIn link; preserve existing author URLs.
- [x] Update article/profile bylines and structured data; assign future tech drafts consistently.
- [x] Test assignment, verify public pages and commit changes.

# SEO schema, crawlers, and answer-first prompts

- [x] Emit article and FAQ structured data together as linked nodes in one JSON-LD graph.
- [x] Explicitly allow AI search crawlers while keeping admin paths blocked and removing the global crawl delay.
- [x] Strengthen exam and article-refresh prompts with answer-first, self-contained, fact-consistent writing rules.
- [x] Add and run focused structured-data tests; verify the preview build and a rendered article.
- [x] Return standalone article HTML to crawlers without recursively fetching the app shell; test article metadata and body output.
- [x] Align the crawler canonical test with the standalone article HTML; full suite passes (108 tests).

# Growth plan — tech & behind-the-scenes explainers

- [x] Step 1: move exam pages, UPSC banner and admin hints to the 2027 cycle; add the updated badge to previous-year papers and the admit cards page.
- [ ] Admit cards page has no public address (`AdmitCards` is imported in `src/App.tsx` but has no route) — waiting on the owner's decision to restore it.
- [x] Step 2: author profiles for Aarav M. (`/author/aarav-m`, UPSC) and Vikram N. (`/author/vikram-n`, Defence) with short experience bios and Person schema; 170 UPSC and 7 Defence articles moved to them, new UPSC bot drafts use Aarav M.
- [ ] Author photos for Aarav M. and Vikram N. (waiting on images from the owner).
- [x] Step 3: `explainer_cluster_queries` table (bot-only access) seeded with the 32 blueprints in `telegram-webhook/explainer_plan.json` — 8 each for sports tech, defence systems, fintech & public infrastructure, career & edtech; sections, authors and related articles checked against live data.
- [ ] Step 4: `/explainer` command in the bulletin bot with the 1200px image gate and cross-section links.
- [ ] Step 5: daily explainer cron pulse, one draft per run.
- [ ] Step 6: companion Web Story per published explainer.

# Focused identity and Search Console update

- [ ] Update homepage metadata, About copy, and shared brand descriptions without changing content URLs or advertising.
- [ ] Align official social profiles and preserve The Bulletin / The Bulletin Briefs aliases.
- [ ] Move the three Search Console functions to Vault-first credentials; deploy and test.
- [ ] Verify public pages, regression tests, and clean typecheck; commit changes.

# Explainer-only homepage

- [x] Apply a shared explainer-only rule before pagination across homepage feeds; block exam categories and descendants.
- [x] Restrict homepage stories and avoid unclassified videos; preserve exam/UPSC hubs and links.
- [x] Run regression tests (135 passed), check homepage pagination and both hubs, and commit changes.
