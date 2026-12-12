import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { connectPayments } from "@/lib/catering-api";
import { paymentsReturnUrl } from "@/lib/payments-return";
import { readSession } from "@/lib/session";

/**
 * Connect payments (Track P3.3), opened in its own tab so Settings stays where it is. GeekAPI answers the next step: Geek-POS, where
 * the owner approves Geek-Cater for this business, or PayPal, where the merchant connects its account. Both come back to
 * /settings/payments, which carries on or says how it stands.
 */
export async function POST(request: NextRequest) {
  const back = (message: string) => {
    const url = new URL("/settings", request.url);
    url.searchParams.set("notice", message.slice(0, 300));
    url.hash = "payments";
    return NextResponse.redirect(url, 303);
  };
  if (request.headers.get("sec-fetch-site") === "cross-site") return new NextResponse("Connect payments from Settings.", { status: 403 });
  const session = await readSession(await cookies());
  if (!session) return back("The staff session is missing. Sign in again, then connect payments.");
  const next = await connectPayments(session.accessToken, await paymentsReturnUrl());
  if (!next.ok) return back(next.status === 409 || next.status === 400 ? next.detail : `Payments could not be connected (${next.status}): ${next.detail}`);
  if (!next.value.redirectUrl) return back("Payments are connected.");
  return NextResponse.redirect(next.value.redirectUrl, 303);
}

