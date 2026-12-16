import { NextRequest, NextResponse } from "next/server";
import { BUSINESS_COOKIE_NAME } from "@/lib/business-cookie";
import { oauthConfig } from "@/lib/env";
import { writeSession } from "@/lib/session";

const DEMO_BUSINESS_ID = "c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11";
export const DEMO_VIEW_COOKIE = "gc_demo_view";

/**
 * Launches a sandboxed Demonstration session for Brickell Table Catering (DEMO_BUSINESS_ID) without
 * requiring GeekOAuth registration or touching live database records. Supports ?view=admin (default)
 * or ?view=client to preview the white-label client portal.
 */
async function startDemo(request: NextRequest) {
  const view = request.nextUrl.searchParams.get("view") === "client" ? "client" : "admin";
  const destination = view === "client" ? "/portal" : "/dashboard";
  const response = NextResponse.redirect(new URL(destination, request.url), 303);

  const farFuture = Math.floor(Date.now() / 1000) + 60 * 60 * 8;
  await writeSession(response.cookies, request.cookies, {
    accessToken: "demo-sandbox-token",
    refreshToken: "demo-sandbox-refresh",
    idToken: "demo-sandbox-id",
    accessTokenExpiresAt: farFuture,
    user: {
      sub: "demo-sandbox-user",
      name: "Demonstration User",
      email: "demo@geekatyourspot.com",
      roles: ["demonstration"],
    },
    demo: true,
  });

  const cookieOpts = {
    httpOnly: true as const,
    secure: oauthConfig.cookieSecure,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 8,
  };
  response.cookies.set(BUSINESS_COOKIE_NAME, DEMO_BUSINESS_ID, cookieOpts);
  response.cookies.set(DEMO_VIEW_COOKIE, view, cookieOpts);
  return response;
}

export async function GET(request: NextRequest) {
  return startDemo(request);
}

export async function POST(request: NextRequest) {
  return startDemo(request);
}
