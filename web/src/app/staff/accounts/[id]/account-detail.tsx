import { cookies } from "next/headers";
import Link from "next/link";
import { linkContact, removeContact, reorderAction, saveContact, saveCustomerDetails, saveSettings, standingOrderAction } from "@/app/staff/accounts/actions";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { dollars } from "@/lib/catering-api";
import type { CateringCustomerContact } from "@/lib/catering-ledger";
import { getCustomer, jobBooks, listCustomers } from "@/lib/catering-ledger";
import { listLocations, SERVICE_STYLES } from "@/lib/catering-api";
import { customerJobs, listPeople, listStandingOrders, listTasks, type CateringJobSummary, type StandingOrder } from "@/lib/catering-jobs";
import { locationZones, todayIn, toLocalInput } from "@/lib/local-time";
import { addDays, dayKey, dayLabel, jobStatus, statusTone, when } from "@/app/staff/staff-format";
import { TasksCard } from "@/app/staff/tasks-card";
import { readSession } from "@/lib/session";
import { SheetHeading } from "@/app/staff/staff-ticket";

const field = "h-10 rounded border border-black/10 px-2";
const TABS = [
  ["orders", "Orders"],
  ["contacts", "Contacts"],
  ["standing", "Standing orders"],
  ["billing", "Billing"],
] as const;
type Tab = (typeof TABS)[number][0];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/**
 * One customer (P2.3). Name, email, phone and contacts are Geek-Accounting's: edits here are sent there, and changes made there show
 * here as they happen. Terms come from Geek-Accounting too. The settings below are catering's own.
 */
export async function AccountDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[]; tab?: string | string[] }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const notice = typeof query.notice === "string" ? query.notice : null;
  const tab: Tab = TABS.find(([value]) => value === query.tab)?.[0] ?? "orders";
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const customer = await getCustomer(session.accessToken, decodeURIComponent(id));
  if (!customer.ok) return <p role="alert">GeekAPI refused the customer ({customer.status}): {customer.detail}</p>;
  const row = customer.value;
  const settings = row.settings;
  // People other customers have, to add here too (Sprint 2.2: one person, several customers).
  const [all, tasks, people, locations] = await Promise.all([
    listCustomers(session.accessToken),
    // Sprint 7.5: the account's tasks, counted in the first location's day.
    listTasks(session.accessToken, "account", row.id),
    listPeople(session.accessToken),
    listLocations(session.accessToken),
  ]);
  const zones = locations.ok ? locationZones(locations.value) : null;
  const firstZone = zones?.first ?? null;
  const base = `/accounts/${encodeURIComponent(row.id)}`;
  const mine = new Set(row.contacts.map((contact) => contact.id));
  const others = all.ok
    ? [...new Map(all.value
        .filter((c) => c.id !== row.id)
        .flatMap((c) => c.contacts.filter((k) => !mine.has(k.id)).map((k) => [k.id, { id: k.id, label: `${k.name} · ${c.name}${k.phone ? ` · ${k.phone}` : ""}` }] as const))
      ).values()].sort((a, b) => a.label.localeCompare(b.label))
    : [];
  return (
    <div className="flex flex-col gap-8">
      <StaffNotice notice={notice} />
      <div className="border-l-4 border-brand-blue pl-4">
        <p className="font-[var(--font-sora)] text-3xl font-black leading-[0.95] text-[#0B162A]">{row.name}</p>
        <p className="mt-2">{[row.email, row.phone].filter(Boolean).join(" · ") || "No email or phone"}</p>
        <p className="mt-1 text-sm">
          {settings.taxExempt
            ? settings.taxCertificateExpiresOn ? `Tax-exempt until ${dayLabel(settings.taxCertificateExpiresOn)}` : "Tax-exempt"
            : "Taxed"}
          {row.terms ? ` · Terms ${row.terms}` : " · No terms set"}
          {row.creditLimitCents == null ? " · No credit limit" : ` · Credit limit $${dollars(row.creditLimitCents)}`}
        </p>
        <p className="mt-1 text-xs">Terms and the credit limit are Geek-Accounting&apos;s; they are edited there.</p>
      </div>

      {firstZone ? (
        <div className="sm:max-w-md">
          <TasksCard subjectKind="account" subjectId={row.id} tasks={tasks} people={people.ok ? people.value : []} me={session.user.sub}
            today={todayIn(firstZone)} back={`/accounts/${encodeURIComponent(row.id)}`} />
        </div>
      ) : null}

      <nav aria-label="Customer" className="flex flex-wrap gap-x-5 gap-y-2 border-b border-black/10 pb-2">
        {TABS.map(([value, label]) => (
          <Link key={value} href={`${base}?tab=${value}`} aria-current={tab === value ? "page" : undefined}
            className={`font-semibold no-underline ${tab === value ? "text-[#C83803]" : "text-[#0B162A]"}`}>{label}</Link>
        ))}
      </nav>

      {tab === "orders" && zones ? <OrdersTab customerId={row.id} accessToken={session.accessToken} zoneOf={(l) => zones.zoneOf(l) ?? zones.first!} /> : null}
      {tab === "standing" && zones ? <StandingTab customerId={row.id} accessToken={session.accessToken} /> : null}
      {tab === "billing" && zones ? <BillingInvoices customerId={row.id} accessToken={session.accessToken} zoneOf={(l) => zones.zoneOf(l) ?? zones.first!} /> : null}
      {!zones ? <p role="alert">GeekAPI refused the locations, so this customer&apos;s orders cannot show their times.</p> : null}

      {tab === "contacts" ? (<>
      <section className="flex flex-col gap-4">
        <SheetHeading>Customer</SheetHeading>
        <form action={saveCustomerDetails} className="grid gap-3 sm:max-w-md">
          <input type="hidden" name="id" value={row.id} />
          <input type="hidden" name="tab" value="contacts" />
          <label className="grid gap-1 text-sm">
            Name
            <input name="name" required defaultValue={row.name} className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Email
            <input name="email" type="email" defaultValue={row.email ?? ""} className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Phone
            <input name="phone" defaultValue={row.phone ?? ""} className={field} />
          </label>
          <p className="text-sm">Saved in Geek-Accounting. Payment terms are set there.</p>
          <button type="submit" className="btn btn-primary w-fit">Save customer</button>
        </form>
      </section>

      <section className="flex flex-col gap-4">
        <SheetHeading>Contacts</SheetHeading>
        {row.contacts.length === 0 ? <p>No contacts yet.</p> : null}
        <ul className="border-t border-black/10">
          {row.contacts.map((contact) => (
            <li key={contact.id} className="border-b border-black/10 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p>
                  <span className="font-semibold text-[#0B162A]">{contact.name}</span>
                  {contact.role ? <span className="ml-2 text-sm">{contact.role}</span> : null}
                  {contact.isPrimary ? <span className="ml-2 rounded bg-black/5 px-1.5 text-xs font-semibold">Primary</span> : null}
                  {contact.isBillTo ? <span className="ml-2 rounded bg-black/5 px-1.5 text-xs font-semibold">Bill to</span> : null}
                  <span className="block text-sm">{[contact.phone, contact.email].filter(Boolean).join(" · ") || "No phone or email"}</span>
                </p>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  {contact.isPrimary ? null : (
                    <form action={saveContact}>
                      <ContactFields customerId={row.id} contact={contact} />
                      <input type="hidden" name="isPrimary" value="on" />
                      <button type="submit" className="font-semibold text-[#0B162A]">Make primary</button>
                    </form>
                  )}
                  {contact.isPrimary ? null : (
                    <form action={removeContact}>
                      <input type="hidden" name="id" value={row.id} />
                      <input type="hidden" name="contactId" value={contact.id} />
                      <button type="submit" className="font-semibold text-[#0B162A]">Remove</button>
                    </form>
                  )}
                </div>
              </div>
              <details className="mt-2">
                <summary className="cursor-pointer text-sm font-semibold text-[#0B162A]">Edit</summary>
                <div className="pt-3">
                  <ContactForm customerId={row.id} contact={contact} />
                </div>
              </details>
            </li>
          ))}
        </ul>
        <details className="rounded border border-black/10 px-3 py-2">
          <summary className="cursor-pointer text-sm font-semibold text-[#0B162A]">Add a contact</summary>
          <div className="pt-3">
            <ContactForm customerId={row.id} contact={null} />
          </div>
        </details>
        {others.length > 0 ? (
          <details className="rounded border border-black/10 px-3 py-2">
            <summary className="cursor-pointer text-sm font-semibold text-[#0B162A]">Add someone another customer has</summary>
            <form action={linkContact} className="grid gap-2 pt-3 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
              <input type="hidden" name="id" value={row.id} />
              <label className="grid gap-1 text-sm">
                Contact
                <select name="contactId" required className={field}>
                  {others.map((other) => (
                    <option key={other.id} value={other.id}>{other.label}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                Role here
                <input name="role" maxLength={100} className={field} />
              </label>
              <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Add</button>
            </form>
            <p className="pt-2 text-sm">The same person, on both customers. A change to their phone or email shows on both.</p>
          </details>
        ) : null}
      </section>
      </>) : null}

      {tab === "billing" ? (
      <section className="flex flex-col gap-4">
        <SheetHeading>Checkout and tax</SheetHeading>
        <form action={saveSettings} className="grid gap-3 sm:max-w-md">
          <input type="hidden" name="id" value={row.id} />
          <input type="hidden" name="tab" value="billing" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="taxExempt" defaultChecked={settings.taxExempt} />
            Tax-exempt
          </label>
          <label className="grid gap-1 text-sm">
            Certificate
            <input name="taxCertificate" defaultValue={settings.taxCertificate ?? ""} className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Certificate expiry
            <input type="date" name="taxCertificateExpiresOn" defaultValue={settings.taxCertificateExpiresOn ?? ""} className={field} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="poRequired" defaultChecked={settings.poRequired} />
            Needs a PO number on every order
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="costCenterRequired" defaultChecked={settings.costCenterRequired} />
            Needs a cost center on every order
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="payLater" defaultChecked={settings.payLater} />
            May pay after the event
          </label>
          <label className="grid gap-1 text-sm">
            Default delivery notes
            <textarea name="defaultDeliveryNotes" defaultValue={settings.defaultDeliveryNotes ?? ""} rows={3} maxLength={2000} className="rounded border border-black/10 px-2 py-1" />
          </label>
          <p className="text-sm">An expired certificate does not remove tax. The storefront refuses checkout without a required PO or cost center.</p>
          <button type="submit" className="btn btn-primary w-fit">Save settings</button>
        </form>
      </section>
      ) : null}
    </div>
  );
}

/**
 * Orders (Sprint 10.2): the account's jobs, newest first. Reorder copies a job to a new day as a new job at revision 1 and leaves the
 * old job as it was; "Repeat weekly" makes a standing order from it.
 */
async function OrdersTab({ customerId, accessToken, zoneOf }: { customerId: string; accessToken: string; zoneOf: (locationId: string) => string }) {
  const jobs = await customerJobs(accessToken, customerId);
  if (!jobs.ok) return <p role="alert">GeekAPI refused the orders ({jobs.status}): {jobs.detail}</p>;
  if (jobs.value.length === 0) return <p>No orders yet. <Link href={`/jobs/new?customer=${customerId}`} className="font-semibold">New phone order</Link></p>;
  return (
    <ul className="border-t border-black/10">
      {jobs.value.map((job) => <OrderRow key={job.id} job={job} customerId={customerId} zone={zoneOf(job.locationId)} />)}
    </ul>
  );
}

function OrderRow({ job, customerId, zone }: { job: CateringJobSummary; customerId: string; zone: string }) {
  const day = dayKey(job.deliverByAt, zone);
  const style = SERVICE_STYLES.find(([value]) => value === job.serviceStyle)?.[1] ?? job.serviceStyle;
  const today = todayIn(zone);
  const time = toLocalInput(job.deliverByAt, zone).slice(11, 16);
  // A week after the order, or a week from today for an older one, at the same time.
  const nextWeek = `${addDays(day > today ? day : today, 7)}T${time}`;
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "long" }).format(new Date(job.deliverByAt));
  return (
    <li className={`grid gap-2 border-b border-l-4 border-black/10 py-3 pl-3 ${statusTone[job.status] ?? "border-l-black/30"}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <Link href={`/jobs/${job.id}`} className="font-semibold text-[#0B162A]">{dayLabel(day)}, {when(job.deliverByAt, zone)} · {job.venue}</Link>
        <span className="text-sm">{job.guestCount} guests · {style} · {jobStatus(job.status, job.serviceStyle)} · ${dollars(job.totalCents ?? 0)}</span>
      </div>
      <div className="flex flex-wrap gap-3 text-sm">
        <details>
          <summary className="cursor-pointer font-semibold text-[#0B162A]">Reorder</summary>
          <form action={reorderAction} className="mt-2 flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={customerId} />
            <input type="hidden" name="jobId" value={job.id} />
            <input type="hidden" name="zone" value={zone} />
            <label className="grid gap-1">New deliver-by
              <input type="datetime-local" name="deliverBy" required defaultValue={nextWeek} className={field} />
            </label>
            <label className="grid gap-1">Reason, if a warning asks
              <input name="overrideReason" maxLength={500} className={field} />
            </label>
            <button type="submit" className="btn btn-primary">Reorder</button>
          </form>
        </details>
        <details>
          <summary className="cursor-pointer font-semibold text-[#0B162A]">Repeat weekly</summary>
          <StandingForm customerId={customerId} fromJobId={job.id} standing={null}
            defaults={{ name: `${weekday} ${style.toLowerCase()}`, weekdays: [weekday], localTime: time, startsOn: today }} />
        </details>
      </div>
    </li>
  );
}

/** Standing orders (Sprint 10.3): each one's schedule, its next occurrence, and pausing it. */
async function StandingTab({ customerId, accessToken }: { customerId: string; accessToken: string }) {
  const standing = await listStandingOrders(accessToken, customerId);
  if (!standing.ok) return <p role="alert">GeekAPI refused the standing orders ({standing.status}): {standing.detail}</p>;
  return (
    <div className="grid gap-4">
      <p className="text-sm">A standing order makes each occurrence&apos;s job ahead of time, from the job it was made from. Each job it makes is edited on its own; make one with &quot;Repeat weekly&quot; on an order.</p>
      {standing.value.length === 0 ? <p>No standing orders.</p> : null}
      {standing.value.map((order) => (
        <section key={order.id} className="grid gap-2 rounded border border-black/10 p-3">
          <p className="font-semibold text-[#0B162A]">{order.name}{order.active ? "" : " · paused"}</p>
          <p className="text-sm">
            {order.weekdays.join(", ")} at {order.localTime} · {order.guestCount} guests · {order.venue} · {order.lineCount} {order.lineCount === 1 ? "item" : "items"}
          </p>
          <p className="text-sm">
            {order.nextOn ? `Next: ${dayLabel(order.nextOn)}, made ${order.generateDaysAhead} days ahead` : "Nothing scheduled"}
            {order.lastGeneratedOn ? ` · last made for ${dayLabel(order.lastGeneratedOn)}` : ""}
          </p>
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-[#0B162A]">Change the schedule</summary>
            <StandingForm customerId={customerId} fromJobId={null} standing={order}
              defaults={{ name: order.name, weekdays: order.weekdays, localTime: order.localTime, startsOn: order.startsOn }} />
          </details>
        </section>
      ))}
    </div>
  );
}

function StandingForm({ customerId, fromJobId, standing, defaults }: {
  customerId: string;
  fromJobId: string | null;
  standing: StandingOrder | null;
  defaults: { name: string; weekdays: string[]; localTime: string; startsOn: string };
}) {
  return (
    <form action={standingOrderAction} className="mt-2 grid gap-3 sm:max-w-xl">
      <input type="hidden" name="id" value={customerId} />
      {fromJobId ? <input type="hidden" name="fromJobId" value={fromJobId} /> : null}
      {standing ? <input type="hidden" name="standingId" value={standing.id} /> : null}
      <label className="grid gap-1 text-sm">Name
        <input name="name" required maxLength={80} defaultValue={defaults.name} className={field} />
      </label>
      <fieldset className="flex flex-wrap gap-3 text-sm">
        <legend className="mb-1">Every</legend>
        {WEEKDAYS.map((day) => (
          <label key={day} className="flex items-center gap-1">
            <input type="checkbox" name="weekdays" value={day} defaultChecked={defaults.weekdays.includes(day)} /> {day.slice(0, 3)}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap gap-3 text-sm">
        <label className="grid gap-1">Deliver by
          <input type="time" name="localTime" required defaultValue={defaults.localTime} className={field} />
        </label>
        <label className="grid gap-1">Make it … days ahead
          <input type="number" name="generateDaysAhead" min={1} max={60} required defaultValue={standing?.generateDaysAhead ?? 7} className={`${field} w-24`} />
        </label>
        <label className="grid gap-1">Starts
          <input type="date" name="startsOn" required defaultValue={defaults.startsOn} className={field} />
        </label>
        <label className="grid gap-1">Ends (optional)
          <input type="date" name="endsOn" defaultValue={standing?.endsOn ?? ""} className={field} />
        </label>
      </div>
      {standing ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={standing.active} /> Active (untick to pause)
        </label>
      ) : <input type="hidden" name="active" value="on" />}
      <button type="submit" className="btn btn-primary w-fit">{standing ? "Save the schedule" : "Make the standing order"}</button>
    </form>
  );
}

/**
 * Billing (Sprint 10.2): the invoices and credit notes Geek-Accounting holds for this customer's recent orders, from its event-fed copy,
 * and what each order still owes. Terms and the credit limit are edited in Geek-Accounting.
 */
async function BillingInvoices({ customerId, accessToken, zoneOf }: { customerId: string; accessToken: string; zoneOf: (locationId: string) => string }) {
  const jobs = await customerJobs(accessToken, customerId);
  if (!jobs.ok) return <p role="alert">GeekAPI refused the orders ({jobs.status}): {jobs.detail}</p>;
  const recent = jobs.value.filter((job) => job.status !== "cancelled").slice(0, 12);
  const books = await Promise.all(recent.map(async (job) => ({ job, books: await jobBooks(accessToken, job.id) })));
  return (
    <section className="flex flex-col gap-4">
      <SheetHeading>Invoices and balances</SheetHeading>
      {recent.length === 0 ? <p>No orders to bill yet.</p> : (
        <ul className="border-t border-black/10">
          {books.map(({ job, books: b }) => (
            <li key={job.id} className="grid gap-1 border-b border-black/10 py-3 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <Link href={`/jobs/${job.id}?tab=money`} className="font-semibold text-[#0B162A]">{dayLabel(dayKey(job.deliverByAt, zoneOf(job.locationId)))} · {job.venue}</Link>
                <span className={job.pastDue ? "font-semibold text-[#8a2702]" : ""}>Total ${dollars(job.totalCents ?? 0)} · owes ${dollars(job.balanceCents ?? 0)}{job.pastDue ? " · past due" : ""}</span>
              </div>
              {!b.ok ? <span>GeekAPI refused this order&apos;s invoices ({b.status}).</span>
                : (b.value.invoices ?? []).length === 0 ? <span>No invoice in Geek-Accounting yet.</span>
                  : (b.value.invoices ?? []).map((invoice) => (
                    <span key={invoice.invoiceId}>
                      Invoice {invoice.number ?? invoice.invoiceId} · {invoice.status} · ${dollars(invoice.totalCents)}, ${dollars(invoice.balanceCents)} open
                    </span>
                  ))}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** A contact's saved values as hidden fields, so a one-button form ("Make primary") sends them unchanged. */
function ContactFields({ customerId, contact }: { customerId: string; contact: CateringCustomerContact }) {
  return (
    <>
      <input type="hidden" name="id" value={customerId} />
      <input type="hidden" name="contactId" value={contact.id} />
      <input type="hidden" name="name" value={contact.name} />
      <input type="hidden" name="email" value={contact.email ?? ""} />
      <input type="hidden" name="phone" value={contact.phone ?? ""} />
      <input type="hidden" name="role" value={contact.role ?? ""} />
      {contact.isBillTo ? <input type="hidden" name="isBillTo" value="on" /> : null}
    </>
  );
}

function ContactForm({ customerId, contact }: { customerId: string; contact: CateringCustomerContact | null }) {
  return (
    <form action={saveContact} className="grid gap-2 border-b border-black/10 pb-4 sm:grid-cols-[1fr_1fr_1fr_1fr] sm:items-end">
      <input type="hidden" name="id" value={customerId} />
      {contact ? <input type="hidden" name="contactId" value={contact.id} /> : null}
      <label className="grid gap-1 text-sm">
        Name
        <input name="name" required defaultValue={contact?.name ?? ""} className={field} />
      </label>
      <label className="grid gap-1 text-sm">
        Role
        <input name="role" maxLength={100} defaultValue={contact?.role ?? ""} placeholder="Office manager" className={field} />
      </label>
      <label className="grid gap-1 text-sm">
        Email
        <input name="email" type="email" defaultValue={contact?.email ?? ""} className={field} />
      </label>
      <label className="grid gap-1 text-sm">
        Phone
        <input name="phone" defaultValue={contact?.phone ?? ""} className={field} />
      </label>
      <div className="flex flex-wrap items-center gap-4 text-sm sm:col-span-4">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="isPrimary" defaultChecked={contact?.isPrimary ?? false} />
          Primary
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="isBillTo" defaultChecked={contact?.isBillTo ?? false} />
          Bill to
        </label>
        <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">{contact ? "Save contact" : "Add contact"}</button>
      </div>
    </form>
  );
}
