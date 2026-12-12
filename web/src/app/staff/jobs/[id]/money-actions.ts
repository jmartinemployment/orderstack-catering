"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CONNECT_FIRST } from "@/lib/catering-api";
import { getJob, updateJob } from "@/lib/catering-jobs";
import { posCapture, posCheckout, recordPayment, refundPosPayment, type PosCheckout } from "@/lib/catering-ledger";
import { cents, parseCharges } from "@/lib/charges-form";
import { readSession } from "@/lib/session";

const ID = /^[0-9a-f-]{36}$/i;

function back(id: string, message: string): never {
  redirect(`/jobs/${id}?tab=money&notice=${encodeURIComponent(message.slice(0, 300))}`);
}

/** Saves the job's charges (Sprint 4.1). Charges are a price change, so the save makes a new revision. */
export async function saveCharges(form: FormData) {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  if (!ID.test(id) || !/^\d+$/.test(versionRaw)) redirect("/jobs?notice=The%20job%20version%20is%20missing.");
  const parsed = parseCharges(form);
  if (!parsed.ok) back(id, parsed.detail);
  const session = await readSession(await cookies());
  if (!session) back(id, "The staff session is missing. Sign in again.");
  const job = await getJob(session.accessToken, id);
  if (!job.ok) back(id, `GeekAPI refused the job (${job.status}): ${job.detail}`);
  const row = job.value;
  const saved = await updateJob(session.accessToken, id, Number(versionRaw), {
    serviceStyle: row.serviceStyle,
    guestCount: row.guestCount,
    venue: row.venue,
    dietaryNotes: row.dietaryNotes,
    kitchenReadyAt: row.kitchenReadyAt,
    driverPickupAt: row.driverPickupAt,
    deliverByAt: row.deliverByAt,
    serveEndAt: row.serveEndAt,
    status: row.status,
    charges: parsed.value,
  });
  if (!saved.ok && saved.status === 409) back(id, "Someone changed the job first. The Money tab now shows it as it is; set the charges again.");
  if (!saved.ok) back(id, `GeekAPI refused the charges (${saved.status}): ${saved.detail}`);
  back(id, saved.value.revision === row.revision ? "The charges are unchanged." : `Charges saved as revision ${saved.value.revision}.`);
}

/**
 * Record payment (Sprint 4.3): until Geek-POS takes payments, staff record one here and GeekAPI writes it to Geek-Accounting as a
 * receipt. Catering keeps no ledger of its own; the schedule shows what it paid.
 */
export type CardCheckout = { ok: true; checkout: PosCheckout } | { ok: false; message: string };

/** P3.7: opens a Geek-POS checkout for a card taken by phone; the card itself goes into PayPal's hosted fields, never here. */
export async function startCardCheckout(jobId: string, amountCents: number): Promise<CardCheckout> {
  if (!ID.test(jobId) || !Number.isInteger(amountCents) || amountCents <= 0) return { ok: false, message: "Name an amount to take." };
  const session = await readSession(await cookies());
  if (!session) return { ok: false, message: "The staff session is missing. Sign in again." };
  const opened = await posCheckout(session.accessToken, jobId, amountCents);
  return opened.ok ? { ok: true, checkout: opened.value } : { ok: false, message: opened.detail || `Geek-POS refused (${opened.status}).` };
}

/** P3.7: PayPal approved the card; capture it. The payment shows Paid (settling) at once. */
export async function captureCardCheckout(jobId: string, sessionId: string): Promise<{ ok: boolean; message: string }> {
  if (!ID.test(jobId) || !ID.test(sessionId)) return { ok: false, message: "That checkout is not valid." };
  const session = await readSession(await cookies());
  if (!session) return { ok: false, message: "The staff session is missing. Sign in again." };
  const captured = await posCapture(session.accessToken, jobId, sessionId);
  if (!captured.ok) return { ok: false, message: captured.detail || `The card was not charged (${captured.status}).` };
  return {
    ok: true,
    message: captured.value.status === "pending"
      ? "PayPal is still clearing the payment; it shows here when it completes."
      : `Charged ${captured.value.methodSummary ?? "the card"}. It is Paid (settling) until Geek-Accounting has its receipt.`,
  };
}

/** P3.6: refunds a card or PayPal payment in full or part, with a reason. A captured payment is refunded, never voided. */
export async function refundPayment(form: FormData) {
  const id = String(form.get("id") ?? "");
  const paymentId = String(form.get("paymentId") ?? "");
  if (!ID.test(id) || !ID.test(paymentId)) redirect("/jobs");
  const raw = String(form.get("amount") ?? "").trim();
  const amount = raw === "" ? null : cents(raw);
  if (raw !== "" && (amount === null || amount <= 0)) back(id, "The refund is not an amount.");
  const reason = String(form.get("reason") ?? "").trim();
  if (!reason) back(id, "Say why the payment is refunded.");
  const session = await readSession(await cookies());
  if (!session) back(id, "The staff session is missing. Sign in again.");
  const refunded = await refundPosPayment(session.accessToken, id, paymentId, amount, reason);
  if (!refunded.ok) back(id, refunded.detail || `The refund was refused (${refunded.status}).`);
  back(id, "Refunded. The balance moved, and Geek-Accounting gets the refund from Geek-POS.");
}

export async function recordInstallmentPayment(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!ID.test(id)) redirect("/jobs");
  const amount = cents(String(form.get("amount") ?? ""));
  if (amount === null || amount <= 0) back(id, "The payment is not an amount.");
  const purpose = form.get("purpose") === "deposit" ? "deposit" : "balance";
  const session = await readSession(await cookies());
  if (!session) back(id, "The staff session is missing. Sign in again.");
  const saved = await recordPayment(session.accessToken, id, amount, purpose);
  if (!saved.ok) back(id, saved.status === 412 ? CONNECT_FIRST : `GeekAPI refused the payment (${saved.status}): ${saved.detail}`);
  back(id, saved.value.accountGoReceiptId
    ? `The payment is receipt ${saved.value.accountGoReceiptId} in Geek-Accounting.`
    : "The payment is recorded; it goes to Geek-Accounting when it answers.");
}
