import { NextRequest, NextResponse } from "next/server";
import { SAMPLE_COOKIE } from "@/lib/sample-mode";
import { safeReturnTo } from "@/lib/safe-return";

export function GET(request: NextRequest) {
  const destination = safeReturnTo(request.nextUrl.searchParams.get("return"));
  const response = NextResponse.redirect(new URL(destination, request.url));
  response.cookies.set(SAMPLE_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
