import { cookies } from "next/headers";
import { recordStopProof, startProofUpload } from "@/lib/catering-production";
import { sampleOn } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BYTES = 4 * 1024 * 1024;

function number(form: FormData, name: string): number | null {
  const raw = String(form.get(name) ?? "").trim();
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

/** Puts one file into storage through a signed link (P1.5) and answers its key; GeekAPI never carries the bytes. */
async function upload(accessToken: string, purpose: "proof" | "signature", file: File): Promise<{ key: string } | { error: string; status: number }> {
  if (file.size > MAX_BYTES) return { error: "The photo is larger than 4 MB.", status: 413 };
  const started = await startProofUpload(accessToken, purpose, file.type);
  if (!started.ok) return { error: started.detail, status: started.status };
  const put = await fetch(started.value.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: await file.arrayBuffer() });
  if (!put.ok) return { error: `The file store refused the ${purpose === "proof" ? "photo" : "signature"} (${put.status}).`, status: 502 };
  return { key: started.value.key };
}

/**
 * Sprint 9.6: Delivered from a driver's phone: who received it, the photo and an optional signature, the food temperatures (a note when
 * one is unsafe), and the time the driver tapped Delivered, which stands even when the phone sends it later.
 */
export async function POST(request: Request) {
  const session = await readSession(await cookies());
  if (!session) return new Response("Sign in.", { status: 401 });
  if (await sampleOn()) return new Response("The demo book is not saved.", { status: 409 });
  const form = await request.formData().catch(() => null);
  if (!form) return new Response("A delivery proof is required.", { status: 400 });
  const jobId = String(form.get("jobId") ?? "");
  const at = String(form.get("at") ?? "");
  const receivedBy = String(form.get("receivedBy") ?? "").trim();
  if (!ID.test(jobId) || Number.isNaN(Date.parse(at))) return new Response("The stop is missing. Reload it.", { status: 400 });
  if (!receivedBy) return new Response("Proof of delivery needs the name of the person who received it.", { status: 400 });

  const photo = form.get("photo");
  const signature = form.get("signature");
  let photoKey: string | null = null;
  let signatureKey: string | null = null;
  if (photo instanceof File && photo.size > 0) {
    const stored = await upload(session.accessToken, "proof", photo);
    if ("error" in stored) return new Response(stored.error, { status: stored.status });
    photoKey = stored.key;
  }
  if (signature instanceof File && signature.size > 0) {
    const stored = await upload(session.accessToken, "signature", signature);
    if ("error" in stored) return new Response(stored.error, { status: stored.status });
    signatureKey = stored.key;
  }
  const saved = await recordStopProof(session.accessToken, jobId, {
    receivedBy,
    note: String(form.get("note") ?? "").trim() || null,
    deliveredAt: new Date(at).toISOString(),
    photoKey,
    signatureKey,
    coldTempF: number(form, "coldTempF"),
    hotTempF: number(form, "hotTempF"),
    tempNote: String(form.get("tempNote") ?? "").trim() || null,
  });
  if (!saved.ok) return new Response(saved.detail, { status: saved.status });
  return Response.json(saved.value);
}
