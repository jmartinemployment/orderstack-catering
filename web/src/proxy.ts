import { NextRequest, NextResponse } from "next/server";
import { oauthConfig } from "@/lib/env";
import { clearSession, planSessionWrite, readSession, SESSION_COOKIE } from "@/lib/session";
import { DEFAULT_MIN_VALIDITY_SECONDS, renewSession } from "@/lib/session-renewal";

/**
 * The staff host is the hostname of OAUTH_REDIRECT_URI for this Vercel environment.
 * That host rewrites onto the internal /staff tree. Every other host is the public entry.
 * A staff page without a session is sent to GeekOAuth. Renewal happens here because a Server
 * Component cannot store a rotated refresh token.
 */

function staffHost(): string {
  return new URL(oauthConfig.redirectUri).hostname;
}

export async function proxy(request: NextRequest) {
  const hostname = (request.headers.get("host") ?? "").split(":")[0];
  if (hostname === staffHost()) return staff(request);
  return publicHost(request);
}

function publicHost(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/staff" || pathname.startsWith("/staff/")) {
    const suffix = pathname === "/staff" ? "/" : pathname.slice("/staff".length);
    return NextResponse.redirect(new URL(`${suffix}${search}`, oauthConfig.appOrigin));
  }
  return NextResponse.next();
}

async function staff(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/auth/") || pathname === "/signed-out") return NextResponse.next();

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

function openStaff(request: NextRequest, requestHeaders?: Headers): NextResponse {
  const { pathname } = request.nextUrl;
  const init = requestHeaders ? { request: { headers: requestHeaders } } : undefined;
  if (pathname.startsWith("/api/") || pathname === "/staff" || pathname.startsWith("/staff/")) {
    return NextResponse.next(init);
  }
  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/staff" : `/staff${pathname}`;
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
