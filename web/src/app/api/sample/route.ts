import { NextRequest, NextResponse } from "next/server";
import { SAMPLE_COOKIE } from "@/lib/sample-mode";
import { safeReturnTo } from "@/lib/safe-return";

export function GET(request: NextRequest) {
  const on = request.nextUrl.searchParams.get("on") !== "0";
  const destination = on ? "/dashboard" : safeReturnTo(request.nextUrl.searchParams.get("return"));
  const response = NextResponse.redirect(new URL(destination, request.url));
  if (on) {
    response.cookies.set(SAMPLE_COOKIE, "1", {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 14,
    });
  } else {
    response.cookies.set(SAMPLE_COOKIE, "", { path: "/", maxAge: 0 });
  }
  return response;
}
