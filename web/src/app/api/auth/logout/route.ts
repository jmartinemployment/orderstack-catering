import { NextRequest, NextResponse } from "next/server";
import { authFailurePage } from "@/lib/auth-failure";
import { BUSINESS_COOKIE_NAME } from "@/lib/business-cookie";
import { oauthConfig } from "@/lib/env";
import { LOCATION_COOKIE } from "@/lib/location-preference";
import { endSessionUrl } from "@/lib/oauth-client";
import { isSameOriginWrite } from "@/lib/same-origin";
import { SAMPLE_COOKIE } from "@/lib/sample-mode";
import { clearSession, readSession } from "@/lib/session";
import { DEMO_VIEW_COOKIE } from "@/app/api/auth/demo/route";

function clearAllAuthCookies(response: NextResponse, request: NextRequest) {
  clearSession(response.cookies, request.cookies);
  const expired = { path: "/", maxAge: 0, httpOnly: true, secure: oauthConfig.cookieSecure, sameSite: "lax" as const };
  response.cookies.set(SAMPLE_COOKIE, "", expired);
  response.cookies.set(BUSINESS_COOKIE_NAME, "", expired);
  response.cookies.set(LOCATION_COOKIE, "", expired);
  response.cookies.set(DEMO_VIEW_COOKIE, "", expired);
  response.cookies.set("gc_c", "", expired);
}

export async function POST(request: NextRequest) {
  if (!isSameOriginWrite(request, oauthConfig.appOrigin)) {
    return new NextResponse("Sign-out must be requested from this app.", { status: 403 });
  }

  const session = await readSession(request.cookies);
  const signedOut = new URL("/signed-out", oauthConfig.appOrigin);
  if (!session || session.demo) {
    const response = NextResponse.redirect(signedOut, 303);
    clearAllAuthCookies(response, request);
    return response;
  }

  try {
    const response = NextResponse.redirect(await endSessionUrl(session.idToken), 303);
    clearAllAuthCookies(response, request);
    return response;
  } catch (err) {
    const response = authFailurePage(
      "Signed out of Geek-Cater only",
      `The sign-in service could not be reached to end its session (${err instanceof Error ? err.message || err.name : String(err)}).`,
      502,
    );
    clearAllAuthCookies(response, request);
    return response;
  }
}
