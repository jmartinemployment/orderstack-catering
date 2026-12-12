import Link from "next/link";
import { cookies } from "next/headers";
import { EventFields } from "@/app/staff/event-form";
import { saveJob } from "@/app/staff/jobs/actions";
import { sendInvoiceToBooks, sendPaymentAgain, takeDeposit, voidDeposit } from "@/app/staff/jobs/money-actions";
import { clockRulesFor, dollars, listLocations, listZones } from "@/lib/catering-api";
import { jobBooks, jobDocuments, jobMoney, type CateringPayment } from "@/lib/catering-ledger";
import { getJob } from "@/lib/catering-jobs";
import { locationZones, toLocalInput } from "@/lib/local-time";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { readSession } from "@/lib/session";
import { dayKey, dayLabel, jobStatus, statusTone, when, who, words } from "@/app/staff/staff-format";
import { LedgerRows, MenuLines, SheetHeading } from "@/app/staff/staff-ticket";
import type { CateringLine } from "@/lib/catering-jobs";

// Delivered and Completed are set by the system (1.3), so they are not offered; a job already in one keeps it listed.
const statuses = ["draft", "confirmed", "in_production", "out_for_delivery", "cancelled"];

/**
 * Where a payment stands (P2.4): a customer advance in Geek-Accounting until the job's invoice is issued, then applied to it. A
 * payment in Geek-Accounting is reversed there, so only one catering alone holds offers Void.
 */
function paymentState(payment: CateringPayment, booksConnected: boolean): string {
  if (payment.voidedAt) return `Voided${payment.voidReason ? `, ${payment.voidReason}` : ""}`;
  if (!payment.accountGoReceiptId) return booksConnected ? "Not in Geek-Accounting yet" : "Recorded";
  if (payment.accountGoUnappliedCents) {
    return `Customer advance in Geek-Accounting; $${dollars(payment.accountGoUnappliedCents)} is applied once the invoice is issued`;
  }
  return "In Geek-Accounting, applied to the invoice";
}

function menuRows(lines: CateringLine[]) {
  return lines.map((line) => ({
    id: line.id,
    quantity: line.quantity,
    name: line.name,
    detail: `${line.pricingMode === "per_person" ? "Per person" : "Fixed"}, $${dollars(line.unitPriceCents)} each`,
    amount: `$${dollars(Math.round(line.quantity * line.unitPriceCents))}`,
  }));
}

export async function JobDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const notice = typeof query.notice === "string" ? query.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const job = await getJob(session.accessToken, id);
  if (!job.ok) return <p role="alert">GeekAPI refused the job ({job.status}): {job.detail}</p>;
  const money = await jobMoney(session.accessToken, id);
  const documents = await jobDocuments(session.accessToken, id);
  const books = await jobBooks(session.accessToken, id);
  const booksConnected = books.ok && books.value.connected;
  const row = job.value;
  const placeLocations = await listLocations(session.accessToken);
  if (!placeLocations.ok) return <p role="alert">GeekAPI refused the location list ({placeLocations.status}): {placeLocations.detail}</p>;
  const placeZones = locationZones(placeLocations.value);
  const zone = placeZones.zoneOf(row.locationId);
  if (!zone) return <TimeZoneNotice names={placeZones.missing} />;
  const day = dayKey(row.deliverByAt, zone);
  const place = placeLocations.value.find((location) => location.id === row.locationId)!;
  const deliveryZones = await listZones(session.accessToken, row.locationId);
  const clockRules = clockRulesFor(place, deliveryZones.ok ? deliveryZones.value : []);
  const sentThisRevision = books.ok
    ? books.value.documents.find((document) => document.kind === "invoice" && document.revision === row.revision)
    : undefined;
  return (
    <div className="flex flex-col gap-6">
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      <div className={`border-l-4 pl-4 ${statusTone[row.status] ?? "border-black/30"}`}>
        <p className="font-[var(--font-sora)] text-3xl font-black leading-[0.95] text-[#0B162A]">{who(row)}</p>
        <p className="mt-2">{dayLabel(day)}, {jobStatus(row.status, row.serviceStyle)}</p>
        <p className="mt-1 text-sm">{row.venue}, {row.guestCount} guests, {words(row.serviceStyle)}, {words(row.channel)}</p>
      </div>
      <div className="grid grid-cols-2 divide-x divide-y divide-black/10 border border-black/10 sm:grid-cols-4 sm:divide-y-0">
        <p className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{when(row.kitchenReadyAt, zone, day)}</span><span className="mt-1 block text-sm">Kitchen ready</span></p>
        <p className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{when(row.driverPickupAt, zone, day)}</span><span className="mt-1 block text-sm">Driver pickup</span></p>
        <p className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{when(row.deliverByAt, zone, day)}</span><span className="mt-1 block text-sm">Deliver by</span></p>
        <p className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{when(row.serveEndAt, zone, day)}</span><span className="mt-1 block text-sm">Serve ends</span></p>
      </div>
      {row.dietaryNotes ? <p>{row.dietaryNotes}</p> : null}
      {row.customerId ? (
        <p>
          <Link href={`/accounts/${row.customerId}`} className="font-semibold text-[#0B162A] no-underline">
            {row.accountName || "Customer"}
          </Link>
          {row.contactName && row.contactName !== row.accountName ? <span className="ml-2 text-sm">{row.contactName}</span> : null}
        </p>
      ) : null}
      <section className="flex flex-col gap-4">
        <SheetHeading>Menu</SheetHeading>
        <MenuLines lines={menuRows(row.lines)} />
      </section>
      <section className="flex flex-col gap-4">
        <SheetHeading>Billing</SheetHeading>
        {money.ok ? (
          <>
            <LedgerRows
              rows={[
                { label: "Subtotal", value: `$${dollars(money.value.subtotalCents)}` },
                { label: "Tax", value: `$${dollars(money.value.taxCents)}` },
                { label: row.deliveryZoneName ? `Delivery, ${row.deliveryZoneName}` : "Delivery", value: `$${dollars(money.value.deliveryFeeCents)}` },
                { label: "Applied", value: `$${dollars(money.value.appliedCents)}` },
                { label: "Balance due", value: `$${dollars(money.value.balanceDueCents)}`, strong: true, alert: money.value.balanceDueCents > 0 },
              ]}
            />
            {money.value.taxNote ? <p className="text-sm">{money.value.taxNote}</p> : null}
            {money.value.payments.length === 0 ? <p>No payments recorded.</p> : (
              <ul className="border-t border-black/10">
                {money.value.payments.map((payment) => (
                  <li key={payment.id} className="flex items-baseline justify-between gap-4 border-b border-black/10 py-3">
                    <span>
                      <span className="block font-semibold text-[#0B162A]">{words(payment.purpose)}</span>
                      <span className="mt-1 block text-sm">{paymentState(payment, booksConnected)}</span>
                      {!payment.voidedAt && !payment.accountGoReceiptId && booksConnected ? (
                        <form action={sendPaymentAgain} className="mt-1">
                          <input type="hidden" name="jobId" value={row.id} />
                          <input type="hidden" name="paymentId" value={payment.id} />
                          <button type="submit" className="text-sm font-semibold text-[#0B162A]">Send to Geek-Accounting</button>
                        </form>
                      ) : null}
                    </span>
                    <span className="font-semibold text-[#0B162A]">${dollars(payment.amountCents)}</span>
                  </li>
                ))}
              </ul>
            )}
            <form action={takeDeposit} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={row.id} />
              <label className="grid gap-1 text-sm">
                Deposit
                <input name="amount" inputMode="decimal" defaultValue={session.demo ? "25.00" : undefined} className="h-10 rounded border border-black/10 px-2" />
              </label>
              <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Record deposit</button>
            </form>
            {money.value.payments.filter((payment) => !payment.voidedAt && !payment.accountGoReceiptId).map((payment) => (
              <form key={payment.id} action={voidDeposit} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="jobId" value={row.id} />
                <input type="hidden" name="paymentId" value={payment.id} />
                <label className="grid gap-1 text-sm">
                  Void {words(payment.purpose)} ${dollars(payment.amountCents)}
                  <input name="reason" defaultValue={session.demo ? "Charged the wrong card." : undefined} className="h-10 rounded border border-black/10 px-2" />
                </label>
                <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Void</button>
              </form>
            ))}
          </>
        ) : <p role="alert">GeekAPI refused the balance ({money.status}): {money.detail}</p>}
      </section>
      <section className="flex flex-col gap-4">
        <SheetHeading>Geek-Accounting</SheetHeading>
        {!books.ok ? (
          <p role="alert">GeekAPI refused the Geek-Accounting record ({books.status}): {books.detail}</p>
        ) : (
          <>
            {books.value.documents.length === 0 ? <p>No invoice has been sent to Geek-Accounting.</p> : (
              <ul className="border-t border-black/10">
                {books.value.documents.map((document) => {
                  // What Geek-Accounting last said about this invoice (P2.2); it updates here as Geek-Accounting changes it.
                  const known = books.value.invoices?.find((invoice) => invoice.invoiceId === document.accountGoId);
                  return (
                    <li key={document.id} className="flex items-baseline justify-between gap-4 border-b border-black/10 py-3">
                      <span className="font-semibold text-[#0B162A]">
                        {known ? "Invoice" : "Draft invoice"} {known?.number ?? document.accountGoNumber ?? document.accountGoId}
                      </span>
                      <span className="shrink-0 text-sm">
                        Revision {document.revision}
                        {known ? `, ${known.status}, $${dollars(known.balanceCents)} due of $${dollars(known.totalCents)}` : ""}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            {!books.value.connected ? (
              <p className="text-sm">Geek-Accounting is not set up yet, so nothing can be sent.</p>
            ) : !row.customerId ? (
              <p className="text-sm">This job has no customer to bill.</p>
            ) : row.status === "cancelled" ? (
              <p className="text-sm">A cancelled job is not invoiced.</p>
            ) : sentThisRevision ? (
              <p className="text-sm">Revision {row.revision} is already in Geek-Accounting. A change that makes a new revision can be sent again.</p>
            ) : (
              <form action={sendInvoiceToBooks} className="flex flex-col gap-2">
                <input type="hidden" name="id" value={row.id} />
                <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A] w-fit">
                  Send revision {row.revision} as a draft invoice
                </button>
                <p className="text-sm">
                  The invoice is a draft in Geek-Accounting. Staff issue it there. A tax-exempt account&apos;s lines carry no tax.
                </p>
              </form>
            )}
          </>
        )}
      </section>
      <section className="flex flex-col gap-4">
        <SheetHeading>Details</SheetHeading>
        <p className="text-sm">Revision {row.revision}. A save sends the current row version.</p>
      <form action={saveJob} className="grid gap-3">
        <input type="hidden" name="id" value={row.id} />
        <input type="hidden" name="version" value={row.version} />
        <label className="grid gap-1 text-sm">
          Status
          <select name="status" defaultValue={row.status} className="h-10 rounded border border-black/10 px-2 dark:border-white/15">
            {(statuses.includes(row.status) ? statuses : [...statuses, row.status]).map((status) => (
              <option key={status} value={status}>{jobStatus(status, row.serviceStyle)}</option>
            ))}
          </select>
        </label>
        <EventFields
          items={[]}
          eventOnly
          clockRules={clockRules}
          selected={row.lines}
          defaults={{
            accountName: row.accountName,
            contactName: row.contactName,
            guestCount: row.guestCount,
            serviceStyle: row.serviceStyle,
            venue: row.venue,
            dietaryNotes: row.dietaryNotes,
            deliveryZoneId: row.deliveryZoneId,
            kitchenReadyAt: toLocalInput(row.kitchenReadyAt, zone),
            driverPickupAt: toLocalInput(row.driverPickupAt, zone),
            deliverByAt: toLocalInput(row.deliverByAt, zone),
            serveEndAt: toLocalInput(row.serveEndAt, zone),
          }}
        />
        <button type="submit" className="btn btn-primary">Save job</button>
      </form>
      </section>
      <section className="flex flex-col gap-4">
        <SheetHeading>Papers</SheetHeading>
        {documents.ok ? (
          documents.value.length === 0 ? <p>No papers for this revision.</p> : (
            <ul className="border-t border-black/10">
              {documents.value.map((document) => (
                <li key={document.id} className="border-b border-black/10 py-3">
                  <a className="font-semibold text-[#0B162A] no-underline" href={`/api/catering/documents/${document.id}`}>
                    {words(document.kind)}, revision {document.revision}
                  </a>
                  {document.voidedAt ? <span className="mt-1 block text-sm">Voided</span> : null}
                </li>
              ))}
            </ul>
          )
        ) : <p role="alert">GeekAPI refused the documents ({documents.status}): {documents.detail}</p>}
      </section>
    </div>
  );
}
