import { cookies } from "next/headers";
import { searchCatering } from "@/lib/catering-frame";
import { readSession } from "@/lib/session";

/** The staff frame's search box (Sprint 2.1). The session's access token stays on this server; the browser gets only the results. */
export async function GET(request: Request) {
  const session = await readSession(await cookies());
  if (!session) return new Response("Sign in.", { status: 401 });
  const q = new URL(request.url).searchParams.get("q") ?? "";
  const found = await searchCatering(session.accessToken, q);
  if (!found.ok) return new Response(found.detail, { status: found.status });
  return Response.json(found.value, { headers: { "Cache-Control": "no-store" } });
}
