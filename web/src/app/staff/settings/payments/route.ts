import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { connectPayments, refreshPayments } from "@/lib/catering-api";
import { readSession } from "@/lib/session";
import { paymentsReturnUrl } from "@/lib/payments-return";

/**
 * Where Geek-POS and PayPal send the admin back (Track P3.3). The address only says something happened: after the owner approved
 * Geek-Cater in Geek-POS, GeekAPI confirms the binding with Geek-POS itself and carries on to PayPal; after PayPal, GeekAPI reads where
 * the account stands. Either way Settings › Payments then says so.
 */
export async function GET(request: NextRequest) {
  const back = (message: string) => {
    const url = new URL("/settings", request.url);
    url.searchParams.set("notice", message.slice(0, 300));
    url.hash = "payments";
    return NextResponse.redirect(url);
  };
  const session = await readSession(await cookies());
  if (!session) return back("The staff session is missing. Sign in again, then connect payments.");
  const params = request.nextUrl.searchParams;

  if (params.has("binding_request")) {
    if (params.get("status") !== "approved") return back("Geek-Cater was not approved in Geek-POS, so payments are not connected.");
    const next = await connectPayments(session.accessToken, await paymentsReturnUrl());
    if (!next.ok) return back(next.status === 409 || next.status === 400 ? next.detail : `Payments could not be connected (${next.status}): ${next.detail}`);
    return next.value.redirectUrl ? NextResponse.redirect(next.value.redirectUrl) : back("Payments are connected.");
  }

  const status = await refreshPayments(session.accessToken);
  if (!status.ok) return back(`Geek-POS could not say how the payment account stands (${status.status}): ${status.detail}`);
  return back(status.value.ready
    ? "Payments are connected: this business can take card and PayPal payments."
    : `PayPal is not finished yet${status.value.detail ? `: ${status.value.detail}` : "."} This page updates when it is.`);
}
