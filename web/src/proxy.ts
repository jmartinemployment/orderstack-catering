import { NextRequest, NextResponse } from "next/server";
import { oauthConfig } from "@/lib/env";
import { clearSession, planSessionWrite, readSession, SESSION_COOKIE } from "@/lib/session";
import { BUSINESS_COOKIE_NAME } from "@/lib/business-cookie";
import { canonicalHost, CLIENT_TENANT_HEADERS, GUEST_HOST_HEADER, GUEST_SLUG_COOKIE, guestHostFor, isSlug, slugHost } from "@/lib/guest-host";
import { isClientOnly, scopesIn, todayRedirect } from "@/lib/memberships";
import { DEFAULT_MIN_VALIDITY_SECONDS, renewSession } from "@/lib/session-renewal";

/**
 * One Geek-Cater site, at the host of OAUTH_REDIRECT_URI, for staff and clients alike: the sign-in decides whose brand and which pages a
 * person sees. Staff routes rewrite onto the internal /staff tree; a client is sent to Order instead. Order, Quote and Join need a
 * sign-in too. Only the pages a guest opens from an emailed link (a proposal, an order's confirmation) are public; the link names the
 * business with ?c={slug}. Renewal happens here because a Server Component cannot store a rotated refresh token.
 */

const STAFF_PREFIXES = ["/dashboard", "/calendar", "/jobs", "/menu", "/quotes", "/accounts", "/clients", "/settings", "/kitchen", "/drive", "/businesses", "/reports"];

/** Pages a guest opens from an emailed link: public, for the business the link names. */
function isLinkPage(pathname: string): boolean {
  return pathname === "/p" || pathname.startsWith("/p/") || pathname.startsWith("/order/confirmed/");
}

function isStaffPath(pathname: string): boolean {
  return STAFF_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function staffHost(): string {
  return new URL(oauthConfig.redirectUri).hostname;
}

export async function proxy(request: NextRequest) {
  const hostname = (request.headers.get("host") ?? "").split(":")[0];
  if (hostname === staffHost()) {
    if (isLinkPage(request.nextUrl.pathname)) return linkPage(request);
    return staff(request);
  }
  return publicHost(request);
}

/** Request headers with any tenant header a client sent removed; only the proxy names a business. */
function withoutTenantHeaders(source: Headers): Headers {
  const headers = new Headers(source);
  for (const name of CLIENT_TENANT_HEADERS) headers.delete(name);
  return headers;
}

/**
 * A page opened from an emailed link: the business is the one ?c={slug} names, or the one the last such link named (a cookie), so the
 * pages the link leads to (the PDF, "Show the current version") stay on it.
 */
function linkPage(request: NextRequest): NextResponse {
  const named = request.nextUrl.searchParams.get("c");
  const slug = isSlug(named) ? named : request.cookies.get(GUEST_SLUG_COOKIE)?.value;
  const headers = withoutTenantHeaders(request.headers);
  if (isSlug(slug)) headers.set(GUEST_HOST_HEADER, slugHost(slug));
  const response = NextResponse.next({ request: { headers } });
  if (isSlug(named)) {
    response.cookies.set(GUEST_SLUG_COOKIE, named, {
      httpOnly: true,
      secure: oauthConfig.cookieSecure,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}

/**
 * The request as the guest pages see it: any tenant header the client sent is removed, and the business is named only by the verified
 * Host. GeekAPI answers 404 for a host its table does not hold, and the page then shows not found.
 */
function guestRequest(request: NextRequest): NextResponse {
  const headers = new Headers(request.headers);
  for (const name of CLIENT_TENANT_HEADERS) headers.delete(name);
  const host = canonicalHost(request.headers.get("host"));
  if (host) headers.set(GUEST_HOST_HEADER, guestHostFor(host, process.env.NODE_ENV === "development"));
  return NextResponse.next({ request: { headers } });
}

function publicHost(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/staff" || pathname.startsWith("/staff/") || isStaffPath(pathname)) {
    const visible = pathname === "/staff" ? "/dashboard" : pathname.startsWith("/staff/") ? pathname.slice("/staff".length) : pathname;
    return NextResponse.redirect(new URL(`${visible}${search}`, oauthConfig.appOrigin));
  }
  return guestRequest(request);
}

async function staff(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  // The driver's service worker (Sprint 9.6) is a public file; it must stay at the site root to control the stop page.
  if (pathname.startsWith("/api/auth/") || pathname === "/signed-out" || pathname === "/sw.js" || pathname === "/") {
    return NextResponse.next({ request: { headers: withoutTenantHeaders(request.headers) } });
  }

  const session = await readSession(request.cookies);
  const returnTo = `${pathname}${search}`;
  if (!session) return signedOut(request, returnTo, false);

  let renewal;
  try {
    renewal = await renewSession(session, DEFAULT_MIN_VALIDITY_SECONDS);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return openStaff(request);
  }
  if (renewal.kind === "ended") return signedOut(request, returnTo, true);

  // Drivers start on Drive, kitchen staff on Kitchen, and clients on Order; Today is for sales and admins.
  const scopes = scopesIn(renewal.session.accessToken, request.cookies.get(BUSINESS_COOKIE_NAME)?.value);
  if (pathname === "/dashboard") {
    const elsewhere = todayRedirect(scopes);
    if (elsewhere) return withRenewal(request, renewal, NextResponse.redirect(new URL(elsewhere, request.url)));
  }
  // A client never opens a staff screen; GeekAPI refuses their data there anyway.
  // Starting a business of their own (/businesses/new) stays open to anyone signed in.
  const staffScreen = (isStaffPath(pathname) && !pathname.startsWith("/businesses")) || pathname === "/staff" || pathname.startsWith("/staff/");
  if (isClientOnly(scopes) && staffScreen) {
    return withRenewal(request, renewal, NextResponse.redirect(new URL("/order", request.url)));
  }
  if (renewal.kind === "current") return openStaff(request);

  const plan = await planSessionWrite(request.cookies, renewal.session);
  const forwarded = request.cookies.getAll().filter(({ name }) => !name.startsWith(`${SESSION_COOKIE}.`));
  const cookieHeader = [...forwarded.map(({ name, value }) => ({ name, value })), ...plan.set]
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ");
  const headers = new Headers(request.headers);
  headers.set("cookie", cookieHeader);
  const response = openStaff(request, headers);
  for (const { name, value, options } of plan.set) response.cookies.set(name, value, options);
  for (const { name, options } of plan.remove) response.cookies.set(name, "", options);
  return response;
}

/** A response that leaves the staff page (a redirect) still stores a session that was just renewed. */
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

function openStaff(request: NextRequest, requestHeaders?: Headers): NextResponse {
  const { pathname } = request.nextUrl;
  const init = { request: { headers: withoutTenantHeaders(requestHeaders ?? request.headers) } };
  // Order, Quote, Join, the web's own API routes and the /staff tree itself are served where they are.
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
