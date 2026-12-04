import { NextRequest, NextResponse } from "next/server";
import { authFailurePage } from "@/lib/auth-failure";
import { oauthConfig } from "@/lib/env";
import { endSessionUrl } from "@/lib/oauth-client";
import { isSameOriginWrite } from "@/lib/same-origin";
import { SAMPLE_COOKIE } from "@/lib/sample-mode";
import { clearSession, readSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  if (!isSameOriginWrite(request, oauthConfig.appOrigin)) {
    return new NextResponse("Sign-out must be requested from this app.", { status: 403 });
  }

  const session = await readSession(request.cookies);
  const signedOut = new URL("/signed-out", oauthConfig.appOrigin);
  if (!session || session.demo) {
    const response = NextResponse.redirect(signedOut, 303);
    clearSession(response.cookies, request.cookies);
    response.cookies.set(SAMPLE_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  }

  try {
    const response = NextResponse.redirect(await endSessionUrl(session.idToken), 303);
    clearSession(response.cookies, request.cookies);
    response.cookies.set(SAMPLE_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  } catch (err) {
    const response = authFailurePage(
      "Signed out of OrderStack Catering only",
      `GeekOAuth could not be reached to end its session (${err instanceof Error ? err.message || err.name : String(err)}). The next sign-in may not ask for a password until you sign out there.`,
      502,
    );
    clearSession(response.cookies, request.cookies);
    response.cookies.set(SAMPLE_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  }
}
