import { NextResponse } from "next/server";
import { authFailurePage } from "@/lib/auth-failure";
import { startAuthorization } from "@/lib/oauth-client";
import { writeTransaction } from "@/lib/session";

export async function GET() {
  try {
    const { redirectTo, transaction } = await startAuthorization("/dashboard", "demo");
    const response = NextResponse.redirect(redirectTo, 302);
    await writeTransaction(response.cookies, transaction);
    response.headers.set("cache-control", "no-store");
    return response;
  } catch (err) {
    return authFailurePage("Could not start the demo sign-in", err, 502);
  }
}
