import { NextRequest, NextResponse } from "next/server";
import { SAMPLE_COOKIE } from "@/lib/sample-mode";
import { writeSession, type Session } from "@/lib/session";

function demoSession(): Session {
  const now = Math.floor(Date.now() / 1000);
  return {
    accessToken: "demo",
    refreshToken: "demo",
    idToken: "demo",
    accessTokenExpiresAt: now + 60 * 60 * 24 * 14,
    user: {
      sub: "demo",
      name: "Demo",
      email: "demo@orderstack.example",
      roles: [],
    },
    demo: true,
  };
}

export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/dashboard", request.url), 303);
  response.headers.set("cache-control", "no-store");
  response.cookies.set(SAMPLE_COOKIE, "", { path: "/", maxAge: 0 });
  await writeSession(response.cookies, request.cookies, demoSession());
  return response;
}
