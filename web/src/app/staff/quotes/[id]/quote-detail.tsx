import Link from "next/link";
import { cookies } from "next/headers";
import { EventFields } from "@/app/staff/event-form";
import { confirmDraft, reviseDraft, sendDraft } from "@/app/staff/quotes/actions";
import { listItems } from "@/lib/catering-api";
import { proposalDocuments } from "@/lib/catering-ledger";
import { getQuote, stampInput } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";
import { dayKey, dayLabel, quoteTone, when, who, words } from "@/app/staff/staff-format";

export async function QuoteDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[]; link?: string | string[] }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const notice = typeof query.notice === "string" ? query.notice : null;
  const link = typeof query.link === "string" && /^[A-Za-z0-9_-]{43}$/.test(query.link) ? query.link : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const quote = await getQuote(session.accessToken, id);
  if (!quote.ok) return <p role="alert">GeekAPI refused the quote ({quote.status}): {quote.detail}</p>;
  const row = quote.value;
  const papers = await proposalDocuments(session.accessToken, row.current.id);
  if (row.current.status !== "draft") {
    return (
      <div className="flex flex-col gap-3">
        <p>This proposal is {row.current.status}.</p>
        {row.fulfillmentId ? <p>The job is <Link href={`/jobs/${row.fulfillmentId}`} className="underline">open</Link>.</p> : null}
        {papers.ok ? papers.value.map((document) => (
          <p key={document.id}><a className="underline" href={`/api/catering/documents/${document.id}`}>{document.kind} · version {document.revision}</a></p>
        )) : <p role="alert">GeekAPI refused the proposal PDF ({papers.status}): {papers.detail}</p>}
      </div>
    );
  }
  const items = await listItems(session.accessToken, row.locationId);
  if (!items.ok) return <p role="alert">GeekAPI refused the menu ({items.status}): {items.detail}</p>;
  return (
    <div className="flex flex-col gap-6">
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      {link ? <p className="text-sm">The guest link is <span className="font-mono">/p/{link}</span> on the restaurant site. Sending again revokes it.</p> : null}
      <div className={`border-l-4 pl-4 ${quoteTone}`}>
        <p className="font-[var(--font-sora)] text-3xl font-black leading-[0.95] text-[#0B162A]">{who({ contactName: row.contactName, accountName: row.accountName, venue: row.current.venue })}</p>
        <p className="mt-2">{dayLabel(dayKey(row.current.deliverByAt))}, quote</p>
        <p className="mt-1 text-sm">{row.current.venue}, {row.current.guestCount} guests, {words(row.current.serviceStyle)}, version {row.current.versionNumber}</p>
      </div>
      <div className="grid grid-cols-2 divide-x divide-y divide-black/10 border border-black/10 sm:grid-cols-4 sm:divide-y-0">
        <p className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{when(row.current.kitchenReadyAt)}</span><span className="mt-1 block text-sm">Kitchen ready</span></p>
        <p className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{when(row.current.driverPickupAt)}</span><span className="mt-1 block text-sm">Driver pickup</span></p>
        <p className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{when(row.current.deliverByAt)}</span><span className="mt-1 block text-sm">Deliver by</span></p>
        <p className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{when(row.current.serveEndAt)}</span><span className="mt-1 block text-sm">Serve ends</span></p>
      </div>
      <p className="text-sm">Version {row.current.versionNumber}. Saving writes the next version and keeps the prices already on these lines.</p>
      {papers.ok ? (
        <ul className="text-sm">
          {papers.value.map((document) => (
            <li key={document.id}>
              <a className="underline" href={`/api/catering/documents/${document.id}`}>{document.kind} · version {document.revision}</a>
            </li>
          ))}
        </ul>
      ) : <p role="alert">GeekAPI refused the proposal PDF ({papers.status}): {papers.detail}</p>}
      <form action={reviseDraft} className="grid gap-3">
        <input type="hidden" name="id" value={row.id} />
        <input type="hidden" name="version" value={row.current.version} />
        <p className="text-sm">{row.contactName || "No contact"}{row.accountName ? ` · ${row.accountName}` : ""}</p>
        <EventFields
          items={items.value}
          selected={row.current.lines}
          showPeople={false}
          defaults={{
            accountName: row.accountName,
            contactName: row.contactName,
            guestCount: row.current.guestCount,
            serviceStyle: row.current.serviceStyle,
            venue: row.current.venue,
            dietaryNotes: row.current.dietaryNotes,
            kitchenReadyAt: stampInput(row.current.kitchenReadyAt),
            driverPickupAt: stampInput(row.current.driverPickupAt),
            deliverByAt: stampInput(row.current.deliverByAt),
            serveEndAt: stampInput(row.current.serveEndAt),
          }}
        />
        <button type="submit" className="h-10 w-fit rounded-full bg-foreground px-4 text-sm text-background">Save new version</button>
      </form>
      <form action={sendDraft}>
        <input type="hidden" name="id" value={row.id} />
        <button type="submit" className="h-10 rounded-full border border-black/10 px-4 text-sm dark:border-white/15">Send link</button>
      </form>
      <form action={confirmDraft}>
        <input type="hidden" name="id" value={row.id} />
        <input type="hidden" name="version" value={row.current.version} />
        <button type="submit" className="h-10 rounded-full border border-black/10 px-4 text-sm dark:border-white/15">Confirm into a job</button>
      </form>
    </div>
  );
}
