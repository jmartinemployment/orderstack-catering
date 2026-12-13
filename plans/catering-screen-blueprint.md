# Geek-Cater — screen blueprint, in sprints

Status: written 2026-12-11. Nothing in this blueprint is built yet.

This blueprint is the plan for Geek-Cater as a multi-tenant SaaS: five platform tracks (P0–P4) and ten catering sprints, run in dependency order, with white-labeling layered on after Sprint 10. It follows Stages 1–5 of `plans/application.md`. Each track and sprint has:

- a goal and what it depends on
- stories that carry their screen spec and acceptance checks
- the backend work
- what is out of scope
- a demo script for the review

Staff sign in through GeekOAuth. GeekAPI is the system of record for catering. Geek-Accounting holds customers and money. Geek-POS takes payments. "System of record" below says exactly who owns what.

## Research behind this plan

Seventeen catering products were studied on 2026-12-11 for screen layout and missing features: Caterease, Total Party Planner (TPP), Tripleseat, Toast Catering & Events, Perfect Venue, Event Temple, Curate, Better Cater, CaterZen, Flex Catering, ezCater, Olo Catering+, MONKEY, Caterforia, Enobase, Galley and Nowsta. The notes, with a source link for every claim, are in `doc/research/research_notes/Catering UI UX and feature gaps/` (gitignored, like the earlier market reports in `doc/research/reports/`). Review sites, Reddit and Tripleseat's help center blocked automated reading, so those quotes and Tripleseat's screen labels come from search extracts and should be confirmed in a demo.

What the competitors agree on, and the sprint that brings it here:

| Pattern | Best example | Sprint |
|---|---|---|
| Notes say which paper they print on | [TPP event notes](https://help.totalpartyplanner.com/knowledge-base/event-notes-tab/) | 2 |
| The staff home is a to-do queue with buttons | [ezCater Partner Portal](https://catering.ezcater.io/en/articles/13930254-web-app-walkthrough), [Better Cater dashboard](https://www.bettercater.com/help/dashboard-overview/) | 3 |
| A fast order form beside the full event screen | [TPP Express Order](https://help.totalpartyplanner.com/knowledge-base/express-order-guide/) | 2 |
| Typeahead item entry, quantity from the guest count | [TPP new event view](https://help.totalpartyplanner.com/knowledge-base/tpp-new-event-view-guide/) | 2 |
| Deposits follow rules and paid installments lock | [Curate payments](https://help.curate.co/en/articles/6745268-payments-section) | 4 |
| The storefront asks when and where before what | [TPP Order availability](https://help.totalpartyplanner.com/knowledge-base/tpp-order-menu-item-availability/) | 5 |
| Capacity per slot, by orders or dollars | [Toast catering online ordering](https://support.toasttab.com/en/article/Optimize-Toast-Catering-Online-Ordering) | 5 |
| Status moves by itself when the system knows | [Perfect Venue statuses](https://help.perfectvenue.com/knowledge/event-statuses-explained) | 1, 6 |

Where no product studied is strong, and this plan leads: a capacity meter while staff take a phone order (Sprint 2); a history with the field, old value, new value, and author (Sprint 3); closed times that say why (Sprint 5); a kitchen screen that shows what changed since it printed (Sprint 9); labels with item, allergens, and attendee name together (with group ordering, after Sprint 10); and weekday drop-offs and weekend events in one product.

Not copied: per-user custom screen layouts and floating windows (Caterease); browser printing as the paper of record (Curate); basics locked behind a top tier (TPP); account creation before checkout; free-form statuses; drag-to-reschedule; credit-metered AI; polling of any kind.

## Plan at a glance

Run in this order. A track has no catering dependency beyond the ones it lists, so it can be built alongside earlier sprints as long as it is finished before the sprint that needs it.

| Order | Track or sprint | Goal | Stories |
|---|---|---|---|
| 1 | Track P0 | Stack hygiene and compile green | 3 |
| 2 | Track P1 | Tenancy, identity, live updates, and storage | 5 |
| 3 | Sprint 1 | Local time and honest guest doors | 7 |
| 4 | Track P2 | Geek-Accounting as the customer and money ledger | 6 |
| 5 | Sprint 2 | A fast phone order | 8 |
| 6 | Sprint 3 | The job screen and its history | 8 |
| 7 | Sprint 4 | Charges, tax, and the payment schedule | 8 |
| 8 | Track P3 | Geek-POS, a standalone PayPal-first payments service | 7 (+1 follow-on) |
| 9 | Track P4 | Transactional email | 1 |
| 10 | Sprint 5 | Storefront and capacity | 9 |
| 11 | Sprint 6 | A proposal page that sells | 10 |
| 12 | Sprint 7 | Quote pipeline and tasks | 7 |
| 13 | Sprint 8 | Calendar, rooms, and papers | 8 |
| 14 | Sprint 9 | Kitchen and delivery | 7 |
| 15 | Sprint 10 | Repeat business and reports | 6 |
| Later | — | White label, group ordering, and the rest (see "After Sprint 10") | — |

**No time-boxing.** There are no sprint lengths, dates, or capacity targets. A track or sprint ends when its stories and its demo pass.

**Story sizes** (S, M, L) are relative effort only. An L is a candidate for splitting when it is picked up.

**Story IDs** (P0.1, 1.1, …) are for the tracker.

## Sprint rules

- **Every story leaves the app working.** No story ships half-built.
- **Dependency order.** A track or sprint starts only when everything it lists under "Depends on" has shipped.
- **Settle blocking questions first.** A question listed as blocking a track or sprint (see "Questions to settle") is answered before it starts. Otherwise the stories that depend on it wait.
- **Mark what shipped.** When a track or sprint ships, the status line of `plans/application.md` records it, together with the live check from its demo.

## Definition of done (every story)

- [ ] Typecheck, lint, and `next build` pass. The backend catering tests pass, and each new GeekAPI endpoint has tests.
- [ ] The screen is checked at phone width and at desktop width, in light and dark mode.
- [ ] No screen shows "UTC". Guest screens never name GeekAPI, GeekOAuth, or a database.
- [ ] Every new write sends `If-Match` where the record has a row version, and a `409` shows the conflict banner.
- [ ] The static shell holds no cookie read. Session and figures stream inside `<Suspense>`, as `plans/application.md` requires.
- [ ] Status and warnings are text plus color, never color alone. Every action can be reached by keyboard.
- [ ] The story's acceptance checks pass against the deployed development environment, not only locally.
- [ ] Every read and write is scoped to the active business (EF Core filter plus Postgres RLS), every Next.js `use cache` function serving tenant data includes the business id or canonical host in its cache key, and a record from another business answers `404`.
- [ ] Guest pages, PDFs, and emails read branding strictly from `TenantBrand` (display name, logo, semantic theme tokens, reply-to) and never hardcode platform names or hex brand colors.
- [ ] Nothing polls. Changes from another app arrive as events, live screens update over GeekAPI's existing SignalR Hub (`WebSockets | ServerSentEvents` only; Long Polling disabled), and no code refetches on a timer (see "Events, never polling").
- [ ] Every package added or touched is at its newest compatible release on the day within the locked major lines (see "Stack" — **`.NET 10 LTS` is locked**; never bump to `net11.0` or `11.x` `Microsoft.*` / EF Core / Npgsql packages).

## Conventions

- **Paths** are what a person sees. On the staff host, `web/src/proxy.ts` rewrites staff paths onto `/staff/...`.
- **Filters and views are query params**, for example `?view=week&date=2026-12-18`. No filter becomes a path segment.
- **Time.**
  - Every time a person sees or types is in the location's time zone, with no zone label. Storage stays UTC.
  - Dates read "Fri Dec 18". Times read "11:30 am".
- **Money** shows a dollar sign and two decimals. Per-guest prices end in "/ guest".
- **GeekAPI calls are named by what they do.** Routes and migrations are named when written.
- **Revision rule.** The fields in `plans/application.md` "What bumps a revision" decide whether a save button reads "Save" or "Save as revision N".
- **Tenant settings.** This is a multi-tenant application. A choice each caterer makes for its own business (reply time, allergen list, which service styles guests can order online, how parts are shown to clients) is a setting on that business or location with a stated default. It is never a fixed product value and never a question for the platform owner.
- **Platform name and white-label seam.** The platform is called Geek-Cater on staff screens. Guest screens (`/order`, `/quote`, `/p/[token]`, `/pay/[token]`), QuestPDF documents, and emails never hardcode the platform name or hex brand colors; they read from a `TenantBrand` contract (`displayName`, `logoUrl`, `--tenant-accent`, `--tenant-accent-hover`, `replyToEmail`, `footerText`) that defaults to the platform palette during development and takes per-business overrides in White label after Sprint 10.
- **Demo data** is a made-up caterer that uses Taipa's menu items, confined to a dedicated demo business tenant. Real businesses never fall back to demo data. "Acme Corp" and the other clients in the examples are made up.

## System of record

Each fact has one owner. Every other app keeps at most an event-fed read copy for search and screens, and never treats that copy as the truth.

| Owner | Owns |
|---|---|
| **Geek-Accounting** | Customers, contacts (many-to-many), primary and bill-to contact, payment terms, tax definitions, invoices, credit notes, customer advances (deposits), receipts, allocations, receivables, the general ledger |
| **Geek-POS** | Merchant onboarding, every way of taking money (checkout, payment link, phone, card present), saved payment methods, captures, refunds, disputes, provider webhooks, fee and settlement events |
| **Geek-Cater** (GeekAPI, schema `geek_catering`) | Businesses and their hosts, menus, choice groups, recipes and stations, capacity and slots, leads, proposals and versions, bookings and fulfillments (clocks, revisions, allergens, rooms, notes), papers, prep check-offs, delivery proof, and one extension row per Geek-Accounting customer: tax-exempt certificate and expiry, PO and cost-center rules, pay-later, default delivery notes |

Today `geek_catering` keeps its own accounts, contacts, terms, credit limits, tax rate, and payments. Track P2 and Sprint 4 move those to Geek-Accounting.

## Events, never polling

Nothing asks "anything new?" on a timer: not between apps, not in a background worker, not in the browser.

- **Between apps.** Every change another app needs is an event in the CloudEvents 1.0 envelope, delivered as a webhook signed per the Standard Webhooks spec (event id, timestamp, signature). Receivers verify the signature and ignore an event id they have already applied.
- **Publishing.** The sender writes the event to an outbox row in the same database transaction as the change. Postgres `LISTEN/NOTIFY` wakes the dispatcher at once. A failed delivery is rescheduled for its own backoff time (exponential), then moved to a dead-letter queue that staff can replay. No loop rereads the outbox.
- **Time-based steps.** Completed the next local day, an installment falling due, a slot hold expiring, a quote follow-up, a standing order generating: each is persisted in a durable Postgres-backed scheduler (`scheduled_jobs`, or Quartz.NET / TickerQ backed by Postgres) when it becomes known, never kept only in memory and never found by a polling sweep. A single worker sleeps until `MIN(run_at)` and wakes early on Postgres `LISTEN/NOTIFY` when an earlier job is inserted, surviving Railway redeploys.
- **Browser.** Live screens (Today, notifications, Kitchen, Drive, a quote's "Viewed") connect directly to GeekAPI's existing SignalR Hub (`@microsoft/signalr`, transports restricted to `WebSockets | ServerSentEvents` with Long Polling disabled) using a short-lived, single-use hub ticket minted by Next.js from the sealed session. The browser never holds the GeekOAuth access token, Vercel never holds open serverless streams, reconnects rejoin the caller's business/scope groups and catch up from their last seen event sequence, and nothing refetches on an interval.
- **Offline phone.** The driver's phone queues proof in its service worker and sends it on the Background Sync event, or on the browser's `online` event where Background Sync is missing. There is no retry timer.
- **Allowed.** Reading another app when a person opens a page or presses a button. Not allowed: reading another app on a schedule.

## Stack

Checked against npm, NuGet, Node.js, and .NET release metadata on 2026-12-11. Every story that adds or touches a package takes its newest compatible release **within the locked major lines** (backend is **locked to `.NET 10 LTS`**; do not upgrade to `.NET 11` STS or `11.x` packages).

| Layer | Version |
|---|---|
| Web | Next.js 16.5.1 (App Router, Cache Components, `proxy.ts`, Server Actions), React 19.3.1 with the React Compiler, Tailwind CSS 4.3.5, shadcn 4.24.1, zod 4.6.7, openid-client 6.9.1, jose 6.3.1, ESLint 10.16 |
| Language and runtime (web) | TypeScript 7.0.2 (or latest release supported by `next build` and `eslint-config-next`), Node.js 26 LTS |
| Backend (**LOCKED**) | **`.NET 10 LTS` (`net10.0`)** and C# 14, `global.json` locked to `10.0.x` (`rollForward: latestFeature`), EF Core 10 (`10.x`), Npgsql `10.x`, OpenIddict 7 (`7.x`), QuestPDF 2026 (pinned per repo), GeekAPI's existing ASP.NET Core SignalR Hub (`WebSockets | ServerSentEvents`, no Long Polling). **Do NOT upgrade to `.NET 11` / `net11.0` / `11.x`.** |
| Durable scheduling | Postgres-backed `scheduled_jobs` worker woken by `LISTEN/NOTIFY` (or Quartz.NET / TickerQ on Postgres) |
| Payments (Geek-POS) | PayPal first: Orders v2, Vault v3 payment tokens, Partner Referrals v2, JS SDK v6 through `@paypal/react-paypal-js` 10.6.1. Stripe follow-on (P3.8): Stripe.net 53.2.1, `@stripe/stripe-js` 10.5.0, `@stripe/react-stripe-js` 8.0.0, Connect embedded onboarding through `@stripe/connect-js` 3.5.1 |
| Events | CloudEvents 1.0, Standard Webhooks signing, transactional outbox with Postgres `LISTEN/NOTIFY` |
| Offline | Serwist 9.6 service worker with Background Sync |
| Email | Resend, through GeekAPI's existing sender |

---

## Track P0 — Stack hygiene and compile green

**Goal:** every app compiles cleanly on current compatible releases and stays current automatically, without deadlocking Track P1 on upstream tooling lag.

**Depends on:** nothing.

### P0.1 Web stack · M
- **Web:**
  - Finish the in-progress config rename first: `web/src/lib/env.ts` no longer has `apiUrl` and `webUrl`, while `web/src/lib/accountgo.ts` still reads them, so the tree does not compile.
  - Next.js and `eslint-config-next` 16.5.1, React and React DOM 19.3.1, Tailwind CSS and `@tailwindcss/turbopack` 4.3.5, ESLint 10.16, zod 4.6.7, shadcn 4.24.1, openid-client 6.9.1, jose 6.3.1.
  - The React Compiler is on.
  - Node.js 26 LTS on Vercel (`engines.node`) and `@types/node` 26.
  - Try TypeScript 7.0.2; if `next build` type-checking or `eslint-config-next` does not yet support it, stay on the newest compatible TypeScript release and track the upgrade in a non-blocking follow-up issue so Track P1 is not deadlocked.
- **Acceptance:**
  - [ ] Typecheck, lint, and `next build` pass on the versions above.

### P0.2 Backend stack (lock `.NET 10 LTS`) · M
- **Backend:**
  - **Hard lock to `.NET 10 LTS` (`net10.0`)** across GeekBackend (GeekAPI, GeekRepository, tests), GeekOAuth, `geek-accounting`, `orderstack-catering/api`, and the upcoming Geek-POS. **Do NOT upgrade to `.NET 11` (STS), `net11.0`, C# 15, EF Core 11, Npgsql 11, or `Microsoft.*` `11.x` packages.**
  - Commit a `global.json` in each backend repo locking `"version": "10.0.100"` with `"rollForward": "latestFeature"` so SDK resolution never rolls forward to `.NET 11`.
  - Pin package versions in one `Directory.Packages.props` per repo (eliminating skew such as mixed QuestPDF `2025.12.3` / `2026.7.3` and Npgsql `10.0.1`–`10.0.3` versions) and update only within the `.NET 10 LTS` (`10.x`) line.
- **Acceptance:**
  - [ ] Every backend repo has `global.json` locked to `10.0.x` (`latestFeature`), every `.csproj` targets `net10.0`, every test suite passes on `.NET 10 LTS`, and each package has one pinned version per repo.

### P0.3 Stay current · S
- **All repos:** Renovate (or Dependabot) opens a pull request for each new release, grouped by ecosystem, with the build and tests run on it. Configure package rules to stay on **`.NET 10 LTS`** (`allowedVersions: "<11.0.0"` for .NET / `Microsoft.*` / EF Core / Npgsql packages) so automated PRs never propose `.NET 11`.
- **Acceptance:**
  - [ ] A new patch release of Next.js or a `.NET 10` package produces a pull request without anyone asking, and `.NET 11` / `11.x` updates are ignored.

**Demo:** build and test every repo on the pinned versions; show the first update pull request.

---

## Track P1 — Tenancy, identity, live updates, and storage

**Goal:** Geek-Cater is a working multi-tenant SaaS. Every record belongs to a business, people can belong to one or more businesses and see only the active one, guests reach the right business on wildcard subdomains, screens update live over GeekAPI's existing SignalR Hub, and file uploads work per business.

**Depends on:** P0.

Today `geek_catering` has no business or tenant column. Any staff member can read every account and job, the web forms take the first location, and the public endpoints refuse to work unless there is exactly one location.

### P1.1 Businesses, provisioning, and RLS scoping · L
- **Backend:**
  - A business table (`name`, `slug`, `logo_key`, `reply_to_email`, and default `TenantBrand` metadata) and a `business_id` on every `geek_catering` table.
  - **Business provisioning:** an endpoint and onboarding flow to create a new business, its initial location, and assign the creator as `catering.admin`.
  - **Per-business uniqueness and numbering:** job numbers, quote numbers, delivery zone names, and special-menu slugs are unique per `business_id` with per-business sequences, so one business never infers another's volume.
  - A migration assigns existing rows to the dedicated demo caterer. Isolate `sample-mode.ts` / `taipa-demo.ts` strictly to that demo tenant so real businesses never fall back to demo data.
  - **Two-layer isolation:** GeekAPI filters every catering query by the active `business_id` via an EF Core global query filter (matching `geek-accounting`'s `CompanyId` filter). As the second guard, GeekAPI connects as a non-owner database role (or enables `FORCE ROW LEVEL SECURITY`) and executes `SELECT set_config('app.business_id', @id, true)` transaction-locally inside every unit of work so Postgres RLS enforces tenant isolation safely across pooled connections.
- **Web:** `/jobs/new` and `/quotes/new` stop taking the first location. The location comes from the switcher (2.1), or from the business's only location.
- **Acceptance:**
  - [ ] A person in business A gets `404` for business B's job id, and A's Today shares nothing with B's.
  - [ ] An automated backend test proves Postgres RLS rejects business B's rows even when the EF Core query filter is bypassed.

### P1.2 Multi-business membership and scopes · M
- **GeekOAuth & GeekAPI:**
  - Membership ties a person to **one or more businesses** with per-business scopes, matching `CompanyMembers` in Geek-Accounting.
  - The scopes `catering.admin`, `catering.sales`, `catering.kitchen`, and `catering.driver` replace the single `catering.manage` check. The `orderstack-catering` client may request them.
  - Every staff request carries the active business (`X-Catering-Business`), which GeekAPI verifies against the caller's membership and per-business scopes on every request. When a person belongs to several businesses, the staff frame shows a business switcher beside the location switcher.
  - A business admin invites people and picks their scopes in GeekOAuth. If GeekOAuth has no invite screen yet, this story adds it. There is no second login in catering.
- **GeekAPI:** one policy per scope. Drivers see Drive. Kitchen sees Kitchen and read-only jobs. Sales sees quotes, jobs, and accounts. Admins see everything, including Settings.
- **Web:** the nav shows only what the person's scopes allow.
- **Acceptance:**
  - [ ] A driver sees Drive, has no Settings item, and gets `403` from GeekAPI for a settings write.
  - [ ] An admin belonging to business A and business B switches businesses without re-authenticating, and gets `403` if they send a business id they do not belong to.

### P1.3 Wildcard guest hosts and `TenantBrand` · M
- **Backend:**
  - A host table maps a canonical request host to a business. Public endpoints resolve the business strictly from the verified host, and `OnlyLocationAsync` is removed.
  - A business with several locations lets the guest choose one.
  - `/p/[token]` finds the booking by token, then checks that the host belongs to the same business.
  - Public reads include `TenantBrand` (`displayName`, `logoUrl`, semantic accent defaults, `replyToEmail`, `footerText`), laying the seam for post-Sprint 10 white-labeling.
- **Web:**
  - Configure **one wildcard domain (`*.geek-cater.geekatyourspot.com`)** on Vercel so every business gets `{slug}.geek-cater.geekatyourspot.com` immediately with zero Vercel Domains API calls during development. The staff host stays one host.
  - `web/src/proxy.ts` strips any client-supplied tenant header, resolves the business strictly from the verified `Host`, and returns `404` (or redirects to the platform marketing page) if `/order`, `/quote`, or `/p/[token]` is opened on the platform/staff root host or an unknown subdomain—never guessing a business.
  - Every Next.js `use cache` function serving public or staff tenant data includes `businessId` (or canonical host) in its cache key.
- **White label later** adds custom domains as additional rows in the same host table (via the Vercel Domains API) and overrides `TenantBrand`, so nothing here is rebuilt.
- **Acceptance:**
  - [ ] Two businesses' wildcard storefronts show their own menus with zero cache bleed, an unknown subdomain returns `404`, and a proposal link opened on the other business's host is refused.

### P1.4 Direct live updates (SignalR) and durable scheduling · M
- **Backend (live updates):**
  - Reuse **GeekAPI's existing SignalR Hub** (do not add a second SSE transport). GeekAPI mints a short-lived, single-use hub ticket scoped to `(userId, businessId, scopes)`, authenticates the hub connection with it, and joins the connection to business- and scope-isolated SignalR groups (e.g., `business:{id}:today`, `business:{id}:kitchen`, `business:{id}:drive`).
  - Configure SignalR transports to `WebSockets | ServerSentEvents` only—Long Polling is disabled so nothing ever polls.
  - Inside GeekAPI, changes fan out across instances through Postgres `LISTEN/NOTIFY` (or the hub's existing backplane), and reconnects catch up any missed events since the client's last seen event sequence.
- **Backend (durable scheduling):**
  - Stand up the Postgres-backed `scheduled_jobs` worker (or Quartz.NET / TickerQ on Postgres) that persists scheduled times in Postgres, sleeps until `MIN(run_at)`, wakes early via `LISTEN/NOTIFY` on earlier inserts, and survives Railway redeploys without polling.
- **Web:** Next.js requests the short-lived hub ticket using the sealed session, and the browser connects `@microsoft/signalr` (`WebSockets | ServerSentEvents`, no Long Polling) directly to GeekAPI on Railway. The browser never sees the GeekOAuth access token, and Vercel never holds open serverless connections.
- **Acceptance:**
  - [ ] With Today open in two browsers, a job confirmed in one appears in the other without a reload, the network panel shows no polling or repeating HTTP requests, and the SignalR connection goes directly to GeekAPI rather than holding a Vercel function open.
  - [ ] A scheduled job persisted before a GeekAPI restart still fires on time after restart.

### P1.5 File storage for photos and signatures · S
- **GeekAPI:**
  - An S3-compatible bucket, built the way `S3CompatibleCallRecordStorage.cs` already stores call records.
  - One prefix per business (`{businessId}/...`), and private objects (plus signed or CDN-backed public reads for storefront menu photos and logos).
  - Short-lived signed URLs for upload and viewing, so a phone or browser uploads straight to storage.
  - Files are kept for the retention the business sets.
- **Acceptance:**
  - [ ] A photo uploaded by one business cannot be read with a URL signed for another.

**Out of scope:** custom domains, Vercel Domains API provisioning, and full white-label theming (after Sprint 10).

**Demo:**
1. Create a second business through onboarding.
2. Sign in as a user belonging to both, switch businesses, and show that nothing crosses.
3. Open both wildcard storefront hosts and verify an unknown subdomain returns 404.
4. Sign in as a driver and show the trimmed nav.
5. Confirm a job in one browser and watch it update live in the other via GeekAPI's SignalR Hub.
6. Upload a photo and confirm another business cannot read it.

---

## Sprint 1 — Local time and honest guest doors

**Goal:** Sprint 1 delivers four things:
- Every time is shown in the kitchen's local time.
- Guests stop seeing the staff form.
- The proposal link shows money.
- A job can finish.

**Depends on:** Stages 1–5 as built, Tracks P0 and P1.

### 1.1 Location time zone everywhere · M
As the catering manager, I see every time in my kitchen's local time, so an evening delivery is on the right day's boards.

- **Backend:**
  - Add a time zone to the location.
  - The kitchen, drive, day board, calendar, and Today reads take a local date and return that local day.
- **Web:**
  - Settings › Location gains a time zone field.
  - `web/src/app/staff/staff-format.ts` formats with the location's zone instead of `timeZone: "UTC"`.
  - Remove every "(UTC)" label.
  - Dates read "Fri Dec 18", times read "11:30 am", and a time on another day also shows its date.
- **Acceptance:**
  - [ ] A Miami delivery at 8:00 pm local on Dec 18 appears on Dec 18 on Kitchen, Drive, the day board, Calendar, and Today.
  - [ ] A search of `web/src` finds no "(UTC)" label, and Today does not print "UTC".

### 1.2 Derived clocks · M
As the catering manager, I type only the deliver-by time, and the other three clocks fill themselves.

- **Backend:**
  - Add a loading buffer and a default serve duration per service style to the location, and travel minutes to the delivery zone.
- **Web:** the **clock strip** component, used on the job form and `/jobs/new`:
  - It reads Kitchen ready · Driver pickup · Deliver by · Serve end.
  - Driver pickup is deliver-by minus the zone's travel minutes.
  - Kitchen ready is driver pickup minus the loading buffer.
  - Serve end is deliver-by plus the service style's duration.
  - Each clock can be overridden. An overridden clock shows a dot and "set by hand", and it stays put when deliver-by changes.
  - Settings › Clocks holds the buffer and the durations.
- **Acceptance:**
  - [ ] Changing deliver-by moves the derived clocks and leaves an overridden clock alone.

### 1.3 Delivered and Completed · M
As the catering manager, I can tell finished work from late work.

- **Backend:**
  - Add `delivered` and `completed` statuses. Neither bumps the revision.
  - Recording proof of delivery sets Delivered.
  - Delivery schedules the job's move to Completed for the start of the next local day. That one scheduled step completes the job if nothing is owed, and otherwise leaves it Delivered. The job then completes when the balance reaches zero. There is no daily sweep.
  - "Nothing owed" is the job's balance as it is kept today. From Sprint 4 it comes from Geek-Accounting's paid event.
- **Web:**
  - Add status labels and tokens for both statuses (see Reference: Job status).
  - For pickup jobs, the label for `out_for_delivery` reads "Ready for pickup". The stored value does not change.
- **Acceptance:**
  - [ ] Recording a proof moves the job to Delivered.
  - [ ] The next local day, the job is Completed if it is paid and still Delivered if it is not.

### 1.4 Guest order form of its own · L
As a guest, I order without seeing kitchen clocks or staff words.

- **Business:** the order belongs to the business that owns the request host (P1.3).
- **Web:** `/order` stops reusing `EventFields` and gets its own form. The fields, in order:
  1. Pickup or delivery.
  2. Address, checked against the zones and answered in words: "Delivers here · $25 fee · $150 minimum".
  3. Date, time, and guests.
  4. The menu with prices and a running total, with per-guest price shown.
  5. Contact.
  6. Place order.
- **Errors** are plain sentences: "That time just filled up. Pick another time; your cart is saved."
- **Acceptance:**
  - [ ] A guest places an order without seeing "Account name", a kitchen-ready, driver-pickup, or serve-end field, or "GeekAPI".

### 1.5 Short quote request · S
As a guest planning an event, I ask for a quote in under a minute.

- **Web:** `/quote` asks for:
  - name, email, phone, company
  - event date, approximate guests
  - service style, including "Not sure"
  - budget and message
- It shows no menu and no clock. After submitting, the page reads "Thanks, {first name}. We'll reply within {reply time}."
- **Settings › Location** gains "Quote reply time", each business's own promise (for example "2 business hours"). When it is empty, the page reads "Thanks, {first name}. We'll be in touch." and promises no time.
- **Acceptance:**
  - [ ] The request still creates a lead and a draft on `/quotes` and does not appear on `/jobs`.
  - [ ] Two businesses with different reply times each show their own; a business with none set promises no time.

### 1.6 Proposal link shows money and terms · M
As a client, I see what I am agreeing to pay.

- **Backend:** the proposal read returns these from the business and location settings:
  - line totals, delivery, tax, total, and per-guest price
  - the business name, logo, and terms
- **Web:**
  - Lines read "Lomo Saltado tray … 4 × $85.00 … $340.00".
  - The totals block, the business name and logo, and "Terms and cancellation policy" (expandable) are added.
  - Settings › Papers holds the terms and cancellation text. Settings › Location holds the business name and logo.
- **Acceptance:**
  - [ ] The proposal link shows dollar amounts, the total, tax, delivery, per-guest price, the business name, and the terms.

### 1.7 Demo caterer and product name · S
- **Web:**
  - The demo banner and `web/src/lib/taipa-demo.ts` describe a made-up caterer that uses Taipa's menu items. No real restaurant location or POS order appears.
  - Every screen says "Geek-Accounting".
- **Acceptance:**
  - [ ] No screen names Taipa Kendall or Taipa Coral Gables, and no screen says "Geek Accounting" without the hyphen.

**Out of scope:** the job screen layout, the storefront's three steps, and capacity slots.

**Demo:**
1. Set the location to America/New_York.
2. Create a drop-off for 8:00 pm on Dec 18, typing only deliver-by.
3. Show it on the Dec 18 kitchen and drive boards.
4. Place a guest order on a phone.
5. Open a proposal link and show the total and terms.
6. Record a proof and show Delivered.

---

## Track P2 — Geek-Accounting as the customer and money ledger

**Goal:** each business reaches its own Geek-Accounting workspace with its own credentials. Customers and contacts live there. Geek-Accounting tells catering about every change the moment it happens.

**Depends on:** P1.

Today GeekAPI reaches Geek-Accounting through one shared key (`CATERING_INTEGRATION_KEY`), as one hard-wired user, in one workspace shared by every caterer, with one session for the whole process (`HttpAccountGoBooks.cs`). Geek-Accounting sends no events at all.

### P2.1 Per-business access · M
- **GeekOAuth:** a `geek-cater` machine client with an accounting-integration scope, using client credentials.
- **Geek-Accounting:**
  - It accepts that token and checks that the client was granted the workspace named in `X-AccountGo-Org`.
  - A **user-authorized consent handshake** proves the human admin owns both the Geek-Cater business and the target Geek-Accounting workspace before recording the `(catering_business_id ↔ account_go_company_id)` grant—an admin can never bind to another tenant's workspace by guessing its slug.
  - The shared-key session route in `CateringIntegrationController.cs` is removed.
- **GeekAPI:**
  - Each call uses the business's linked workspace.
  - The process-wide session in `HttpAccountGoBooks.cs` and the module cache in `web/src/lib/accountgo.ts` are removed.
- **Settings:** "Connect Geek-Accounting" runs the consent handshake and links the business to the admin's chosen workspace.
- **Acceptance:**
  - [ ] Two businesses linked to two workspaces each see only their own customers, a request for an ungranted workspace gets `403`, and no request carries an integration key.

### P2.2 Events from Geek-Accounting · L
- **Geek-Accounting** publishes events per "Events, never polling":
  - `customer.changed`, `contact.changed`
  - `invoice.issued`, `invoice.voided`, `invoice.balance_changed`, `invoice.paid`
  - `receipt.recorded`, `allocation.created`
  - `tax.changed`
- **Subscriptions** are per workspace. Connecting a business (P2.1) registers GeekAPI's endpoint.
- **GeekAPI** receives the events, verifies them, skips duplicates, updates its read copy, and pushes the change to open screens (P1.4).
- **Acceptance:**
  - [ ] A payment recorded in Geek-Accounting changes the job's balance on an open catering screen without a reload.
  - [ ] Replaying the same event changes nothing.
  - [ ] Events sent while GeekAPI was down arrive in order when it returns.

### P2.3 Customers and contacts come from Geek-Accounting · M
- **Backend:**
  - A catering account becomes an extension row keyed by the Geek-Accounting customer id. It keeps only the tax-exempt certificate and expiry, PO and cost-center rules, pay-later, and default delivery notes.
  - Name, terms, credit limit, and contacts come from the event-fed copy. Edits go to Geek-Accounting through `SaveClient`, `ClientContact`, `SetClientPrimaryContact`, and `SetClientBillToContact`.
  - Unqualified `/quote` inquiries stay as leads in `geek_catering` and do not create a `Customer` in Geek-Accounting until a proposal is sent/accepted or an order is confirmed, keeping cold leads out of the accounting ledger.
  - A one-time migration creates each existing catering account as a customer in its business's workspace, links them, and drops catering's contacts, account-contacts, billing email, terms, and credit limit.
- **Acceptance:**
  - [ ] A contact's phone edited in Geek-Accounting shows in catering without a reload, and an edit made in catering lands in Geek-Accounting.
  - [ ] Submitting `/quote` creates a lead without creating a Customer in Geek-Accounting.
  - [ ] No catering table stores a contact.

### P2.4 Deposits as customer advances · M
- **Geek-Accounting:**
  - `SaveReceipt` and `SaveAllocation` accept public ids from an integration caller. Today they take untyped integer ids.
  - A receipt can be credited to the customer's advances account, and allocated to the invoice once the invoice is issued.
- **Acceptance:**
  - [ ] A deposit recorded through the integration shows as a customer advance, and it is allocated when the invoice is issued.

### P2.5 Gratuity payable · S
- **Geek-Accounting:** a gratuity line posts to a liability account that the business sets (paid to staff), never to revenue. It is untaxed unless the line says otherwise. Today Geek-Accounting has no tips or gratuity concept.
- **Acceptance:**
  - [ ] A $100 gratuity on a paid invoice raises the liability by $100 and leaves revenue unchanged.

### P2.6 A rate change is a new tax · S
- **Geek-Accounting:** tax rates are not dated today. Changing a rate creates a new tax from a chosen date and retires the old one for new lines, so lines already saved keep their tax. Each change sends `tax.changed`.
- **Acceptance:**
  - [ ] After a rate change, existing invoice lines keep the old tax and new lines take the new one.

**Out of scope:** payments taken by card (Track P3).

**Demo:**
1. Connect two businesses to two workspaces.
2. Edit a contact in Geek-Accounting and watch catering update.
3. Record a deposit through the integration and show it as a customer advance.
4. Kill GeekAPI, record a payment in Geek-Accounting, restart, and show the event arriving.

---

## Sprint 2 — A fast phone order

**Goal:** a returning client's order is taken with one search, using a real menu editor, and with warnings that inform without blocking.

**Depends on:** Sprint 1, Track P2.

### 2.1 Staff frame: Search, New, Notifications, Location · M

```
┌──────────────┬──────────────────────────────────────────────────────────────────┐
│ OrderStack   │ [/ Search accounts, jobs, quotes…        ] [+ New ▾] [🔔 4] [Loc▾]│
│ Catering     ├──────────────────────────────────────────────────────────────────┤
│ Today        │ Page title                                   [page actions]      │
│ Calendar     │                                                                  │
│ BOOK         │ Page content                                                     │
│  Jobs        │                                                                  │
│  Quotes      │                                                                  │
│  Accounts    │                                                                  │
│ SERVICE      │                                                                  │
│  Kitchen     │                                                                  │
│  Drive       │                                                                  │
│ HOUSE        │                                                                  │
│  Menu        │                                                                  │
│  Settings    │                                                                  │
└──────────────┴──────────────────────────────────────────────────────────────────┘
```

- **Search.**
  - `/` focuses the box from anywhere except a text field.
  - It matches name, phone, email, or job number, starting at two characters.
  - Results are grouped Accounts, Contacts, Jobs, Quotes, up to five each, and each has a second line. A job shows date, guests, and status. A contact shows the account and phone.
  - `Enter` opens the first result. "See all" opens `/jobs?q=` or `/quotes?q=`.
- **New.** Phone order (`/jobs/new`), Quote (`/quotes/new`), Account (`/accounts?new=1`).
- **Notifications.**
  - A count and a list, newest first and per person. Opening a row marks it read. New rows arrive over the live stream (P1.4).
  - The first types are "Payment recorded" and "Storefront order placed". Later sprints add their own types.
- **Location switcher.** Shown only when the business has more than one location. It sets the location and the display time zone.
- **Shell.** The frame is the static shell. The badge and results stream.
- **Backend:** search across the business's accounts and contacts (the event-fed copy from P2.3), jobs, and quotes; a notification store per person, with a read mark.
- **Acceptance:**
  - [ ] Typing a client's phone number finds the account, the contact, and their jobs.
  - [ ] A payment recorded by one person shows as unread for another, without a reload.

### 2.2 Contacts on accounts · M
- **Backend:** none in catering. Contacts are Geek-Accounting's (P2.3), where a contact can belong to several customers.
- **Web:**
  - `/accounts/[id]` gains a Contacts tab (name, role, phone, email) with Add, Edit, and "Make primary".
  - Each edit is written to Geek-Accounting and shows here when its event returns.
- **Acceptance:**
  - [ ] One contact linked to two accounts appears on both.
  - [ ] Editing a contact here changes it in Geek-Accounting.

### 2.3 Menu item fields · M
- **Backend:** add these fields to the catering item:
  - category, description, photo (uploaded via signed URLs from P1.5)
  - allergens, from the business's allergen list: the nine US major allergens by default, or the 14 UK and EU allergens. Settings › Lists starts in this story with that one choice; Sprint 7 adds lost reasons and lead sources
  - dietary tags (vegetarian, vegan, gluten-free, halal, kosher)
  - tax category
  - "on storefront" and "active"
- **Web: list.**
  - `/menu` is grouped by category, with search and filters for "On storefront" and "Inactive".
  - Columns: photo, name, pricing ("Per person · serves 10" or "Fixed"), price, lead time, min/max, allergen icons, storefront on or off.
- **Web: editor.** A side panel on desktop and full screen on a phone. Sections: Basics, Pricing, Ordering, Dietary, Tax category, Kitchen (link to the recipe).
  - Save sends `If-Match` as today.
- **Acceptance:**
  - [ ] A stale save shows the conflict banner and keeps the person's edits beside the current values.

### 2.4 Line editor · L
Build it once, for `/jobs/new` now and for the job and quote in Sprint 3. The service charge line in the footer arrives in Sprint 4.

```
┌ Menu ───────────────────────────────────────────── Guests 40 · per guest $20.68 ┐
│ [ Search items…           ] [All categories ▾]                     [+ Section]  │
├─────────────────────────────────────────────────────────────────────────────────┤
│ Lunch drop · 11:30                                                              │
│ ⋮⋮  Lomo Saltado tray     per person · serves 10   4*   $85.00   $340.00   ✎    │
│ ⋮⋮  Causa — Chicken       per person · serves 12   4*   $60.00   $240.00   ✎    │
│ ⋮⋮  Alfajores (dozen)     fixed                    3    $18.00    $54.00   ✎    │
│     └ Kitchen: nut-free batch for 2 guests                                      │
│ ⋮⋮  Chicha morada (gal)   fixed · optional         2    $22.00   not in total ✎ │
├─────────────────────────────────────────────────────────────────────────────────┤
│ Subtotal $634.00 · Service charge 18% $114.12 · Delivery $25.00 · Tax $54.12    │
│ Total $827.24                                                                   │
└─────────────────────────────────────────────────────────────────────────────────┘
```

- **Search.**
  - Filters by name and category. `Enter` adds the top match.
  - Quantity defaults to the guest count for per-person items: `ceil(guestCount / servings)`, marked `*`.
  - Typing a quantity breaks the guest-count link and shows the line as fixed.
- **Line panel (✎).**
  - Quantity and unit price. Changing the price is a reprice, which bumps the revision.
  - A client note and a kitchen note.
  - Status: Included, Optional, or Internal.
- **Layout.** Sections are optional and use drag handles (`⋮⋮`).
- **Totals.** The footer shows subtotal, delivery, tax, total, and per guest.
- **Keyboard.** The editor works with Tab, Enter, and Delete alone.
- **Backend:** lines gain a client note, a kitchen note, and a status. Optional and Internal lines are left out of the total.
- **Acceptance:**
  - [ ] Changing guests from 40 to 55 recomputes starred lines and leaves fixed lines alone.
  - [ ] An Optional line shows "not in total".

### 2.5 Notes by destination and allergens · S
- **Backend:** the fulfillment's notes split into client, kitchen, driver and setup, and internal. Per-guest dietary needs are stored as a list.
- **Web:** four labeled note fields, each saying where it prints (see Reference: Note destinations), plus "Allergens and dietary needs" with "+ Add".
- **Acceptance:**
  - [ ] An internal note never appears on any PDF.

### 2.6 New phone order · L

```
┌ New phone order ──────────────────────────────────────────────────────────────┐
│ 1 Customer   [Search name, phone, email…                          ]           │
│              Acme Corp · Dana Ruiz · 305-555-0100 · 12 jobs, last Dec 4        │
│              [Reorder Dec 4 order]  [Start empty]   or [+ New account]         │
├───────────────────────────────────────────────────────────────────────────────┤
│ 2 When and where                                                              │
│   (Drop-off) Pickup  Buffet  Plated  On-site  Party room                      │
│   Date [Fri Dec 18]  Deliver by [11:30 am]  Guests [40]                        │
│   Address [1200 Brickell Ave        ]  ✓ Brickell zone · fee $25 · min $150    │
│   Capacity Fri Dec 18: guests 180 / 250 · jobs 9 / 12                         │
│   ⚠ Inside the 24-hour lead time for Lomo Saltado tray   [Continue anyway ▾]  │
│   Clocks ▸ Kitchen ready 10:15 · Driver pickup 10:30 · Serve end 1:00 pm      │
├───────────────────────────────────────────────────────────────────────────────┤
│ 3 Menu         (line editor)                                                  │
├───────────────────────────────────────────────────────────────────────────────┤
│ 4 Notes        Client · Kitchen · Driver and setup · Internal                 │
│   Allergens and dietary needs  [+ Add] 2 guests nut-free                      │
├───────────────────────────────────────────────────────────────────────────────┤
│ Total $827.24 · $20.68 / guest                                  [Save job]    │
└───────────────────────────────────────────────────────────────────────────────┘
```

- **Customer.** Search is the first focus.
  - Picking an account fills the contact and offers "Reorder" for its last order (lines and service style copied, date left empty).
  - "+ New account" is an inline form that creates the customer and its contact in Geek-Accounting, plus the catering extension row. There is no free-text account path, so returning clients are not duplicated.
  - A walk-in with only a contact is allowed.
- **When and where.** A service style segmented control. Staff type only deliver-by, and the clock strip is folded open on request. The address is checked against the zones as staff type, and the capacity meter shows the chosen date.
- **Warnings never block staff.** They cover lead time, over the daily guest cap, outside the delivery zone, and under the zone minimum. "Continue anyway" asks for a short reason, which is stored with revision 1. Blocked-day and slot warnings join in Sprint 5.
- **Footer.** Total, per guest, and "Save job", which creates the job at revision 1. The deposit line joins in Sprint 4.
- **Backend:** the account's last order; capacity for a date; zone check for an address; override reasons stored with the revision.
- **Acceptance:**
  - [ ] A returning client's order takes one search and Reorder, with no retyped name.
  - [ ] An order inside the lead time saves only after a reason is given, and the reason is kept.

### 2.7 Jobs list search · S
- **Web:** `/jobs` gains `?q=` search and a sort chooser (deliver-by, created, total). Columns, in order:
  - checkbox
  - deliver-by
  - client
  - service style
  - guests
  - status
  - revision
  - total
  - balance (red when past due)
  - channel
- On a phone each row becomes a card.
- **Acceptance:**
  - [ ] `?q=acme&status=confirmed` returns Acme's confirmed jobs.

### 2.8 Capacity on Today · S
- **Web:** Today gains a capacity strip for today and tomorrow, built from the **capacity meter** (see Reference: Shared components).
- **Acceptance:**
  - [ ] A day at 250 of 250 guests reads "Over the daily cap" in words as well as color.

**Out of scope:** the job screen layout, parts, history, charges, and choice groups.

**Demo:**
1. Search Acme by phone number.
2. Reorder its last order for Friday.
3. Change guests to 55 and watch the starred lines rise.
4. Override the lead-time warning with a reason.
5. Save, then find the job with `/` search.

---

## Sprint 3 — The job screen and its history

**Goal:** the job reads top to bottom, saves one tab at a time, and shows what changed in every revision and who changed it.

**Depends on:** Sprint 2 (line editor, notes, search).

### 3.1 Revision author and field changes · L (backend first)
- **Backend:**
  - `geek_catering.fulfillment_revisions` gains the author and a list of changed fields with old and new values. Override reasons from Sprint 2 move into this list.
  - GeekAPI returns a job's history.
- **Acceptance:**
  - [ ] Saving guests 40 → 55 stores "Guest count 40 → 55" with the signed-in person and the time.

### 3.2 Job header and status stepper · M
```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Acme Corp · Dana Ruiz             Fri Dec 18 · Drop-off · 40 guests · Phone  │
│ ● Draft ─ ● Confirmed ─ ○ In production ─ ○ Out ─ ○ Delivered ─ ○ Completed  │
│ Revision 4 · Deposit paid · Balance $620.43 due Dec 15  [Start production ▸] │
│                                        [Papers ▾]  [Send ▾]  [More ▾]        │
├──────────────────────────────────────────────────────────────────────────────┤
│ Kitchen ready 10:15 · Driver pickup 10:30 · Deliver by 11:30 · Serve end 1:00│
│ Local time. Set from deliver-by, zone travel, and loading; edit to override. │
├──────────────────────────────────────────────┬───────────────────────────────┤
│ [Overview] [Menu] [Money] [Papers] [History] │ Account                       │
│                                              │ Acme Corp · Net 15            │
│ Overview                                     │ Tax exempt until 2027-03-01   │
│  Venue / address · zone · on-site contact    │ 12 jobs, last on Dec 4        │
│  Allergens and dietary needs, by guest       │ [Reorder]                     │
│  Notes                                       │ Contacts                      │
│   Client (proposal, invoice)                 │ Dana Ruiz · 305-555-0100      │
│   Kitchen (kitchen sheet, labels)            │ Tasks                         │
│   Driver and setup (driver sheet)            │ Confirm guest count · Dec 16  │
│   Internal (never printed)                   │                               │
└──────────────────────────────────────────────┴───────────────────────────────┘
```

- **Header, top to bottom:**
  1. Account · contact.
  2. Date · service style · guests · channel.
  3. The **status stepper** (Draft → Confirmed → In production → Out → Delivered → Completed) with one next-step button.
  4. "Revision N · deposit state · balance and due date".
  5. Three menus:
     - Papers ▾: kitchen sheet, driver sheet, labels, invoice, proposal.
     - Send ▾: the booking's invoice in Geek-Accounting, following the invoice lifecycle in 4.7.
     - More ▾: Duplicate to a new date, and Cancel, which asks for a reason.
- **Clock strip** under the header.
- **Backend:** cancel with a reason; status moves gain Delivered and Completed.
- **Acceptance:**
  - [ ] There is no status drop-down anywhere on the job.
  - [ ] Cancel cannot be saved without a reason.

### 3.3 Tabs and the revision save bar · L
- **Tabs.**
  - **Overview:** venue or address with its zone, on-site contact, the allergen band (red when set), and the four notes.
  - **Menu:** the line editor.
  - **Money:** today's content, rebuilt in Sprint 4.
  - **Papers:** the papers list.
  - **History:** the history list.
- **Revision save bar.** It sits at the bottom of each edited tab.
  - It lists the pending changes and reads "Save" or "Save as revision N", per the revision rule.
  - "Discard" restores the saved values.
- **Conflict banner on `409`.** "Saved by Dana at 10:42 am as revision 5," with their changes listed. "Reload" brings in the current record and keeps the person's unsaved edits beside it.
- **Acceptance:**
  - [ ] Guests 40 → 55 shows "Save as revision 5" with that change listed first.
  - [ ] A contact phone fix shows plain "Save".
  - [ ] A stale save shows the banner.

### 3.4 Right rail · S
- **Contents:**
  - The **account card**: name, terms, tax-exempt and expiry (red if expired), job count and last order, Reorder.
  - Contacts with tap-to-call.
  - The Geek-Accounting state from the event-fed copy, for example "Invoice INV-1042 · draft · revision 4" or "Issued Dec 12 · $620.43 due".
- **Phone:** the rail moves below the tabs.
- **Acceptance:**
  - [ ] An expired certificate shows red and is labeled "expired", not just colored.

### 3.5 Booking parts · L
As the catering manager, I keep a 7:30 breakfast drop and an 11:30 lunch drop for one client in one booking.

- **Backend:**
  - A booking holds more than one fulfillment. Each part keeps its own clocks, lines, and revision.
  - "Add a part" creates the next fulfillment on the booking.
- **Web:**
  - A parts strip ("Breakfast 7:30 · Lunch 11:30 · + Add part") is shown only when there are two or more parts.
  - The selected part fills the tabs. Money and Papers offer "Whole booking".
  - The proposal and invoice always show the booking total. Staff choose on each booking whether the client also sees a subtotal per part (on by default).
- **Money and status rules for parts:**
  - One invoice and one payment schedule cover the booking (4.3, 4.7).
  - Each part is Delivered on its own proof. A part completes when the booking owes nothing.
  - Cancelling one part takes its lines off the booking's invoice through the invoice lifecycle, and recalculates the unpaid installments.
  - Reports count each part on its own deliver-by date.
- **Acceptance:**
  - [ ] Editing lunch bumps only lunch's revision. Breakfast's kitchen sheet is unchanged.
  - [ ] Cancelling lunch after the deposit leaves the deposit untouched and lowers the balance installment.

### 3.6 Quote draft uses the line editor · S
- **Web:** `/quotes/[id]` edits its draft version with the shared line editor. Its save bar reads "Save as version N".
- **Acceptance:**
  - [ ] A quote line marked Optional is left out of the quote total.

### 3.7 Today action queue · M
- **Web:** "Needs a decision" becomes **Needs action**. Each row is an **action row**: one sentence, the record, the due time, and one button, sorted by due time.
- **Rows this sprint:**
  - Draft job waiting to be confirmed → Confirm.
  - Past deliver-by and not delivered → Open job.
  - Delivered with a balance → Open billing.
- An empty queue reads "Nothing needs you right now."
- **Backend:** one read that returns the action queue for a location and person. Later sprints add row types to it. Rows are added and removed over the live stream (P1.4).
- **Acceptance:**
  - [ ] Confirming from the row removes it without a page reload, on this screen and on another person's open Today.

### 3.8 Job on a phone · S
- **Web:**
  - The header compresses to the client line, the status label, the next-step button, and the balance.
  - The tabs become a scrolling row of chips.
  - Completed and Cancelled jobs show "Duplicate to a new date" instead of edit controls.
- **Acceptance:**
  - [ ] Every action on the job works at 375 px wide.

**Out of scope:** charges and schedules (Sprint 4); changed-since-printed (Sprint 9).

**Demo:**
1. Open Acme's job.
2. Change guests and read the save bar before saving.
3. Open History to see the change with author and time.
4. Add a breakfast part.
5. Make a second browser save first and show the conflict banner.
6. Confirm a draft from Today.

---

## Sprint 4 — Charges, tax, and the payment schedule

**Goal:** the job's money is computed by rules the business sets and kept in Geek-Accounting, and a paid deposit never moves.

**Depends on:** Sprint 3 (Money tab frame, parts), Track P2.

### 4.1 Charges on the job and the proposal version · L
- **Backend:** these charges are stored on the fulfillment and on the proposal version:
  - **Service charge:** percent, label, taxable or not.
  - **Gratuity:** percent, separately stated, taxable or not, marked as paid to staff. On the invoice it posts to the gratuity liability (P2.5), never to revenue.
  - **Discount:** percent or amount, taken before tax.
  - **Fees:** setup, staff, rentals; any number.
- **Acceptance:**
  - [ ] A gratuity marked separately stated and paid to staff is untaxed, while a service charge is taxed.

### 4.2 Tax from Geek-Accounting · M
- **Backend:**
  - Each catering tax category maps to a Geek-Accounting tax for the business. Catering keeps no rates of its own, and the location's `tax_rate_ppm` and the global `GEEK_ACCOUNTING_TAX_ID` are retired.
  - A saved line keeps the tax id it was saved with. A rate change is a new tax in Geek-Accounting (P2.6), so old jobs keep their tax.
  - Tax definitions arrive by `tax.changed` event. Catering shows tax with the same per-line rounding that Geek-Accounting uses (`SalesService.TaxOf`). The delivery fee and the gratuity take the tax their category maps to, or none.
- **Acceptance:**
  - [ ] A rate change on Jan 1 leaves a December job's tax unchanged.
  - [ ] For the same job, the Geek-Accounting invoice's tax equals catering's tax to the cent.

### 4.3 Deposit rules and the payment schedule · L
- **Backend:**
  - Deposit rules are set per location by channel and service style, for example 25% at confirmation and the balance 3 days before deliver-by.
  - The schedule lives on the booking. It is catering's promise of what is due when. Unpaid installments recalculate when the total or the date changes, and each installment's due moment is scheduled for that installment.
  - The money itself is Geek-Accounting's. A deposit paid before the invoice is issued is a receipt credited to the customer's advances account (P2.4), and it is allocated to the invoice when the invoice is issued. From Track P3 onward, `payment.captured` from Geek-POS immediately marks an online installment **Paid (settling)** and confirms the booking, and `receipt.recorded` from Geek-Accounting attaches the receipt id and marks it **Settled in books** (and is the sole trigger for manual, check, or ACH receipts recorded directly in Geek-Accounting).
  - Until Geek-POS (P3) takes payments, staff use "Record payment", which writes the receipt to Geek-Accounting. Catering keeps no payment ledger of its own. A migration moves today's catering deposits into Geek-Accounting as receipts.
  - A paid installment never changes. A higher total adds an installment.
- **Acceptance:**
  - [ ] A guest-count change after a paid deposit leaves the deposit untouched and changes the balance installment.
  - [ ] A deposit recorded here shows in Geek-Accounting as a customer advance, then as allocated once the invoice is issued.

### 4.4 Money tab · M
- **Web, top to bottom:**
  1. Lines grouped by tax category.
  2. Charges.
  3. Tax.
  4. Total and per guest.
  5. The schedule table: installment, due, amount, state, action.
  6. Payments, from Geek-Accounting's receipts. A payment recorded in error is reversed in Geek-Accounting, and from Track P3 a card payment is refunded through Geek-POS. Nothing is voided or deleted in catering.
- **Installment states:** see Reference: Payment installment.
- **Acceptance:**
  - [ ] A reversed or refunded payment shows struck through and does not reduce the balance.

### 4.5 Margin line · S
- **Web:**
  - A staff-only block under a divider shows cost (from the line cost snapshots), margin, and margin percent.
  - It never prints on a client paper.
- **Acceptance:**
  - [ ] The proposal PDF has no cost or margin.

### 4.6 Settings: Charges, Deposits, Tax, and the first sign-in checklist · M
- **Web:** Settings gains three groups: Charges, Deposits, and Tax.
- **First sign-in checklist.** When a business has no time zone on a location, Settings opens on a checklist instead. The steps, in order:
  1. Location and time zone
  2. Connect Geek-Accounting (P2.1)
  3. Tax: map each tax category to a Geek-Accounting tax
  4. Charges
  5. Delivery zones
  6. Terms
  7. Menu
- Track P3 adds "Connect payments" after step 2.
- Each step shows done or not and links to its page. Today shows "Finish setup (N of 7)" until the checklist is complete.
- **Acceptance:**
  - [ ] A new business lands on the checklist, and the Today banner disappears when every step is done.

### 4.7 Invoice lifecycle · L
- **Backend:** one invoice per booking in Geek-Accounting, carrying lines, service charge, gratuity, discount, fees, and their tax. Today catering sends a new full draft for each revision and never looks at whether an earlier one was issued. That is replaced:
  - **While the invoice is Draft,** a new revision replaces its lines.
  - **Once issued, with nothing allocated,** a new revision voids it and issues the replacement. This is Geek-Accounting's own rule: "Issued invoices can't be edited. Void it and issue a new one."
  - **Once anything is allocated,** an increase goes on a delta invoice and a decrease on a credit note (`api/sales/credits`).
  - Catering records which Geek-Accounting documents belong to which revision. Their state comes from events.
- **Acceptance:**
  - [ ] Revising after the invoice is issued never leaves two open invoices for the same work.
  - [ ] The booking's open invoices, less its credit notes, equal the job's total.

### 4.8 Today: past-due installments · S
- **Web:** a past-due deposit or balance appears on Today as "Balance past due · Bayview Law · $620.43 since Dec 15 [Open billing]". The row appears at the installment's scheduled due moment.
- **Acceptance:**
  - [ ] A payment recorded anywhere, in catering or in Geek-Accounting, removes the row without a reload.

**Out of scope:** card payments (Track P3); the client choosing gratuity (Sprint 6, after Track P3).

**Demo:**
1. Set a 25%/balance rule.
2. Confirm a job and show the schedule.
3. Record the deposit and show it as a customer advance in Geek-Accounting.
4. Add 15 guests: the deposit holds and the balance grows.
5. Issue the invoice, revise the job, and show the void and reissue.
6. Record the balance in Geek-Accounting and watch the job complete.

---

## Track P3 — Geek-POS, a standalone PayPal-first payments service

**Goal:** a standalone, reusable, multi-tenant PayPal-first payments service that any Geek application calls. Geek-Cater is the first caller, and Geek Receptionist can migrate onto it next. The charge interface is provider-neutral from day one; PayPal ships first so Sprints 5–6 unblock without waiting for a second full processor, and Stripe follows as a non-blocking story (P3.8).

**Depends on:** P0, P1 (businesses and GeekOAuth), P2 (settlement posts to Geek-Accounting).

No Geek-POS code exists today. GeekBackend has PayPal code for Geek's own subscription billing (`GeekAPI/Services/Voice/Billing/`: Orders v2, Vault v3, one platform account). It has no webhook handler, no refunds, and no merchant onboarding. There is no Stripe server code.

### P3.1 The service and its callers · L
- **Geek-POS** has its own repository, database, and deployment, on the stack above.
- **Callers** are Geek applications (`orderstack-catering`, `geek-receptionist`, and later apps). Each authenticates with GeekOAuth client credentials and a `pos.charge` scope, and may act only for the merchant accounts explicitly granted to it via a user-authorized binding handshake.
- **Merchants** are businesses. One business can be a merchant for several Geek applications.
- **White-label-ready buyer UI:** Geek-POS returns checkout session tokens and client secrets rendered inside the **caller's own host** (`/order`, `/p/[token]`, `/pay/[token]`), rather than redirecting buyers to a `geek-pos.*` hostname, and accepts the merchant's `displayName` for PayPal statement descriptors.
- **API:** create a checkout session, create a payment-link session, capture, refund (full or partial), save a payment method, and charge a saved method. Every write carries an idempotency key.
- **Acceptance:**
  - [ ] A caller that was not granted a merchant gets `403`.
  - [ ] Sending the same charge twice with one idempotency key charges once.

### P3.2 PayPal connector on a provider-neutral interface · L
- **Connector:** implement the provider-neutral charge interface with **PayPal** first: Orders v2, Vault v3 payment tokens, and Advanced Credit & Debit Card Fields via JS SDK v6 (`@paypal/react-paypal-js`). Starts from GeekBackend's `PayPalRest.cs` and `PayPalCycleBilling.cs`.
- **Settings › Payments** (a tenant setting): a business connects its PayPal merchant account (and, once P3.8 ships, may also connect Stripe and choose its default).
- **Acceptance:**
  - [ ] A catering checkout takes a PayPal or card payment for business A into business A's PayPal merchant account, and for business B into business B's merchant account.

### P3.3 Merchant onboarding (PayPal) · M
- **Geek-POS:** PayPal Partner Referrals v2 onboarding. Onboarding status arrives by PayPal webhook.
- **Geek-Cater:** the setup checklist (4.6) gains "Connect payments", which opens onboarding without leaving Settings.
- **Acceptance:**
  - [ ] Charges for a business are refused until its onboarding completes, and the checklist step turns done by event.

### P3.4 Provider webhooks in, events out · M
- **In:** PayPal webhooks are verified by their signatures and skipped when already seen.
- **Out:** events per "Events, never polling":
  - `payment.captured`, `payment.failed`, `payment.refunded`
  - `dispute.opened`, `dispute.closed`
  - `merchant.onboarded`
- **Acceptance:**
  - [ ] A dispute opened at PayPal becomes a Today row in catering without a reload.

### P3.5 Settlement into Geek-Accounting · M
- **Geek-POS** posts each capture to the business's Geek-Accounting workspace:
  - a receipt for the gross amount, credited to customer advances when no invoice is issued yet, and to the invoice once it is
  - the processor fee as an expense
  - one clearing account per provider, for bank reconciliation
- A refund posts the reverse.
- **Geek-Cater** never records card money. `payment.captured` immediately marks an online installment **Paid (settling)** and confirms the booking; `receipt.recorded` from Geek-Accounting attaches the receipt id and marks it **Settled in books**.
- **Acceptance:**
  - [ ] An $827.24 PayPal payment shows in Geek-Accounting as $827.24 received, the fee as an expense, and the net in the PayPal clearing account. The catering job moves immediately to Paid (settling) and then Settled in books without a reload.

### P3.6 Refunds and disputes in catering · S
- **Web:**
  - The Money tab gains Refund (full or part, with a reason), which calls Geek-POS. A captured payment is refunded, never voided.
  - An open dispute shows a flag on the job and an action row on Today.
- **Acceptance:**
  - [ ] A partial refund after a guest-count drop shows struck through, and the balance moves.

### P3.7 Payments taken by phone · M
- **Web:** on `/jobs/new` and the Money tab, staff enter a card in PayPal's hosted card fields (or the Stripe Payment Element once P3.8 ships). Card numbers never touch Geek-Cater or Geek-POS servers.
- **Acceptance:**
  - [ ] A deposit taken by phone shows as a customer advance in Geek-Accounting.

### P3.8 Stripe connector (follow-on, non-blocking) · L
- **Geek-POS:** adds Stripe (Payment Intents, Payment Element through `@stripe/react-stripe-js`, Connect embedded onboarding through `@stripe/connect-js`, Stripe webhook verification, and Stripe clearing account settlement) on the same provider-neutral interface. Does **not** block Sprint 5 or Sprint 6.
- **Acceptance:**
  - [ ] The same catering checkout takes a PayPal payment for one business and a Stripe payment for another.

**Out of scope:** card-present readers (after Sprint 10).

**Demo:**
1. Onboard two businesses with PayPal Partner Referrals.
2. Take a phone deposit for each into its own merchant account.
3. Show both in their respective Geek-Accounting workspaces with fees and PayPal clearing accounts.
4. Refund part of one.
5. Open a test dispute and show it on Today.

---

## Track P4 — Transactional email

**Goal:** transactional email works for every business from the platform sending domain, with branding from `TenantBrand` and reply-to set to the business. Per-business custom sending domains wait for White label after Sprint 10.

**Depends on:** P1.

### P4.1 Transactional email · M
- **GeekAPI:** its existing Resend sender (`ResendEmailSender.cs`, wired today only for Voice) also serves catering.
  - Templates: order confirmation, order declined, proposal sent, receipt, passwordless sign-in code. Every template reads business name, logo, accent tokens, and footer from `TenantBrand` (no hardcoded platform name in guest templates).
  - Mail sends from the platform sending domain `mail.geek-cater.geekatyourspot.com` (`CATERING_EMAIL_DOMAIN`), using `From: "{Business Name} <noreply@{platform-domain}>"` and `Reply-To: {business reply-to address}`.
  - Bounces and complaints arrive by Resend webhook.
- **Acceptance:**
  - [ ] Two businesses' confirmation emails each show their own business name, logo, and reply-to address from `TenantBrand`, sent cleanly through the platform domain.

**Out of scope:** per-business custom sending domain verification (Resend domain API / SPF / DKIM / DMARC in Settings — deferred to White label after Sprint 10).

**Demo:** send a confirmation email and a proposal email for two different businesses and confirm each carries its own `TenantBrand` identity and reply-to address.

---

## Sprint 5 — Storefront and capacity

**Goal:** guests order in three steps, can see why a time is closed, pay with the business's provider, and cannot overbook the kitchen.

**Depends on:** Sprint 4 (deposit rules for checkout), Sprint 2 (menu fields), Tracks P3 and P4.

### 5.1 Ordering settings · M
- **Backend and Settings › Ordering:**
  - Slot length and capacity per slot, as an order count or dollars.
  - Cut-off rules, for example "orders for Monday close Friday 2:00 pm".
  - An auto-accept limit and blocked days with a reason.
  - Which service styles a guest can choose online. Pickup and drop-off are on by default. Buffet, plated, on-site, and party room stay off until the business turns them on, and a guest who wants one is sent to `/quote`.
- **Acceptance:**
  - [ ] A blocked day refuses storefront orders.
  - [ ] A service style the business has not turned on is not offered on `/order`, and the guest is pointed to `/quote`.

### 5.2 Open slots with reasons · M
- **Backend:** a public read returns each slot as open or closed. A closed slot carries one of these reasons:
  - "Full"
  - "Needs 24 hours' notice"
  - "Closed: holiday"
  - "Outside delivery hours"
- **Acceptance:**
  - [ ] A slot inside the lead time is returned closed, with that reason.

### 5.3 Choice groups and modifiers · L
- **Backend:** packages and items gain choice groups, each with a name, a minimum, a maximum, and options that each carry a price change.
- **Web:**
  - The menu editor gains a Choices section.
  - The line editor shows picks under the line, for example "Sides: Arroz chaufa, Yuca frita".
- **Acceptance:**
  - [ ] A "Choose 2" group cannot be saved with one pick on the storefront. Staff see "1 of 2 picked".

### 5.4 Storefront step 1, When and where · M
The three steps on a phone:

```
 1 When and where            2 Menu                          3 Checkout
 ┌───────────────────────┐   ┌───────────────────────────┐   ┌──────────────────────┐
 │ ( Delivery ) Pickup   │   │ Delivery · Fri Dec 18 ·   │   │ Contact              │
 │ Address [__________]  │   │ 11:30 · 40 guests  [edit] │   │ Company · PO · cost  │
 │  ✓ Brickell zone,     │   │ Min $150 · fee $25 ·      │   │   center             │
 │    $25, min $150      │   │ order 24 h ahead          │   │ Dietary needs        │
 │ Date [Fri Dec 18 ▾]   │   │ [Trays][Boxed][Sides]...  │   │ Notes for the driver │
 │ Time  10:30  11:00    │   │ ┌───────┐ ┌───────┐       │   │ Pay: card / invoice  │
 │      [11:30] 12:00    │   │ │ photo │ │ photo │       │   │   (house accounts)   │
 │       12:30 full ⓘ    │   │ │Lomo   │ │Causa  │       │   │ Total $827.24        │
 │ Guests [ 40 ]         │   │ │serves │ │serves │       │   │ [Place order]        │
 │ [See the menu]        │   │ │10 $85 │ │12 $60 │       │   └──────────────────────┘
 │ or browse first ▸     │   │ └───────┘ └───────┘       │
 └───────────────────────┘   │ Cart: 8 trays · $20.68/gst│
                             │ Serves 40 of 40 ✓  [Next] │
                             └───────────────────────────┘
```

- **Fields:** pickup or delivery, address (answered in words), date, time slots (closed slots greyed with their reason), and guests.
- **Browse first.** "Browse first" skips ahead and asks for this step at checkout.
- **Acceptance:**
  - [ ] A full slot is visible and greyed, and reads "Full".

### 5.5 Storefront step 2, Menu and cart · L
- **Web:**
  - The When-and-where summary is pinned with "Edit".
  - A header line shows minimum, fee, and lead time.
  - Category chips, then item cards: photo, name, "Serves 10", price, dietary tags. Packages open "Choose 2".
  - The cart shows per guest and "Serves 40 of 40 ✓", or "Serves 30 of 40" in amber. When a cut-off applies, it reads "Order by Wed 2:00 pm to keep Fri 11:30".
  - Editing step 1 re-checks the cart and marks unavailable items with the reason. Nothing is removed silently.
- **Acceptance:**
  - [ ] Moving the date inside an item's lead time marks that item with its reason.

### 5.6 Storefront step 3, Checkout and confirmation · M
- **Checkout fields:** contact, company, PO, cost center, a tax-exempt request, dietary needs, and notes for the driver.
- **Payment:** through Geek-POS with the business's provider (P3). Invoice is offered only to a house account that is recognized by a code emailed through P4.1.
- **Slot hold:** starting payment holds the slot. Capture confirms the hold, and a failed or abandoned payment releases it when the hold expires. If the slot overfills anyway, the later payment is refunded automatically, and the guest is told why and offered the next open time.
- **Confirmation:** order number, summary, what happens next ("Confirmed" or "We'll confirm by phone within 2 hours"), add to calendar, and "Order again". The confirmation email (P4.1) carries the same link.
- **Acceptance:**
  - [ ] "Order again" opens a filled cart one week later.
  - [ ] Two guests paying for the last open slot at the same moment: one order confirms, and the other is stopped before paying or refunded automatically.

### 5.7 Accept or decline waiting orders · S
- **Backend:** an order over the auto-accept limit waits for staff.
- **Web:** an action row on Today ("Storefront order · Acme Corp · Mon Dec 21 11:30 · 60 guests [Accept][Decline]") and a notification. Decline asks for a reason, which is emailed to the guest (P4.1). Any payment taken is refunded through Geek-POS.
- **Acceptance:**
  - [ ] An order over the limit appears on Today with Accept and Decline.

### 5.8 Special menus · M
- **Backend and Settings:** a special menu has its own dates, its own link, and "add to" or "replace" the default menu. It can override hours, lead time, and order limits.
- **Acceptance:**
  - [ ] The holiday menu's link shows only that menu, only on its dates.

### 5.9 Phone-order warnings gain blocked days and slots · S
- **Web:** `/jobs/new` warns on a blocked day and on a full slot. Both can be overridden with a reason.
- **Acceptance:**
  - [ ] The override and its reason appear in the job's History.

**Out of scope:** group ordering, marketplace ingestion.

**Demo:**
1. On a phone, pick delivery and an address.
2. See a full slot with its reason.
3. Build a cart with a "Choose 2" package.
4. Check out with a PO and pay with the business's provider.
5. Show the order waiting on Today, accept it, and use "Order again" from the email.

---

## Sprint 6 — A proposal page that sells

**Goal:** the client can choose, accept, or ask for a change on one page, and staff know when the client has looked.

**Depends on:** Sprint 4 (schedule on the page), Sprint 5 (choice groups), Tracks P3 and P4.

**Acceptance method (settled 2026-12-13):** a typed name plus an explicit "I accept version N and its terms" checkbox. The record holds the typed name, UTC time, IP address, version id, and booking row version (6.3), and is stamped onto the QuestPDF acceptance copy. No PDF upload or third-party e-sign in this sprint. The record keeps a `method` field so a drawn-signature pad can be added later as a business setting.

The page, top to bottom:

```
 [Business logo]                                         Proposal · version 3
 Holiday lunch for Acme Corp
 Friday, December 18 · delivered by 11:30 am · 40 guests · 1200 Brickell Ave
 ───────────────────────────────────────────────────────────────────────────
 Lunch
   Lomo Saltado tray — slow-cooked beef, peppers, fries ......... 4 × $85.00
   Causa — Chicken — potato, aji amarillo, avocado ............. 4 × $60.00
   Sides, choose 2:  ○ Arroz chaufa  ○ Yuca frita  ○ Ensalada    still to choose
 Optional
   ☐ Chicha morada, 2 gallons ............................................ $44.00
 ───────────────────────────────────────────────────────────────────────────
 Subtotal $634.00 · Service charge $114.12 · Delivery $25.00 · Tax $54.12
 Total $827.24 · $20.68 per guest
 Payments: 25% deposit $206.81 due on acceptance · balance due Dec 15
 Terms and cancellation policy ▸
 ───────────────────────────────────────────────────────────────────────────
 Name [______________]  ☐ I accept version 3 and its terms       [Accept]
 [Ask for a change]   [Download PDF]          This offer expires Dec 12
```

### 6.1 Viewed · S
- **Backend:** record the first time a link is opened.
- **Web:** the quote shows "Viewed Dec 9 at 3:02 pm", and a notification is sent.
- **Acceptance:**
  - [ ] The quote shows Viewed before it shows Accepted.

### 6.2 Client choices and the lock date · L
- **Backend:**
  - Optional-line ticks and package picks are written as a new version marked "chosen by client".
  - Choices stay open until a lock date set by staff.
- **Web:** checkboxes on optional lines, "Choose 2" groups, and the total updating as the client picks.
- **Acceptance:**
  - [ ] A client picks two of three sides and accepts. The accepted version is marked as the client's.

### 6.3 Acceptance record · S
- **Backend:** acceptance records the typed name, time, IP address, version id, and booking row version.
- **Web:** after accepting, the page reads "Accepted by Dana Ruiz on Dec 9 at 3:12 pm" and offers the PDF of that version.
- **Acceptance:**
  - [ ] Accepting a superseded version is refused.

### 6.4 Ask for a change · M
- **Backend:** store a change request with its text, name, and email.
- **Web:**
  - "Ask for a change" opens a text box with the name and email prefilled.
  - The request appears on the quote's Activity, in Notifications, and on Today ("Change requested · Holiday lunch · 'Can we add a vegan tray?' [Open quote]").
- **Acceptance:**
  - [ ] A change request appears on an open Today without a reload.

### 6.5 Link states · M
- **Backend:** each proposal link has an expiry date.
- **Web:** each state has its own page:

| State | What the client sees |
|---|---|
| Open | The proposal, choices, Accept, Ask for a change, Download PDF, and the expiry |
| Choices locked | Read-only choices, with "Choices closed on Dec 11. Ask for a change if you need something different." |
| Accepted | Who accepted and when, the payment schedule, and the PDF |
| Superseded | "This link is for an earlier version. Ask {business} for the current proposal." |
| Expired | "This proposal expired on Dec 12. Ask {business} to send a new one." |
| Revoked | "This link is no longer active." |
| Changed while open (`409`) | "This proposal changed while you were reading it. [Show the current version]" |

- **Acceptance:**
  - [ ] An expired link refuses acceptance with a plain message that names no system.

### 6.6 Several options on one link · L
- **Backend:** two or three sibling versions are offered together on one link. Accepting one closes the others.
- **Web:** option tabs on the page, for example "Option A · $827.24" and "Option B · $1,040.00". "Offer together" on the quote's Versions tab sends them.
- **Acceptance:**
  - [ ] After Option B is accepted, Option A's link reads closed.

### 6.7 Staff preview · S
- **Web:** "Preview" on the quote renders the client page at web width and at phone width, under a "Preview — not sent" bar.
- **Acceptance:**
  - [ ] Preview shows the same totals the client will see.

### 6.8 Today: accepted proposals · S
- **Web:** "Proposal accepted · Rivera wedding · Sat Dec 19 [Confirm into a job]".
- **Acceptance:**
  - [ ] Confirming from Today creates the job and removes the row.

### 6.9 Deposit on acceptance · M
- **Web:** after Accept, the page takes the deposit due on acceptance through Geek-POS hosted fields rendered on the business's own host. The client may add a gratuity at that point, never below the house rate.
- **Backend:**
  - A captured deposit settles into Geek-Accounting as a customer advance (P3.5).
  - The `payment.captured` event from Geek-POS immediately marks the installment **Paid (settling)** and confirms the booking; `receipt.recorded` from Geek-Accounting then marks it **Settled in books**.
  - A failed payment leaves the version accepted but unconfirmed, and puts a row on Today.
- **Acceptance:**
  - [ ] Accepting and paying the deposit confirms the booking without staff, and the advance shows in Geek-Accounting.

### 6.10 Send the proposal by email · S
- **Web:** "Send version N" emails the link through P4.1, from the business's name. The quote records when it was sent.
- **Acceptance:**
  - [ ] The client receives the email, and the link in it opens that version.

**Out of scope:** client messaging.

**Demo:**
1. Preview a two-option proposal on a phone.
2. Send it.
3. Open it as the client and show Viewed on the quote.
4. Pick sides and ask for a change.
5. Accept Option B and pay the deposit.
6. Show the booking confirmed and the advance in Geek-Accounting.

---

## Sprint 7 — Quote pipeline and tasks

**Goal:** every open quote has a stage, an age, and a next step, and nobody's follow-ups are lost.

**Depends on:** Sprint 6 (Viewed, Accepted, change requests).

### 7.1 Stages, lost reasons, lead sources · M
- **Backend:** quote stages are New, Contacted, Sent, Viewed, Accepted, Confirmed, and Lost (see Reference: Quote stage). Sent, Viewed, and Accepted are set by the system. Lost requires a reason.
- **Settings › Lists:** lost reasons and lead sources.
- **Acceptance:**
  - [ ] A quote cannot be marked Lost without a reason.

### 7.2 Quotes list · M

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Quotes   [List | Board]   [Search…]                [+ New quote]             │
│ New 4 · Contacted 3 · Sent 5 · Viewed 2 · Accepted 1 · Lost (30 days) 6      │
├──────────────────────────────────────────────────────────────────────────────┤
│ Client            Event date   Guests  Value     Stage    In stage  Last     Follow up │
│ Rivera wedding    Sat Jun 6    120     $9,400    Viewed   2 days    Dec 9    Dec 12 ⚠  │
│ Holiday lunch     Fri Dec 18   40      $827      Sent     4 days    Dec 7    —         │
└──────────────────────────────────────────────────────────────────────────────┘
```

- The stage strip filters the list (`?stage=sent`).
- The follow-up date is amber on the day it is due and red once overdue.
- **Acceptance:**
  - [ ] Clicking "Viewed 2" lists exactly those two quotes.

### 7.3 Board view · S
- **Web:**
  - `?view=board` shows one column per stage. Cards show client, date, guests, value, and days in stage.
  - Cards are not dragged, because the system sets three of the stages. A card's menu offers "Mark contacted" and "Mark lost".
- **Acceptance:**
  - [ ] The board and the list show the same counts.

### 7.4 Quote screen in the job's frame · L
- **Header:** the next-step button cycles through "Send version N", "Follow up", and "Confirm into a job". It reads "Version N · sent · viewed · expires". More ▾ holds Mark lost and Duplicate.
- **Tabs:**
  - **Request:** the lead's answers as submitted, with source and received time, plus "Use for this quote", which copies date, guests, and style.
  - **Menu:** the draft version.
  - **Versions:** each version with sent, viewed, and accepted marks, and its changes from the previous version.
  - **Activity:** change requests, follow-ups, calls, and notes.
- **Right rail:**
  - Availability for the event date: the capacity meter, that day's jobs, and whether the day is blocked.
  - "Booked before: 3 jobs, last Oct 2" or "New client".
  - The account card, tasks, and the follow-up date.
- **Acceptance:**
  - [ ] Opening a quote for a full day shows the cap reached before any proposal is sent.

### 7.5 Tasks · M
- **Backend:** tasks attach to quotes, jobs, or accounts, each with a due date and an owner.
- **Web:**
  - "+ Task" in each record's rail.
  - **My tasks** on Today: due today and overdue, with checkboxes.
- **Acceptance:**
  - [ ] A task assigned to someone else does not appear on my Today.

### 7.6 New quote form · S
- **Web:** `/quotes/new` uses the Request fields: first name (required), last name, email, phone, company, date, approximate guests, service style, budget, and message.
- **Acceptance:**
  - [ ] Saving creates the lead and the draft, as today.

### 7.7 Today: follow-ups · S
- **Web:**
  - Today shows "Quote not opened for N days" and "Opened, not answered for N days", each with [Follow up]. N comes from Settings. Each row is scheduled for its quote when the quote is sent or opened, not found by a sweep.
  - Today's **Open quotes** panel shows the count, the oldest age, and the total value.
- **Acceptance:**
  - [ ] Logging a follow-up moves the row's date forward.

**Out of scope:** inquiry scoring; client messaging.

**Demo:**
1. Walk the stage strip.
2. Open a viewed quote with an overdue follow-up.
3. Check availability in the rail.
4. Log a call and set a task for tomorrow.
5. Mark a stale quote lost with a reason.
6. Show it under Lost (30 days).

---

## Sprint 8 — Calendar, rooms, and papers

**Goal:** the calendar plans the week, rooms cannot double-book silently, and the papers cover a whole day.

**Depends on:** Sprint 5 (blocked days), Sprint 7 (quote holds).

### 8.1 Week, Day, and List views · L

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Calendar  [Today] [‹] [›] [Dec 14 – 20, 2026 ▾]   [Month|Week|Day|List]      │
│ Filters: [Status ▾] [Channel ▾] [Service style ▾]  ☐ Show quotes  [Print day]│
├──────────┬──────────┬──────────┬──────────┬──────────┬──────────┬────────────┤
│ Sun 14   │ Mon 15   │ Tue 16   │ Wed 17   │ Thu 18   │ Fri 19   │ Sat 20     │
│ 2 · 40/250│ 5 · 90  │ 6 · 110  │ 4 · 75   │ 9 · 180  │ 11 · 250!│ ░ Closed:  │
│          │          │          │          │          │          │ ░ holiday  │
│ ▌11:30   │ ▌7:30    │          │          │ ▌11:30   │ ▌11:30   │            │
│ ▌Acme 40 │ ▌Bayview │          │          │ ▌Acme 40 │ ▌Delta 25│            │
│ ┊ 6:00 pm│          │          │          │          │ ▌4:00 pm │            │
│ ┊ Rivera?│          │          │          │          │ ▌Rivera  │            │
└──────────┴──────────┴──────────┴──────────┴──────────┴──────────┴────────────┘
 ▌ job, colored by status    ┊ quote hold (outline)    ░ blocked day
```

- **Week:** seven columns.
- **Day:** a local-clock timeline. Each job is drawn from kitchen-ready to serve-end, with deliver-by marked.
- **List:** rows grouped by day, for printing.
- **Navigation:** "Today", arrows, and a date picker to jump to any day.
- **URL:** `?view=week&date=…`. The last view is remembered per person in local storage, as a convenience only.
- **Card:** deliver-by, client, guests, and a short service-style word. The left border is the status color.
- **Clicks:** a card opens its record. An empty cell offers "New phone order on {date}" and "Block this day".
- **No dragging.** A move happens on the job screen, where the revision is shown.
- **Acceptance:**
  - [ ] An 8:00 pm Miami job on Dec 18 sits on Dec 18 in all four views.

### 8.2 Filters, holds, and day headers · M
- **Web:**
  - Filters: status, channel, and service style.
  - "Show quotes" draws quote holds as outlines.
  - Day headers show jobs and guests against the cap, in the capacity colors with words when over.
  - A blocked day is hatched and shows its reason.
- **Acceptance:**
  - [ ] Turning on "Show quotes" adds outlined holds without changing the day totals.

### 8.3 Block a day from the calendar · S
- **Web:** "Block this day" takes a required reason and "Also close online ordering" (checked by default).
- **Acceptance:**
  - [ ] The storefront refuses that date, and staff are warned but can override.

### 8.4 Party rooms · L
- **Backend:** rooms on a location, each with a capacity. A `party_room` job holds a room. A conflict and an over-capacity check run on save.
- **Web:**
  - Settings › Rooms.
  - A room picker on party-room jobs that marks rooms available, held, or taken.
  - Day view gains one lane per room plus "No room".
- **Acceptance:**
  - [ ] Two party-room jobs cannot hold the same room at the same time without a warning that names the other job.

### 8.5 Pack list · M
- **Backend:**
  - Pack-list defaults per service style, for example chafers and sterno for buffet.
  - Required equipment per item, scaled by quantity.
  - A QuestPDF pack list stamped with the revision.
- **Acceptance:**
  - [ ] A buffet job's pack list includes the buffet defaults.

### 8.6 Buffet cards and dish labels · M
- **Backend:** QuestPDF buffet cards (one per dish, with allergens and dietary tags) and dish labels (item, picks, allergens, job, and deliver-by), stamped with the revision.
- **Attendee labels** (a guest's name with their meal) need names that nothing collects yet, so they come with group ordering (see "After Sprint 10").
- **Acceptance:**
  - [ ] A dish label prints the item, its picks, and its allergens together.

### 8.7 Print the day and bulk print · M
- **Backend:** one PDF per paper type for a day, or for selected jobs.
- **Web:** "Print day" on the calendar and Kitchen; "Print selected" on `/jobs`.
- **Acceptance:**
  - [ ] Printing a day returns one PDF with every job's kitchen sheet.

### 8.8 Changes since the previous revision on papers · M
- **Backend:**
  - Kitchen and driver sheets list the changes since the previous revision at the top.
  - An older revision's paper is marked "superseded by revision N".
- **Acceptance:**
  - [ ] A revision-5 kitchen sheet opens with "Changed since revision 4: Guest count 40 → 55".

**Out of scope:** floor plans, rentals inventory.

**Demo:**
1. Week view with quote holds.
2. Jump to Saturday's Day view with room lanes.
3. Try to double-book the patio and read the warning.
4. Block Christmas.
5. Print Friday's kitchen sheets in one PDF.
6. Show the change list at the top of a revised sheet.

---

## Sprint 9 — Kitchen and delivery

**Goal:** the kitchen works from the current revision and checks off its prep, and a driver finishes a stop on a phone.

**Depends on:** Sprint 8 (papers with changes), Tracks P1 (driver scope, live updates, file storage), and P3 (payment at the door).

Drivers are people in the business who sign in through GeekOAuth with the `catering.driver` scope (P1.2), so every proof is tied to a person.

### 9.1 Changed since printed · M
- **Backend:** store the last printed revision per paper.
- **Web:**
  - A band on the kitchen card reads "Changed since printed: Guest count 40 → 55; added 1 × Lomo Saltado tray".
  - Today gets a "Changed after print" action row with [Reprint].
- **Acceptance:**
  - [ ] Reprinting clears the band and the Today row.

### 9.2 Prep check-offs · M
- **Backend:** check-offs belong to the job's revision. A new revision clears only the items it changed.
- **Web:** checkboxes on prep items. Cleared items show "changed".
- **Acceptance:**
  - [ ] A revision that changes one item clears only that item's check.

### 9.3 Kitchen by station · M

```
┌ Kitchen · Fri Dec 18 ───────────── [By job | By station] [Grill ▾] [Print day] ┐
│ ┌ 10:15 ready · Acme Corp · 55 guests · Drop-off · rev 5 ─────────────────────┐│
│ │ ⚠ Changed since printed: Guest count 40 → 55; added 1 × Lomo Saltado tray   ││
│ │ ALLERGENS  2 guests nut-free · 1 guest gluten-free                          ││
│ │ Grill    ☑ Lomo saltado beef 18 lb    ☐ Peppers and onions 6 lb             ││
│ │ Cold     ☐ Causa base 5 trays                                               ││
│ │ [Reprint kitchen sheet]  [Labels]                   [Release to driver ▸]  ││
│ └─────────────────────────────────────────────────────────────────────────────┘│
└────────────────────────────────────────────────────────────────────────────────┘
```

- **Layout:** tablet first. Targets are at least 44 px and text is large. The board updates live over the stream (P1.4): a revision, a check-off on another tablet, or a release appears at once. Nothing refreshes on a timer.
- **By station** (`?view=station&station=grill`): one row per prep item across the day's jobs, for example "Lomo saltado beef · 18 lb · 3 jobs · first ready 10:15". Expanding a row shows each job's share with its own checkbox.
- **Phone:** one card per screen, swiped.
- **Acceptance:**
  - [ ] The station view totals one prep item across three jobs.

### 9.4 Allergen band in the kitchen · S
- **Web:** a red band with words ("ALLERGENS 2 guests nut-free") on any job with allergens or dietary needs.
- **Acceptance:**
  - [ ] The band shows on the card and on the kitchen sheet.

### 9.5 Driver assignment · M
- **Backend:** driver, vehicle, and stop order on a delivery.
- **Web:** `/drive` on desktop is a local-day table. Columns:
  - pickup time
  - client
  - address with map link
  - zone
  - deliver-by
  - guests
  - driver
  - vehicle
  - order (up and down)
  - status
- "Print driver sheets" prints the selected stops.
- **Acceptance:**
  - [ ] Reordering stops changes the driver's list on the phone.

### 9.6 Driver stop on a phone · L

```
┌ Stop 2 of 4 ─────────────────────────┐
│ Acme Corp · deliver by 11:30 am      │
│ 1200 Brickell Ave, Fl 14  [Map]      │
│ Dana Ruiz  [Call]                    │
│ 55 guests · Drop-off · rev 5         │
│ Setup: front desk, ask for Dana      │
│ Load out                             │
│  ☑ 5 × Lomo Saltado tray             │
│  ☑ 4 × Causa — Chicken               │
│  ☐ Serving utensils · napkins 60     │
│ [On my way]                          │
│ [Arrived]                            │
│ [Delivered ▸] name · photo · signature│
│   (optional) · cold °F · hot °F      │
└──────────────────────────────────────┘
```

- **Backend:** On my way and Arrived times. The proof gains a photo, an optional signature, and food temperatures. The photo and the signature go to file storage (P1.5) through signed upload URLs, and the proof keeps only their keys.
- **Web:**
  - The buttons unlock in order. "On my way" waits for the load-out list.
  - A temperature outside the safe range (cold above 41°F, hot below 135°F) asks for a note.
  - Delivered sets the job's status.
  - **Offline.** In a basement or a loading dock, each step is saved on the phone at once by the service worker, with its own time, and sent on the Background Sync event (or the browser's `online` event where Background Sync is missing). The stop shows "Saved on this phone, sending when back online". There is no retry timer.
  - **Payment at the door.** When the job has a balance, "Take payment" shows a QR code to `/pay/[token]` on the business's own host, backed by Geek-POS (P3.1).
- **Acceptance:**
  - [ ] A driver finishes a stop on a phone with a photo and a temperature reading, and the job reads Delivered.
  - [ ] With the phone offline, Delivered is saved on the phone, sent when the signal returns, and recorded with the time it happened, not the time it was sent.

### 9.7 Today: missing driver or labels · S
- **Web:** "No driver · Delta Dental · today 11:30 [Open job]" and "No labels for revision 5 [Open job]" for jobs in the next 48 hours.
- **Acceptance:**
  - [ ] Assigning a driver removes the row.

**Out of scope:** DoorDash Drive and Uber Direct; texting the client.

**Demo:**
1. Revise a printed job.
2. See the band on Kitchen and the row on Today.
3. Reprint.
4. Check off prep by station.
5. Assign a driver.
6. On a phone, run the stop through to Delivered with a photo and temperatures, with the phone offline for the last step.

---

## Sprint 10 — Repeat business and reports

**Goal:** a regular client reorders in two clicks, standing orders make themselves, and the owner can read the numbers.

**Depends on:** Sprint 4 (money), Sprint 7 (pipeline data).

### 10.1 Account list stats · M
- **Backend:** per-account job count and job totals for the last 12 months, last order date, and days since the last order, from catering's own bookings. Name, main contact, and terms come from the event-fed Geek-Accounting copy (P2.3).
- **Web:** `/accounts` columns:
  - name
  - main contact and phone
  - jobs (12 months)
  - spend (12 months)
  - last order
  - days since
  - terms
  - tax-exempt state
  - Sorting by days since gives the call list.
- **Acceptance:**
  - [ ] Sorting by days since puts the longest-quiet client first.

### 10.2 Account page and Reorder · M
- **Web: header.** Name, terms, and credit limit (from Geek-Accounting); tax-exempt until (catering's extension row).
- **Web: tabs.**
  - **Orders:** Reorder on every row. Reorder copies the job to a new date as a new fulfillment at revision 1.
  - **Contacts** (2.2).
  - **Standing orders.**
  - **Billing:** this customer's invoices, credit notes, and receipts from the event-fed copy, each opening in Geek-Accounting. Terms and credit limit are edited there.
- **Acceptance:**
  - [ ] Reorder creates a new job at revision 1, and the old job is unchanged.

### 10.3 Standing orders · L
- **Backend:**
  - A standing order holds a schedule (for example every Tuesday 11:30), lines, and a "generate N days ahead" setting.
  - Saving the standing order schedules the generation of its next occurrence. Generating one occurrence schedules the one after it. There is no sweep.
  - Each generated job is edited on its own.
- **Acceptance:**
  - [ ] A Tuesday standing order generates next week's job seven days ahead, and editing that job leaves the template alone.

### 10.4 Required checkout fields and pay later · S
- **Backend and Billing tab:**
  - PO and cost center can be required per account.
  - Pay later can be turned on or off.
  - The storefront enforces both.
- **Acceptance:**
  - [ ] An account that requires a PO cannot check out without one.

### 10.5 Reports · L
- **Web:** a new `/reports` page with six tabs:

| Report | Shows |
|---|---|
| Sales | Revenue, jobs, guests, and average per guest by day, week, or month, counted on the deliver-by date, split by channel and service style |
| Pipeline | Quote value by stage, conversion rate, lost reasons, lead sources |
| Due | Deposits and balances due by date, per job, with paid state from Geek-Accounting events |
| Items | Quantity and revenue per menu item; the purchasing view for a coming week |
| Accounts | Top accounts, repeat rate, days since last order (the list to call) |
| Margin | Cost, revenue, and margin per job, from the line cost snapshots |

- **Every tab** has a date-range preset, a location filter, and "Download CSV".
- **Layout:** up to four headline numbers, one labeled chart in the brand colors, and then the table.
- Sales count on the deliver-by date in local time.
- **Acceptance:**
  - [ ] The Sales total for a week equals the sum of that week's job totals, and the CSV matches the table.

### 10.6 Reports in the nav · S
- **Web:** Reports joins the House group.
- **Acceptance:**
  - [ ] The nav item is selected on every `/reports` tab.

**Out of scope:** receivables aging and tax filing (they stay in Geek-Accounting).

**Demo:**
1. Sort accounts by days since the last order.
2. Reorder from history.
3. Set a Tuesday standing order and show next week's generated job.
4. Walk the six reports and download one CSV.

---

## After Sprint 10

**White label** comes first, once the multi-tenant SaaS works (additive over the seams laid in P1–P4, with no rewrites):
- custom domains per business, registered through the Vercel Domains API with DNS verification and stored as additional rows in P1.3's host table
- full `TenantBrand` overrides for guest pages (`/order`, `/quote`, `/p/[token]`, `/pay/[token]`), QuestPDF papers, and emails (colors, typography, logo, footers, removing all platform branding)
- per-business sending domain verification in Settings through Resend's domain API (SPF, DKIM, DMARC)
- scope decision (see Questions to settle): guest-facing white label only, or also custom staff domains, white-labeled GeekOAuth login, and per-host PWA manifests

Not yet planned as sprints:

- group ordering with per-person budgets, and attendee labels (a guest's name, meal, picks, and allergens on one label)
- card-present payments through Geek-POS
- staffing
- rentals inventory
- floor plans
- client messaging
- ezCater ingestion
- DoorDash Drive and Uber Direct
- AI drafting, which comes last

They are planned as sprints when Sprint 10 ships.

---

## Reference used by every sprint

### Job status

| Status | Set by | Next-step button (delivery styles) | Next-step button (pickup) | Color token |
|---|---|---|---|---|
| Draft | Created unconfirmed | Confirm | Confirm | `brand-teak` |
| Confirmed | Staff, or an accepted proposal | Start production | Start production | `brand-blue` |
| In production | Staff | Release to driver | Ready for pickup | `#C83803` |
| Out for delivery (pickup reads "Ready for pickup") | Staff | Record delivery | Record pickup | `brand-ocean-blue` |
| Delivered | Recorded proof | Take payment through Geek-POS, only if a balance is owed | same | new token, green family |
| Completed | System: a step scheduled for the next local day completes the job if nothing is owed, otherwise the paid event does later | none | none | `black/30` outline |
| Cancelled | Staff, with a reason | none | none | `black/30` |

### Quote stage

| Stage | Set by |
|---|---|
| New | Created from `/quote` or `/quotes/new` |
| Contacted | Staff |
| Sent | System, when a link is sent |
| Viewed | System, the first time the link is opened |
| Accepted | System, when the client accepts |
| Confirmed | Staff, which confirms it into a job |
| Lost | Staff, with a reason from Settings › Lists |

### Payment installment

| State | Meaning |
|---|---|
| Scheduled | Due date is in the future |
| Due | Due today, set at the installment's scheduled due moment |
| Past due | Due date passed and unpaid |
| Paid (settling) | Set immediately by Geek-POS `payment.captured` (confirms booking and releases slot hold); never edited again |
| Settled in books | Set by Geek-Accounting `receipt.recorded` (attaches receipt id; sole trigger for manual, check, or ACH receipts); never edited again |
| Refunded or reversed | Kept, struck through, and does not reduce the balance (a Geek-POS refund or a Geek-Accounting reversal) |

### Line status

| Status | Effect |
|---|---|
| Included | In the total |
| Optional | Shown to the client with a checkbox; out of the total until picked |
| Internal | Cost only, never printed for the client |

### Note destinations

| Note | Prints on | Who sees it |
|---|---|---|
| Client | Proposal, invoice | Client and staff |
| Kitchen | Kitchen sheet, labels | Staff |
| Driver and setup | Driver sheet | Staff |
| Internal | Nothing | Staff only |

### Shared components

| Component | Built in | Used on |
|---|---|---|
| Clock strip | 1.2 | Job, phone order, quote |
| Capacity meter: guests and jobs against the cap; amber at 80%, red with words at 100% | 2.6 | Today, calendar, phone order, quote rail |
| Line editor | 2.4 | Phone order, job, quote |
| Notes by destination | 2.5 | Job, phone order, quote |
| Conflict banner | 2.3 | Every editable screen |
| Status stepper | 3.2 | Job |
| Revision save bar | 3.3 | Job tabs, quote menu, phone order |
| Account card | 3.4 | Job, quote, phone order |
| History list | 3.3 | Job, quote versions |
| Action row | 3.7 | Today, notifications |
| Money summary | 4.4 | Job, quote, phone order, proposal |
| Papers list | 3.3 | Job, quote |
| Stage strip | 7.2 | Quotes, quote |
| Live updates (GeekAPI's existing SignalR Hub via Next.js hub ticket, no Long Polling) | P1.4 | Today, notifications, Kitchen, Drive, job, quote |
| `TenantBrand` theme provider | P1.3 | Guest pages (`/order`, `/quote`, `/p/[token]`, `/pay/[token]`), PDFs, emails |
| Event receiver (verify, skip duplicates, update the read copy, push live) | P2.2 | Every Geek-Accounting and Geek-POS event |

### States every screen handles

- **Loading.** A skeleton in the page's own regions, so nothing jumps.
- **Empty.** One sentence and the action that fills it, for example "No jobs on Friday. [New phone order]".
- **Error.** What failed in plain words, plus Retry. Staff errors may name GeekAPI. Guest errors never name a system.
- **Conflict (`409`).** The conflict banner.

### Copy rules

- Staff say "job"; clients see "order" or "event". Staff say "quote"; clients see "proposal".
- Buttons say what happens next: "Save as revision 5", "Confirm into a job", "Release to driver". Avoid "Submit" and "OK".
- Refusals say why and what to do next, in one or two sentences.
- The accounting product is "Geek-Accounting".

### Devices

- **Phone first:** Drive and the guest screens.
- **Tablet first:** Kitchen.
- **Everything else:** desktop first and usable on a phone.
- **Home screen:** a web app manifest makes the staff host installable.
- **Offline:** the driver's stop works offline through the service worker (9.6).
- **Motion:** the app respects reduced motion.

## Questions to settle

These are platform decisions. Choices a caterer makes for its own business are settings (see Conventions: Tenant settings) and are not listed here.

| Question | Blocks |
|---|---|
| Does White label cover guest-facing surfaces only (storefront, quote, proposal, `/pay/[token]`, PDFs, emails), or also custom staff domains, white-labeled GeekOAuth sign-in, and per-host PWA manifests? | White label (after Sprint 10) |

Settled on 2026-12-13:
- **Acceptance method:** a typed name plus an explicit "I accept version N and its terms" checkbox. The acceptance record holds the typed name, UTC timestamp, IP address, version id, and booking row version, and is stamped onto the QuestPDF acceptance copy. PDF upload and third-party e-sign are not built in Sprint 6. The record carries a `method` field (`typed_name` today) so a business can later turn on an optional drawn-signature pad.
- **Sending domain:** `mail.geek-cater.geekatyourspot.com`, set through `CATERING_EMAIL_DOMAIN`. It is the platform fallback while the product is multi-tenant: `From` uses the business display name from `TenantBrand` (`"{Business Name} <noreply@mail.geek-cater.geekatyourspot.com>"`) and `Reply-To` is the business's email. Per-business custom sending domains stay in White label after Sprint 10.

Settled on 2026-12-11:
- **Backend runtime (LOCKED):** stay on **`.NET 10 LTS`** (`net10.0`, `global.json` pinned to `10.0.100` with `rollForward: latestFeature`, uniform `10.x` packages in `Directory.Packages.props`) across all backend repos. **Do NOT upgrade to `.NET 11` STS.**
- **Live updates:** reuse **GeekAPI's existing SignalR Hub** (`WebSockets | ServerSentEvents` only, Long Polling disabled) via a short-lived Next.js-minted hub ticket connecting directly to GeekAPI—no polling and no parallel SSE stack.
- **Drivers** sign in through GeekOAuth with the `catering.driver` scope.
- **Geek-POS** is standalone and multi-tenant, serving several Geek applications, on a provider-neutral interface with **PayPal first** (unblocking Sprints 5–6 and Geek Receptionist) and Stripe as a non-blocking follow-on (P3.8).
- **Guest addresses:** one wildcard platform domain (`*.geek-cater.geekatyourspot.com`) now, with custom domains via the Vercel Domains API in White label.
- **No time-boxing.**

Notifications are shown in the app from Sprint 2. Email copies arrive once Track P4 ships, and each person turns them on for themselves.
