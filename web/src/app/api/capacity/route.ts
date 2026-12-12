import { cookies } from "next/headers";
import { getCapacity } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

/** The capacity meter (Sprint 2.6): asked when staff choose a date, never polled. The access token stays on this server. */
export async function GET(request: Request) {
  const session = await readSession(await cookies());
  if (!session) return new Response("Sign in.", { status: 401 });
  const params = new URL(request.url).searchParams;
  const locationId = params.get("locationId") ?? "";
  const date = params.get("date") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(locationId) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return new Response("A location and a date are required.", { status: 400 });
  const found = await getCapacity(session.accessToken, locationId, date);
  if (!found.ok) return new Response(found.detail, { status: found.status });
  return Response.json(found.value, { headers: { "Cache-Control": "no-store" } });
}
