import Link from "next/link";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { cookies } from "next/headers";
import { EventFields } from "@/app/staff/event-form";
import { SaveBar } from "@/app/staff/save-bar";
import { NotesSummary } from "@/app/staff/notes-summary";
import { confirmDraft, reviseDraftTab, sendDraft } from "@/app/staff/quotes/actions";
import { getMenuLists, listItems, listLocations, type CateringResult } from "@/lib/catering-api";
import { proposalDocuments, type CateringDocumentInfo } from "@/lib/catering-ledger";
import { getQuote } from "@/lib/catering-jobs";
import { locationZones, toLocalInput } from "@/lib/local-time";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { readSession } from "@/lib/session";
import { dayKey, dayLabel, quoteTone, when, who, words } from "@/app/staff/staff-format";
import { MenuLines, menuRows, SheetHeading } from "@/app/staff/staff-ticket";

function Papers({ papers }: { papers: CateringResult<CateringDocumentInfo[]> }) {
  return (
    <section className="flex flex-col gap-4">
      <SheetHeading>Papers</SheetHeading>
      {papers.ok ? (
        papers.value.length === 0 ? <p>No papers for this version.</p> : (
          <ul className="border-t border-black/10">
            {papers.value.map((document) => (
              <li key={document.id} className="border-b border-black/10 py-3">
                <a className="font-semibold text-[#0B162A] no-underline" href={`/api/catering/documents/${document.id}`}>
                  {words(document.kind)}, revision {document.revision}
                </a>
                {document.voidedAt ? <span className="mt-1 block text-sm">Voided</span> : null}
              </li>
            ))}
          </ul>
        )
      ) : <p role="alert">GeekAPI refused the papers ({papers.status}): {papers.detail}</p>}
    </section>
  );
}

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
  // The allergen list a dietary need can be tagged with (Sprint 2.5).
  const menuLists = await getMenuLists(session.accessToken);
  const placeLocations = await listLocations(session.accessToken);
  if (!placeLocations.ok) return <p role="alert">GeekAPI refused the location list ({placeLocations.status}): {placeLocations.detail}</p>;
  const placeZones = locationZones(placeLocations.value);
  const zone = placeZones.zoneOf(row.locationId);
  if (!zone) return <TimeZoneNotice names={placeZones.missing} />;
  const day = row.current.deliverByAt ? dayKey(row.current.deliverByAt, zone) : (row.request?.eventDate ?? null);
  const clock = (iso: string | null) => (iso ? when(iso, zone, day ?? undefined) : "Not set");
  const papers = await proposalDocuments(session.accessToken, row.current.id);
  const menu = menuRows(row.current.lines);
  const face = (
    <>
      <div className={`border-l-4 pl-4 ${quoteTone}`}>
        <p className="font-[var(--font-sora)] text-3xl font-black leading-[0.95] text-[#0B162A]">{who({ contactName: row.contactName, accountName: row.accountName, venue: row.current.venue ?? "" })}</p>
        <p className="mt-2">{day ? dayLabel(day) : "No date yet"}, {words(row.current.status)}</p>
        <p className="mt-1 text-sm">
          {row.current.venue ?? "No venue yet"}, {row.current.guestCount === null ? "guests to confirm" : `${row.current.guestCount} guests`},{" "}
          {row.current.serviceStyle ? words(row.current.serviceStyle) : "style to choose"}, version {row.current.versionNumber}
        </p>
      </div>
      {row.customerId ? (
        <p>
          <Link href={`/accounts/${row.customerId}`} className="font-semibold text-[#0B162A] no-underline">{row.accountName || row.contactName || "Customer"}</Link>
          {row.contactName && row.contactName !== row.accountName ? <span className="ml-2 text-sm">{row.contactName}</span> : null}
        </p>
      ) : row.requester ? (
        <section className="flex flex-col gap-2">
          <SheetHeading>Who asked</SheetHeading>
          <dl className="grid gap-1 text-sm sm:grid-cols-[10rem_1fr]">
            <dt className="font-semibold">Name</dt><dd>{row.requester.name ?? "Not given"}</dd>
            {row.requester.company ? <><dt className="font-semibold">Company</dt><dd>{row.requester.company}</dd></> : null}
            <dt className="font-semibold">Email</dt><dd>{row.requester.email ?? "Not given"}</dd>
            <dt className="font-semibold">Phone</dt><dd>{row.requester.phone ?? "Not given"}</dd>
          </dl>
          <p className="text-sm">A lead. Sending the proposal or confirming the quote makes them a customer in Geek-Accounting.</p>
        </section>
      ) : null}
      {row.request ? (
        <section className="flex flex-col gap-2">
          <SheetHeading>What the guest asked for</SheetHeading>
          <dl className="grid gap-1 text-sm sm:grid-cols-[10rem_1fr]">
            <dt className="font-semibold">Event date</dt><dd>{row.request.eventDate ? dayLabel(row.request.eventDate) : "Not given"}</dd>
            <dt className="font-semibold">Guests, about</dt><dd>{row.request.approximateGuests ?? "Not given"}</dd>
            <dt className="font-semibold">Service style</dt>
            <dd>{row.request.serviceStyle === "not_sure" ? "Not sure" : row.request.serviceStyle ? words(row.request.serviceStyle) : "Not given"}</dd>
            <dt className="font-semibold">Budget</dt><dd>{row.request.budget ?? "Not given"}</dd>
            <dt className="font-semibold">Message</dt><dd className="whitespace-pre-line">{row.request.message ?? "None"}</dd>
          </dl>
        </section>
      ) : null}
      <div className="grid grid-cols-2 divide-x divide-y divide-black/10 border border-black/10 sm:grid-cols-4 sm:divide-y-0">
        <p className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{clock(row.current.kitchenReadyAt)}</span><span className="mt-1 block text-sm">Kitchen ready</span></p>
        <p className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{clock(row.current.driverPickupAt)}</span><span className="mt-1 block text-sm">Driver pickup</span></p>
        <p className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{clock(row.current.deliverByAt)}</span><span className="mt-1 block text-sm">Deliver by</span></p>
        <p className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{clock(row.current.serveEndAt)}</span><span className="mt-1 block text-sm">Serve ends</span></p>
      </div>
      <NotesSummary kitchenNote={row.current.dietaryNotes} notes={row.current.eventNotes} />
      <section className="flex flex-col gap-4">
        <SheetHeading>Menu</SheetHeading>
        <MenuLines lines={menu} />
      </section>
    </>
  );
  if (row.current.status !== "draft") {
    return (
      <div className="flex flex-col gap-8">
        {face}
        {row.fulfillmentId ? (
          <p><Link href={`/jobs/${row.fulfillmentId}`} className="font-semibold text-[#0B162A] no-underline">Open the job</Link></p>
        ) : null}
        <Papers papers={papers} />
      </div>
    );
  }
  const items = await listItems(session.accessToken, row.locationId);
  if (!items.ok) return <p role="alert">GeekAPI refused the menu ({items.status}): {items.detail}</p>;
  return (
    <div className="flex flex-col gap-8">
      <StaffNotice notice={notice} />
      {link ? <p className="text-sm">The guest link is <span className="font-mono">/p/{link}</span> on the restaurant site. Sending again revokes it.</p> : null}
      {face}
      <Papers papers={papers} />
      <section className="flex flex-col gap-4">
        <SheetHeading>Details</SheetHeading>
        <p className="text-sm">Version {row.current.versionNumber}. Saving writes the next version and keeps the prices already on these lines. An optional line is offered and left out of the total.</p>
      <SaveBar
        key={`quote-${row.current.version}`}
        action={reviseDraftTab}
        hidden={{ id: row.id }}
        labels={{
          guestCount: "Guest count", serviceStyle: "Service style", venue: "Venue", deliveryZoneId: "Delivery zone",
          kitchenReadyAt: "Kitchen ready", driverPickupAt: "Driver pickup", deliverByAt: "Deliver by", serveEndAt: "Serve end",
          lines: "Menu", dietaryNeeds: "Allergens and dietary needs", clientNote: "Client note", dietaryNotes: "Kitchen note",
          driverNote: "Driver and setup note", internalNote: "Internal note",
        }}
        lineNames={Object.fromEntries([...items.value.map((i) => [i.id, i.name]), ...row.current.lines.map((l) => [l.cateringItemId, l.name])])}
        revision={row.current.versionNumber}
        version={row.current.version}
        timeZone={zone}
        unit="version"
        everySaveBumps
      >
        <EventFields
        allergens={menuLists.ok ? menuLists.value.allergens : undefined}
          taxRatePpm={placeLocations.value.find((l) => l.id === row.locationId)?.taxRatePpm ?? null}
          items={items.value}
          selected={row.current.lines}
          showPeople={false}
          defaults={{
            accountName: row.accountName,
            contactName: row.contactName,
            guestCount: row.current.guestCount ?? row.request?.approximateGuests ?? undefined,
            serviceStyle: row.current.serviceStyle ?? undefined,
            venue: row.current.venue ?? undefined,
            dietaryNotes: row.current.dietaryNotes,
            eventNotes: row.current.eventNotes,
            kitchenReadyAt: row.current.kitchenReadyAt ? toLocalInput(row.current.kitchenReadyAt, zone) : "",
            driverPickupAt: row.current.driverPickupAt ? toLocalInput(row.current.driverPickupAt, zone) : "",
            deliverByAt: row.current.deliverByAt ? toLocalInput(row.current.deliverByAt, zone) : "",
            serveEndAt: row.current.serveEndAt ? toLocalInput(row.current.serveEndAt, zone) : "",
          }}
        />
      </SaveBar>
      </section>
      <div className="flex flex-wrap items-center gap-4">
        <form action={confirmDraft}>
          <input type="hidden" name="id" value={row.id} />
          <input type="hidden" name="version" value={row.current.version} />
          <button type="submit" className="btn btn-primary">Confirm into a job</button>
        </form>
        <form action={sendDraft}>
          <input type="hidden" name="id" value={row.id} />
          <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Send link</button>
        </form>
      </div>
    </div>
  );
}
