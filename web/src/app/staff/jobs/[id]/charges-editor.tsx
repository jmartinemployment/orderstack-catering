"use client";

import { useState } from "react";
import type { Charges } from "@/lib/catering-jobs";

const field = "h-10 rounded border border-black/10 px-2 dark:border-white/15";
const percent = (ppm?: number | null) => (ppm == null ? "" : String(ppm / 10_000));
const dollars = (cents?: number | null) => (cents == null ? "" : (cents / 100).toFixed(2));

/**
 * The job's charges (Sprint 4.1): service charge, gratuity (separately stated and paid to staff, it is never taxed and posts to the
 * gratuity liability), a discount taken before tax, and any number of fees. Saving makes a new revision.
 */
export function ChargesEditor({
  action,
  hidden,
  charges,
  closed,
  submitLabel,
}: {
  action: (form: FormData) => Promise<void>;
  hidden: Record<string, string>;
  charges: Charges | null;
  closed: boolean;
  submitLabel: string;
}) {
  const [fees, setFees] = useState(() => (charges?.fees ?? []).map((fee, i) => ({ key: i, ...fee })));
  const [next, setNext] = useState(fees.length);
  return (
    <form action={action} className="grid gap-4 rounded border border-black/10 p-4">
      {Object.entries(hidden).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      <fieldset disabled={closed} className="grid gap-4">
        <div className="grid gap-2 sm:grid-cols-[1fr_8rem_auto] sm:items-end">
          <label className="grid gap-1 text-sm">Service charge<input name="serviceLabel" defaultValue={charges?.serviceCharge?.label ?? "Service charge"} maxLength={60} className={field} /></label>
          <label className="grid gap-1 text-sm">Percent<input name="servicePercent" inputMode="decimal" defaultValue={percent(charges?.serviceCharge?.ratePpm)} placeholder="18" className={field} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="serviceTaxable" defaultChecked={charges?.serviceCharge?.taxable ?? true} />Taxed</label>
        </div>
        <div className="grid gap-2 sm:grid-cols-[1fr_8rem] sm:items-end">
          <label className="grid gap-1 text-sm">Gratuity<input name="gratuityLabel" defaultValue={charges?.gratuity?.label ?? "Gratuity"} maxLength={60} className={field} /></label>
          <label className="grid gap-1 text-sm">Percent<input name="gratuityPercent" inputMode="decimal" defaultValue={percent(charges?.gratuity?.ratePpm)} placeholder="15" className={field} /></label>
          <div className="flex flex-wrap gap-4 text-sm sm:col-span-2">
            <label className="flex items-center gap-2"><input type="checkbox" name="gratuitySeparate" defaultChecked={charges?.gratuity?.separatelyStated ?? true} />Separately stated</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="gratuityStaff" defaultChecked={charges?.gratuity?.paidToStaff ?? true} />Paid to staff</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="gratuityTaxable" defaultChecked={charges?.gratuity?.taxable ?? false} />Taxed (unless stated and paid to staff)</label>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-[1fr_8rem_8rem] sm:items-end">
          <label className="grid gap-1 text-sm">Discount<input name="discountLabel" defaultValue={charges?.discount?.label ?? "Discount"} maxLength={60} className={field} /></label>
          <label className="grid gap-1 text-sm">
            Kind
            <select name="discountKind" defaultValue={charges?.discount?.amountCents != null ? "amount" : "percent"} className={field}>
              <option value="percent">Percent</option>
              <option value="amount">Amount ($)</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Value
            <input name="discountValue" inputMode="decimal"
              defaultValue={charges?.discount?.amountCents != null ? dollars(charges.discount.amountCents) : percent(charges?.discount?.ratePpm)} className={field} />
          </label>
          <p className="text-xs sm:col-span-3">Taken off the food before tax and before the service charge and gratuity.</p>
        </div>
        <div className="grid gap-2">
          <p className="text-sm font-medium">Fees</p>
          {fees.map((fee, i) => (
            <div key={fee.key} className="grid gap-2 sm:grid-cols-[1fr_8rem_auto_auto] sm:items-end">
              <label className="grid gap-1 text-sm">Fee<input name="feeLabel" defaultValue={fee.label} maxLength={60} placeholder="Setup" className={field} /></label>
              <label className="grid gap-1 text-sm">Amount ($)<input name="feeAmount" inputMode="decimal" defaultValue={dollars(fee.amountCents)} className={field} /></label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={`feeTaxable-${i}`} defaultChecked={fee.taxable} />Taxed</label>
              <button type="button" onClick={() => setFees(fees.filter((f) => f.key !== fee.key))} className="text-sm font-semibold">Remove</button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              setFees([...fees, { key: next, label: "", amountCents: 0, taxable: true }]);
              setNext(next + 1);
            }}
            className="w-fit text-sm font-semibold"
          >
            + Add fee
          </button>
        </div>
      </fieldset>
      {closed ? null : <button type="submit" className="btn btn-primary w-fit">{submitLabel}</button>}
    </form>
  );
}
