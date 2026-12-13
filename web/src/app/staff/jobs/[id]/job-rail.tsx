import Link from "next/link";
import { dayKey, dayLabel } from "@/app/staff/staff-format";
import { dollars } from "@/lib/catering-api";
import type { CateringJob } from "@/lib/catering-jobs";
import type { CateringBooksDocument, CateringBooksInvoice, CateringCustomer } from "@/lib/catering-ledger";

const heading = "text-xs font-bold uppercase tracking-wide text-black/60";

/**
 * The job's right rail (Sprint 3.4): the account card (terms, the tax certificate with "expired" in words, job count, last order,
 * Reorder), contacts with tap-to-call, and where the job stands in Geek-Accounting from the event-fed copy. Below the tabs on a phone.
 */
export function JobRail({
  job,
  zone,
  customer,
  lastOrder,
  books,
  today,
  tasks,
}: {
  job: CateringJob;
  zone: string;
  customer: CateringCustomer | null;
  lastOrder: { job: CateringJob; jobCount: number } | null;
  books: { connected: boolean; documents: CateringBooksDocument[]; invoices?: CateringBooksInvoice[] | null } | null;
  today: string;
  /** Sprint 7.5: the job's tasks card. */
  tasks?: React.ReactNode;
}) {
  const cert = customer?.settings;
  const expired = !!cert?.taxExempt && !!cert.taxCertificateExpiresOn && cert.taxCertificateExpiresOn < today;
  const latestDoc = books ? [...books.documents].filter((d) => d.kind === "invoice").sort((a, b) => b.revision - a.revision)[0] : undefined;
  const invoice = latestDoc ? books?.invoices?.find((i) => i.invoiceId === latestDoc.accountGoId) : undefined;

  return (
    <aside className="grid content-start gap-5 text-sm">
      <section className="grid gap-1">
        <p className={heading}>Account</p>
        {customer ? (
          <>
            <Link href={`/accounts/${customer.id}`} className="font-semibold text-[#0B162A]">{customer.name}</Link>
            <p>{customer.terms ?? "No terms set in Geek-Accounting"}</p>
            {cert?.taxExempt ? (
              expired ? (
                <p className="font-semibold text-[#8a2702]">Tax exempt certificate expired {cert.taxCertificateExpiresOn}. Tax applies.</p>
              ) : (
                <p>Tax exempt{cert.taxCertificateExpiresOn ? ` until ${cert.taxCertificateExpiresOn}` : ""}</p>
              )
            ) : null}
            <p>
              {lastOrder
                ? `${lastOrder.jobCount} ${lastOrder.jobCount === 1 ? "job" : "jobs"}, last on ${dayLabel(dayKey(lastOrder.job.deliverByAt, zone))}`
                : "No earlier orders"}
            </p>
            <Link href={`/jobs/new?customer=${customer.id}&reorder=1`} className="btn w-fit border border-black/15 bg-white text-[#0B162A] no-underline">Reorder</Link>
          </>
        ) : <p>{job.accountName ?? "No customer on this job."}</p>}
      </section>

      {customer && customer.contacts.length > 0 ? (
        <section className="grid gap-2">
          <p className={heading}>Contacts</p>
          {customer.contacts.map((contact) => (
            <p key={contact.id}>
              <span className="font-semibold">{contact.name}</span>
              {contact.role ? <span className="text-black/70"> · {contact.role}</span> : null}
              {contact.phone ? <> · <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="font-semibold text-[#0B162A]">{contact.phone}</a></> : null}
              {contact.email ? <span className="block"><a href={`mailto:${contact.email}`}>{contact.email}</a></span> : null}
            </p>
          ))}
        </section>
      ) : null}

      {tasks}

      <section className="grid gap-1">
        <p className={heading}>Geek-Accounting</p>
        {!books ? <p>Not loaded.</p> : !books.connected ? <p>Not connected.</p> : !latestDoc ? <p>No invoice sent yet.</p> : invoice ? (
          <p>
            Invoice {invoice.number ?? latestDoc.accountGoNumber ?? ""} · {invoice.status} · revision {latestDoc.revision}
            {invoice.status !== "draft" ? <span className="block">${dollars(invoice.balanceCents)} due of ${dollars(invoice.totalCents)}</span> : null}
            {latestDoc.revision < job.revision ? <span className="block text-[#8a2702]">Revision {job.revision} is not sent yet.</span> : null}
          </p>
        ) : (
          <p>Draft invoice · revision {latestDoc.revision}</p>
        )}
      </section>
    </aside>
  );
}
