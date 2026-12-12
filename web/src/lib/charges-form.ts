import type { Charges } from "@/lib/catering-jobs";

/** Dollars typed as "12" or "12.50" to cents; null when it is not an amount. */
export function cents(raw: string): number | null {
  const text = raw.trim().replace(/^\$/, "");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** A percent typed as "18" or "12.5" to parts per million; null when it is not a percent from 0 to 100. */
export function ppm(raw: string): number | null {
  const text = raw.trim().replace(/%$/, "");
  if (!/^\d+(\.\d{1,4})?$/.test(text)) return null;
  const value = Math.round(Number(text) * 10_000);
  return value <= 1_000_000 ? value : null;
}

/** Reads the charges editor's form (Sprint 4.1, 4.6). An empty percent or amount means that charge is off. */
export function parseCharges(form: FormData): { ok: true; value: Charges } | { ok: false; detail: string } {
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
