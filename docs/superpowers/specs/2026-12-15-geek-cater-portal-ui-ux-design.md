# Geek-Cater Multi-Tenant Portal, UI/UX & Food Suppliers — Design Specification

Date: 2026-12-15 (Revised after builder review & owner decisions)
Target repos: `orderstack-catering` (`web/`), `GeekOAuth`, `GeekBackend` (`GeekAPI`, `GeekRepository`, `GeekApplication`), `geek-pos` (`web/`, webhook purchase trigger), `geek-accounting` (`src/Web`, AP Vendors/Purchase Invoices)
Style reference: `/Users/jeffmartin/development/geek-style-guide.html`

---

## 1. Intent and Why

Geek-Cater (`https://geek-cater.geekatyourspot.com`) already has deep backend functionality in `GeekBackend` (25 catering controllers, SignalR `CateringHub`, and 52 RLS-isolated SQL migrations in `geek_catering`), **but four foundational flaws block launch**:

1. **Half-pivoted multi-tenancy & broken provisioning:** Sprints 1–10 assumed wildcard subdomains (`{slug}.geek-cater.geekatyourspot.com`), then commit `e2f25d1` (2026-12-14) bolted a single-host GeekOAuth client portal on top without removing subdomain code or updating `/`. Meanwhile, `/businesses/new` lets any signed-in user spin up a tenant—wrong for a SaaS where portals are provisioned on purchase (or by a `SuperUser`).
2. **Disjointed UI/UX:** Staff pages stack three headers (marketing `SiteHeader` + navy `<aside>` + `StaffTopBar`) plus marketing `SiteFooter` around hardcoded white operational screens; `.guest` uses an unrelated grey/white theme; `shadcn` is installed with zero components in `components/ui/`; dark mode is inert; `Sora` weight `800` is missing; `overflow-x: hidden` breaks `position: sticky`; 178 UI strings leak `"GeekAPI"`; Settings is a 473-line un-tabbed scroll; and `Today` fires an N+1 `jobMoney()` waterfall per job.
3. **No White-Label Client Portal experience:** Clients have no customized per-caterer portal pages or `/my-orders` hub.
4. **Missing critical BOH catering capabilities:** No predefined online food suppliers, no live wholesale ingredient costing/margin alerts, no automatic allergen roll-up from supplier products, and no Event-to-PO procurement into `geek-accounting`.

**Desired outcome:** Deliver a cohesive, **DotNetNuke (DNN)-style SaaS multi-tenant portal**:
- **Platform & Auth Host (`geek-cater.geekatyourspot.com`):** All staff, SuperUser, Portal Admin, Demonstration, and signed-in B2B client operations authenticate strictly through **GeekOAuth portal authorizations**—zero `*.geek-cater.geekatyourspot.com` subdomains and zero `/CompanyName` tenant directories.
- **DNN Parent Portal Aliases (Caterer's Own Custom Domain, e.g., `order.xyzcatering.com`):** Each caterer maps their own domain as a Portal Alias to the single Geek-Cater app so anonymous buyers (like Jane from Acme Corp) visit XYZ Catering's own web address and see 100% white-label customized portal pages with limited anonymous permissions (browse menu, request a quote, place a prepaid card order, review `/p/[token]` proposals)—zero Geek-Cater branding or URLs visible.
- **Scripted SaaS Provisioning + Online Food Suppliers + Geek Style Guide UI/UX:** SaaS purchases trigger an idempotent DNN-style setup script, predefined & customizable online food suppliers power live recipe costing/allergens/purchasing into `geek-accounting`, and the entire operational UI conforms cleanly to `/Users/jeffmartin/development/geek-style-guide.html`.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **DNN-style Portal Alias + GeekOAuth architecture:** Zero `*.geek-cater.geekatyourspot.com` wildcard subdomains and zero `/CompanyName` path directories (`geek-cater.geekatyourspot.com/XYZCompany`). Staff & registered users authenticate via **GeekOAuth portal authorizations** on `geek-cater.geekatyourspot.com`; anonymous buyers reach a caterer's white-label storefront/quote pages directly on that caterer's own custom **Portal Alias** domain (e.g., `order.xyzcatering.com`, CNAME'd to the single Geek-Cater deployment).
- **Predefined Roles + Limited Anonymous Access:** `SuperUser` (host/platform), `Admin` (portal admin), operational staff scopes (`Sales`, `Kitchen`, `Driver`), `User` (authenticated portal client), `Demonstration` (predefined sandbox role), and **Limited Anonymous** on a caterer's Portal Alias (view enabled public white-label pages, request a quote, place a prepaid card order, or review/accept emailed `/p/[token]` proposals—never browsing other portals, `/my-orders`, house-account invoicing, or staff screens).
- **Scripted SaaS Portal Provisioning:** Remove open self-service `/businesses/new`. Provision portals automatically via an idempotent DNN-style setup script triggered on verified SaaS purchase (via `Geek-POS`) and invocable manually from the `SuperUser` Host Console (`/admin/portals`).
- **White Label via Per-Client Customized Pages:** Let `SuperUser` and Portal `Admin` configure each portal's skin (logo, colors, theme, header/footer) and structured pages/modules (`home`, `order`, `quote`, `my-orders`, plus custom info/FAQ/policies pages) with zero platform branding leaking to clients.
- **Geek Style Guide UI/UX Overhaul:** Dark-first Geek App shell matching `/Users/jeffmartin/development/geek-style-guide.html` and `geek-accounting` (with optional Light toggle for bright kitchens), canonical `shadcn` + `lucide-react` primitives, stripped marketing chrome on operational routes, tabbed Settings, error/loading/not-found boundaries, zero `"GeekAPI"` leaks, HACCP temp fields on Kitchen/Drive, automated reminders via existing `scheduled_jobs`, and fixed SignalR reconnect + Today N+1.
- **Predefined Online Food Suppliers & Live Procurement:** Seed popular US broadline/catering food suppliers available to every portal, allow per-portal customization with explicit validation of required online-ordering fields, link **Supplier Products → Ingredients → Recipes → Menu Items** for live wholesale costing, margin alerts, and automatic allergen roll-up, generate consolidated multi-job POs, and settle receiving/3-way matched invoices into `geek-accounting` Vendors & Purchase Invoices.
- **Working solution first:** Ship Phases 1–5 first; keep the repo/Vercel/OAuth-client rename (`orderstack-catering` → `geek-cater`) as an optional, isolated Phase 6.

### Non-Goals
- Extracting the catering API out of `GeekBackend` into `orderstack-catering/api`.
- Platform wildcard subdomains (`*.geek-cater.geekatyourspot.com`) or tenant path directories (`/XYZCompany`).
- Adding a second login or password store outside `GeekOAuth`.
- Building Event Staffing/Shifts, Equipment/Sub-Rental Conflict Inventory, or Multi-Stop GPS Route Optimization inside this blueprint (tracked as separate follow-on specs after this ships).

### Anti-Goals (Failure even if it compiles)
- Leaving any platform wildcard subdomain (`*.geek-cater.geekatyourspot.com`) or tenant directory path (`/XYZCompany/...` or `/join/[slug]`) or `?k=`/`?c=` query-string tenant hacks active for tenant resolution.
- Letting an arbitrary signed-in user self-provision a tenant without SaaS purchase or `SuperUser` authorization.
- Allowing an anonymous visitor to view `/my-orders`, place a house-account invoice order without verification, view staff screens, or enumerate other portals.
- Overriding the **"Leave alone"** rules in `/Users/jeffmartin/development/geek-style-guide.html` on marketing `/` (Sora font setup, Jeff's `#C83803` orange and `#0B162A` navy marketing links, duplicated mobile/desktop marketing sections).
- Introducing any timer-based polling (all live updates remain push-based over GeekAPI's SignalR Hub with `WebSockets | ServerSentEvents` only).
- Upgrading any `.NET` project or package past `.NET 10 LTS` (`net10.0` / `10.x`).
- Allowing `GeekAPI` or `web/` to connect directly to Postgres/Supabase.

---

## 3. Global Constraints

- **Backend runtime (locked):** `.NET 10 LTS` (`net10.0`), `global.json` locked to `10.0.100` (`rollForward: latestFeature`), `10.x` EF Core / Npgsql / `Microsoft.*` packages across all backend repos.
- **Database & trust boundaries:**
  - `GeekOAuth` owns identity, roles, and memberships in its Railway Postgres database.
  - `GeekRepository` owns `geek_catering` in Supabase with `SET LOCAL ROLE geek_catering_app` + `FORCE ROW LEVEL SECURITY` (`app.business_id`). Every tenant-owned table added by this spec MUST carry `business_id NOT NULL`, FK to `geek_catering.businesses(id)`, and `tenant_isolation` RLS policy enabled and forced. (Global non-tenant lookup tables—`businesses`, `supplier_templates`, and opaque token/key lookup indexes holding no customer PII—are explicitly documented as platform tables.)
  - `GeekAPI` holds no DB driver/credential and calls `GeekRepository` via ES256 per-request JWTs.
  - `web/` holds no DB and keeps OAuth tokens in sealed `HttpOnly` cookies (never exposed to browser JS).
- **Web runtime:** Next.js 16.5+, React 19.3+ (React Compiler on), Tailwind CSS 4.3+, Node 26 LTS, `cacheComponents: true` (no `cookies()` in static shell or `"use cache"`; session/tenant data streams inside `<Suspense>`).
- **Copy rules:** No em or en dashes in rendered UI copy or headings; complete sentences; never show `"UTC"`, `"GeekAPI"`, `"GeekOAuth"`, `"Supabase"`, or raw HTTP status codes to users; staff see `"job"`/`"quote"`, clients see `"order"`/`"event"`/`"proposal"`. No agent attribution trailers in git commits.

---

## 4. Approaches Considered & Selected Approach

| Approach | Summary | Tradeoffs | Verdict |
|---|---|---|---|
| **Approach 1 (Selected, Working Solution First)** | Phased dependency-ordered implementation across existing repos: Phase 1 (GeekOAuth roles, SaaS scripted provisioning, subdomain removal, limited anonymous doors) → Phase 2 (Style Guide design system & Staff Shell + HACCP/Reminders) → Phase 3 (DNN White-Label Client Portal & Page Studio) → Phase 4 (Predefined & Customizable Online Food Suppliers, Live Costing, Allergens & POs into `geek-accounting`) → Phase 5 (`geek-pos`/`geek-accounting` visual seam polish) → Phase 6 (Optional deferred rename `orderstack-catering` → `geek-cater`). | Coordinates `GeekOAuth`, `GeekBackend`, and `web/` cleanly so nothing is built twice; ships working product + critical supplier features before cosmetic repo rename. | **Selected** |
| **Approach 2** | UI-first in `web/` only while deferring auth/portal/provisioning cleanup. | Forces rewriting `proxy.ts`, `GuestShell`, `/order`, `/quote`, and `/` twice. | Rejected |
| **Approach 3** | Extract catering controllers/migrations out of `GeekBackend` into `orderstack-catering/api` first. | Breaks `GeekAPI → GeekRepository` boundary and adds heavy migration risk before solving any UX or SaaS problems. | Rejected |

---

## 5. Detailed Design

### 5.1 Phase 1 — GeekOAuth Portal Authorizations, Scripted SaaS Provisioning & Subdomain Removal

#### A. Role & Permission Model (DNN-Style)
| Role | Source | Capabilities & Boundaries |
|---|---|---|
| **SuperUser** | `GeekOAuth` platform role `superuser` (in `GeekRoles`, alongside existing `admin` alias for backward compatibility) | Host-level control across all caterer portals: view `/admin/portals`, run scripted portal provisioning, manage global `supplier_templates`, inspect/switch into any portal (`X-Catering-Business`), manage Portal Admins. |
| **Admin** (Portal Admin) | `GeekOAuth` `business_members` → `catering_membership: "{businessId}:catering.admin"` | Owns one caterer portal: Portal Page Studio (white-label skin & pages), staff & client invitations/approvals, menu, suppliers/POs, quotes, jobs, accounts, reports, settings, Geek-Accounting & Geek-POS bindings. |
| **Staff Scopes** *(proposal)* | `business_members` → `catering.sales`, `catering.kitchen`, `catering.driver` | Operational sub-roles scoped under Portal Admin (`Sales`: quotes/jobs/accounts/clients; `Kitchen`: kitchen board, recipes, HACCP, receiving; `Driver`: `/drive/stops`, delivery proof + drop temp). |
| **User** (Portal Client) | `business_members` (`catering.client`) + `geek_catering.client_logins` | Authenticated B2B buyer: sees active caterer's white-label customized portal (`/portal`, `/order`, `/quote`, `/my-orders`, `/page/[slug]`, `/p/[token]`), company-wide (`customer_id`) order/proposal/invoice history, 1-click Reorder, and house-account invoicing if approved. |
| **Demonstration** | Predefined demo role (`catering.demo` scope + `/api/auth/demo` local sandbox session bound to `DEMO_BUSINESS_ID` `c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11`) | Zero-friction one-click evaluation from `/` without punching a 2FA bypass into `GeekOAuth`. Backed by `sample-book.ts` + static demo white-label portal pages so live DB stays untouched. Includes a top-ribbon toggle between **"Portal Admin View"** and **"White-Label Client View"**. |
| **Limited Anonymous** *(DNN `Unauthenticated Users`)* | No GeekOAuth login; scoped **strictly** by a verified custom **Portal Alias** (`Host`, e.g., `order.xyzcatering.com`) or a 256-bit emailed token (`/p/[token]`) | Allowed **only** on a verified Portal Alias domain (or emailed token): view enabled public white-label pages, submit a quote request (`/quote`), place a prepaid card order (`/order`), or review/accept an emailed proposal (`/p/[token]`) & order confirmation (`/order/confirmed/[token]`). **Strictly denied:** `/my-orders`, house-account invoicing without verification, staff routes, or discovering other portals. An optional `"Sign in"` button initiates GeekOAuth via centralized `geek-cater.geekatyourspot.com` for repeat B2B clients. |

#### B. Scripted SaaS Portal Provisioning (Fixing Open `/businesses/new`)
- **Remove open self-serve creation:** Lock `POST /api/catering/businesses` behind a `SuperUser` OR verified M2M SaaS-billing policy; remove `/businesses/new` from general user access.
- **Idempotent DNN-Style Provisioning Script (`CateringPortalProvisioner` in `GeekAPI` / `GeekRepository`):**
  Triggered by **either** (a) verified **Geek-POS** SaaS subscription/purchase webhook (`POST /api/catering/saas/provision` with idempotency key = purchase/subscription ID) **or** (b) manually by `SuperUser` on `/admin/portals`. In one repeatable pipeline, it:
  1. Creates `geek_catering.businesses` row (no `*.geek-cater.geekatyourspot.com` platform subdomain row!) + initial default location + default clock/ordering rules.
  2. Seeds `geek_catering.portal_settings` (initialized with the new caterer's display name, reply-to email, and Geek dark-first default tokens) and default `geek_catering.portal_pages` (`home`, `order`, `quote`, `my-orders`, `policies`).
  3. Seeds active starter records in `geek_catering.portal_suppliers` linked to the global `supplier_templates` (marked `"Not configured"` until the Admin adds account details).
  4. Grants the purchasing owner `catering.admin` in `GeekOAuth` (via `PUT /api/internal/catering/businesses/{id}/members/{userId}` if existing user, or via a new `POST /api/internal/catering/businesses/{id}/invitations` internal endpoint in `GeekOAuth` for email invites) and sends the onboarding email via Resend.
  5. When the Portal Admin (or SuperUser) enters their custom domain (e.g., `order.xyzcatering.com`) in **Portal Studio → Domain (Portal Alias)**, `GeekAPI` registers the domain via the **Vercel Domains API**, stores the `'custom'` row in `geek_catering.business_hosts` (extended with `verified_at`, `is_primary`, `verification_records`), and displays the exact CNAME/TXT DNS records until verified. (Before DNS is pointed, Portal Admins preview their white-label portal anytime via `/portal?preview=1` on `geek-cater.geekatyourspot.com` using their GeekOAuth session.)

#### C. Platform Subdomain & Slug-Path Removal + DNN Portal Alias Wiring
- **Delete platform wildcard subdomain code:** Remove `PLATFORM_GUEST_SUFFIX` (`.geek-cater.geekatyourspot.com`), `slugHost()`, `GUEST_SLUG_COOKIE` (`gc_c`), `?c={slug}` query rewriting, and `businesses` auto-creation of `kind = 'platform'` host rows. Remove stale `"Guests order at this-name.geek-cater.geekatyourspot.com"` copy from `businesses/new`.
- **Retire `/join/[slug]`:** Replace slug-based client join URLs with opaque invitation links (`/invite?code={opaqueToken}`), ensuring **zero** tenant slugs appear in any URL path.
- **Clean two-mode `web/src/proxy.ts`:**
  1. **Platform Host (`Host === geek-cater.geekatyourspot.com`):**
     - Public: `/`, `/signed-out`, `/sw.js`, `/api/auth/*` (including `/api/auth/demo`), `/p/[token]`, `/order/confirmed/[token]`.
     - Authenticated via GeekOAuth: All staff routes (`/dashboard`, `/calendar`, `/jobs`, `/quotes`, `/accounts`, `/clients`, `/kitchen`, `/drive`, `/menu`, `/suppliers`, `/purchasing`, `/portal-studio`, `/reports`, `/settings`, `/admin/portals`) AND authenticated client portal routes (`/portal`, `/order`, `/quote`, `/my-orders`, `/page/[slug]`, `/invite`). Never guesses a tenant from a query param or path—always resolves from verified GeekOAuth `catering_membership` + `X-Catering-Business`.
  2. **Custom Portal Alias Host (`Host !== platformHost`, e.g., `order.xyzcatering.com` or local dev alias):**
     - Strips any client-supplied tenant headers (`x-catering-host`, `x-catering-business`, `x-catering-portal-alias`), sets `X-Catering-Portal-Alias: <canonicalHost>`.
     - Serves **only** public white-label portal routes (`/`, `/order`, `/quote`, `/p/[token]`, `/order/confirmed/[token]`, `/page/[slug]`)—any staff path or `/my-orders` redirects cleanly to `https://geek-cater.geekatyourspot.com/...` for GeekOAuth sign-in.
     - `GeekAPI` (`CateringPublicController.cs`) resolves `X-Catering-Portal-Alias` strictly against **verified `kind = 'custom'`** rows in `geek_catering.business_hosts` (unknown or unverified host → clean `404`). Emailed `/p/[token]` links prefer the caterer's primary verified Portal Alias URL when configured, or fall back to `geek-cater.geekatyourspot.com/p/[token]` resolved server-side from the 256-bit token hash (never `?c={slug}`).
- **Fix `GeekOAuth` defects:**
  1. Gate `catering_membership` JWT claims in `AuthorizationController.cs` so they are emitted **only** when a `catering.*` scope is requested.
  2. Fix `BusinessMembershipRepository.AcceptInvitationAsync` to merge non-staff scopes (never clobber `catering.client`) and reset `status = 'active'`.
  3. Add `superuser` and `geek-pos.admin` to `GeekRoles`, add `catering.demo` to `CateringScopes`, enable `Revokes = true` on confidential Next.js clients (`orderstack-catering`, `geek-pos-web`), refresh `display_name` in `Exchange()`, and add `POST /api/internal/catering/businesses/{id}/invitations` (`geekapi` M2M only) for scripted SaaS Admin invites.
  4. Polish `GeekOAuth` `/Business/{BusinessId}/Members`: wrap inputs in `.auth-field`, display human-readable role labels + business name, add `"Back to Geek-Cater"` link, and add a basic signed-in nav bar.
- **Fix `web/` session & realtime leaks:**
  - Clear `oc_session.*`, `oc_business`, `oc_location`, `oc_sample`, and demo cookies on `/api/auth/logout`.
  - Pass `activeBusinessId` into `LiveUpdates` (`staff/live-updates.tsx`) so switching portals cleanly disconnects SignalR and mints a fresh hub ticket for the new portal.

---

### 5.2 Phase 2 — Geek Style Guide Design System, Staff Operational Shell & Compliance Wins

#### A. Style System Foundation (`globals.css` & `layout.tsx`)
Grounded in `/Users/jeffmartin/development/geek-style-guide.html` and aligned with `geek-accounting`:
- Load `Sora` (`600`, `700`, `800`) and `Figtree` (`400`, `500`, `600`, `700`) in `layout.tsx`; bind `--font-heading: var(--font-sora)` and `--font-sans: var(--font-figtree)`.
- **Dark-first Geek operational theme (`data-theme="dark"` default, optional `data-theme="light"` toggle for bright kitchens):**
  - Dark: `--canvas: #0B162A`, `--surface: #132340`, `--surface-alt: #023059`, `--surface-hover: #024059`, `--accent: #C83803`, `--accent-hover: #8C4E2A`, `--ink: #FFFFFF`, `--ink-soft: rgba(255,255,255,0.72)`, `--line: rgba(255,255,255,0.14)`.
  - Light (kitchen mode): `--canvas: #F8FAFC`, `--surface: #FFFFFF`, `--ink: #0B162A`, compact `#0B162A` rail, `#C83803` primary CTA.
- Fix `html, body { overflow-x: clip; }` (replacing `overflow-x: hidden` that broke `position: sticky`).
- Scope marketing-only rules (`.shadow-text`, `main a { font-weight: 700 }`, marketing text-size rules) inside `.geek-marketing` so `/` honors every **"Leave alone"** rule in `geek-style-guide.html` while operational routes get clean Tailwind v4 responsive typography. Remove dead `marquee` / `reveal-on-scroll` CSS.

#### B. Canonical UI Component Library (`web/src/components/ui/`)
- Install `lucide-react` (removing all raw Unicode icons `🔔`, `⚠`, `✓`, `▸`, `▾`, `└`).
- Add styled `shadcn` primitives: `Button` (`primary` `#C83803` `4px` radius, `secondary`, `ghost`, `destructive`), `Input`, `Textarea`, `Select`, `Card`, `Badge`, `Tabs`, `Dialog`, `DropdownMenu` (replacing raw `<details>`/`<summary>` menus), `Sheet` (mobile nav drawer), `Table`, `Skeleton`, `Alert` / `ConflictBanner`, and accessible `Combobox` (fixing `SearchBox` ARIA `role="option"` + `aria-activedescendant` + keyboard nav).

#### C. Dedicated Operational Staff App Shell & Key Screen Fixes
- **Strip marketing `<SiteHeader />` and `<SiteFooter />` from `/staff/*`.**
- **Desktop (`lg+`):** Left rail (`w-60`, `#0B162A`) with Geek-Cater wordmark, auto-submitting Portal Switcher (plus `"All Portals"` for `SuperUser`), role-filtered nav groups (`Today`, `Calendar` | `Book`: Jobs, Quotes, Customers, Client Sign-Ins | `Service`: Kitchen, Drive | `Supply`: Suppliers, Purchasing | `House`: Menu, Portal Studio, Reports, Settings), and compact user footer (role badge, light/dark toggle, Sign Out). Sticky top bar (`h-14`, `#132340`) showing `SearchBox` + `+ New` **only** to `SuperUser`/`Admin`/`Sales`, plus `Notifications`, `LocationSwitcher`, and `"Preview White-Label Portal"`.
- **Mobile/Tablet (`< lg`):** Single compact header (`h-14`) + slide-out `Sheet` drawer; minimal full-bleed operational chrome on `/kitchen` and `/drive/stops`.
- **Error, Not-Found & Loading Boundaries:** Add `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`, `app/staff/error.tsx`, `app/staff/loading.tsx`, and fixed-height Suspense skeletons (zero CLS).
- **Tabbed Settings (`?tab=general|locations|ordering|billing|integrations|lists`):** Break up the 473-line `settings-facts.tsx` monolith.
- **Eliminate all 178 `"GeekAPI"` UI leaks:** Central `user-errors.ts` mapper with plain-English actionable errors; fix `"UTC day"` on `/jobs/day/[date]`.
- **Fix Dashboard `Today` N+1 waterfall:** Include balance/total summary cents on `GET /api/catering/jobs` summary DTO so `Today` loads in one call instead of calling `jobMoney()` per job.
- **High-value operational compliance wins:**
  - **HACCP Food-Safety Temperature Logs:** Optional/configurable hot-hold & cold-hold temperature readings (`°F`/`°C`, timestamp, recorded by) on `/kitchen` dispatch and offline-capable `/drive/stops` delivery proof, stamped onto job history/audit records (`0195_geek_catering_haccp_reminders.sql`).
  - **Automated Client & Staff Reminders:** Use `GeekBackend`'s existing Postgres-backed `scheduled_jobs` + Resend email to fire configurable guest-count lock reminders, deposit-due reminders, and `"Order out for delivery"` notifications (zero polling).

---

### 5.3 Phase 3 — DNN-Style White-Label Client Portal & Page Studio

#### A. Data Model (`0194_geek_catering_portal_pages.sql`, RLS-scoped by `business_id`)
- **`geek_catering.portal_settings`:** `business_id` PK, `display_name`, `tagline`, `logo_key`, `favicon_key`, `theme_mode` (`dark`|`light`), validated hex skin tokens (`primary_bg`, `surface_bg`, `accent_color`, `accent_hover`), `footer_text`, `support_email`, `support_phone`, `show_powered_by` (default `false` for true white-label), `allow_public_quote` (default `true`), `allow_public_order` (default `true`).
- **`geek_catering.portal_pages`:** `id`, `business_id`, `slug` (unique per business: system slugs `home`, `order`, `quote`, `my-orders` + custom slugs), `title`, `nav_label`, `page_kind` (`home`|`order`|`quote`|`orders`|`custom`), `enabled`, `show_in_nav`, `sort_order`, `visibility` (`public_and_clients`|`clients_only`), `modules jsonb` (strictly typed module array—never raw HTML/JS: `hero`, `announcement`, `rich_text`, `faq`, `featured_menu`, `contact_card`, `storefront_embed`, `quote_form_embed`, `order_history_embed`), `xmin` optimistic concurrency (`If-Match`).

#### B. White-Label Client Portal Shell (`web/src/components/portal/portal-shell.tsx`, replacing `GuestShell`)
- Renders strictly the active caterer's `portal_settings` skin + enabled `portal_pages` nav across `/portal`, `/order`, `/quote`, `/my-orders`, `/p/[token]`, `/order/confirmed/[token]`, and `/page/[slug]`—**zero Geek-Cater platform branding** when `show_powered_by = false`.
- **Authenticated `User` capabilities:**
  - **`/my-orders` (Company-wide via `client_logins.customer_id`):** Lists active orders, open proposals (linking straight to `/p/[token]`), past orders with 1-click `"Order again"`, invoice status badges, invoice PDF download, and Geek-POS pay-balance link.
  - Pre-filled checkout contact/company and approved house-account invoice payment.
  - Multi-caterer portal switcher if the client holds `catering.client` at >1 caterer.
- **Limited Anonymous capabilities (on the caterer's verified custom Portal Alias domain, e.g., `order.xyzcatering.com`, or emailed `/p/[token]`):**
  - Sees only pages marked `visibility = 'public_and_clients'`; can browse public menu, place a prepaid card order, submit a quote request, or review/accept their specific `/p/[token]` proposal (with an optional `"Sign in to your client account"` link pointing to `geek-cater.geekatyourspot.com` for GeekOAuth login).

#### C. Portal Page Studio & SuperUser Host Console
- **Portal Studio (`/portal-studio`, Portal `Admin` & `SuperUser`):**
  - **Skin & Branding tab:** Logo upload, colors with contrast warning, theme mode, public ordering/quoting toggles.
  - **Domain (Portal Alias) tab:** Add/verify the caterer's custom domain (e.g., `order.xyzcatering.com`) via Vercel Domains API with live CNAME/TXT status and an optional iframe/button embed snippet for their main website.
  - **Pages & Modules tab:** Reorder nav, toggle page visibility (`Public + Clients` vs `Clients Only`), add custom pages, edit typed modules with `If-Match`.
  - **`"Preview Client Portal"` button:** Opens `/portal?preview=1` on `geek-cater.geekatyourspot.com` inside the caterer's white-label shell with a floating return bar—works even before DNS is configured.
- **SuperUser Host Console (`/admin/portals`, `SuperUser` only):** View all portals, provisioning status, integration health, run scripted new-portal provisioning (with inline initial Portal `Admin` invite), manage global `supplier_templates`, and 1-click `"Switch into Portal"`.
- **Marketing Home `/` (`web/src/app/page.tsx`):** Faithful to `/Users/jeffmartin/development/geek-style-guide.html` (honoring all "Leave alone" rules), fixes empty `col-span-5` voids with styled feature visuals, removes broken `"No account"` ordering links, and leads with **"Launch Demonstration"** + **"Portal Sign In"**.

---

### 5.4 Phase 4 — Predefined & Customizable Online Food Suppliers, Live Costing & Procurement

Closes the #1 gap in catering SaaS and leverages `geek-accounting` (`AccountGo`) AP natively:

#### A. Data Model (`0196_geek_catering_food_suppliers.sql`)
1. **`geek_catering.supplier_templates` (Global catalog, SuperUser-managed, seeded out of the box):**
   - Predefined popular US foodservice suppliers available to every portal:
     1. **Sysco** (`sysco`) — Broadline foodservice (API / EDI-850 / Order Guide CSV)
     2. **US Foods** (`us-foods`) — Broadline foodservice (MOXē / EDI-850 / Order Guide CSV)
     3. **Performance Foodservice (PFG)** (`pfg`) — Broadline foodservice (CustomerFirst / EDI / Order Guide CSV)
     4. **Gordon Food Service (GFS)** (`gfs`) — Broadline foodservice (GFS Online / Order Guide CSV)
     5. **Restaurant Depot** (`restaurant-depot`) — Wholesale cash-and-carry / online catalog (Order Guide CSV / Portal URL)
     6. **WebstaurantStore** (`webstaurantstore`) — Dry goods, disposables & supplies (Online Catalog / PunchOut / CSV)
     7. **Baldor Specialty Foods** (`baldor`) — Produce & specialty ingredients (Online Order Guide / Portal)
     8. **Custom / Local Purveyor** (`custom`) — Regional bakeries, farms, meat/seafood purveyors
   - Columns: `id`, `code` (unique), `name`, `category` (`broadline`|`produce`|`specialty`|`supplies`|`custom`), `website_url`, `default_ordering_protocol` (`api`|`edi_cxml`|`order_guide_sync`|`email_po`|`web_portal`), `required_online_fields jsonb` (schema declaring which fields must be completed to unlock live online ordering for this supplier), `active`.
2. **`geek_catering.portal_suppliers` (Per-portal activated & customized suppliers, RLS-scoped by `business_id`):**
   - `id`, `business_id`, `template_id` (nullable FK to `supplier_templates`), `name`, `ordering_protocol`, `ordering_url` (validated HTTPS), `account_number`, `ship_to_code`, `contact_name`, `contact_email`, `order_cutoff_local_time`, `lead_days`, `minimum_order_cents`, `delivery_days` (bitmask/array), `encrypted_credentials` (AES-GCM via `CateringSecretProtector`: API key / EDI partner ID / portal token—never returned in plaintext after save), `account_go_vendor_id` (links to `geek-accounting` `Vendor`), `online_ordering_ready boolean` (computed from required fields check), `enabled`.
   - **Strict Online-Ordering Readiness Validation:** A Portal Admin can save a supplier as `"Directory / Manual PO"` with basic info, OR unlock `"Online Ordering Ready"` once all required online-ordering fields are present and validated:
     - `ordering_protocol` (`api`, `edi_cxml`, or `email_po`), valid HTTPS `ordering_url` (or `contact_email` for `email_po`), `account_number`, `ship_to_code`, `encrypted_credentials` (for API/EDI), `lead_days` + `order_cutoff_local_time`, and (when accounting is connected) mapped `account_go_vendor_id`.
     - UI clearly highlights missing required fields inline with a status badge (`"Missing 2 required fields for online ordering"` vs. `"Online ordering ready"`).
3. **`geek_catering.supplier_products` & `geek_catering.ingredients` & `geek_catering.recipe_ingredients` (RLS-scoped by `business_id`):**
   - `supplier_products`: `portal_supplier_id`, `vendor_sku`, `name`, `pack_size`, `unit_of_measure`, `unit_price_cents`, `last_synced_at`, `allergens jsonb` (`{ milk: "contains"|"may_contain"|"none", ... }`), `available`. Populated via live adapter sync (where supported) or Electronic Order Guide CSV/XLSX upload with automatic price-change history.
   - `ingredients` & `recipe_ingredients`: Links each catering menu item's recipe to ingredients with quantity per serving + yield/waste %, preferred `supplier_product_id` (with multi-supplier price comparison when multiple suppliers carry the same ingredient!).
   - **Automatic Roll-Ups:**
     - **Live Event Cost & Margin Alerts:** Menu items and active jobs show computed wholesale food cost vs. price and flag margin erosion automatically when a supplier price increases.
     - **Automatic Allergen Propagation:** `Contains` / `May Contain` tags roll up automatically from `supplier_products` → `ingredients` → `recipes` → `catering_items` → Buffet Cards, Dish Labels, and Kitchen Allergen Bands (with manual override audit trail).
4. **`geek_catering.purchase_orders` & `purchase_order_lines` & `receiving_logs` (RLS-scoped by `business_id`):**
   - **Event-to-PO Consolidation (`/purchasing`):** Select a date range or set of confirmed jobs → aggregates scaled ingredient quantities across all jobs, groups by preferred supplier, respects supplier cutoff/lead days & minimums, lets staff compare prices across active suppliers, and submits POs over the supplier's configured internet adapter (`ISupplierConnector` — pluggable architecture matching `geek-pos`'s `IPaymentProvider`: starts with Order Guide CSV/HTTP sync, `email_po` PDF via Resend, and structured EDI/API connector interface ready for live distributor partner keys).
   - **Receiving & 3-Way Match → `geek-accounting`:** Kitchen/receiving staff verify delivered quantities and unit prices against the PO, flag short-ships or price variances, and post approved supplier bills directly into `geek-accounting` (`AccountGo` `PurchaseInvoice` under the mapped `Vendor`), keeping `geek-accounting` as the system of record for Accounts Payable.

---

### 5.5 Phase 5 — Cross-App Visual Seam Polish (`geek-pos` & `geek-accounting`)

- **`geek-pos/web`:** Load `Sora` (600/700/800) + `Figtree` in `layout.tsx`; align `globals.css` and `ui.tsx` to the dark-first Geek style guide palette (`#0B162A`, `#132340`, `#C83803`, `#8C4E2A`, `4px` primary buttons) so PayPal merchant binding looks native to Geek-Cater.
- **`geek-accounting/src/Web`:** Define `--bg-elevated` (or swap to existing `--bg-surface` token) in `GeekCaterConnect.tsx` & `CliAuthorize.tsx`, and fix hardcoded `"Start again from Geek-Cater."` copy when `app === 'geek-pos'`.

---

### 5.6 Phase 6 (Deferred / Optional) — Repo, Vercel & OAuth Client Rename (`orderstack-catering` → `geek-cater`)

Executed only after Phases 1–5 are verified live:
- Rename GitHub repo & Vercel project (`orderstack-catering` → `geek-cater`); delete dead `api/OrderStack.Catering.Api.csproj` stub.
- Update `web/src/lib/session.ts` (`ISSUER`, HKDF salt, `oc_*` → `gc_*`).
- Zero-downtime `GeekOAuth` client cutover: seed `geek-cater-web` alongside `orderstack-catering` → deploy `GeekOAuth` → flip Vercel `OAUTH_CLIENT_ID` → remove legacy seed.
- Keep internal DB schema `geek_catering`, `/api/catering/*`, `X-Catering-Business`, and `catering.*` unchanged.

---

## 6. Decisions Record: Owner-Decided vs. Builder Calls

### Explicitly Decided by Jeff
- **DNN Parent Portal Alias + GeekOAuth:** Zero `*.geek-cater.geekatyourspot.com` platform subdomains and zero `/CompanyName` tenant directories. Staff, Admins, SuperUsers, and registered B2B clients authenticate through **GeekOAuth portal authorizations** on `geek-cater.geekatyourspot.com`; anonymous buyers reach a caterer's white-label storefront/quote pages directly on that caterer's own custom **Portal Alias** domain (e.g., `order.xyzcatering.com`).
- **Predefined roles + Limited Anonymous:** `SuperUser`, `Admin`, `User`, `Demonstration` (plus operational staff scopes), and Limited Anonymous access on verified Portal Aliases & emailed `/p/[token]` proposals.
- **Per-Client Customized Pages** deliver the **White Label** experience.
- **SaaS purchase provisioning:** Portals are created automatically via a scripted DNN-style setup upon SaaS purchase (plus `SuperUser` console)—not open self-serve `/businesses/new`.
- **Predefined & customizable online food suppliers:** Seed popular US foodservice suppliers available to every portal while letting users customize suppliers and enforcing required fields needed for online ordering.
- **Dark-first Geek Style Guide UI/UX** (matching `/Users/jeffmartin/development/geek-style-guide.html` and `geek-accounting`) with working solution shipped before the optional repo rename.

### Builder Calls (Confirmable While Reviewing)
1. **Demonstration auth isolation:** `/api/auth/demo` mints a sealed local sandbox session backed by `sample-book.ts` + static demo white-label pages (zero 2FA bypass on `GeekOAuth`, zero risk to live data), while `GeekOAuth` also adds the `catering.demo` scope for any real demo account login.
2. **Custom Portal Alias storage & verification:** Reuse `geek_catering.business_hosts` strictly for `kind = 'custom'` Portal Aliases (retiring all `kind = 'platform'` wildcard subdomains and `?c={slug}` / `/join/[slug]` URLs), wired to Vercel Domains API for self-service DNS verification in Portal Studio.
3. **`/my-orders` scoping:** Scoped company-wide to `client_logins.customer_id` (supporting shared corporate accounts) with order status, open proposals, 1-click Reorder, invoice PDF download, and Geek-POS pay-balance link.
4. **Supplier connector architecture:** Pluggable `ISupplierConnector` interface (same provider-neutral discipline as `geek-pos`'s `IPaymentProvider`) supporting Electronic Order Guide CSV/HTTP sync, Resend PDF `email_po`, and structured API/EDI adapters as distributor partner credentials are configured—settling approved bills into `geek-accounting` Vendors/Purchase Invoices.
5. **Deferred follow-on specs (post-Phase 5):** Event Staffing/Shifts, Equipment/Sub-Rental Conflict Inventory, and Multi-Stop GPS Route Optimization stay out of this plan so Phases 1–5 ship cleanly first.
