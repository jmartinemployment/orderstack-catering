import { cookies } from "next/headers";
import { saveContact, saveCustomerDetails, saveSettings } from "@/app/staff/accounts/actions";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { dollars } from "@/lib/catering-api";
import type { CateringCustomerContact } from "@/lib/catering-ledger";
import { getCustomer } from "@/lib/catering-ledger";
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
        {row.contacts.map((contact) => (
          <ContactForm key={contact.id} customerId={row.id} contact={contact} />
        ))}
        <details className="rounded border border-black/10 px-3 py-2">
          <summary className="cursor-pointer text-sm font-semibold text-[#0B162A]">Add a contact</summary>
          <div className="pt-3">
            <ContactForm customerId={row.id} contact={null} />
          </div>
        </details>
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

function ContactForm({ customerId, contact }: { customerId: string; contact: CateringCustomerContact | null }) {
  return (
    <form action={saveContact} className="grid gap-2 border-b border-black/10 pb-4 sm:grid-cols-[1fr_1fr_1fr] sm:items-end">
      <input type="hidden" name="id" value={customerId} />
      {contact ? <input type="hidden" name="contactId" value={contact.id} /> : null}
      <label className="grid gap-1 text-sm">
        Name
        <input name="name" required defaultValue={contact?.name ?? ""} className={field} />
      </label>
      <label className="grid gap-1 text-sm">
        Email
        <input name="email" type="email" defaultValue={contact?.email ?? ""} className={field} />
      </label>
      <label className="grid gap-1 text-sm">
        Phone
        <input name="phone" defaultValue={contact?.phone ?? ""} className={field} />
      </label>
      <div className="flex flex-wrap items-center gap-4 text-sm sm:col-span-3">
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
