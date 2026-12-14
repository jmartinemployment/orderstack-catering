import { NextRequest, NextResponse } from "next/server";
import { oauthConfig } from "@/lib/env";
import { clearSession, planSessionWrite, readSession, SESSION_COOKIE } from "@/lib/session";
import { BUSINESS_COOKIE_NAME } from "@/lib/business-cookie";
import { canonicalHost, CLIENT_TENANT_HEADERS, GUEST_HOST_HEADER, guestHostFor } from "@/lib/guest-host";
import { scopesIn, todayRedirect } from "@/lib/memberships";
import { DEFAULT_MIN_VALIDITY_SECONDS, renewSession } from "@/lib/session-renewal";

/**
 * The callback host is the hostname of OAUTH_REDIRECT_URI. Marketing pages stay on that host.
 * Dashboard and the other staff routes rewrite onto the internal /staff tree and require a session.
 * Renewal happens here because a Server Component cannot store a rotated refresh token.
 */

const STAFF_PREFIXES = ["/dashboard", "/calendar", "/jobs", "/menu", "/quotes", "/accounts", "/settings", "/kitchen", "/drive", "/businesses", "/reports"];

/** The guest pages: they resolve their business from the host, so they never open on the staff host. */
function isGuestPage(pathname: string): boolean {
  return (
    pathname === "/order" ||
    pathname.startsWith("/order/") ||
    pathname === "/quote" ||
    pathname.startsWith("/quote/") ||
    pathname === "/p" ||
    pathname.startsWith("/p/")
  );
}

function isMarketing(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/order" ||
    pathname.startsWith("/order/") ||
    pathname === "/quote" ||
    pathname.startsWith("/quote/") ||
    pathname === "/p" ||
    pathname.startsWith("/p/")
  );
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
    // A guest page on the staff host would have to guess a business; it is not served there.
    if (isGuestPage(request.nextUrl.pathname)) return notFound();
    return staff(request);
  }
  return publicHost(request);
}

function notFound(): NextResponse {
  return new NextResponse("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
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
  if (pathname.startsWith("/api/auth/") || pathname === "/signed-out" || pathname === "/sw.js" || isMarketing(pathname)) return NextResponse.next();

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

  // Drivers start on Drive and kitchen staff on Kitchen; Today is for sales and admins.
  if (pathname === "/dashboard") {
    const elsewhere = todayRedirect(scopesIn(renewal.session.accessToken, request.cookies.get(BUSINESS_COOKIE_NAME)?.value));
    if (elsewhere) return withRenewal(request, renewal, NextResponse.redirect(new URL(elsewhere, request.url)));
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
  const init = requestHeaders ? { request: { headers: requestHeaders } } : undefined;
  if (pathname.startsWith("/api/") || pathname === "/staff" || pathname.startsWith("/staff/")) {
    return NextResponse.next(init);
  }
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
