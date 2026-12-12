import Link from "next/link";
import { cookies } from "next/headers";
import { ClockStrip } from "@/app/staff/clock-strip";
import { LineEditor } from "@/app/staff/line-editor";
import { NotesFields } from "@/app/staff/notes-fields";
import { NotesSummary } from "@/app/staff/notes-summary";
import { HistoryList } from "@/app/staff/jobs/[id]/history-list";
import { JobHeader } from "@/app/staff/jobs/[id]/job-header";
import { JobRail } from "@/app/staff/jobs/[id]/job-rail";
import { saveJobContact, saveJobTab } from "@/app/staff/jobs/[id]/job-actions";
import { SaveBar } from "@/app/staff/jobs/[id]/save-bar";
import { AddPartForm, BookingMoney, PartsStrip, partLabel } from "@/app/staff/jobs/[id]/parts";
import { sendPaymentAgain, takeDeposit, voidDeposit } from "@/app/staff/jobs/money-actions";
import { clockRulesFor, dollars, getMenuLists, listItems, listLocations, listZones, SERVICE_STYLES } from "@/lib/catering-api";
import {
  getCustomer,
  jobBooks,
  jobDocuments,
  jobMoney,
  type CateringCustomer,
  type CateringJobBooks,
  type CateringPayment,
} from "@/lib/catering-ledger";
import { getBookingMoney, getJob, getJobHistory, getLastOrder, type CateringJob } from "@/lib/catering-jobs";
import { locationZones, todayIn, toLocalInput } from "@/lib/local-time";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { readSession } from "@/lib/session";
import { dayKey, when, words } from "@/app/staff/staff-format";
import { LedgerRows, MenuLines, menuRows } from "@/app/staff/staff-ticket";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "menu", label: "Menu" },
  { id: "money", label: "Money" },
  { id: "papers", label: "Papers" },
  { id: "history", label: "History" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const field = "h-10 rounded border border-black/10 px-2 dark:border-white/15";

const OVERVIEW_LABELS: Record<string, string> = {
  guestCount: "Guest count",
  serviceStyle: "Service style",
  venue: "Venue",
  kitchenReadyAt: "Kitchen ready",
  driverPickupAt: "Driver pickup",
  deliverByAt: "Deliver by",
  serveEndAt: "Serve end",
  dietaryNeeds: "Allergens and dietary needs",
  clientNote: "Client note",
  dietaryNotes: "Kitchen note",
  driverNote: "Driver and setup note",
  internalNote: "Internal note",
};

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

/**
 * The job (Sprint 3): the header with the status stepper, the clock strip, the tabs (Overview, Menu, Money, Papers, History), each
 * edited tab saving on its own through the revision save bar, and the right rail (below the tabs on a phone). A completed or
 * cancelled job is read-only and offers "Duplicate to a new date".
 */
export async function JobDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[]; tab?: string | string[]; addPart?: string | string[]; scope?: string | string[] }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const notice = typeof query.notice === "string" ? query.notice : null;
  const tab: Tab = TABS.find((t) => t.id === query.tab)?.id ?? "overview";
  const addingPart = query.addPart === "1";
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const job = await getJob(session.accessToken, id);
  if (!job.ok) return <p role="alert">GeekAPI refused the job ({job.status}): {job.detail}</p>;
  const row = job.value;
  const [money, documents, books, places] = await Promise.all([
    jobMoney(session.accessToken, id),
    jobDocuments(session.accessToken, id),
    jobBooks(session.accessToken, id),
    listLocations(session.accessToken),
  ]);
  if (!places.ok) return <p role="alert">GeekAPI refused the location list ({places.status}): {places.detail}</p>;
  const placeZones = locationZones(places.value);
  const zone = placeZones.zoneOf(row.locationId);
  if (!zone) return <TimeZoneNotice names={placeZones.missing} />;
  const [customerResult, lastOrderResult] = row.customerId
    ? await Promise.all([getCustomer(session.accessToken, row.customerId), getLastOrder(session.accessToken, row.customerId)])
    : [null, null];
  const customer = customerResult?.ok ? customerResult.value : null;

  const closed = row.status === "completed" || row.status === "cancelled";
  // Sprint 3.5: Money and Papers offer "Whole booking" when the booking has two or more parts.
  const parts = row.parts ?? [];
  const multi = parts.length > 1 && !!row.bookingId;
  const wholeBooking = multi && query.scope === "booking";
  const partRules = addingPart && !closed
    ? await listZones(session.accessToken, row.locationId).then((zones) => {
        const place = places.value.find((p) => p.id === row.locationId);
        return place ? clockRulesFor(place, zones.ok ? zones.value : []) : null;
      })
    : null;
  const day = dayKey(row.deliverByAt, zone);
  const booksValue = books.ok ? books.value : null;
  const sentThisRevision = booksValue?.documents.find((d) => d.kind === "invoice" && d.revision === row.revision);
  const sendNote = !booksValue ? "Geek-Accounting did not answer."
    : !booksValue.connected ? "Geek-Accounting is not set up yet, so nothing can be sent."
    : !row.customerId ? "This job has no customer to bill."
    : row.status === "cancelled" ? "A cancelled job is not invoiced."
    : sentThisRevision ? `Revision ${row.revision} is already in Geek-Accounting. A change that makes a new revision can be sent again.`
    : "";

  return (
    <div className="flex flex-col gap-5">
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      <JobHeader
        job={row}
        zone={zone}
        money={money.ok ? money.value : null}
        papers={documents.ok ? documents.value : []}
        canSendInvoice={sendNote === ""}
        sendNote={sendNote}
      />
      <PartsStrip job={row} zone={zone} tab={tab} />
      {partRules ? <AddPartForm job={row} rules={partRules} zone={zone} /> : null}
      <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {([["Kitchen ready", row.kitchenReadyAt], ["Driver pickup", row.driverPickupAt], ["Deliver by", row.deliverByAt], ["Serve end", row.serveEndAt]] as const).map(([label, at]) => (
          <p key={label}><span className="block font-[var(--font-sora)] text-xl font-black text-[#0B162A]">{when(at, zone, day)}</span>{label}</p>
        ))}
        <p className="col-span-2 text-xs sm:col-span-4">Local time. Set from deliver-by, zone travel, and loading; edit them on Overview to override.</p>
      </div>
      {closed ? (
        <p className="rounded border border-black/10 px-3 py-2 text-sm">
          This job is {row.status}, so it is read-only. <Link href={`/jobs/new?from=${row.id}`} className="font-semibold">Duplicate to a new date</Link>
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid min-w-0 content-start gap-4">
          <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Job tabs">
            {TABS.map((t) => (
              <Link
                key={t.id}
                href={`/jobs/${row.id}?tab=${t.id}`}
                aria-current={t.id === tab ? "page" : undefined}
                className={`shrink-0 rounded-full border px-3 py-1 text-sm font-semibold no-underline ${t.id === tab ? "border-[#0B162A] bg-[#0B162A] text-white" : "border-black/15 text-[#0B162A]"}`}
              >
                {t.label}
              </Link>
            ))}
          </nav>
          {tab === "overview" ? <Overview job={row} zone={zone} closed={closed} customer={customer} accessToken={session.accessToken} /> : null}
          {tab === "menu" ? <MenuTab job={row} zone={zone} closed={closed} accessToken={session.accessToken} /> : null}
          {multi && (tab === "money" || tab === "papers") ? (
            <p className="flex gap-3 text-sm">
              <Link href={`/jobs/${row.id}?tab=${tab}`} aria-current={!wholeBooking ? "page" : undefined} className={!wholeBooking ? "font-bold" : ""}>{partLabel(row.partName)}</Link>
              <Link href={`/jobs/${row.id}?tab=${tab}&scope=booking`} aria-current={wholeBooking ? "page" : undefined} className={wholeBooking ? "font-bold" : ""}>Whole booking</Link>
            </p>
          ) : null}
          {tab === "money" && wholeBooking ? <WholeBookingMoney job={row} accessToken={session.accessToken} /> : null}
          {tab === "papers" && wholeBooking ? <WholeBookingPapers job={row} accessToken={session.accessToken} /> : null}
          {tab === "money" && !wholeBooking ? <MoneyTab job={row} money={money} books={booksValue} demo={!!session.demo} /> : null}
          {tab === "papers" && !wholeBooking ? (
            documents.ok ? (
              documents.value.length === 0 ? <p>No papers for this job yet.</p> : (
                <ul className="border-t border-black/10">
                  {documents.value.map((paper) => (
                    <li key={paper.id} className="border-b border-black/10 py-3">
                      <a className="font-semibold text-[#0B162A] no-underline" href={`/api/catering/documents/${paper.id}`}>{words(paper.kind)}, revision {paper.revision}</a>
                      {paper.voidedAt ? <span className="mt-1 block text-sm">Voided</span> : null}
                    </li>
                  ))}
                </ul>
              )
            ) : <p role="alert">GeekAPI refused the documents ({documents.status}): {documents.detail}</p>
          ) : null}
          {tab === "history" ? <HistoryTab id={row.id} zone={zone} accessToken={session.accessToken} /> : null}
        </div>
        <JobRail
          job={row}
          zone={zone}
          customer={customer}
          lastOrder={lastOrderResult?.ok ? lastOrderResult.value : null}
          books={booksValue}
          today={todayIn(zone)}
        />
      </div>
    </div>
  );
}

async function Overview({ job, zone, closed, customer, accessToken }: {
  job: CateringJob;
  zone: string;
  closed: boolean;
  customer: CateringCustomer | null;
  accessToken: string;
}) {
  const needs = job.eventNotes?.dietaryNeeds ?? [];
  const band = needs.length > 0 ? (
    <div className="rounded border border-[#C83803] bg-[#C83803]/10 p-3 text-sm text-[#8a2702]" role="note">
      <p className="font-bold">Allergens and dietary needs</p>
      {needs.map((need, i) => <p key={i}>{need.guests} {need.guests === 1 ? "guest" : "guests"}: {need.need}</p>)}
    </div>
  ) : null;
  const contact = customer?.contacts.find((c) => c.id === job.contactId) ?? null;
  if (closed) {
    return (
      <div className="grid gap-3">
        <p>{job.venue}{job.deliveryZoneName ? ` · ${job.deliveryZoneName}` : ""}</p>
        {band}
        <NotesSummary kitchenNote={job.dietaryNotes} notes={job.eventNotes} />
      </div>
    );
  }
  const [places, zones, lists] = await Promise.all([listLocations(accessToken), listZones(accessToken, job.locationId), getMenuLists(accessToken)]);
  const place = places.ok ? places.value.find((p) => p.id === job.locationId) : undefined;
  const rules = place ? clockRulesFor(place, zones.ok ? zones.value : []) : null;
  return (
    <div className="grid gap-5">
      {band}
      {contact && customer ? (
        <SaveBar
          key={`contact-${contact.id}-${contact.phone}-${contact.email}`}
          action={saveJobContact}
          hidden={{ id: job.id, tab: "overview", customerId: customer.id, contactId: contact.id }}
          labels={{ contactName: "Contact name", contactPhone: "Contact phone", contactEmail: "Contact email" }}
          revision={job.revision}
          version={job.version}
          timeZone={zone}
        >
          <fieldset className="grid gap-3 sm:grid-cols-3">
            <legend className="text-sm font-medium">On-site contact (saved in Geek-Accounting; no new revision)</legend>
            <label className="grid gap-1 text-sm">Name<input name="contactName" defaultValue={contact.name} className={field} /></label>
            <label className="grid gap-1 text-sm">Phone<input name="contactPhone" defaultValue={contact.phone ?? ""} className={field} /></label>
            <label className="grid gap-1 text-sm">Email<input name="contactEmail" type="email" defaultValue={contact.email ?? ""} className={field} /></label>
          </fieldset>
        </SaveBar>
      ) : null}
      <SaveBar
        key={`overview-${job.version}`}
        action={saveJobTab}
        hidden={{ id: job.id, tab: "overview", deliveryZoneId: job.deliveryZoneId ?? "" }}
        labels={OVERVIEW_LABELS}
        revision={job.revision}
        version={job.version}
        timeZone={zone}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-sm">
            Guests
            <input name="guestCount" type="number" min={1} required defaultValue={job.guestCount} className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Service
            <select name="serviceStyle" defaultValue={job.serviceStyle} className={field}>
              {SERVICE_STYLES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            Venue or address
            <input name="venue" required defaultValue={job.venue} className={field} />
            <span className="text-xs">{job.deliveryZoneName ? `Zone: ${job.deliveryZoneName}` : job.serviceStyle === "pickup" ? "Pickup" : "No delivery zone"}</span>
          </label>
        </div>
        {rules ? (
          <ClockStrip
            rules={rules}
            initialStyle={job.serviceStyle}
            initialZoneId={job.deliveryZoneId}
            initial={{
              kitchenReadyAt: toLocalInput(job.kitchenReadyAt, zone),
              driverPickupAt: toLocalInput(job.driverPickupAt, zone),
              deliverByAt: toLocalInput(job.deliverByAt, zone),
              serveEndAt: toLocalInput(job.serveEndAt, zone),
            }}
          />
        ) : <p role="alert" className="text-sm">The location did not load, so the clocks cannot be edited.</p>}
        <NotesFields kitchenNote={job.dietaryNotes} notes={job.eventNotes} allergens={lists.ok ? lists.value.allergens : undefined} />
      </SaveBar>
    </div>
  );
}

async function MenuTab({ job, zone, closed, accessToken }: { job: CateringJob; zone: string; closed: boolean; accessToken: string }) {
  if (closed) return <MenuLines lines={menuRows(job.lines)} />;
  const [items, zones, places] = await Promise.all([listItems(accessToken, job.locationId), listZones(accessToken, job.locationId), listLocations(accessToken)]);
  if (!items.ok) return <p role="alert">GeekAPI refused the menu ({items.status}): {items.detail}</p>;
  const place = places.ok ? places.value.find((p) => p.id === job.locationId) : undefined;
  const names: Record<string, string> = Object.fromEntries([...items.value.map((i) => [i.id, i.name]), ...job.lines.map((l) => [l.cateringItemId, l.name])]);
  return (
    <SaveBar
      key={`menu-${job.version}`}
      action={saveJobTab}
      hidden={{
        id: job.id,
        tab: "menu",
        guestCount: String(job.guestCount),
        serviceStyle: job.serviceStyle,
        venue: job.venue,
        dietaryNotes: job.dietaryNotes ?? "",
        kitchenReadyAt: toLocalInput(job.kitchenReadyAt, zone),
        driverPickupAt: toLocalInput(job.driverPickupAt, zone),
        deliverByAt: toLocalInput(job.deliverByAt, zone),
        serveEndAt: toLocalInput(job.serveEndAt, zone),
      }}
      labels={{ lines: "Menu" }}
      lineNames={names}
      revision={job.revision}
      version={job.version}
      timeZone={zone}
    >
      <p className="text-sm">Guests {job.guestCount}; change the guest count on Overview. A kept line keeps its saved price unless you reprice it.</p>
      <LineEditor
        items={items.value}
        selected={job.lines}
        initialGuests={job.guestCount}
        zones={zones.ok ? zones.value : []}
        taxRatePpm={place?.taxRatePpm ?? null}
      />
    </SaveBar>
  );
}

function MoneyTab({ job, money, books, demo }: {
  job: CateringJob;
  money: Awaited<ReturnType<typeof jobMoney>>;
  books: CateringJobBooks | null;
  demo: boolean;
}) {
  if (!money.ok) return <p role="alert">GeekAPI refused the balance ({money.status}): {money.detail}</p>;
  const m = money.value;
  const connected = !!books?.connected;
  return (
    <div className="grid gap-4">
      <LedgerRows
        rows={[
          { label: "Subtotal", value: `$${dollars(m.subtotalCents)}` },
          { label: "Tax", value: `$${dollars(m.taxCents)}` },
          { label: job.deliveryZoneName ? `Delivery, ${job.deliveryZoneName}` : "Delivery", value: `$${dollars(m.deliveryFeeCents)}` },
          { label: "Applied", value: `$${dollars(m.appliedCents)}` },
          { label: "Balance due", value: `$${dollars(m.balanceDueCents)}`, strong: true, alert: m.balanceDueCents > 0 },
        ]}
      />
      {m.taxNote ? <p className="text-sm">{m.taxNote}</p> : null}
      {m.payments.length === 0 ? <p>No payments recorded.</p> : (
        <ul className="border-t border-black/10">
          {m.payments.map((payment) => (
            <li key={payment.id} className="flex items-baseline justify-between gap-4 border-b border-black/10 py-3">
              <span>
                <span className="block font-semibold text-[#0B162A]">{words(payment.purpose)}</span>
                <span className="mt-1 block text-sm">{paymentState(payment, connected)}</span>
                {!payment.voidedAt && !payment.accountGoReceiptId && connected ? (
                  <form action={sendPaymentAgain} className="mt-1">
                    <input type="hidden" name="jobId" value={job.id} />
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
      {job.status === "cancelled" ? null : (
        <form action={takeDeposit} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="id" value={job.id} />
          <label className="grid gap-1 text-sm">
            Deposit
            <input name="amount" inputMode="decimal" defaultValue={demo ? "25.00" : undefined} className={field} />
          </label>
          <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Record deposit</button>
        </form>
      )}
      {m.payments.filter((p) => !p.voidedAt && !p.accountGoReceiptId).map((payment) => (
        <form key={payment.id} action={voidDeposit} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="jobId" value={job.id} />
          <input type="hidden" name="paymentId" value={payment.id} />
          <label className="grid gap-1 text-sm">
            Void {words(payment.purpose)} ${dollars(payment.amountCents)}
            <input name="reason" required className={field} />
          </label>
          <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Void</button>
        </form>
      ))}
      {books?.documents.length ? (
        <ul className="border-t border-black/10 text-sm">
          {books.documents.map((document) => {
            const known = books.invoices?.find((invoice) => invoice.invoiceId === document.accountGoId);
            return (
              <li key={document.id} className="flex items-baseline justify-between gap-4 border-b border-black/10 py-2">
                <span className="font-semibold">{known ? "Invoice" : "Draft invoice"} {known?.number ?? document.accountGoNumber ?? document.accountGoId}</span>
                <span>Revision {document.revision}{known ? `, ${known.status}, $${dollars(known.balanceCents)} due of $${dollars(known.totalCents)}` : ""}</span>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

async function WholeBookingMoney({ job, accessToken }: { job: CateringJob; accessToken: string }) {
  const money = await getBookingMoney(accessToken, job.bookingId!);
  if (!money.ok) return <p role="alert">GeekAPI refused the booking&apos;s money ({money.status}): {money.detail}</p>;
  return <BookingMoney job={job} money={money.value} />;
}

async function WholeBookingPapers({ job, accessToken }: { job: CateringJob; accessToken: string }) {
  const parts = job.parts ?? [];
  const papers = await Promise.all(parts.map(async (part) => ({ part, documents: await jobDocuments(accessToken, part.id) })));
  return (
    <div className="grid gap-4">
      {papers.map(({ part, documents }) => (
        <section key={part.id} className="grid gap-1">
          <p className="text-sm font-bold">{partLabel(part.partName)} · revision {part.revision}</p>
          {!documents.ok ? <p role="alert" className="text-sm">GeekAPI refused the papers ({documents.status}).</p>
            : documents.value.length === 0 ? <p className="text-sm">No papers yet.</p>
            : (
              <ul className="border-t border-black/10 text-sm">
                {documents.value.map((paper) => (
                  <li key={paper.id} className="border-b border-black/10 py-2">
                    <a className="font-semibold text-[#0B162A] no-underline" href={`/api/catering/documents/${paper.id}`}>{words(paper.kind)}, revision {paper.revision}</a>
                    {paper.voidedAt ? " · voided" : ""}
                  </li>
                ))}
              </ul>
            )}
        </section>
      ))}
    </div>
  );
}

async function HistoryTab({ id, zone, accessToken }: { id: string; zone: string; accessToken: string }) {
  const history = await getJobHistory(accessToken, id);
  if (!history.ok) return <p role="alert">GeekAPI refused the history ({history.status}): {history.detail}</p>;
  return <HistoryList entries={history.value} timeZone={zone} />;
}
