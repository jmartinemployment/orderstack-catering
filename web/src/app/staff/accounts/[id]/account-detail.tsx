import { cookies } from "next/headers";
import { linkContact, removeContact, saveContact, saveCustomerDetails, saveSettings } from "@/app/staff/accounts/actions";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { dollars } from "@/lib/catering-api";
import type { CateringCustomerContact } from "@/lib/catering-ledger";
import { getCustomer, listCustomers } from "@/lib/catering-ledger";
import { listLocations } from "@/lib/catering-api";
import { listPeople, listTasks } from "@/lib/catering-jobs";
import { locationZones, todayIn } from "@/lib/local-time";
import { TasksCard } from "@/app/staff/tasks-card";
import { readSession } from "@/lib/session";
import { SheetHeading } from "@/app/staff/staff-ticket";

const field = "h-10 rounded border border-black/10 px-2";

/**
 * One customer (P2.3). Name, email, phone and contacts are Geek-Accounting's: edits here are sent there, and changes made there show
 * here as they happen. Terms come from Geek-Accounting too. The settings below are catering's own.
 */
export async function AccountDetail({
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
  const firstZone = locations.ok ? locationZones(locations.value).first : null;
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
          {settings.taxExempt ? "Tax-exempt" : "Taxed"}
          {row.terms ? `, ${row.terms}` : ""}
          {row.creditLimitCents == null ? "" : `, limit $${dollars(row.creditLimitCents)}`}
        </p>
      </div>

      {firstZone ? (
        <div className="sm:max-w-md">
          <TasksCard subjectKind="account" subjectId={row.id} tasks={tasks} people={people.ok ? people.value : []} me={session.user.sub}
            today={todayIn(firstZone)} back={`/accounts/${encodeURIComponent(row.id)}`} />
        </div>
      ) : null}

      <section className="flex flex-col gap-4">
        <SheetHeading>Customer</SheetHeading>
        <form action={saveCustomerDetails} className="grid gap-3 sm:max-w-md">
          <input type="hidden" name="id" value={row.id} />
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

      <section className="flex flex-col gap-4">
        <SheetHeading>Catering settings</SheetHeading>
        <form action={saveSettings} className="grid gap-3 sm:max-w-md">
          <input type="hidden" name="id" value={row.id} />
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
          <p className="text-sm">An expired certificate does not remove tax.</p>
          <button type="submit" className="btn btn-primary w-fit">Save settings</button>
        </form>
      </section>
    </div>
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
