import { cookies } from "next/headers";
import { stopStep } from "@/lib/catering-production";
import { sampleOn } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Sprint 9.6: On my way or Arrived from a driver's phone, with the time it was tapped (the service worker may send it later). */
export async function POST(request: Request) {
  const session = await readSession(await cookies());
  if (!session) return new Response("Sign in.", { status: 401 });
  if (await sampleOn()) return new Response("The demo book is not saved.", { status: 409 });
  const body = (await request.json().catch(() => null)) as { jobId?: unknown; step?: unknown; at?: unknown } | null;
  const jobId = typeof body?.jobId === "string" ? body.jobId : "";
  const step = body?.step === "on_my_way" || body?.step === "arrived" ? body.step : null;
  const at = typeof body?.at === "string" && !Number.isNaN(Date.parse(body.at)) ? new Date(body.at).toISOString() : null;
  if (!ID.test(jobId) || !step || !at) return new Response("A stop step needs the job, the step and when it happened.", { status: 400 });
  const saved = await stopStep(session.accessToken, jobId, step, at);
  if (!saved.ok) return new Response(saved.detail, { status: saved.status });
  return Response.json(saved.value);
}
