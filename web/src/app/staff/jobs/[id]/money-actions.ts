"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CONNECT_FIRST } from "@/lib/catering-api";
import { getJob, updateJob, type Charges } from "@/lib/catering-jobs";
import { recordPayment } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";

const ID = /^[0-9a-f-]{36}$/i;

function back(id: string, message: string): never {
  redirect(`/jobs/${id}?tab=money&notice=${encodeURIComponent(message.slice(0, 300))}`);
}

/** Dollars typed as "12" or "12.50" to cents; null when it is not an amount. */
function cents(raw: string): number | null {
  const text = raw.trim().replace(/^\$/, "");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** A percent typed as "18" or "12.5" to parts per million; null when it is not a percent. */
function ppm(raw: string): number | null {
  const text = raw.trim().replace(/%$/, "");
  if (!/^\d+(\.\d{1,4})?$/.test(text)) return null;
  const value = Math.round(Number(text) * 10_000);
  return value <= 1_000_000 ? value : null;
}

/** Reads the charges editor's form (Sprint 4.1). An empty percent or amount means that charge is off. */
function parseCharges(form: FormData): { ok: true; value: Charges } | { ok: false; detail: string } {
  const text = (name: string, fallback: string) => String(form.get(name) ?? "").trim().slice(0, 60) || fallback;
  const on = (name: string) => form.get(name) === "on";
  const charges: Charges = { fees: [] };

  const service = String(form.get("servicePercent") ?? "").trim();
  if (service) {
    const rate = ppm(service);
    if (rate === null) return { ok: false, detail: "The service charge is a percent from 0 to 100." };
    charges.serviceCharge = { label: text("serviceLabel", "Service charge"), ratePpm: rate, taxable: on("serviceTaxable") };
  }
  const gratuity = String(form.get("gratuityPercent") ?? "").trim();
  if (gratuity) {
    const rate = ppm(gratuity);
    if (rate === null) return { ok: false, detail: "The gratuity is a percent from 0 to 100." };
    charges.gratuity = {
      label: text("gratuityLabel", "Gratuity"), ratePpm: rate, taxable: on("gratuityTaxable"),
      separatelyStated: on("gratuitySeparate"), paidToStaff: on("gratuityStaff"),
    };
  }
  const discount = String(form.get("discountValue") ?? "").trim();
  if (discount) {
    const label = text("discountLabel", "Discount");
    if (form.get("discountKind") === "amount") {
      const amount = cents(discount);
      if (amount === null) return { ok: false, detail: "The discount is an amount in dollars." };
      charges.discount = { label, amountCents: amount };
    } else {
      const rate = ppm(discount);
      if (rate === null) return { ok: false, detail: "The discount is a percent from 0 to 100." };
      charges.discount = { label, ratePpm: rate };
    }
  }
  const labels = form.getAll("feeLabel").map(String);
  const amounts = form.getAll("feeAmount").map(String);
  for (let i = 0; i < labels.length; i++) {
    const label = labels[i].trim().slice(0, 60);
    const raw = (amounts[i] ?? "").trim();
    if (!label && !raw) continue;
    const amount = cents(raw);
    if (!label || amount === null) return { ok: false, detail: "Each fee needs a name and an amount." };
    charges.fees!.push({ label, amountCents: amount, taxable: form.get(`feeTaxable-${i}`) === "on" });
  }
  if (charges.fees!.length > 30) return { ok: false, detail: "At most 30 fees." };
  return { ok: true, value: charges };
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
