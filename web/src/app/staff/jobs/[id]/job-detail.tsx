import Link from "next/link";
import { cookies } from "next/headers";
import { EventFields } from "@/app/staff/event-form";
import { saveJob } from "@/app/staff/jobs/actions";
import { takeDeposit, voidDeposit } from "@/app/staff/jobs/money-actions";
import { dollars } from "@/lib/catering-api";
import { jobDocuments, jobMoney } from "@/lib/catering-ledger";
import { getJob, stampInput } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

const statuses = ["draft", "confirmed", "in_production", "out_for_delivery", "cancelled"];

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
  const row = job.value;
  return (
    <div className="flex flex-col gap-6">
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      <p className="text-sm text-zinc-500">Revision {row.revision}. Row version {row.version}. A save sends If-Match.</p>
      <ul className="text-sm">
        {row.lines.map((line) => (
          <li key={line.id}>
            {line.quantity} × {line.name} · {line.pricingMode === "per_person" ? "per person" : "fixed"} · ${dollars(line.unitPriceCents)}
          </li>
        ))}
      </ul>
      <form action={saveJob} className="grid gap-3">
        <input type="hidden" name="id" value={row.id} />
        <input type="hidden" name="version" value={row.version} />
        <label className="grid gap-1 text-sm">
          Status
          <select name="status" defaultValue={row.status} className="h-10 rounded border border-black/10 px-2 dark:border-white/15">
            {statuses.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </label>
        <EventFields
          items={[]}
          eventOnly
          selected={row.lines}
          defaults={{
            accountName: row.accountName,
            contactName: row.contactName,
            guestCount: row.guestCount,
            serviceStyle: row.serviceStyle,
            venue: row.venue,
            dietaryNotes: row.dietaryNotes,
            kitchenReadyAt: stampInput(row.kitchenReadyAt),
            driverPickupAt: stampInput(row.driverPickupAt),
            deliverByAt: stampInput(row.deliverByAt),
            serveEndAt: stampInput(row.serveEndAt),
          }}
        />
        <button type="submit" className="h-10 w-fit rounded-full bg-foreground px-4 text-sm text-background">Save job</button>
      </form>
      {row.accountId ? <p className="text-sm">Account <Link href={`/accounts/${row.accountId}`} className="underline">terms and certificate</Link>.</p> : null}
      {money.ok ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Money</h2>
          <p className="text-sm">Subtotal ${dollars(money.value.subtotalCents)}. Tax ${dollars(money.value.taxCents ?? 0)}. Delivery ${dollars(money.value.deliveryFeeCents ?? 0)}. Applied ${dollars(money.value.appliedCents)}. Balance due ${dollars(money.value.balanceDueCents)}.</p>
          {row.deliveryZoneName ? <p className="text-sm">Zone {row.deliveryZoneName}.</p> : null}
          {money.value.taxNote ? <p className="text-sm">{money.value.taxNote}</p> : null}
          <ul className="text-sm">
            {money.value.payments.map((payment) => (
              <li key={payment.id}>
                {payment.purpose} ${dollars(payment.amountCents)}{payment.voidedAt ? ` · void${payment.voidReason ? `: ${payment.voidReason}` : ""}` : ""}
              </li>
            ))}
          </ul>
          <form action={takeDeposit} className="flex items-end gap-2">
            <input type="hidden" name="id" value={row.id} />
            <label className="grid gap-1 text-sm">
              Deposit
              <input name="amount" inputMode="decimal" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
            </label>
            <button type="submit" className="h-10 rounded-full border border-black/10 px-4 text-sm dark:border-white/15">Record deposit</button>
          </form>
          {money.value.payments.filter((payment) => !payment.voidedAt).map((payment) => (
            <form key={payment.id} action={voidDeposit} className="flex items-end gap-2">
              <input type="hidden" name="jobId" value={row.id} />
              <input type="hidden" name="paymentId" value={payment.id} />
              <label className="grid gap-1 text-sm">
                Void {payment.purpose} ${dollars(payment.amountCents)}
                <input name="reason" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
              </label>
              <button type="submit" className="h-10 rounded-full border border-black/10 px-4 text-sm dark:border-white/15">Void</button>
            </form>
          ))}
        </section>
      ) : <p role="alert">GeekAPI refused the balance ({money.status}): {money.detail}</p>}
      {documents.ok ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Documents</h2>
          <ul className="text-sm">
            {documents.value.map((document) => (
              <li key={document.id}>
                <a className="underline" href={`/api/catering/documents/${document.id}`}>{document.kind} · revision {document.revision}</a>
                {document.voidedAt ? " · void" : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : <p role="alert">GeekAPI refused the documents ({documents.status}): {documents.detail}</p>}
    </div>
  );
}
