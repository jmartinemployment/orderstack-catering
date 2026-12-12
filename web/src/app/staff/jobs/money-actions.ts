"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CONNECT_FIRST } from "@/lib/catering-api";
import { issueJobInvoice, sendJobInvoiceToBooks, sendPaymentToBooks } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";

function notice(id: string, message: string): never {
  redirect(`/jobs/${id}?notice=${encodeURIComponent(message.slice(0, 300))}`);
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
  if (!sent.ok) notice(id, sent.status === 409 ? sent.detail : `Geek-Accounting did not take the invoice (${sent.status}): ${sent.detail}`);
  notice(id, sent.value.message);
}

/** Issues the booking's draft invoice in Geek-Accounting (Sprint 4.7). */
export async function issueInvoiceInBooks(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/jobs");
  const session = await readSession(await cookies());
  if (!session) notice(id, "The staff session is missing. Sign in again.");
  const issued = await issueJobInvoice(session.accessToken, id);
  if (!issued.ok) notice(id, issued.status === 409 || issued.status === 400 ? issued.detail : `Geek-Accounting did not issue the invoice (${issued.status}): ${issued.detail}`);
  notice(id, issued.value.message);
}
