import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { completeAccountingConnect } from "@/lib/catering-api";
import { readSession } from "@/lib/session";

/**
 * Where Geek-Accounting sends the admin back after the consent handshake (P2.1). The request id in the address is only a pointer:
 * GeekAPI asks Geek-Accounting for that request's outcome and records the workspace only when it was approved for this business.
 */
export async function GET(request: NextRequest) {
  const back = (message: string) => {
    const url = new URL("/settings", request.url);
    url.searchParams.set("notice", message.slice(0, 300));
    url.hash = "geek-accounting";
    return NextResponse.redirect(url);
  };
  const requestId = request.nextUrl.searchParams.get("request_id");
  if (!requestId || !/^[A-Za-z0-9_-]{1,128}$/.test(requestId)) return back("Geek-Accounting sent no connect request back.");
  const session = await readSession(await cookies());
  if (!session) return back("The staff session is missing. Sign in again, then connect Geek-Accounting.");
  const done = await completeAccountingConnect(session.accessToken, requestId);
  if (!done.ok) return back(done.status === 400 ? done.detail : `Geek-Accounting could not confirm the connection (${done.status}): ${done.detail}`);
  return back(`Connected to the Geek-Accounting workspace ${done.value.orgName ?? ""}.`.replace(" .", "."));
}
