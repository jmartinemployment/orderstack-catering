import { NextRequest, NextResponse } from "next/server";
import { oauthConfig } from "@/lib/env";
import { clearSession, planSessionWrite, readSession, SESSION_COOKIE } from "@/lib/session";
import { BUSINESS_COOKIE_NAME } from "@/lib/business-cookie";
import { canonicalHost, PORTAL_ALIAS_HEADER, stripTenantHeaders } from "@/lib/portal-alias";
import { isClientOnly, isSuperUser, scopesIn, todayRedirect } from "@/lib/memberships";
import { DEFAULT_MIN_VALIDITY_SECONDS, renewSession } from "@/lib/session-renewal";

/**
 * DNN-style multi-tenant routing (Sprint 2):
 * 1) Platform Host (geek-cater.geekatyourspot.com): serves marketing /, sandboxed Demonstration mode,
 *    emailed token links (/p/[token], /order/confirmed/[token] resolved server-side), and all
 *    GeekOAuth-authenticated staff, SuperUser, and B2B client portal routes.
 * 2) Custom DNN Parent Portal Alias (e.g. order.xyzcatering.com): strips forged tenant headers, sets
 *    X-Catering-Portal-Alias, and serves public white-label pages only; staff routes and /my-orders
 *    redirect cleanly to the platform host for GeekOAuth sign-in.
 * Platform wildcard subdomains (*.geek-cater.geekatyourspot.com) and /CompanyName paths are retired.
 */

const STAFF_PREFIXES = [
  "/dashboard",
  "/calendar",
  "/jobs",
  "/menu",
  "/quotes",
  "/accounts",
  "/clients",
  "/settings",
  "/kitchen",
  "/drive",
  "/suppliers",
  "/purchasing",
  "/portal-studio",
  "/admin",
  "/reports",
];

function isPublicTokenPage(pathname: string): boolean {
  return pathname === "/p" || pathname.startsWith("/p/") || pathname.startsWith("/order/confirmed/");
}

function isStaffPath(pathname: string): boolean {
  return STAFF_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function platformHost(): string {
  return new URL(oauthConfig.redirectUri).hostname.toLowerCase();
}

export async function proxy(request: NextRequest) {
  const hostname = canonicalHost(request.headers.get("host")) ?? "";
  if (hostname === platformHost()) {
    return handlePlatformHost(request);
  }
  return handlePortalAliasHost(request, hostname);
}

/** Custom DNN Parent Portal Alias (e.g. order.xyzcatering.com): public white-label routes only. */
function handlePortalAliasHost(request: NextRequest, hostname: string): NextResponse {
  const { pathname, search } = request.nextUrl;
  if (
    pathname === "/staff" ||
    pathname.startsWith("/staff/") ||
    isStaffPath(pathname) ||
    pathname === "/my-orders" ||
    pathname.startsWith("/my-orders/") ||
    pathname === "/invite" ||
    pathname.startsWith("/invite/")
  ) {
    const visible = pathname === "/staff" ? "/dashboard" : pathname.startsWith("/staff/") ? pathname.slice("/staff".length) : pathname;
    return NextResponse.redirect(new URL(`${visible}${search}`, oauthConfig.appOrigin));
  }
  const headers = stripTenantHeaders(request.headers);
  if (hostname) headers.set(PORTAL_ALIAS_HEADER, hostname);
  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/portal";
    return NextResponse.rewrite(url, { request: { headers } });
  }
  return NextResponse.next({ request: { headers } });
}

async function handlePlatformHost(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  const cleanHeaders = stripTenantHeaders(request.headers);

  // Public routes on the platform host: marketing home, auth endpoints, driver service worker, and emailed token links.
  if (
    pathname.startsWith("/api/auth/") ||
    pathname === "/signed-out" ||
    pathname === "/sw.js" ||
    pathname === "/" ||
    isPublicTokenPage(pathname)
  ) {
    return NextResponse.next({ request: { headers: cleanHeaders } });
  }

  const session = await readSession(request.cookies);
  const returnTo = `${pathname}${search}`;
  if (!session) return signedOut(request, returnTo, false);

  // Sandboxed Demonstration session: never calls GeekOAuth refresh, serves both Admin and Client demo views.
  if (session.demo) {
    return openPlatformRoute(request, cleanHeaders);
  }

  let renewal;
  try {
    renewal = await renewSession(session, DEFAULT_MIN_VALIDITY_SECONDS);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return openPlatformRoute(request, cleanHeaders);
  }
  if (renewal.kind === "ended") return signedOut(request, returnTo, true);

  const superUser = isSuperUser(renewal.session.accessToken, renewal.session.user.roles);
  const scopes = scopesIn(renewal.session.accessToken, request.cookies.get(BUSINESS_COOKIE_NAME)?.value, superUser);
  if (pathname === "/dashboard") {
    const elsewhere = todayRedirect(scopes);
    if (elsewhere) return withRenewal(request, renewal, NextResponse.redirect(new URL(elsewhere, request.url)));
  }

  // SuperUser-only host console guard.
  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && !superUser) {
    return withRenewal(request, renewal, NextResponse.redirect(new URL("/dashboard", request.url)));
  }

  // Portal clients never open staff screens.
  const staffScreen = isStaffPath(pathname) || pathname === "/staff" || pathname.startsWith("/staff/");
  if (isClientOnly(scopes) && staffScreen) {
    return withRenewal(request, renewal, NextResponse.redirect(new URL("/portal", request.url)));
  }
  if (renewal.kind === "current") return openPlatformRoute(request, cleanHeaders);

  const plan = await planSessionWrite(request.cookies, renewal.session);
  const forwarded = request.cookies.getAll().filter(({ name }) => !name.startsWith(`${SESSION_COOKIE}.`));
  const cookieHeader = [...forwarded.map(({ name, value }) => ({ name, value })), ...plan.set]
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ");
  const headers = stripTenantHeaders(request.headers);
  headers.set("cookie", cookieHeader);
  const response = openPlatformRoute(request, headers);
  for (const { name, value, options } of plan.set) response.cookies.set(name, value, options);
  for (const { name, options } of plan.remove) response.cookies.set(name, "", options);
  return response;
}

async function withRenewal(
  request: NextRequest,
  renewal: { kind: "current" | "renewed"; session: Parameters<typeof planSessionWrite>[1] },
  response: NextResponse,
): Promise<NextResponse> {
  if (renewal.kind === "current") return response;
  const plan = await planSessionWrite(request.cookies, renewal.session);
  for (const { name, value, options } of plan.set) response.cookies.set(name, value, options);
  for (const { name, options } of plan.remove) response.cookies.set(name, "", options);
  return response;
}

function openPlatformRoute(request: NextRequest, requestHeaders: Headers): NextResponse {
  const { pathname } = request.nextUrl;
  const init = { request: { headers: requestHeaders } };
  if (!isStaffPath(pathname)) return NextResponse.next(init);
  const url = request.nextUrl.clone();
  url.pathname = pathname === "/dashboard" ? "/staff" : `/staff${pathname}`;
  return NextResponse.rewrite(url, init);
}

function signedOut(request: NextRequest, returnTo: string, clear: boolean): NextResponse {
  const response = NextResponse.redirect(
    new URL(`/api/auth/login?returnTo=${encodeURIComponent(returnTo)}`, request.url),
  );
  if (clear) clearSession(response.cookies, request.cookies);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
