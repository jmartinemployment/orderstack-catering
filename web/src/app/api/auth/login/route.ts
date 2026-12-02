import { NextRequest, NextResponse } from "next/server";
import { authFailurePage } from "@/lib/auth-failure";
import { startAuthorization } from "@/lib/oauth-client";
import { safeReturnTo } from "@/lib/safe-return";
import { writeTransaction } from "@/lib/session";

export async function GET(request: NextRequest) {
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get("returnTo"));
  try {
    const { redirectTo, transaction } = await startAuthorization(returnTo);
    const response = NextResponse.redirect(redirectTo, 302);
    await writeTransaction(response.cookies, transaction);
    response.headers.set("cache-control", "no-store");
    return response;
  } catch (err) {
    return authFailurePage("Could not start sign-in", err, 502);
  }
}
