"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CONNECT_FIRST } from "@/lib/catering-api";
import { recordPayment, sendJobInvoiceToBooks, sendPaymentToBooks, voidPayment } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";

function notice(id: string, message: string): never {
  redirect(`/jobs/${id}?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

function cents(raw: string): number | null {
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const [dollars, fraction = ""] = raw.split(".");
  return Number(dollars) * 100 + Number(fraction.padEnd(2, "0"));
}

export async function takeDeposit(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/jobs");
  const amount = cents(String(form.get("amount") ?? "").trim());
  if (amount === null || amount <= 0) notice(id, "The deposit is not an amount.");
  const session = await readSession(await cookies());
  if (!session) notice(id, "The staff session is missing. Sign in again.");
  const saved = await recordPayment(session.accessToken, id, amount, "deposit");
  if (!saved.ok) notice(id, `GeekAPI refused the deposit (${saved.status}): ${saved.detail}`);
  notice(id, "The deposit is recorded. The job revision did not change.");
}

export async function voidDeposit(form: FormData) {
  const jobId = String(form.get("jobId") ?? "");
  const paymentId = String(form.get("paymentId") ?? "");
  const reason = String(form.get("reason") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(jobId) || !/^[0-9a-f-]{36}$/i.test(paymentId)) redirect("/jobs");
  if (!reason) notice(jobId, "A void needs a reason.");
  const session = await readSession(await cookies());
  if (!session) notice(jobId, "The staff session is missing. Sign in again.");
  const saved = await voidPayment(session.accessToken, paymentId, reason);
  if (!saved.ok) notice(jobId, `GeekAPI refused the void (${saved.status}): ${saved.detail}`);
  notice(jobId, "The payment is void. It is still on the job.");
}

/** Sends a payment Geek-Accounting does not have yet (P2.4). */
export async function sendPaymentAgain(form: FormData) {
  const jobId = String(form.get("jobId") ?? "");
  const paymentId = String(form.get("paymentId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(jobId) || !/^[0-9a-f-]{36}$/i.test(paymentId)) redirect("/jobs");
  const session = await readSession(await cookies());
  if (!session) notice(jobId, "The staff session is missing. Sign in again.");
  const sent = await sendPaymentToBooks(session.accessToken, jobId, paymentId);
  if (!sent.ok) notice(jobId, sent.status === 412 ? CONNECT_FIRST : `Geek-Accounting did not take the payment (${sent.status}): ${sent.detail}`);
  notice(jobId, sent.value.accountGoUnappliedCents ? "The payment is a customer advance in Geek-Accounting, applied once the invoice is issued." : "The payment is in Geek-Accounting and applied to the invoice.");
}

export async function sendInvoiceToBooks(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/jobs");
  const session = await readSession(await cookies());
  if (!session) notice(id, "The staff session is missing. Sign in again.");
  const sent = await sendJobInvoiceToBooks(session.accessToken, id);
  if (!sent.ok) notice(id, `Geek-Accounting did not take the invoice (${sent.status}): ${sent.detail}`);
  const label = sent.value.accountGoNumber ?? sent.value.accountGoId;
  notice(id, `Draft invoice ${label} is in Geek-Accounting for revision ${sent.value.revision}. Issue it there.`);
}
