import { ChargesEditor } from "@/app/staff/jobs/[id]/charges-editor";
import { recordInstallmentPayment, refundPayment, saveCharges } from "@/app/staff/jobs/[id]/money-actions";
import { CardPayment } from "@/app/staff/jobs/[id]/card-payment";
import { sendPaymentAgain } from "@/app/staff/jobs/money-actions";
import { dayKey, dayLabel, when, words } from "@/app/staff/staff-format";
import { dollars } from "@/lib/catering-api";
import type { CateringJob } from "@/lib/catering-jobs";
import type { CateringJobBooks, CateringJobMoney, CateringPayment, Installment, MoneyLine, PaymentSchedule } from "@/lib/catering-ledger";

const money = (cents: number) => `$${dollars(cents)}`;

const STATE: Record<Installment["state"], string> = {
  scheduled: "Scheduled",
  due: "Due today",
  past_due: "Past due",
  paid: "Paid",
  paid_settling: "Paid (settling)",
  settled: "Settled in books",
};

/** Where a payment stands (P2.4): a customer advance in Geek-Accounting until the invoice is issued, then applied to it. */
function paymentState(payment: CateringPayment, connected: boolean): string {
  if (payment.voidedAt) return `Reversed${payment.voidReason ? `, ${payment.voidReason}` : ""}`;
  // Track P3.5: a card or PayPal payment through Geek-POS is Paid (settling) until Geek-Accounting has its receipt.
  if (payment.posPaymentId) return `${payment.methodSummary ?? "Card"} · ${payment.accountGoReceiptId ? "Settled in books" : "Paid (settling)"}`;
  if (!payment.accountGoReceiptId) return connected ? "Not in Geek-Accounting yet" : "Recorded";
  if (payment.accountGoUnappliedCents) return `Receipt ${payment.accountGoReceiptId}: a customer advance; $${dollars(payment.accountGoUnappliedCents)} applies once the invoice is issued`;
  return `Receipt ${payment.accountGoReceiptId}, applied to the invoice`;
}

/**
 * The Money tab (Sprint 4.4), top to bottom: lines grouped by the tax they carry, the charges, tax, total and per guest, the schedule
 * (installment, due, amount, state, action) and the payments from Geek-Accounting's receipts. A payment recorded in error is reversed in
 * Geek-Accounting; nothing is voided or deleted here. A reversed payment shows struck through and does not reduce the balance.
 */
export function MoneyTab({ job, jobMoney, schedule, books, zone, cardReady = false }: {
  job: CateringJob;
  jobMoney: CateringJobMoney;
  schedule: PaymentSchedule | null;
  books: CateringJobBooks | null;
  zone: string;
  /** Track P3.7: the business's payment account is ready, so a card can be taken by phone. */
  cardReady?: boolean;
}) {
  const breakdown = jobMoney.breakdown;
  const closed = job.status === "cancelled" || job.status === "completed";
  const rateOf = new Map(job.lines.map((line) => [line.cateringItemId, line.taxRate ?? 0]));
  const food = breakdown?.lines.filter((line) => line.kind === "food") ?? [];
  const groups = new Map<string, MoneyLine[]>();
  for (const line of food) {
    const rate = line.taxed ? rateOf.get(line.cateringItemId ?? "") ?? 0 : 0;
    const key = line.taxed ? `Taxed at ${rate}%` : "Not taxed";
    groups.set(key, [...(groups.get(key) ?? []), line]);
  }
  const charges = breakdown?.lines.filter((line) => line.kind !== "food") ?? [];
  const connected = !!books?.connected;

  return (
    <div className="grid gap-6">
      {breakdown ? (
        <section className="grid gap-2 text-sm">
          {[...groups.entries()].map(([label, lines]) => (
            <div key={label} className="grid gap-1">
              <p className="text-xs font-bold uppercase tracking-wide text-black/60">{label}</p>
              {lines.map((line, i) => (
                <p key={`${line.cateringItemId}-${i}`} className="flex justify-between gap-4">
                  <span>{line.quantity} × {line.description}{line.discountPercent > 0 ? ` (less ${line.discountPercent}%)` : ""}</span>
                  <span className="tabular-nums">{money(line.subtotalCents)}</span>
                </p>
              ))}
            </div>
          ))}
          {breakdown.discountCents > 0 ? <p className="flex justify-between"><span>Discount</span><span className="tabular-nums">−{money(breakdown.discountCents)}</span></p> : null}
          {charges.map((line, i) => (
            <p key={`${line.kind}-${i}`} className="flex justify-between gap-4">
              <span>{line.description}{line.kind === "gratuity" ? " (paid to staff)" : ""}{line.taxed ? "" : line.kind === "delivery" ? "" : " · not taxed"}</span>
              <span className="tabular-nums">{money(line.subtotalCents)}</span>
            </p>
          ))}
          <p className="flex justify-between border-t border-black/10 pt-1"><span>Tax</span><span className="tabular-nums">{money(breakdown.taxCents)}</span></p>
          <p className="flex justify-between text-base font-semibold"><span>Total</span><span className="tabular-nums">{money(breakdown.totalCents)}</span></p>
          <p className="flex justify-between"><span>Per guest</span><span className="tabular-nums">{money(Math.round(breakdown.totalCents / Math.max(job.guestCount, 1)))}</span></p>
          {jobMoney.taxNote ? <p className="text-xs">{jobMoney.taxNote}</p> : null}
        </section>
      ) : null}

      {jobMoney.margin ? (
        <section className="grid gap-1 border-t-2 border-dashed border-black/20 pt-3 text-sm" aria-label="Margin, staff only">
          <p className="text-xs font-bold uppercase tracking-wide text-black/60">Staff only · never printed</p>
          <p className="flex justify-between"><span>Cost</span><span className="tabular-nums">{money(jobMoney.margin.costCents)}</span></p>
          <p className="flex justify-between font-semibold">
            <span>Margin</span>
            <span className="tabular-nums">
              {money(jobMoney.margin.marginCents)}{jobMoney.margin.marginPercent == null ? "" : ` · ${jobMoney.margin.marginPercent}%`}
            </span>
          </p>
          {jobMoney.margin.linesWithoutCost > 0 ? (
            <p className="text-xs text-[#8a2702]">
              {jobMoney.margin.linesWithoutCost} {jobMoney.margin.linesWithoutCost === 1 ? "line has" : "lines have"} no cost, so the margin reads higher than it is.
              Set item costs on the Menu.
            </p>
          ) : null}
        </section>
      ) : null}

      <ChargesEditor action={saveCharges} hidden={{ id: job.id, version: String(job.version) }} charges={job.charges ?? null} closed={closed}
        submitLabel="Save charges as a new revision" />

      <section className="grid gap-2">
        <p className="text-sm font-bold uppercase tracking-wide text-black/60">Schedule</p>
        {!schedule ? <p className="text-sm">The schedule did not load.</p>
          : schedule.installments.length === 0 ? <p className="text-sm">No schedule yet: it is set when the job is confirmed.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-black/60">
                  <tr><th className="py-1 pr-3">Installment</th><th className="py-1 pr-3">Due</th><th className="py-1 pr-3 text-right">Amount</th><th className="py-1 pr-3">State</th><th className="py-1">Action</th></tr>
                </thead>
                <tbody>
                  {schedule.installments.map((installment) => {
                    const owed = installment.amountCents - installment.paidCents;
                    return (
                      <tr key={installment.id} className="border-t border-black/10">
                        <td className="py-2 pr-3">{installment.label}</td>
                        <td className="py-2 pr-3 whitespace-nowrap">{dayLabel(dayKey(installment.dueAt, zone))}, {when(installment.dueAt, zone)}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">{money(installment.amountCents)}</td>
                        <td className={`py-2 pr-3 ${installment.state === "past_due" ? "font-semibold text-[#8a2702]" : ""}`}>
                          {STATE[installment.state]}{installment.paidCents > 0 && owed > 0 ? ` (${money(installment.paidCents)} paid)` : ""}
                        </td>
                        <td className="py-2">
                          {owed > 0 && job.status !== "cancelled" ? (
                            <form action={recordInstallmentPayment} className="flex items-center gap-2">
                              <input type="hidden" name="id" value={job.id} />
                              <input type="hidden" name="purpose" value={installment.kind === "deposit" ? "deposit" : "balance"} />
                              <input name="amount" inputMode="decimal" defaultValue={(owed / 100).toFixed(2)} aria-label={`Amount for ${installment.label}`}
                                className="h-9 w-24 rounded border border-black/10 px-2" />
                              <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Record payment</button>
                            </form>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        {schedule ? (
          <p className="text-sm">
            Booking total {money(schedule.totalCents)} · paid {money(schedule.paidCents)} · balance{" "}
            <span className={schedule.balanceCents > 0 ? "font-semibold text-[#8a2702]" : ""}>{money(schedule.balanceCents)}</span>
            {schedule.rule ? ` · rule: ${schedule.rule.depositPpm / 10_000}% deposit, balance ${schedule.rule.balanceDaysBefore} days before` : " · no deposit rule"}
          </p>
        ) : null}
      </section>

      <section className="grid gap-2">
        <p className="text-sm font-bold uppercase tracking-wide text-black/60">Payments</p>
        {jobMoney.payments.length === 0 ? <p className="text-sm">No payments yet.</p> : (
          <ul className="border-t border-black/10 text-sm">
            {jobMoney.payments.map((payment) => (
              <li key={payment.id} className={`flex items-baseline justify-between gap-4 border-b border-black/10 py-2 ${payment.voidedAt ? "text-black/50 line-through" : ""}`}>
                <span>
                  <span className="font-semibold">{words(payment.purpose)}</span> · {paymentState(payment, connected)}
                  {!payment.voidedAt && !payment.accountGoReceiptId && connected ? (
                    <form action={sendPaymentAgain} className="inline">
                      <input type="hidden" name="jobId" value={job.id} />
                      <input type="hidden" name="paymentId" value={payment.id} />
                      {" "}<button type="submit" className="font-semibold text-[#0B162A] no-underline">Send to Geek-Accounting</button>
                    </form>
                  ) : null}
                </span>
                <span className="text-right tabular-nums">
                  {money(payment.amountCents)}
                  {payment.refundedCents ? (
                    <span className="block text-xs text-black/50"><span className="line-through">{money(payment.refundedCents)}</span> refunded</span>
                  ) : null}
                </span>
                {payment.posPaymentId && !payment.voidedAt && (payment.refundedCents ?? 0) < payment.amountCents ? (
                  <details className="w-full text-sm">
                    <summary className="cursor-pointer font-semibold text-[#0B162A]">Refund</summary>
                    <form action={refundPayment} className="mt-2 flex flex-wrap items-end gap-2">
                      <input type="hidden" name="id" value={job.id} />
                      <input type="hidden" name="paymentId" value={payment.id} />
                      <label className="grid gap-1">Amount (blank for all that is left)
                        <input name="amount" inputMode="decimal" className="h-9 w-28 rounded border border-black/10 px-2" />
                      </label>
                      <label className="grid gap-1">Reason
                        <input name="reason" required maxLength={200} className="h-9 w-64 rounded border border-black/10 px-2" />
                      </label>
                      <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Refund</button>
                    </form>
                  </details>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {cardReady ? (
          <div className="grid gap-2 border-t border-black/10 pt-3">
            <p className="text-sm font-bold uppercase tracking-wide text-black/60">Take a card by phone</p>
            <CardPayment jobId={job.id} defaultCents={schedule ? Math.max(0, schedule.balanceCents) : jobMoney.balanceDueCents} />
            <p className="text-xs">The card goes into PayPal&apos;s own fields; this business never sees or keeps the number.</p>
          </div>
        ) : null}
        <p className="text-xs">A payment recorded in error is reversed in Geek-Accounting; a card or PayPal payment is refunded here. Catering never voids or deletes one.</p>
      </section>
    </div>
  );
}
