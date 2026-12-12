# OrderStack Catering — application plan

Status: Stages 1 through 5 have code in this repo (`web/`) and in GeekBackend (GeekAPI and GeekRepository). Stage 1 follows the GeekBackend product path. Staff sign in through GeekOAuth. Catering rows live in GeekRepository. Live runtime checks for each stage's "Done when" are not yet recorded. Typecheck, lint, and `next build` pass. The backend catering tests pass.

The Next.js and Tailwind 4 application is already initialized. This document is the plan for what to build on it.

## What is already initialized

Repo: `orderstack-catering`, branch `main`.

| Piece | Location | State |
|---|---|---|
| Web | `web/` | Next.js 16.5, React 19, TypeScript, Tailwind 4, App Router, `src/` |
| API | `api/` | .NET 10 minimal API, `GET /health` only |
| Research | `doc/research/` | Finished, untracked. This plan follows those reports |

`web/next.config.ts` already sets `cacheComponents: true` and `partialPrefetching: true`. Tailwind 4 is loaded with `@import "tailwindcss"` in `web/src/app/globals.css`. Stage 1 replaces the starter homepage with the public entry.

The web app does not talk to a database. Catering rows live in GeekRepository's `geek_catering` schema. Next.js calls GeekAPI, which is the only caller of GeekRepository. `orderstack-catering/api` stays `GET /health` and does not gain a database or a login.

## Product

OrderStack Catering is for a restaurant that does both motions: tray orders through the week, and quoted events on the weekend. Better Cater covers the event half. CaterZen covers the order half. Neither covers both, and neither is a point of sale.

The product is two front doors into one fulfillment record.

- **Order now.** A storefront cart, or a phone order typed by staff. Lead times, delivery zones, capacity, and house accounts.
- **Request a quote.** A short lead form that becomes a versioned proposal, then a banquet event order (BEO), then an invoice.

Both doors write the same kind of record. That record is not a POS check. A check is closed. A catering job changes after a deposit, after the kitchen has printed, and after the guest count moves. The catering record keeps versions. Kitchen tickets stay on the job. After this application is working, a charge settles through Geek-POS and a balanced entry settles into Geek-Accounting. Those two applications are specified in `plans/geek-pos-and-accounting.md`.

Source: `doc/research/reports/Catering SaaS Better Cater CaterZen focus.md` and `doc/research/reports/Catering SaaS competitor analysis.md`.

## Who the web app is for

| Person | Where they work | First job the app must do |
|---|---|---|
| Catering manager | Staff host, signed in | Enter a phone order or turn a lead into a quote without retyping the guest |
| Guest or office buyer | Restaurant host | Order from a catering menu, or request a quote, without creating an account first |
| Client reviewing a proposal | A link on the restaurant host, no account required | Accept one specific version, or pay a deposit |
| Kitchen | Tablet, later | See the current revision, not yesterday's print |
| Driver or on-site lead | Phone, later | See the stop, the setup notes, and the current guest count |

The first build is the operator app on the staff host, including the catering menu those orders are built from. The storefront and the accept link come next, on the same records. Kitchen, driver, marketplace ingestion, and accounting sync wait until those two doors work.

## Hosts

Route groups do not create URLs. `(operator)/page.tsx` and `(storefront)/page.tsx` would both be `/` and will not compile. `/` is the marketing page. The operator today view is the internal `/staff` page, reached from the Dashboard item.

The web app runs on Vercel. Development and production are each an environment of this project. Next.js 16 runs the host split in `web/src/proxy.ts` (`middleware.ts` is the deprecated name). The proxy rewrites by `Host` before the page renders. It does not read the session and it does not decide what the dashboard shows.

Each Vercel environment has two hosts. The staff host is the hostname of that environment's `OAUTH_REDIRECT_URI`. Every other host on that environment is the restaurant.

Production is live at [https://geek-cater.geekatyourspot.com/](https://geek-cater.geekatyourspot.com/). That is the production site, and its callback is `https://geek-cater.geekatyourspot.com/api/auth/callback`. `orderstack-catering.vercel.app` is the Vercel project alias. A staff path on the alias redirects to the production site.

| Host | Where | `/` shows |
|---|---|---|
| Production site | `geek-cater.geekatyourspot.com` | Marketing pages. The live page is still the public entry until that design is deployed |
| Vercel alias | `orderstack-catering.vercel.app` | The project alias. It is not the staff host |

`OAUTH_ISSUER_URL`, `OAUTH_CLIENT_ID`, `OAUTH_CLIENT_SECRET`, `OAUTH_REDIRECT_URI`, `SESSION_SECRET`, and `GEEK_API_URL` are set on each Vercel environment.

The pages a visitor opens first are marketing pages, on the restaurant host and on the staff host. Their visual design is copied from [geekatyourspot.com](https://geekatyourspot.com): the white header, the logo, the menu button, the site menu, the footer, accent `#C83803`, link hover `#8C2703`, and the primary button `#C83803` with hover `#8C4E2A`. The words are this product's. Geek @ Your Spot's articles, tools, and use cases are not part of this site.

The navbar menu includes **Dashboard**. That item is the sign-in. The marketing pages do not show a sign-in form or a Sign in link. Choosing Dashboard without a session starts GeekOAuth. After sign-in, Dashboard is the operator today view.

Staff routes (`/jobs`, `/menu`, `/quotes`, `/accounts`, `/settings`, `/kitchen`, `/drive`) still rewrite onto the internal `/staff` tree, and the browser still shows those paths. An unsigned request for one of those routes goes to GeekOAuth. An unsigned request for a marketing page stays on that page. The restaurant host has no `/staff` routes: a request for one redirects to the staff host. Public `/order`, `/quote`, and `/p/[token]` stay available without an account.

```
web/src/proxy.ts                         host rewrite
web/src/app/
  (storefront)/page.tsx                  / marketing home, both hosts
  (storefront)/order/page.tsx            /order
  (storefront)/quote/page.tsx            /quote
  (storefront)/p/[token]/page.tsx        /p/[token]
  (operator)/staff/page.tsx              Dashboard, the operator today view
  (operator)/staff/jobs/...              staff host /jobs
  (operator)/staff/quotes/...            staff host /quotes
  (operator)/staff/menu/...              staff host /menu
  (operator)/staff/accounts/...
  (operator)/staff/settings/...
```

`cacheComponents` prerenders a static shell and streams the rest. The operator layout's shell is the frame: wordmark, nav labels, page heading. The session and every figure on the today view (jobs due, quotes waiting, capacity) render inside `<Suspense>`. A cookie read stays out of the shell. `cookies()` is never called inside `use cache`. `use cache: private` is only for data that must stay in the browser. `export const instant = false` is an exception on a route that cannot be split yet, and it is not the default for the staff home.

## Application shape

Paths below are what a person sees. On the staff host, `proxy.ts` rewrites a staff route to `/staff/...`. Marketing routes are not rewritten.

| Path | Host | Screen |
|---|---|---|
| `/` | Either | Marketing home, in the Geekatyourspot visual design. The navbar menu's Dashboard item is the sign-in |
| `/order` | Either | Catering menu and cart. Guest checkout |
| `/quote` | Either | Request a quote |
| `/p/[token]` | Either | One proposal version. Accept. Deposit when payments exist |
| Dashboard | Staff | Today: jobs due, quotes waiting, capacity warnings. Unsigned, this item starts GeekOAuth |
| `/jobs` | Staff | Confirmed fulfillments. Filters are query params |
| `/jobs/day/[date]` | Staff | That day's dispatch |
| `/jobs/new` | Staff | Phone order. Service style, four clocks, lines from the menu |
| `/jobs/[id]` | Staff | The fulfillment. Lines, clocks, revision, payments |
| `/quotes` | Staff | Leads and draft proposals. These are not on `/jobs` |
| `/quotes/new` | Staff | Lead. First name required. Creates a lead and a draft proposal |
| `/quotes/[id]` | Staff | Versions of one proposal. Bump, send, or confirm |
| `/accounts` | Staff | Companies, terms, tax-exempt certificate, price list |
| `/accounts/[id]` | Staff | One account and its jobs |
| `/kitchen` | Staff | That UTC day's jobs, ordered by kitchen-ready time. `?date=` |
| `/kitchen/recipes` | Staff | Stations and one recipe per menu item |
| `/drive` | Staff | That UTC day's deliveries, ordered by driver pickup. `?date=` |
| `/menu` | Staff | Catering items. `pricingMode`, servings, lead time, min, max |
| `/settings` | Staff | Location, zones, tax rules, beside the work they affect |

`/kitchen` and `/drive` are views of the same fulfillment. A pickup is not a driver stop.

`/jobs/day/[date]` is the shareable daily board. Every other filter on `/jobs` is a query param: `?status=confirmed&channel=phone`. There is no `[[...slug]]` filter route. A date range, a status, and a channel together do not become a path.

## The record the screens share

The web app displays these. The API stores them. Names match the research so the two reports and this plan stay aligned.

| Object | What the screen treats as true |
|---|---|
| Account, Contact | A contact can belong to many accounts. The account holds terms, credit limit, tax-exempt certificate and expiry, and price list |
| Lead | Few required fields. Source is kept. A lead pairs with a draft proposal. It has no fulfillment |
| ProposalVersion | One immutable snapshot of lines, guest count, clocks, and prices. The client link points at exactly one version |
| Booking | The parent. Holds the proposal versions, the contract, and the payment schedule |
| Fulfillment | Created when a phone order is saved, a guest checks out, or a proposal version is accepted or confirmed. Service style: pickup, drop-off, buffet, plated, on-site, party room. Channel: storefront, phone, or proposal. Guest count, venue, dietary needs, and four clocks: kitchen-ready, driver-pickup, deliver-by, serve-end |
| CateringItem | The menu row a line points at. `pricingMode` is `PerPerson` or `Fixed`. `servings` is how many guests one unit feeds |
| Line | Points at a `CateringItem`. Price and cost are copied onto the line when it is saved. `PerPerson` quantity is `ceil(guestCount / servings)`. `Fixed` quantity stays where staff set it. A cake does not scale with the guest count |
| Revision | A material edit increments a number on the fulfillment, stores the diff, and is what the kitchen and the BEO show |

A lead and a draft proposal stay on `/quotes`. The default `/jobs` list is fulfillments in the operations set: confirmed, in production, and out for delivery. An unsent inquiry is never in that list. Staff can still open `?status=draft` when they mean to.

### What bumps a revision

A revision is a promise the kitchen or the client can see. These fields bump the fulfillment revision, store a diff, and require the current row version:

- Guest count
- Service style
- Any of the four clocks
- Venue or delivery address
- A line added, removed, or changed in quantity or modifiers
- An allergen or a per-guest dietary need
- A unit price, cost snapshot, or tax rate written onto the job
- A status change that alters what was promised: sent, accepted, confirmed, cancelled

These do not bump a revision:

- Contact email, phone, or name spelling
- Internal notes
- Lead source
- Account billing email, terms text, or certificate fields
- Tags

Catalog price changes do not touch existing lines. An explicit reprice is a material edit.

### Concurrency

Menu rows use Postgres `xmin`, mapped the way Content Creator maps it, and returned as an ETag. `Booking`, `Fulfillment`, and `ProposalVersion` each carry a `RowVersion` when those records arrive. GeekAPI returns the version as an ETag. A write sends `If-Match`. A mismatch is `409` with the current record, and the screen asks the person to reload.

Accepting `/p/[token]` is a write against that version's id and the booking's row version. A manager changing the guest count at the same time loses or wins by row version, never by last silent save. A token for a version that has been superseded cannot accept. The response says the link is for an older version.

## What each side owns

| Concern | Owner |
|---|---|
| Pages, forms, navigation, host rewrite | `web/`, with `src/proxy.ts` |
| Static shell | `web/`. No cookie read in the shell. Session and dashboard figures stream inside `<Suspense>` |
| Staff identity | GeekOAuth issues the token. The Next.js server keeps it in a sealed cookie. GeekAPI requires the scope `catering.manage`. There is no Identity login in `orderstack-catering/api` |
| Menu | GeekAPI `/api/catering`, stored in GeekRepository schema `geek_catering`. A menu write sends `If-Match` against Postgres `xmin` |
| Accounts, jobs, revisions, tax, payments | GeekAPI and GeekRepository, from Stage 2. Not a database inside `orderstack-catering/api` |
| BEO, kitchen sheet, pack list, invoice PDF | GeekAPI, QuestPDF, stamped with the revision number, when that stage arrives. The browser does not print the document of record |
| Card and ACH | Geek-POS. An independent application. A charge names an amount, a reference, an idempotency key, and the client account that receives the money. PayPal and Stripe are its connectors. Provider events return to the caller on a verified webhook. That outbound notice retries with backoff and then dead-letters. Catering calls it after this application is working. It is not a route or a table in `geek_catering` |
| Books | Geek-Accounting. The full AccountGo application, API and React UI, in its own AGPL-3.0 repository. OrderStack Catering integrates with that application over HTTP. The application keeps its own books, journals, onboarding, documents, tax, bank reconciliation, and sign-in. It is not reduced to a Book, Account, Transaction, and Split interface |

Stage 1's menu is `/api/catering` on GeekAPI and schema `geek_catering` in GeekRepository. The fulfillment records arrive in Stage 2, on that same path. `orderstack-catering/api` is not part of either stage.

Staff passwords live in GeekOAuth. The Next.js app does not hash passwords and does not keep a session table. It seals the GeekOAuth tokens in an HttpOnly cookie, the same shape geek-social uses, and calls GeekAPI with the access token. The browser's JavaScript never sees that token. Stage 1 does not add a user-administration screen. Staff sign-in stays on GeekOAuth.

## Build order

The product launches with both doors. Engineering still builds the menu and the shared records first, then both ways of creating a job, then the documents and money that hang off it. Shipping an order-only tool and adding events later recreates the split the research says to close.

### 1. Operator shell and menu

`proxy.ts` on the Vercel development environment and the Vercel production environment. `/` is the marketing home on both hosts, in the Geekatyourspot visual design, and it links to `/order` and `/quote`, both marked as opening in Stage 3. The navbar menu's Dashboard item is the only sign-in. Sign-in is GeekOAuth: authorization code, PKCE, callback at `/api/auth/callback`, scope `catering.manage`. Staff routes on the staff host rewrite onto the internal `/staff` tree. The signed-in frame, nav, and empty states are static. The session and the today-view figures stream inside `<Suspense>`.

`/menu` lists and edits catering items through a server call to GeekAPI. Each item has a name, `pricingMode` (`per_person` or `fixed`), `servings`, lead time, minimum, maximum, and a unit price. `servings` is required when `pricingMode` is `per_person`, and must be empty when it is `fixed`. Updates send `If-Match`. A mismatch is `409`.

Done when a GeekOAuth user with `catering.manage` can open Dashboard, sign in, edit a seeded menu item, and a stale `If-Match` is refused. A guest who opens `/` sees the marketing page. Choosing Dashboard is what starts sign-in. `orderstack-catering/api` still only serves `/health`.

### 2. One job, two ways in

Built on GeekAPI `/api/catering/jobs` and `/api/catering/quotes`, stored by GeekRepository in `geek_catering` (`0104_geek_catering_jobs.sql`). A phone order inserts a fulfillment at revision 1. A quote is a lead plus proposal versions and has no fulfillment until confirm. `xmin` on the booking, the proposal version, and the fulfillment is `If-Match`. The Next.js app calls GeekAPI only.

GeekAPI and GeekRepository: account, contact, lead, proposal version, fulfillment, lines, the four clocks, row versions.

Web:

- `/jobs/new` creates a fulfillment immediately (a phone order is operational) with lines chosen from `/menu`.
- `/quotes/new` creates a lead and a draft proposal. It does not create a fulfillment and does not appear on the default `/jobs` list.
- `/jobs/[id]` shows the fulfillment, its revision, and its row version.
- `/quotes/[id]` shows the draft, bumps a new version, and confirms a version into a fulfillment.

Done when a guest-count change recomputes `PerPerson` quantities as `ceil(guestCount / servings)` and leaves `Fixed` quantities and saved unit prices alone, a quote can be versioned and then confirmed, and a stale `If-Match` returns `409`.

### 3. Public doors

Built on GeekAPI `/api/catering/public` (no staff session) and staff `POST /api/catering/quotes/{id}/send`. A guest order is a fulfillment with channel `storefront`. A guest quote is the same lead and draft as the staff form and has no fulfillment. `/p/[token]` reads one proposal version. The token is 256 bits; GeekRepository stores only its SHA-256 in `proposal_links` (`0106_geek_catering_proposal_links.sql`). Sending again revokes the previous link for that version. Accept uses the booking `xmin` as `If-Match`. A revoked link, a superseded version, and a moved booking row are refused. The Next.js app calls GeekAPI only.

Web:

- `/order` checks out into a fulfillment. It shows on `/jobs`.
- `/quote` creates a lead and a draft. It shows on `/quotes` and does not show on `/jobs`.
- `/quotes/[id]` sends the guest link `/p/[token]`.
- `/p/[token]` shows that version and records acceptance as a fulfillment.

Done when a guest can place an order and request a quote with no account, staff see orders on `/jobs` and inquiries on `/quotes`, and an old proposal link cannot accept.

### 4. Documents and money

Built on GeekAPI `/api/catering/accounts`, `/jobs/{id}/payments`, `/jobs/{id}/documents`, and `/documents/{id}`. QuestPDF in GeekAPI draws the proposal, the kitchen, front-of-house, and driver sheets, and the invoice. Each file is stamped with the revision and stored by GeekRepository (`0107_geek_catering_documents.sql`). A later revision inserts new rows. The earlier PDF stays and can be downloaded. A payment is voided, never deleted. A voided payment does not reduce the balance. Account terms, credit limit, and the tax-exempt certificate do not bump a job revision. An expired certificate does not apply. No tax rate is invented when the location has none.

Web:

- `/accounts` lists accounts. `/accounts/[id]` saves terms and the certificate.
- `/jobs/[id]` records a deposit, voids a payment, and links every stored PDF for that job, including earlier revisions.
- `/quotes/[id]` links the proposal PDF for the current version.

Done when a change after a deposit produces a new revision and a current PDF, and the old PDF is still retrievable. The deposit and the void stay on the catering job. This stage does not call Geek-POS or Geek-Accounting.

### 5. Kitchen and delivery

Built on GeekAPI `/api/catering/stations`, `/recipes`, `/kitchen`, `/drive`, `/jobs/{id}/production`, `/jobs/{id}/labels`, and `/jobs/{id}/proof`. GeekRepository stores the graph in `0108_geek_catering_production.sql`: a station, one recipe per menu item, and prep items on a station. The kitchen board is the day's fulfillments ordered by kitchen-ready time. A line with no recipe stays on the board as Unassigned. Starting production moves `confirmed` to `in_production`. Releasing moves `in_production` to `out_for_delivery`. Neither move changes the revision. The label PDF is QuestPDF, stamped with the revision, and an earlier revision's file stays. The driver board is that day's deliveries ordered by driver pickup, and a pickup is not on it. Proof of delivery is recorded only when the job is out for delivery, and it is voided rather than deleted.

Web:

- `/kitchen` is the board for one UTC day (`?date=`).
- `/kitchen/recipes` saves stations and the recipe for a menu item.
- `/drive` is the route and the proof.

Done when the kitchen sees the day in kitchen-ready order, a move into production does not change the revision, a label for that revision is stored, and a delivery proof is refused until the job is out for delivery.

Calling Geek-POS and Geek-Accounting waits until this application is working. QuickBooks and Xero are connectors on Geek-Accounting after that, and this app does not call them. AI drafting stays last, and only against this operator's recipes, prices, and margin floor, with a person approving the draft.

## Explicitly out of the first three stages

- Modeling the job as a POS check
- A second product generation or a "classic" mode
- Per-seat pricing, a location cap, setup fees, or a surcharge for using another processor
- Forcing account creation before checkout
- Browser print as the BEO the kitchen cooks from
- Building Geek-POS or Geek-Accounting inside this repo or inside `geek_catering`
- Catering calling PayPal, Stripe, QuickBooks, or Xero
- DoorDash, Uber Direct, and AI drafting
- A component library shared with other products
- A password hasher, a session table, or a second login beside GeekOAuth
- User administration beyond the one seeded Development user

## Decisions

1. **Accepted.** Both doors are in the first product. Stage 2 builds both creation paths before any public storefront.
2. **Accepted.** One Next.js app serves staff, the storefront, and the client link. The split is a host rewrite in `src/proxy.ts` from Stage 1, so the restaurant root is never the staff dashboard. Vercel hosts the development instance and the production instance. The staff host on each instance is the hostname of that instance's `OAUTH_REDIRECT_URI`.
3. **Accepted.** The API is the system of record. Next.js holds no catering database.
4. **Accepted.** One dev location until Stage 2 works. The data model still has a location id so a second site is not a rewrite.
5. **Corrected.** Staff auth is GeekOAuth. GeekAPI checks the scope `catering.manage`. Catering rows are the `geek_catering` schema in GeekRepository's Supabase database, reached only through GeekAPI. The Next.js server holds a sealed GeekOAuth session and does not call GeekRepository. `orderstack-catering/api` has no Identity and no database. Geek-POS and Geek-Accounting do not issue the staff session.
6. **Accepted, then revised.** The starter homepage is replaced by marketing pages. The visual design is copied from geekatyourspot.com. The navbar menu includes Dashboard, and that item is the sign-in. Marketing pages stay public on the staff host. Staff routes on that host still require a session.
7. **Added.** A revision bump is the field list in "What bumps a revision." `Booking`, `Fulfillment`, and `ProposalVersion` use `RowVersion` and `If-Match`. The entity classes are written to that list.
8. **Added.** PDFs are QuestPDF, chosen before that GeekAPI work is containerized.
9. **Accepted.** Geek-POS and Geek-Accounting are independent applications. One deployment of each serves many clients. OrderStack Catering calls them only after this application is working. Neither is a route or a table in `orderstack-catering` or `geek_catering`. The catering job keeps the invoice PDF, the deposit, the void, the terms, the credit limit, and the tax-exempt certificate. That record settles into the two applications. It does not become them. Detail is `plans/geek-pos-and-accounting.md`.
10. **Accepted.** Geek-POS takes a charge: an amount, a reference, and the client account that receives the money. PayPal and Stripe each complete that payment from a link or a checkout. A card reader at a till is a later use of the same connectors. ERPNext POS is not Geek-POS. Geek Receptionist keeps its tier plans and its overage rule, and those rules call Geek-POS. Live receptionist billing stays where it is until Geek-POS can take the same charge.
11. **Corrected 2026-12-04.** Geek-Accounting is the full AccountGo application, the .NET 10 API and the React UI, in its own AGPL-3.0 repository. OrderStack Catering, Geek Receptionist, and Geek-POS integrate with that application. They call it over HTTP and do not reference its projects, types, or packages. AccountGo is not reduced to a Book, Account, Transaction, and Split interface, and its onboarding, documents, tax filings, bank reconciliation, and sign-in stay in the application. The earlier GnuCash basis is replaced.
12. **Accepted for Geek-POS. Accounting rules corrected 2026-12-04.** Execution rules are in `plans/geek-pos-and-accounting.md`. Every Geek-POS charge carries an idempotency key. A checkout the person is waiting on is a single provider call. A background charge retries with that key. Geek-POS verifies provider webhooks and notifies the caller. That outbound notice retries with exponential backoff and then dead-letters. Stripe is the first Geek-POS connector. PayPal follows on the same interface. Per-client PayPal and Stripe credentials stay in Geek-POS. Geek-Accounting uses AccountGo's own books and journals. The earlier rules that rewrote that ledger into integer minor units, chart roles, and `ledger_sync_outbox` are withdrawn.

13. **Customers and billing live in Geek Accounting (AccountGo). The event lives in catering.** Example: Acme Corp orders lunch for 40. Acme is a customer in Geek Accounting, with its payment terms. The invoice is created there and payments are recorded there. Catering keeps the event: 40 box lunches, ready at 11:00, delivered by noon, the kitchen and driver details, and the revisions. Catering also keeps a note of which Geek Accounting customer and invoice belong to the job. A tax-exempt customer's invoice goes to Geek Accounting with no sales tax; catering keeps the exemption certificate and its expiry.

    Built 2026-12-06: on an account, "Create the customer in Geek Accounting". On a job, "Send revision N as a draft invoice", once per revision; staff issue the draft in Geek Accounting. GeekAPI makes the calls (`/api/catering/accounts/{id}/books`, `/api/catering/jobs/{id}/books`, `/api/catering/jobs/{id}/books/invoice`). GeekRepository stores the ids (`0120_geek_catering_account_go_links.sql`). GeekAPI and GeekRepository deployed on Railway on 2026-12-07, and GeekRepository applied 0120 at startup then.

    To switch it on:
    1. Deploy geek-accounting with its catering session route, `POST /api/integrations/catering/session` (`CateringIntegrationController.cs`). That file is untracked in geek-accounting and was written after the live Railway deploy of 2026-12-05, so the live API does not have it. Set `CATERING_INTEGRATION_KEY` on that service.
    2. Set `GEEK_ACCOUNTING_URL` to `https://geek-accounting.geekatyourspot.com` and `GEEK_ACCOUNTING_KEY` (the same key) on GeekAPI, together. One without the other stops GeekAPI at start. `GEEK_ACCOUNTING_ORG_SLUG` and `GEEK_ACCOUNTING_TAX_ID` are optional. A taxed job is refused until `GEEK_ACCOUNTING_TAX_ID` names the Geek Accounting tax to use.
    3. For the demo books on `/accounts`, set the same two on the Vercel project.

    Not built yet: deposits and payments still stay on the catering job. Catering's own accounts and contacts tables are still in use. Not tested against a live Geek Accounting.

14. **Locked 2026-12-11: Backend runtime is `.NET 10 LTS`.** All backend repositories (`orderstack-catering/api`, GeekBackend, GeekOAuth, `geek-accounting`, and Geek-POS) target `net10.0` with `global.json` locked to `10.0.x` (`rollForward: latestFeature`) and `10.x` EF Core / Npgsql / `Microsoft.*` packages. Do not upgrade to `.NET 11` (STS).

Stage 1 is the operator shell, GeekOAuth sign-in, the host proxy, and `/menu` on the existing Next.js app, with the menu stored by GeekAPI and GeekRepository.
