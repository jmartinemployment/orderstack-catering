# Geek-Cater Multi-Tenant Portal, UI/UX & Food Suppliers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver Geek-Cater as a DotNetNuke (DNN)-style multi-tenant SaaS portal with GeekOAuth portal authorizations, verified custom Portal Aliases, dark-first Geek Style Guide UI/UX, white-label per-client Page Studio, HACCP/scheduled reminders, predefined & customizable online food suppliers with live costing/allergens/POs into `geek-accounting`, and cross-app visual alignment—organized into independently deployable sprints with a commit and push at the end of every sprint.

**Architecture:** `geek-cater.geekatyourspot.com` serves marketing `/`, sandboxed Demonstration mode, and all GeekOAuth-authenticated staff, SuperUser, and B2B client portal routes (`X-Catering-Business` verified against `catering_membership` claims and enforced by `GeekRepository` Postgres `FORCE ROW LEVEL SECURITY`). Caterers map their own custom domains (e.g., `order.xyzcatering.com`) as verified DNN Parent Portal Aliases (`kind = 'custom'` in `geek_catering.business_hosts`) for limited anonymous menu browsing, quote requests, prepaid orders, and emailed `/p/[token]` proposals—with zero `*.geek-cater.geekatyourspot.com` subdomains and zero `/CompanyName` tenant path directories. New caterer portals are created via an idempotent DNN-style setup script on SaaS purchase (`Geek-POS` webhook) or by `SuperUser` on `/admin/portals`.

**Tech Stack:** Next.js 16.5+, React 19.3+ (React Compiler), Tailwind CSS 4.3+, shadcn/ui, `lucide-react`, Vitest, Zod 4, `@microsoft/signalr`, `.NET 10 LTS` (`net10.0`), EF Core 10, Npgsql 10, OpenIddict 7, xUnit, PostgreSQL (Railway for `GeekOAuth`; Supabase via `GeekRepository` for `geek_catering`).

**Spec:** [docs/superpowers/specs/2026-12-15-geek-cater-portal-ui-ux-design.md](file:///Users/jeffmartin/development/orderstack-catering/docs/superpowers/specs/2026-12-15-geek-cater-portal-ui-ux-design.md)

## Global Constraints

- **Backend runtime (locked):** `.NET 10 LTS` (`net10.0`), `global.json` locked to `10.0.100` (`rollForward: latestFeature`), `10.x` EF Core / Npgsql / `Microsoft.*` packages across all backend repos. Never upgrade to `.NET 11` or `11.x`.
- **Database trust boundaries:** `GeekOAuth` uses its own Railway Postgres; `GeekRepository` owns `geek_catering` in Supabase with `SET LOCAL ROLE geek_catering_app` + `FORCE ROW LEVEL SECURITY` (`app.business_id`). Every new tenant table in `geek_catering` MUST have `business_id NOT NULL`, FK to `geek_catering.businesses(id)`, `ENABLE`/`FORCE ROW LEVEL SECURITY`, and `tenant_isolation` policy. `GeekAPI` and `web/` never connect directly to Postgres.
- **No polling:** All live updates use GeekAPI's SignalR Hub (`WebSockets | ServerSentEvents` only; Long Polling disabled) and time-based actions use Postgres-backed `scheduled_jobs` woken by `LISTEN/NOTIFY`.
- **No platform subdomains or tenant paths:** Zero `*.geek-cater.geekatyourspot.com` subdomains, zero `/CompanyName` or `/join/[slug]` tenant paths, and zero `?c=`/`?k=` tenant query params.
- **Style & copy rules:** Follow `/Users/jeffmartin/development/geek-style-guide.html` (preserving all "Leave alone" rules on marketing `/`). No em/en dashes in rendered UI copy or headings; never display `"UTC"`, `"GeekAPI"`, `"GeekOAuth"`, `"Supabase"`, or raw HTTP codes in user-facing UI.
- **Git hygiene & sprint cadence:** Commit and push at the end of **every** Sprint after all tests, typecheck, lint, and build pass. Verify `git log -1 --format=%B` contains **no** agent/assistant attribution trailers (`Co-authored-by`, `Made with`, etc.) before pushing.

## Review Focus

1. **Hostile tenant header / unverified Portal Alias injection:** A caller sends forged `X-Catering-Portal-Alias` or `X-Catering-Business` headers or requests an unverified custom domain → `proxy.ts` strips client tenant headers, `GeekAPI` returns `404` on unverified aliases and `403` on unauthorized businesses (pinned in Tasks 2.2 & 2.4).
2. **Stale SignalR subscription & residual tenant cookies after portal switch or logout:** Switching active portals or signing out must disconnect the prior business's SignalR hub and clear `oc_session.*`, `oc_business`, `oc_location`, `oc_sample`, and demo cookies (pinned in Task 2.4).
3. **XSS / invalid color or URL injection in White-Label Portal Studio:** Saving skin hex colors outside `#RRGGBB`, `javascript:` CTA URLs, or unknown module fields must be rejected with `400` on both client and API (pinned in Tasks 5.1 & 5.3).
4. **Incomplete online supplier config or SSRF ordering URL:** Saving a supplier with private-IP/non-HTTPS `ordering_url` must be rejected; missing required online-ordering fields must set `onlineOrderingReady = false` with explicit field list and block online PO submission (pinned in Task 6.2).
5. **Replayed SaaS purchase webhook or non-SuperUser portal creation:** Replaying `POST /api/catering/saas/provision` with the same `Idempotency-Key` returns the existing portal without duplicating records/invites; a normal signed-in user calling `POST /api/catering/businesses` gets `403` (pinned in Task 2.2).

---

## Sprint 1 — GeekOAuth Portal Roles, Security Fixes & Provisioning API (`GeekOAuth`)

**Sprint Goal:** Scope-gate `catering_membership` claims, add `superuser`, `geek-pos.admin`, and `catering.demo`, fix invitation scope-merging, add the internal M2M invite endpoint for scripted SaaS provisioning, and polish `/Business/{BusinessId}/Members`.

### Task 1.1: Predefined Roles, Scope-Gated `catering_membership`, Revocation & `display_name` Refresh

**Files:**
- Modify: `/Users/jeffmartin/development/GeekOAuth/src/GeekOAuth.Abstractions/Security/GeekRoles.cs`
- Modify: `/Users/jeffmartin/development/GeekOAuth/src/GeekOAuth.Abstractions/Security/CateringScopes.cs`
- Modify: `/Users/jeffmartin/development/GeekOAuth/src/GeekOAuth.Server/Infrastructure/ScopeSeeder.cs`
- Modify: `/Users/jeffmartin/development/GeekOAuth/src/GeekOAuth.Server/Infrastructure/OidcPublicClientSeeds.cs`
- Modify: `/Users/jeffmartin/development/GeekOAuth/src/GeekOAuth.Server/Controllers/AuthorizationController.cs`
- Test: `/Users/jeffmartin/development/GeekOAuth/tests/GeekOAuth.IntegrationTests/CateringMembershipTokenTests.cs`

**Interfaces:**
- Produces: `GeekRoles.SuperUser = "superuser"`, `GeekRoles.GeekPosAdmin = "geek-pos.admin"`, `CateringScopes.Demo = "catering.demo"`, scope-gated `catering_membership` emission in `AuthorizationController`.

- [ ] **Step 1: Write failing tests in `CateringMembershipTokenTests.cs`**

```csharp
[Fact]
public async Task NonCateringClientToken_OmitsCateringMembershipClaims() { /* request openid profile for geekcrm; assert no "catering_membership" claim */ }

[Fact]
public async Task CateringClientToken_IncludesCateringMembershipClaims_AndRefreshesDisplayNameOnRefresh() { /* request catering.admin; assert claims present and refreshed display_name matches updated DB value */ }

[Fact]
public void GeekRoles_IncludesSuperUserAndGeekPosAdmin_AndConfidentialClientsAllowRevocation() { /* assert GeekRoles.All contains "superuser" and "geek-pos.admin"; assert orderstack-catering and geek-pos-web have Revokes == true */ }
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `dotnet test /Users/jeffmartin/development/GeekOAuth/tests/GeekOAuth.IntegrationTests/GeekOAuth.IntegrationTests.csproj --filter CateringMembershipTokenTests`
Expected: FAIL (claims currently emitted unconditionally; roles/scope missing).

- [ ] **Step 3: Implement role/scope constants, seeding, and claim gating**
  - Add `SuperUser = "superuser"` and `GeekPosAdmin = "geek-pos.admin"` to `GeekRoles.All`.
  - Add `Demo = "catering.demo"` to `CateringScopes.All` and `ScopeSeeder`.
  - Add `catering.demo` to `orderstack-catering`'s `OwnScopes` and set `Revokes = true` on `orderstack-catering` and `geek-pos-web` in `OidcPublicClientSeeds.cs` (update `ExpectedClients.cs` / `PublicClientSeedTests.cs`).
  - In `AuthorizationController.cs` (`Authorize` & `Exchange`), emit `catering_membership` **only** when `principal.GetScopes().Any(s => s.StartsWith("catering.", StringComparison.Ordinal))`, and refresh `display_name` from `user.DisplayName` in `Exchange()`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `dotnet test /Users/jeffmartin/development/GeekOAuth/tests/GeekOAuth.IntegrationTests/GeekOAuth.IntegrationTests.csproj`
Expected: PASS.

### Task 1.2: Fix `AcceptInvitationAsync` & Add Internal M2M Invitation Endpoint

**Files:**
- Modify: `/Users/jeffmartin/development/GeekOAuth/src/GeekOAuth.Infrastructure/Repositories/BusinessMembershipRepository.cs`
- Modify: `/Users/jeffmartin/development/GeekOAuth/src/GeekOAuth.Server/Controllers/CateringMembershipsController.cs`
- Test: `/Users/jeffmartin/development/GeekOAuth/tests/GeekOAuth.IntegrationTests/CateringMembershipApiTests.cs`

**Interfaces:**
- Produces: `POST /api/internal/catering/businesses/{businessId:guid}/invitations` (body `{ string Email, string[] Scopes, string? InvitedByUserId }` → `201 { Guid Id, string Token, DateTimeOffset ExpiresAt }`, requires `client_id == "geekapi"` + `internal.api`).

- [ ] **Step 1: Write failing tests in `CateringMembershipApiTests.cs`**

```csharp
[Fact]
public async Task AcceptInvitation_PreservesClientScope_AndReactivatesSuspendedMember() { /* seed suspended user with catering.client; accept catering.admin invite; assert scopes == {catering.client, catering.admin} and status == "active" */ }

[Fact]
public async Task InternalCreateInvitation_RequiresGeekApiClient_AndCreatesSingleUseToken() { /* non-geekapi M2M -> 403; geekapi -> 201 with token accepted once */ }
```

- [ ] **Step 2: Run tests to verify failure**

Run: `dotnet test /Users/jeffmartin/development/GeekOAuth/tests/GeekOAuth.IntegrationTests/GeekOAuth.IntegrationTests.csproj --filter CateringMembershipApiTests`
Expected: FAIL.

- [ ] **Step 3: Implement merged conflict update and internal invite endpoint**
  - Update `BusinessMembershipRepository.AcceptInvitationAsync` SQL `ON CONFLICT (business_id, user_id) DO UPDATE` to union existing non-staff scopes (`catering.client`) with `EXCLUDED.scopes` and set `status = 'active'`.
  - Add `[HttpPost("invitations")]` on `CateringMembershipsController` creating a 7-day SHA-256-hashed `business_invitations` row (validating scopes against `CateringScopes.Staff`) and returning the raw token once for GeekAPI to email.

- [ ] **Step 4: Run tests to verify pass**

Run: `dotnet test /Users/jeffmartin/development/GeekOAuth/tests/GeekOAuth.IntegrationTests/GeekOAuth.IntegrationTests.csproj`
Expected: PASS.

### Task 1.3: Polish `GeekOAuth` Portal Management UI (`/Business/{BusinessId}/Members` & Signed-In Chrome)

**Files:**
- Modify: `/Users/jeffmartin/development/GeekOAuth/src/GeekOAuth.Server/Pages/Business/Members.cshtml`
- Modify: `/Users/jeffmartin/development/GeekOAuth/src/GeekOAuth.Server/Pages/Business/Members.cshtml.cs`
- Modify: `/Users/jeffmartin/development/GeekOAuth/src/GeekOAuth.Server/Pages/Shared/_Layout.cshtml`
- Modify: `/Users/jeffmartin/development/GeekOAuth/src/GeekOAuth.Server/wwwroot/css/auth.css`
- Test: `/Users/jeffmartin/development/GeekOAuth/tests/GeekOAuth.IntegrationTests/BusinessMembersPageTests.cs`

**Interfaces:**
- Produces: Styled `.auth-field` inputs on `Members.cshtml`, human-readable role labels + descriptions, optional `?businessName=` heading (sanitized, plain text), `"Back to Geek-Cater"` link, and compact authenticated nav links (`Account`, `2FA`, `Admin` for `admin`/`superuser`, `Sign out`) in `_Layout.cshtml`.

- [ ] **Step 1: Write failing page test**

```csharp
[Fact]
public async Task BusinessMembersPage_RendersStyledFields_RoleDescriptions_AndReturnLink() { /* GET /Business/{id}/Members?businessName=Acme; assert .auth-field around email inputs, "Back to Geek-Cater", and friendly scope labels */ }
```

- [ ] **Step 2: Run test to verify failure**

Run: `dotnet test /Users/jeffmartin/development/GeekOAuth/tests/GeekOAuth.IntegrationTests/GeekOAuth.IntegrationTests.csproj --filter BusinessMembersPageTests`
Expected: FAIL.

- [ ] **Step 3: Update `Members.cshtml`, `Members.cshtml.cs`, `_Layout.cshtml`, and `auth.css`**
  - Wrap email inputs in `.auth-field`; map scopes to friendly labels (`Admin`, `Sales`, `Kitchen`, `Driver`); authorize `superuser` alongside `admin`; render safe `businessName` header and return link to `https://geek-cater.geekatyourspot.com/dashboard`.
  - Add compact authenticated nav strip in `_Layout.cshtml` using style-guide colors (`#0B162A`, `#C83803`).

- [ ] **Step 4: Sprint 1 Verification, Commit & Push (`GeekOAuth`)**

Run:
```bash
dotnet test /Users/jeffmartin/development/GeekOAuth/GeekOAuth.slnx
git -C /Users/jeffmartin/development/GeekOAuth status
git -C /Users/jeffmartin/development/GeekOAuth add -A
git -C /Users/jeffmartin/development/GeekOAuth commit -m "feat(catering): add superuser/demo roles, scope-gate memberships, internal invites, and polish members UI"
git -C /Users/jeffmartin/development/GeekOAuth log -1 --format=%B
git -C /Users/jeffmartin/development/GeekOAuth push origin main
```
Expected: All tests pass, commit message has zero agent trailers, pushed to `origin/main`.

---

## Sprint 2 — Scripted SaaS Provisioning, DNN Portal Aliases & Subdomain Removal (`GeekBackend` + `orderstack-catering/web`)

**Sprint Goal:** Retire `*.geek-cater.geekatyourspot.com` platform subdomains and `/join/[slug]`, lock portal creation to scripted SaaS purchase provisioning + `SuperUser`, wire verified custom DNN Portal Aliases + server-side `/p/[token]` resolution, add sandboxed Demonstration mode, fix SignalR reconnect & logout cookie cleanup, and set up Vitest in `web/`.

### Task 2.1: SQL Migration `0194_geek_catering_portal_aliases_and_tokens.sql` (`GeekBackend`)

**Files:**
- Create: `/Users/jeffmartin/development/GeekBackend/GeekRepository/Migrations/Sql/0194_geek_catering_portal_aliases_and_tokens.sql`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekRepository/Data/CateringDbContext.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekApplication/Models/Catering/CateringBusiness.cs`
- Test: `/Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/Catering/PortalAliasSchemaTests.cs`

**Interfaces:**
- Produces: Extended `geek_catering.business_hosts` (`verified_at timestamptz NULL`, `is_primary boolean NOT NULL DEFAULT false`, `verification_json jsonb NULL`), PII-free `geek_catering.token_business_index (token_hash text PRIMARY KEY, kind text CHECK (kind IN ('proposal','order','invite')), business_id uuid NOT NULL REFERENCES geek_catering.businesses(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now())`, `geek_catering.saas_provision_requests (idempotency_key text PRIMARY KEY, business_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`.

- [ ] **Step 1: Write failing schema parity test `PortalAliasSchemaTests.cs`**
  - Assert `0194_geek_catering_portal_aliases_and_tokens.sql` defines `verified_at`, `is_primary`, `verification_json`, `token_business_index`, `saas_provision_requests`, grants `geek_catering_app`, and removes platform wildcard host generation in `CateringBusiness.cs`.
- [ ] **Step 2: Run test to verify failure**
  - Run: `dotnet test /Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/GeekBackend.Tests.csproj --filter PortalAliasSchemaTests`
- [ ] **Step 3: Write migration `0194`, update `CateringDbContext.cs` and `CateringBusiness.cs`**
  - Delete `PlatformHostSuffix` auto-seeding of `kind = 'platform'` rows on new business creation; backfill `token_business_index` from existing `proposal_links` and `client_invites`.
- [ ] **Step 4: Run tests to verify pass**
  - Run: `dotnet test /Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/GeekBackend.Tests.csproj --filter PortalAliasSchemaTests`

### Task 2.2: Scripted SaaS Provisioning (`CateringPortalProvisioner`), `SuperUser` Policy & Verified Alias Resolution (`GeekBackend`)

**Files:**
- Create: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Services/Catering/CateringPortalProvisioner.cs`
- Create: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Controllers/Catering/CateringSaasController.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Auth/CateringAuthConstants.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Auth/CateringScopeAuthorization.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Controllers/Catering/CateringBusinessesController.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Controllers/Catering/CateringPublicController.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Controllers/Catering/CateringClientsController.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/HttpClients/GeekOAuthCateringMemberships.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekRepository/Repositories/Catering/CateringBusinessRepository.cs`
- Test: `/Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/Catering/PortalProvisioningAndAuthTests.cs`

**Interfaces:**
- Consumes: GeekOAuth `PUT .../members/{userId}` and `POST .../invitations` (Task 1.2).
- Produces:
  - `POST /api/catering/saas/provision` (verified Geek-POS/billing webhook signature + `Idempotency-Key` header → runs `CateringPortalProvisioner.ProvisionAsync`, returns `200`/`201` idempotently).
  - `POST /api/catering/businesses` locked to `SuperUser` policy (non-SuperUser → `403`); `GET /api/catering/businesses?all=true` (`SuperUser` lists all portals).
  - `CateringScopeHandler`: `role == "superuser"` (or `"admin"`) satisfies staff/admin policies for any valid `X-Catering-Business` GUID.
  - `CateringPublicController`: reads `X-Catering-Portal-Alias` strictly against **verified `kind = 'custom'`** rows (unverified or unknown → `404`), OR resolves `/p/{token}` and `/orders/{token}` server-side via `token_business_index`, OR falls back to verified GeekOAuth membership (`X-Catering-Business`). Retires `X-Catering-Host` platform lookups.
  - `CateringClientsController`: adds opaque `GET/POST /api/catering/invites/{code}` resolving via `token_business_index` (retiring slug-based `/join/{slug}`).

- [ ] **Step 1: Write failing tests in `PortalProvisioningAndAuthTests.cs`**
  - Pin **Review Focus #1**: unverified custom alias → `404`; unauthorized `X-Catering-Business` → `403`; `SuperUser` with valid `X-Catering-Business` → allowed.
  - Pin **Review Focus #5**: replayed `POST /api/catering/saas/provision` with same `Idempotency-Key` returns existing business without duplicating rows or GeekOAuth invites; normal authenticated user calling `POST /api/catering/businesses` → `403`.
  - Assert `/api/catering/public/proposals/{token}` resolves business from `token_business_index` without any host header or `?c=` param.
- [ ] **Step 2: Run tests to verify failure**
  - Run: `dotnet test /Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/GeekBackend.Tests.csproj --filter PortalProvisioningAndAuthTests`
- [ ] **Step 3: Implement `CateringPortalProvisioner`, `CateringSaasController`, updated `CateringScopeAuthorization`, `CateringPublicController`, and `CateringClientsController`**
- [ ] **Step 4: Run tests to verify pass**
  - Run: `dotnet test /Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/GeekBackend.Tests.csproj`

### Task 2.3: Vercel Domains API Integration for Custom Portal Aliases (`GeekBackend`)

**Files:**
- Create: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Services/Catering/CateringPortalAliasService.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Controllers/Catering/CateringBusinessesController.cs`
- Test: `/Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/Catering/PortalAliasServiceTests.cs`

**Interfaces:**
- Produces: `GET/POST/DELETE /api/catering/businesses/aliases` + `POST /api/catering/businesses/aliases/{host}/verify` (Portal `Admin` or `SuperUser`; rejects `*.geekatyourspot.com` and invalid hostnames; calls Vercel Domains API when `VERCEL_TOKEN` + `VERCEL_PROJECT_ID` are set, returning exact CNAME/TXT records and marking `verified_at` once DNS verifies).

- [ ] **Step 1: Write failing tests in `PortalAliasServiceTests.cs`**
  - Rejects `foo.geek-cater.geekatyourspot.com`, rejects IPs/ports/paths, verifies custom domain `order.xyzcatering.com` updates `verified_at` and `is_primary`.
- [ ] **Step 2: Run tests to verify failure**
- [ ] **Step 3: Implement `CateringPortalAliasService` and endpoints**
- [ ] **Step 4: Run tests to verify pass**

### Task 2.4: Rewrite `proxy.ts`, Sandboxed `/api/auth/demo`, Opaque `/invite`, SignalR Reconnect & Logout Cleanup (`orderstack-catering/web`)

**Files:**
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/package.json` (add `vitest` + `"test": "vitest run"`)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/lib/guest-host.ts` (rename/replace with `portal-alias.ts`, deleting `PLATFORM_GUEST_SUFFIX`, `slugHost`, `gc_c`, `guestHostFor`)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/proxy.ts`
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/lib/memberships.ts` (add `isSuperUser`, `isDemo`, `catering.demo`)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/lib/catering-public.ts` (send `X-Catering-Portal-Alias` instead of `X-Catering-Host`)
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/app/api/auth/demo/route.ts`
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/app/invite/page.tsx` + `actions.ts`
- Delete: `/Users/jeffmartin/development/orderstack-catering/web/src/app/join/[slug]/page.tsx` + `actions.ts`
- Delete: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/businesses/new/page.tsx` (replaced by SuperUser `/admin/portals`)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/api/auth/logout/route.ts`
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/live-updates.tsx`
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/layout.tsx`
- Test: `/Users/jeffmartin/development/orderstack-catering/web/src/lib/__tests__/proxy-and-auth.test.ts`

**Interfaces:**
- Produces: Clean two-mode `proxy.ts` (Platform host = GeekOAuth + `/api/auth/demo` + server-resolved `/p/[token]`; Custom Portal Alias host = strips client tenant headers, sets `X-Catering-Portal-Alias`, serves public portal routes only and redirects staff/`/my-orders` to platform host); `LiveUpdates({ businessId: string | null })` reconnecting whenever `businessId` changes.

- [ ] **Step 1: Install Vitest & write failing tests in `proxy-and-auth.test.ts`**
  - Pin **Review Focus #1**: spoofed `x-catering-portal-alias`, `x-catering-host`, and `x-catering-business` headers stripped by `proxy.ts`; `/dashboard` on custom alias redirects to `https://geek-cater.geekatyourspot.com/dashboard`.
  - Pin **Review Focus #2**: `/api/auth/logout` clears `oc_session.*`, `oc_business`, `oc_location`, `oc_sample`, `gc_demo`; `LiveUpdates` reconnects when `businessId` prop changes.
  - Assert `/api/auth/demo` sets sealed demo cookie for `DEMO_BUSINESS_ID` and never leaks credentials.
- [ ] **Step 2: Run `npm test` to verify failure**
- [ ] **Step 3: Implement `proxy.ts`, `portal-alias.ts`, `/api/auth/demo`, `/invite`, `logout/route.ts`, and `LiveUpdates` reconnect**
- [ ] **Step 4: Sprint 2 Verification, Commit & Push (`GeekBackend` + `orderstack-catering`)**

Run:
```bash
dotnet test /Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/GeekBackend.Tests.csproj
cd /Users/jeffmartin/development/orderstack-catering/web && npm test && npm run lint && npm run build
```
Commit & push both `GeekBackend` and `orderstack-catering` `main` (checking `git log -1 --format=%B` for zero agent trailers).

---

## Sprint 3 — Geek Style Guide Design System & Operational Staff Shell (`orderstack-catering/web` + `GeekBackend`)

**Sprint Goal:** Establish the dark-first Geek Style Guide design system (`Sora` 800 + `Figtree`, `#0B162A`, `#132340`, `#C83803`, optional light kitchen mode), install canonical `shadcn` + `lucide-react` primitives, replace the triple-stacked staff chrome with a clean operational App Shell, split Settings into tabs, eliminate all 178 `"GeekAPI"` leaks, and fix the Dashboard N+1 waterfall.

### Task 3.1: Typography, Dark-First Geek Tokens & Scoped Marketing CSS (`web/`)

**Files:**
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/layout.tsx`
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/globals.css`
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/components/theme-toggle.tsx`
- Test: `/Users/jeffmartin/development/orderstack-catering/web/src/lib/__tests__/style-tokens.test.ts`

**Interfaces:**
- Produces: `Sora` weights `600`/`700`/`800`, `Figtree` `400..700`, `--canvas`/`--surface`/`--surface-alt`/`--accent`/`--accent-hover`/`--ink`/`--ink-soft`/`--line` for `[data-theme="dark"]` (default) and `[data-theme="light"]`, `overflow-x: clip`, `.geek-marketing`-scoped marketing rules preserving every "Leave alone" rule from `geek-style-guide.html`.

- [ ] **Step 1: Write failing CSS/font verification test (`style-tokens.test.ts`)**
  - Assert `layout.tsx` loads Sora weight `"800"`, `globals.css` contains zero `overflow-x: hidden` on `html, body`, zero dead `marquee-left`/`reveal-on-scroll` rules, and scopes `.text-xs`/`.text-xl` marketing overrides inside `.geek-marketing`.
- [ ] **Step 2: Run `npm test` to verify failure**
- [ ] **Step 3: Update `layout.tsx`, `globals.css`, and create `theme-toggle.tsx`**
- [ ] **Step 4: Run `npm test && npm run build` to verify pass**

### Task 3.2: Canonical `shadcn` UI Primitives & `lucide-react` Icons (`web/`)

**Files:**
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/package.json` (install `lucide-react`, `clsx`, `tailwind-merge`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-tabs`)
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/lib/cn.ts` (note from `geek-style-guide.html`: never merge `font-black` + `font-[var(--font-sora)]` through `twMerge`)
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/components/ui/{button,input,textarea,select,card,badge,tabs,dialog,dropdown-menu,sheet,table,skeleton,alert,combobox}.tsx`
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/frame-controls.tsx` (replace `<details>`/`<summary>` and `🔔` with `DropdownMenu` + `Bell` icon)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/search-box.tsx` (use accessible `Combobox` with `role="option"`, `aria-activedescendant`, Escape & arrow keys)
- Test: `/Users/jeffmartin/development/orderstack-catering/web/src/components/ui/__tests__/ui-primitives.test.ts`

**Interfaces:**
- Produces: Reusable accessible UI primitives styled to `#0B162A`/`#132340`/`#C83803`/`4px` corners.

- [ ] **Step 1: Write failing unit tests for `cn`, `Button` variants, and `Combobox` keyboard/ARIA behavior**
- [ ] **Step 2: Run `npm test` to verify failure**
- [ ] **Step 3: Install packages and implement `components/ui/*`, `frame-controls.tsx`, and `search-box.tsx`**
- [ ] **Step 4: Run `npm test && npm run lint && npm run build` to verify pass**

### Task 3.3: Dedicated Operational Staff App Shell, Error Boundaries & Demo Switcher (`web/`)

**Files:**
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/layout.tsx` (strip `SiteHeader` and `SiteFooter`; add dark `#0B162A` desktop rail + compact `#132340` sticky topbar + mobile `Sheet` drawer + fixed-height Suspense skeletons + Demonstration banner with Admin/Client toggle)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/staff-business.tsx` (auto-submitting portal switcher without separate `"Switch"` button + `"All Portals"` link for `SuperUser`)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/staff-topbar.tsx` (role-scope `SearchBox` and `+ New` to `SuperUser`/`Admin`/`Sales` only; add `"Preview White-Label Portal"` link for `Admin`/`SuperUser`)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/staff-nav.tsx` & `staff-nav-scoped.tsx` (add `lucide-react` icons + `Suppliers`, `Purchasing`, `Portal Studio`, and `SuperUser` `All Portals` links)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/staff-page.tsx` (use `Sora` 800 on dark canvas/cards)
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/app/{error,global-error,not-found}.tsx`
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/{error,loading}.tsx`
- Test: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/__tests__/staff-shell.test.ts`

**Interfaces:**
- Produces: Single-bar responsive Staff App Shell (minimal chrome on `/kitchen` and `/drive/stops`), zero layout shift on Suspense load, complete Next.js error/not-found boundaries.

- [ ] **Step 1: Write failing tests verifying `StaffTopBar` hides `+ New`/`SearchBox` for `catering.driver` & `catering.kitchen`, and `StaffLayout` renders zero `SiteHeader`/`SiteFooter`**
- [ ] **Step 2: Run `npm test` to verify failure**
- [ ] **Step 3: Implement Staff Shell, role-scoped topbar, auto-submit portal switcher, and error/loading boundaries**
- [ ] **Step 4: Run `npm test && npm run lint && npm run build` to verify pass**

### Task 3.4: Tabbed Settings, Eliminate 178 `"GeekAPI"` Leaks, Fix `"UTC"` Copy & Today N+1 Waterfall (`GeekBackend` + `web/`)

**Files:**
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekApplication/Models/Catering/CateringJobModels.cs` & `GeekRepository/Repositories/Catering/CateringJobRepository.cs` (include `TotalCents` and `BalanceDueCents` directly on `CateringJobSummary`)
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/lib/user-errors.ts`
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/settings/settings-facts.tsx` & `page.tsx` (refactor into URL-synced `Tabs`: `general`, `locations`, `ordering`, `billing`, `integrations`, `lists`)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/today-figures.tsx` (remove N+1 `jobMoney()` loop; read `balanceDueCents` from `listJobs` response)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/jobs/day/[date]/page.tsx` (remove `"UTC day"`)
- Modify: all `web/src/app/**` files leaking `"GeekAPI"` in user-facing strings (route through `friendlyError()` from `user-errors.ts`)
- Test: `/Users/jeffmartin/development/orderstack-catering/web/src/lib/__tests__/user-errors-and-copy.test.ts`

**Interfaces:**
- Produces: `friendlyError(status: number, context: string): string`; `CateringJobSummary` carrying `totalCents` and `balanceDueCents`; tabbed `/settings?tab=...`.

- [ ] **Step 1: Write failing tests in `user-errors-and-copy.test.ts`**
  - Scan `web/src/app/` (excluding server logs/comments) asserting **zero** user-facing occurrences of `"GeekAPI"`, `"GeekOAuth"`, `"Supabase"`, or `"UTC"` in rendered JSX/notice strings, and test `friendlyError()` mappings.
- [ ] **Step 2: Run `npm test` to verify failure**
- [ ] **Step 3: Add `TotalCents`/`BalanceDueCents` in `GeekBackend`, build `user-errors.ts`, refactor `settings-facts.tsx` into 6 tabs, remove `Today` N+1 `jobMoney()` calls, and replace `"GeekAPI"` / `"UTC"` strings**
- [ ] **Step 4: Sprint 3 Verification, Commit & Push (`GeekBackend` + `orderstack-catering`)**

Run:
```bash
dotnet test /Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/GeekBackend.Tests.csproj
cd /Users/jeffmartin/development/orderstack-catering/web && npm test && npm run lint && npm run build
```
Commit & push both `GeekBackend` and `orderstack-catering` `main` (verify zero agent trailers).

---

## Sprint 4 — HACCP Food-Safety Logs & Automated Scheduled Reminders (`GeekBackend` + `orderstack-catering/web`)

**Sprint Goal:** Add food-safety temperature recording on kitchen dispatch and offline driver drop-offs, plus configurable automated client/staff reminders backed by `GeekBackend`'s existing Postgres `scheduled_jobs` worker (zero polling).

### Task 4.1: SQL Migration `0195_geek_catering_haccp_reminders.sql` & Backend Services (`GeekBackend`)

**Files:**
- Create: `/Users/jeffmartin/development/GeekBackend/GeekRepository/Migrations/Sql/0195_geek_catering_haccp_reminders.sql`
- Create: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Services/Catering/CateringReminders.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekRepository/Data/CateringDbContext.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Controllers/Catering/CateringProductionController.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Controllers/Catering/CateringBusinessSettingsController.cs`
- Test: `/Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/Catering/HaccpAndRemindersTests.cs`

**Interfaces:**
- Produces: RLS-forced `geek_catering.haccp_temp_logs (id, business_id, fulfillment_id, stage CHECK (stage IN ('cook','cool','dispatch','delivery')), item_label, temp_f, safe_min_f, safe_max_f, recorded_by, recorded_at)` and `geek_catering.reminder_rules (business_id PK, guest_count_lock_hours_before, deposit_due_days_before, notify_out_for_delivery, enabled)`. Endpoints `GET/POST /api/catering/jobs/{id}/haccp` and `GET/PUT /api/catering/settings/reminders`. Schedules reminders into `scheduled_jobs` on job confirm/update (never polling).

- [ ] **Step 1: Write failing tests in `HaccpAndRemindersTests.cs`**
  - Verify RLS policy on `haccp_temp_logs` and `reminder_rules`; verify out-of-range temp flags `outOfRange = true`; verify confirming a job schedules reminder rows in `scheduled_jobs` and cancelling removes them.
- [ ] **Step 2: Run `dotnet test` to verify failure**
- [ ] **Step 3: Implement migration `0195`, repository methods, endpoints, and `CateringReminders` scheduler integration**
- [ ] **Step 4: Run `dotnet test` to verify pass**

### Task 4.2: Kitchen & Offline Driver HACCP UI + Reminder Settings Tab (`orderstack-catering/web`)

**Files:**
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/kitchen/page.tsx` (dispatch temp log form + safety badge)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/drive/stops/stop-runner.tsx` & `web/public/sw.js` (optional/configured drop-off temp field queued offline with delivery proof)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/settings/settings-facts.tsx` (Reminder rules controls under `ordering` / `billing` tabs)
- Test: `/Users/jeffmartin/development/orderstack-catering/web/src/lib/__tests__/haccp-validation.test.ts`

- [ ] **Step 1: Write failing tests for safe temperature range evaluation (`>= 135°F` hot-hold, `<= 41°F` cold-hold) and offline proof payload shape**
- [ ] **Step 2: Run `npm test` to verify failure**
- [ ] **Step 3: Implement Kitchen HACCP log panel, offline Driver drop-off temp input, and Settings reminder controls**
- [ ] **Step 4: Sprint 4 Verification, Commit & Push (`GeekBackend` + `orderstack-catering`)**

Run:
```bash
dotnet test /Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/GeekBackend.Tests.csproj
cd /Users/jeffmartin/development/orderstack-catering/web && npm test && npm run lint && npm run build
```
Commit & push both `GeekBackend` and `orderstack-catering` `main` (verify zero agent trailers).

---

## Sprint 5 — DNN-Style White-Label Client Portal, Page Studio, `/my-orders` & Marketing `/` (`GeekBackend` + `orderstack-catering/web`)

**Sprint Goal:** Ship per-client white-label `portal_settings` + `portal_pages` (typed DNN modules), the client `/my-orders` hub, Portal Studio (Skin, Custom Portal Alias DNS verification, Pages & Modules, Live Preview), the `SuperUser` Host Console (`/admin/portals`), and the finished style-guide marketing `/`.

### Task 5.1: SQL Migration `0196_geek_catering_portal_pages.sql` & Portal Studio API (`GeekBackend`)

**Files:**
- Create: `/Users/jeffmartin/development/GeekBackend/GeekRepository/Migrations/Sql/0196_geek_catering_portal_pages.sql`
- Create: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Controllers/Catering/CateringPortalController.cs`
- Create: `/Users/jeffmartin/development/GeekBackend/GeekRepository/Repositories/Catering/CateringPortalRepository.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Services/Catering/CateringPortalProvisioner.cs` (seed default `portal_settings` + 5 default `portal_pages`)
- Test: `/Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/Catering/PortalPagesValidationTests.cs`

**Interfaces:**
- Produces: RLS-forced `geek_catering.portal_settings` and `geek_catering.portal_pages`; `GET/PUT /api/catering/portal/settings`, `GET/POST/PUT/DELETE /api/catering/portal/pages` (with `If-Match` `xmin` concurrency), and `GET /api/catering/public/portal` returning resolved skin + enabled pages filtered by caller visibility (`public_and_clients` for anonymous Portal Alias vs all enabled for authenticated `User`).

- [ ] **Step 1: Write failing tests in `PortalPagesValidationTests.cs`**
  - Pin **Review Focus #3**: reject invalid hex colors (`"red"`, `"#12345; background:url(...)"`), reject `javascript:` CTA URLs, reject unknown module `type` or raw `<script>` payload with `400`; verify stale `If-Match` returns `409`; verify anonymous callers never receive `clients_only` pages.
- [ ] **Step 2: Run `dotnet test` to verify failure**
- [ ] **Step 3: Implement migration `0196`, backfill existing businesses including `DEMO_BUSINESS_ID`, implement `CateringPortalRepository` and `CateringPortalController`, and hook into `CateringPortalProvisioner`**
- [ ] **Step 4: Run `dotnet test` to verify pass**

### Task 5.2: Company-Wide Client `/my-orders` Backend Endpoint (`GeekBackend`)

**Files:**
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Controllers/Catering/CateringClientsController.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekRepository/Repositories/Catering/CateringJobRepository.Clients.cs`
- Test: `/Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/Catering/ClientOrdersPortalTests.cs`

**Interfaces:**
- Produces: `GET /api/catering/client/orders` (requires `catering.client` + active `client_logins.customer_id`) returning `{ activeOrders, openProposals, pastOrders }` scoped strictly to `client_logins.customer_id` within `app.business_id`, including proposal token links, reorder tokens, invoice status, invoice PDF URL, and Geek-POS balance payment link.

- [ ] **Step 1: Write failing tests asserting client A sees all orders/proposals for their `customer_id`, never sees another customer's orders in the same business, and anonymous/unapproved callers get `403`**
- [ ] **Step 2: Run `dotnet test` to verify failure**
- [ ] **Step 3: Implement endpoint and repository query**
- [ ] **Step 4: Run `dotnet test` to verify pass**

### Task 5.3: White-Label `PortalShell`, Module Renderer, `/portal`, `/my-orders` & `/page/[slug]` (`orderstack-catering/web`)

**Files:**
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/components/portal/portal-shell.tsx` (replaces `guest-shell.tsx`)
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/components/portal/module-renderer.tsx` (safe structured renderer for `hero`, `announcement`, `rich_text`, `faq`, `featured_menu`, `contact_card`, `storefront_embed`, `quote_form_embed`, `order_history_embed`)
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/app/portal/page.tsx`
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/app/my-orders/page.tsx`
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/app/page/[slug]/page.tsx`
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/order/{page,order-form,storefront}.tsx` (wrap in `PortalShell`; use `--portal-*` tokens)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/quote/{page,quote-form}.tsx` (wrap in `PortalShell`)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/p/[token]/page.tsx` (wrap in `PortalShell`)
- Delete: `/Users/jeffmartin/development/orderstack-catering/web/src/app/guest-shell.tsx`
- Test: `/Users/jeffmartin/development/orderstack-catering/web/src/components/portal/__tests__/portal-modules.test.ts`

- [ ] **Step 1: Write failing tests in `portal-modules.test.ts`**
  - Pin **Review Focus #3**: client-side Zod validator rejects invalid hex colors and `javascript:` URLs; `PortalShell` emits **zero** `"Geek-Cater"` / `"Geek @ Your Spot"` strings when `showPoweredBy === false`.
- [ ] **Step 2: Run `npm test` to verify failure**
- [ ] **Step 3: Build `PortalShell`, `ModuleRenderer`, `/portal`, `/my-orders`, `/page/[slug]`, and migrate `/order`, `/quote`, `/p/[token]` off `GuestShell`**
- [ ] **Step 4: Run `npm test && npm run lint && npm run build` to verify pass**

### Task 5.4: Portal Studio, SuperUser Host Console & Marketing `/` Overhaul (`orderstack-catering/web`)

**Files:**
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/portal-studio/{page,studio-client,actions}.tsx` (`Skin & Branding`, `Domain (Portal Alias)`, `Pages & Modules` tabs + `Preview Client Portal`)
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/admin/portals/{page,portals-client,actions}.tsx` (`SuperUser`-only host console: list all portals, scripted provision form with inline Portal Admin email invite, 1-click `"Manage Portal"`)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/page.tsx` & `site-header.tsx` (preserve every `geek-style-guide.html` "Leave alone" rule; remove false `"No account"` copy; fill desktop `col-span-5` with clean Geek-palette visual cards; lead with `"Launch Demonstration"` + `"Portal Sign In"`)
- Test: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/portal-studio/__tests__/studio-schema.test.ts`

- [ ] **Step 1: Write failing tests for Portal Studio form validation & SuperUser gate on `/admin/portals`**
- [ ] **Step 2: Run `npm test` to verify failure**
- [ ] **Step 3: Implement Portal Studio, SuperUser Host Console, and updated marketing `/`**
- [ ] **Step 4: Sprint 5 Verification, Commit & Push (`GeekBackend` + `orderstack-catering`)**

Run:
```bash
dotnet test /Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/GeekBackend.Tests.csproj
cd /Users/jeffmartin/development/orderstack-catering/web && npm test && npm run lint && npm run build
```
Commit & push both `GeekBackend` and `orderstack-catering` `main` (verify zero agent trailers).

---

## Sprint 6 — Predefined & Customizable Online Food Suppliers, Live Costing, Allergen Roll-Up & Event-to-PO Procurement (`GeekBackend` + `orderstack-catering/web`)

**Sprint Goal:** Seed popular US foodservice suppliers available to every portal, enable per-portal customization with strict validation of required online-ordering fields, compute live recipe/event margins & automatic allergen roll-up, generate consolidated multi-job Purchase Orders, and settle 3-way matched receiving invoices into `geek-accounting`.

### Task 6.1: SQL Migration `0197_geek_catering_food_suppliers.sql` & Seeded Predefined Directory (`GeekBackend`)

**Files:**
- Create: `/Users/jeffmartin/development/GeekBackend/GeekRepository/Migrations/Sql/0197_geek_catering_food_suppliers.sql`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekRepository/Data/CateringDbContext.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Services/Catering/CateringPortalProvisioner.cs` (seed starter `portal_suppliers` from active `supplier_templates`)
- Test: `/Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/Catering/SupplierSchemaTests.cs`

**Interfaces:**
- Produces: Global `geek_catering.supplier_templates` seeded with **Sysco**, **US Foods**, **Performance Foodservice (PFG)**, **Gordon Food Service (GFS)**, **Restaurant Depot**, **WebstaurantStore**, **Baldor Specialty Foods**, and **Custom / Local Purveyor**; RLS-forced tenant tables `portal_suppliers`, `supplier_products`, `ingredients`, `recipe_ingredients`, `purchase_orders`, `purchase_order_lines`, `receiving_logs`.

- [ ] **Step 1: Write failing schema parity test verifying all 8 predefined supplier templates and `FORCE ROW LEVEL SECURITY` on all 7 tenant tables**
- [ ] **Step 2: Run `dotnet test` to verify failure**
- [ ] **Step 3: Write migration `0197`, map EF entities in `CateringDbContext`, and hook starter seeding into `CateringPortalProvisioner`**
- [ ] **Step 4: Run `dotnet test` to verify pass**

### Task 6.2: `ISupplierConnector`, Readiness Validator & Supplier/Catalog API (`GeekBackend`)

**Files:**
- Create: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Services/Catering/Suppliers/{ISupplierConnector,SupplierReadinessValidator,OrderGuideCsvConnector,EmailPoConnector,HttpApiEdiConnector}.cs`
- Create: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Controllers/Catering/CateringSuppliersController.cs`
- Create: `/Users/jeffmartin/development/GeekBackend/GeekRepository/Repositories/Catering/CateringSupplierRepository.cs`
- Test: `/Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/Catering/SupplierConnectorAndValidationTests.cs`

**Interfaces:**
- Produces:
  - `SupplierReadinessValidator.Evaluate(PortalSupplier, SupplierTemplate?) → (bool OnlineOrderingReady, IReadOnlyList<string> MissingFields)`
  - `ISupplierConnector` (`SyncCatalogAsync`, `SubmitPurchaseOrderAsync`), encrypting credentials via existing `CateringSecretProtector` AES-GCM (never returned in plaintext).
  - Endpoints: `GET /api/catering/suppliers/templates` (SuperUser CRUD + Portal read), `GET/POST/PUT/DELETE /api/catering/suppliers`, `POST /api/catering/suppliers/{id}/order-guide/import`, `GET /api/catering/suppliers/{id}/products`.

- [ ] **Step 1: Write failing tests in `SupplierConnectorAndValidationTests.cs`**
  - Pin **Review Focus #4**: reject non-HTTPS or private-IP (`127.0.0.1`, `169.254.169.254`, `10.0.0.1`) `ordering_url` with `400`; return `OnlineOrderingReady = false` with exact missing fields when `account_number`, `ship_to_code`, or credentials are absent; reject online PO submission when `OnlineOrderingReady == false`; verify credentials are encrypted at rest and redacted on `GET`.
- [ ] **Step 2: Run `dotnet test` to verify failure**
- [ ] **Step 3: Implement validator, connectors, repository, and `CateringSuppliersController`**
- [ ] **Step 4: Run `dotnet test` to verify pass**

### Task 6.3: Live Recipe Costing, Margin Alerts & Automatic Allergen Roll-Up (`GeekBackend`)

**Files:**
- Create: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Services/Catering/CateringCostingAndAllergens.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Controllers/Catering/CateringItemsController.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Services/Catering/CateringPdf.cs` (pull rolled-up allergens onto Buffet Cards, Dish Labels, and Kitchen sheets)
- Test: `/Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/Catering/CostingAndAllergenRollupTests.cs`

**Interfaces:**
- Produces: `CateringCostingAndAllergens.ComputeItemAsync(itemId)` → `{ ComputedUnitCostCents, GrossMarginPct, MarginAlert, Allergens: Dictionary<string, "contains"|"may_contain"> }`; endpoints for ingredient CRUD & recipe ingredient linking; automatic recalculation when a supplier product's price or allergens update.

- [ ] **Step 1: Write failing tests verifying yield/waste % math, live margin erosion alert when a supplier raises price, and `Contains`/`May Contain` allergen propagation from `supplier_products → ingredients → recipe_ingredients → catering_items`**
- [ ] **Step 2: Run `dotnet test` to verify failure**
- [ ] **Step 3: Implement `CateringCostingAndAllergens`, API endpoints, and `CateringPdf.cs` allergen integration**
- [ ] **Step 4: Run `dotnet test` to verify pass**

### Task 6.4: Consolidated Event-to-PO Generation & Receiving / 3-Way Match into `geek-accounting` (`GeekBackend`)

**Files:**
- Create: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Controllers/Catering/CateringPurchasingController.cs`
- Create: `/Users/jeffmartin/development/GeekBackend/GeekAPI/Services/Catering/CateringPurchasingService.cs`
- Modify: `/Users/jeffmartin/development/GeekBackend/GeekAPI/HttpClients/HttpAccountGoBooks.cs` (add `ListVendorsAsync` and `CreatePurchaseInvoiceAsync` against `geek-accounting` API)
- Test: `/Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/Catering/EventToPoAndReceivingTests.cs`

**Interfaces:**
- Produces: `POST /api/catering/purchasing/plan` (date range / job IDs → aggregated ingredient quantities grouped by preferred supplier with multi-vendor price comparison), `POST /api/catering/purchasing/orders` (creates & submits PO via `ISupplierConnector`), `POST /api/catering/purchasing/orders/{id}/receive` (3-way match flagging quantity/price variances and posting approved bill to `geek-accounting` under `account_go_vendor_id`).

- [ ] **Step 1: Write failing tests for multi-job ingredient aggregation, supplier minimum-order warnings, 3-way price variance detection, and `geek-accounting` AP bill posting**
- [ ] **Step 2: Run `dotnet test` to verify failure**
- [ ] **Step 3: Implement `CateringPurchasingService`, `CateringPurchasingController`, and `HttpAccountGoBooks` vendor/bill methods**
- [ ] **Step 4: Run `dotnet test` to verify pass**

### Task 6.5: Staff UI for Suppliers, Ingredient Costing & Purchasing (`orderstack-catering/web`)

**Files:**
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/lib/catering-suppliers.ts`
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/suppliers/{page,suppliers-client,actions}.tsx` (Predefined directory cards + Custom supplier dialog + inline required-field checklist for Online Ordering Ready + Order Guide CSV upload + `geek-accounting` Vendor picker)
- Create: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/purchasing/{page,purchasing-client,actions}.tsx` (Event-to-PO planner, multi-vendor price compare, PO submit, Receiving & 3-way variance review)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/app/staff/kitchen/recipes/page.tsx` & `menu/` (ingredient builder, yield %, live food cost/margin badge, auto-rolled allergens)
- Test: `/Users/jeffmartin/development/orderstack-catering/web/src/lib/__tests__/supplier-readiness-ui.test.ts`

- [ ] **Step 1: Write failing unit tests for client-side required online-ordering field indicators and multi-vendor cheapest-option selector**
- [ ] **Step 2: Run `npm test` to verify failure**
- [ ] **Step 3: Implement `/staff/suppliers`, `/staff/purchasing`, and recipe ingredient/allergen UI using Sprint 3's `components/ui/*`**
- [ ] **Step 4: Sprint 6 Verification, Commit & Push (`GeekBackend` + `orderstack-catering`)**

Run:
```bash
dotnet test /Users/jeffmartin/development/GeekBackend/GeekBackend.Tests/GeekBackend.Tests.csproj
cd /Users/jeffmartin/development/orderstack-catering/web && npm test && npm run lint && npm run build
```
Commit & push both `GeekBackend` and `orderstack-catering` `main` (verify zero agent trailers).

---

## Sprint 7 — Cross-App Visual Seam Polish (`geek-pos` + `geek-accounting`)

**Sprint Goal:** Ensure merchants navigating from Geek-Cater Settings into Geek-POS PayPal binding or Geek-Accounting connect stay inside the unified Geek Style Guide visual world.

### Task 7.1: Align `geek-pos/web` to Geek Style Guide (`geek-pos`)

**Files:**
- Modify: `/Users/jeffmartin/development/geek-pos/web/src/app/layout.tsx` (load `Sora` 600/700/800 + `Figtree`)
- Modify: `/Users/jeffmartin/development/geek-pos/web/src/app/globals.css` (`#0B162A` canvas, `#132340` cards, `#C83803` accent, `#8C4E2A` hover, `4px` button radius)
- Modify: `/Users/jeffmartin/development/geek-pos/web/src/app/ui.tsx`

- [ ] **Step 1: Verify current build passes baseline**
  - Run: `cd /Users/jeffmartin/development/geek-pos/web && npm run build`
- [ ] **Step 2: Update `layout.tsx`, `globals.css`, and `ui.tsx` to match `/Users/jeffmartin/development/geek-style-guide.html`**
- [ ] **Step 3: Run `npm run lint && npm run build` in `geek-pos/web`**
  - Expected: PASS.

### Task 7.2: Fix `geek-accounting` Connect Card CSS & Copy (`geek-accounting`)

**Files:**
- Modify: `/Users/jeffmartin/development/geek-accounting/src/Web/src/pages/GeekCaterConnect.tsx` (replace undefined `var(--bg-elevated)` with `var(--bg-surface)`; make return copy dynamic for `geek-pos` vs `geek-cater`)
- Modify: `/Users/jeffmartin/development/geek-accounting/src/Web/src/pages/CliAuthorize.tsx` (replace undefined `var(--bg-elevated)` with `var(--bg-surface)`)
- Modify: `/Users/jeffmartin/development/geek-accounting/docs/CHANGELOG.md` (add `### Fixed` bullet under `## [Unreleased]` per `geek-accounting/AGENTS.md`)

- [ ] **Step 1: Update `GeekCaterConnect.tsx`, `CliAuthorize.tsx`, and `docs/CHANGELOG.md`**
- [ ] **Step 2: Run frontend build in `geek-accounting/src/Web`**
  - Run: `cd /Users/jeffmartin/development/geek-accounting/src/Web && pnpm build`
  - Expected: PASS.
- [ ] **Step 3: Sprint 7 Verification, Commit & Push (`geek-pos` + `geek-accounting`)**
  - Commit & push both `geek-pos` and `geek-accounting` `main` (verify `git log -1 --format=%B` contains zero agent trailers).

---

## Sprint 8 (Optional / Deferred) — Repo, Vercel & OAuth Client Rename (`orderstack-catering` → `geek-cater`)

Execute only when ready after Sprints 1–7 are verified in production:

### Task 8.1: Zero-Downtime OAuth Client Cutover & Repo Cleanup

**Files:**
- Modify: `/Users/jeffmartin/development/GeekOAuth/src/GeekOAuth.Server/Infrastructure/OidcPublicClientSeeds.cs` (add `geek-cater-web` alongside `orderstack-catering`, then remove `orderstack-catering` after Vercel env switch)
- Delete: `/Users/jeffmartin/development/orderstack-catering/api/` (unused 17-line `/health` stub)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/src/lib/session.ts` (`ISSUER`, HKDF salt, `oc_*` → `gc_*` cookies)
- Modify: `/Users/jeffmartin/development/orderstack-catering/web/package.json` (`"name": "geek-cater-web"`), `renovate.json` (add `allowedVersions: "<11.0.0"` for `.NET 10 LTS`)
- Modify: `/Users/jeffmartin/development/GeekBackend/Architecture.md` (replace `"OrderStack"` with `"Geek-Cater"`, document `CateringHub`)
- Keep internal DB schema `geek_catering`, `/api/catering/*`, `X-Catering-Business`, and `catering.*` unchanged.

- [ ] **Step 1: Deploy `GeekOAuth` with both `orderstack-catering` and `geek-cater-web` seeded**
- [ ] **Step 2: Switch Vercel `OAUTH_CLIENT_ID=geek-cater-web` + secret, rename Vercel project & GitHub repo to `geek-cater`, deploy `web/`**
- [ ] **Step 3: Remove legacy `orderstack-catering` seed from `GeekOAuth`, run all test suites, commit & push**
