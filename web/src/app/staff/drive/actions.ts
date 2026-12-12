"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { recordProof, voidProof } from "@/lib/catering-production";
import { readSession } from "@/lib/session";

function back(date: string, message: string): never {
  redirect(`/drive?date=${encodeURIComponent(date)}&notice=${encodeURIComponent(message.slice(0, 300))}`);
}

function day(form: FormData): string {
  const date = String(form.get("date") ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : ""; // no date: the board opens on the location's today
}

export async function recordDelivery(form: FormData) {
  const date = day(form);
  const id = String(form.get("id") ?? "");
  const receivedBy = String(form.get("receivedBy") ?? "").trim();
  const note = String(form.get("note") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(id)) back(date, "The job is missing. Reload the route.");
  if (receivedBy.length === 0) back(date, "Proof of delivery needs the name of the person who received it.");
  const session = await readSession(await cookies());
  if (!session) back(date, "The staff session is missing. Sign in again.");
  const saved = await recordProof(session.accessToken, id, receivedBy, note || null);
  if (!saved.ok) back(date, `GeekAPI refused the proof (${saved.status}): ${saved.detail}`);
  back(date, `Recorded delivery to ${saved.value.receivedBy}.`);
}

export async function voidDelivery(form: FormData) {
  const date = day(form);
  const id = String(form.get("id") ?? "");
  const reason = String(form.get("reason") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(id)) back(date, "The proof is missing. Reload the route.");
  if (reason.length === 0) back(date, "A void reason is required.");
  const session = await readSession(await cookies());
  if (!session) back(date, "The staff session is missing. Sign in again.");
  const saved = await voidProof(session.accessToken, id, reason);
  if (!saved.ok) back(date, `GeekAPI refused the void (${saved.status}): ${saved.detail}`);
  back(date, "The proof is voided. The row is still stored.");
}
