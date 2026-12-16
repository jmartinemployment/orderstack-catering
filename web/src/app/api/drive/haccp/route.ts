import { cookies } from "next/headers";
import { recordHaccpLog } from "@/lib/catering-operations";
import type { HaccpStage } from "@/lib/haccp-rules";
import { sampleOn } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STAGES: HaccpStage[] = ["kitchen_hold", "dispatch", "delivery"];

/** Driver & kitchen HACCP temperature log endpoint; covered by /sw.js offline outbox on /api/drive/*. */
export async function POST(request: Request) {
  const session = await readSession(await cookies());
  if (!session) return new Response("Sign in.", { status: 401 });
  if (await sampleOn()) return new Response("Demonstration mode does not save live HACCP logs.", { status: 409 });

  const body = (await request.json().catch(() => null)) as {
    jobId?: unknown;
    stage?: unknown;
    itemLabel?: unknown;
    tempF?: unknown;
    targetMinF?: unknown;
    targetMaxF?: unknown;
    correctiveAction?: unknown;
    recordedAt?: unknown;
  } | null;

  const jobId = typeof body?.jobId === "string" ? body.jobId : "";
  const stage = typeof body?.stage === "string" && STAGES.includes(body.stage as HaccpStage) ? (body.stage as HaccpStage) : null;
  const itemLabel = typeof body?.itemLabel === "string" ? body.itemLabel.trim() : "";
  const tempF = typeof body?.tempF === "number" ? body.tempF : Number(body?.tempF);
  if (!ID.test(jobId) || !stage || !itemLabel || Number.isNaN(tempF)) {
    return new Response("Enter a valid job, stage, item name, and temperature.", { status: 400 });
  }

  const saved = await recordHaccpLog(session.accessToken, jobId, {
    stage,
    itemLabel,
    tempF,
    targetMinF: typeof body?.targetMinF === "number" ? body.targetMinF : null,
    targetMaxF: typeof body?.targetMaxF === "number" ? body.targetMaxF : null,
    correctiveAction: typeof body?.correctiveAction === "string" ? body.correctiveAction : null,
    recordedAt: typeof body?.recordedAt === "string" && !Number.isNaN(Date.parse(body.recordedAt)) ? body.recordedAt : null,
  });
  if (!saved.ok) return new Response(saved.detail, { status: saved.status });
  return Response.json(saved.value, { status: 201 });
}
