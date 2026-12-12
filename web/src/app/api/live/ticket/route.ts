import { cookies } from "next/headers";
import { businessHeader } from "@/lib/active-business";
import { oauthConfig } from "@/lib/env";
import { isSameOriginWrite } from "@/lib/same-origin";
import { readSession } from "@/lib/session";

/**
 * A single-use hub ticket for the signed-in person's active business (P1.4). The sealed session's access token stays on this server;
 * the browser receives only the ticket and the hub's address, and connects to GeekAPI directly, so no Vercel function holds a
 * connection open.
 */
export async function POST(request: Request) {
  if (!isSameOriginWrite(request, oauthConfig.appOrigin)) return new Response("Cross-site request refused.", { status: 403 });
  const session = await readSession(await cookies());
  if (!session) return new Response("Sign in.", { status: 401 });
  const response = await fetch(new URL("/api/catering/live/ticket", `${oauthConfig.geekApiUrl}/`), {
    method: "POST",
    headers: { Accept: "application/json", Authorization: `Bearer ${session.accessToken}`, ...(await businessHeader(session.accessToken)) },
    cache: "no-store",
  });
  if (!response.ok) return new Response((await response.text()).slice(0, 300), { status: response.status });
  const body = (await response.json()) as { ticket: string; hubPath: string; expiresInSeconds: number };
  return Response.json(
    { ticket: body.ticket, hubUrl: new URL(body.hubPath, `${oauthConfig.geekApiUrl}/`).toString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
