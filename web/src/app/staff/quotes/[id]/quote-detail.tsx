import Link from "next/link";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { cookies } from "next/headers";
import { EventFields } from "@/app/staff/event-form";
import { SaveBar } from "@/app/staff/save-bar";
import { NotesSummary } from "@/app/staff/notes-summary";
import { confirmDraft, duplicate, logActivity, markContacted, markLost, reopenLost, reviseDraftTab, sendDraft } from "@/app/staff/quotes/actions";
import { ProposalPanel } from "@/app/staff/quotes/[id]/proposal-panel";
import { QuoteActivity } from "@/app/staff/quotes/[id]/quote-activity";
import { QuoteRail } from "@/app/staff/quotes/[id]/quote-rail";
import { TasksCard } from "@/app/staff/tasks-card";
import { getMenuLists, listItems, listLocations, type CateringResult } from "@/lib/catering-api";
import { proposalDocuments, type CateringDocumentInfo } from "@/lib/catering-ledger";
import { getCapacity, getQuote, getQuoteLists, listJobs, listPeople, listTasks, type CateringQuote } from "@/lib/catering-jobs";
import { locationZones, todayIn, toLocalInput } from "@/lib/local-time";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { readSession } from "@/lib/session";
import { dayKey, dayLabel, quoteTone, when, who, words } from "@/app/staff/staff-format";
import { MenuLines, menuRows, SheetHeading } from "@/app/staff/staff-ticket";

const TABS = [
  { id: "request", label: "Request" },
  { id: "menu", label: "Menu" },
  { id: "versions", label: "Versions" },
  { id: "activity", label: "Activity" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const STAGE_WORDS: Record<string, string> = {
  new: "New", contacted: "Contacted", sent: "Sent", viewed: "Viewed", accepted: "Accepted", confirmed: "Confirmed", lost: "Lost",
};

type Query = { notice?: string | string[]; link?: string | string[]; tab?: string | string[]; use?: string | string[] };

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

/** Whole days from one YYYY-MM-DD to another. */
function daysBetween(from: string, to: string): number {
  return Math.max(0, Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000));
}

/**
 * The header's one next step (7.4), by stage: Send version N while a draft is unsent; Follow up once it is sent or viewed; Confirm
 * into a job once the client accepted; Reopen a lost quote; Open the job once it is confirmed.
 */
function NextStep({ quote, back }: { quote: CateringQuote; back: string }) {
  const stage = quote.pipeline?.stage ?? "new";
  const acceptance = quote.proposal?.acceptance;
  if (stage === "lost") {
    return (
      <form action={reopenLost}>
        <input type="hidden" name="id" value={quote.id} />
        <input type="hidden" name="back" value={back} />
        <button type="submit" className="btn btn-primary">Reopen</button>
      </form>
    );
  }
  if (stage === "confirmed" || (stage === "accepted" && acceptance?.confirmed)) {
    const job = acceptance?.fulfillmentId ?? quote.fulfillmentId;
    return job ? <Link href={`/jobs/${job}`} className="btn btn-primary no-underline">Open the job</Link> : null;
  }
  if (stage === "accepted") {
    return acceptance?.fulfillmentId
      ? <Link href={`/jobs/${acceptance.fulfillmentId}`} className="btn btn-primary no-underline">Confirm into a job</Link>
      : null;
  }
  if ((stage === "sent" || stage === "viewed") && quote.current.status !== "draft") {
    return (
      <form action={logActivity}>
        <input type="hidden" name="id" value={quote.id} />
        <input type="hidden" name="back" value={back} />
        <input type="hidden" name="kind" value="follow_up" />
        <button type="submit" className="btn btn-primary">Follow up</button>
      </form>
    );
  }
  if (quote.current.status === "draft" && (stage === "new" || stage === "contacted" || !quote.proposal?.versions.find((v) => v.id === quote.current.id)?.sentAt)) {
    return (
      <form action={sendDraft}>
        <input type="hidden" name="id" value={quote.id} />
        <button type="submit" className="btn btn-primary">Send version {quote.current.versionNumber}</button>
      </form>
    );
  }
  return (
    <form action={logActivity}>
      <input type="hidden" name="id" value={quote.id} />
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="kind" value="follow_up" />
      <button type="submit" className="btn btn-primary">Follow up</button>
    </form>
  );
}

/** More ▾ (7.4): Mark contacted on a new quote, Mark lost with a reason, Duplicate, and Confirm into a job for a draft. */
function MoreMenu({ quote, back, reasons }: { quote: CateringQuote; back: string; reasons: string[] }) {
  const stage = quote.pipeline?.stage ?? "new";
  const canLose = stage === "new" || stage === "contacted" || stage === "sent" || stage === "viewed";
  return (
    <details className="relative">
      <summary className="btn cursor-pointer list-none border border-black/15 bg-white text-[#0B162A]">More ▾</summary>
      <div className="mt-2 grid w-72 max-w-[calc(100vw-2rem)] gap-3 rounded border border-black/15 bg-white p-3 text-sm sm:absolute sm:right-0 sm:z-10">
        {stage === "new" ? (
          <form action={markContacted}>
            <input type="hidden" name="id" value={quote.id} />
            <input type="hidden" name="back" value={back} />
            <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Mark contacted</button>
          </form>
        ) : null}
        {canLose ? (
          <form action={markLost} className="grid gap-2">
            <input type="hidden" name="id" value={quote.id} />
            <input type="hidden" name="back" value={back} />
            <label className="grid gap-1">Why was it lost?
              <select name="reason" required defaultValue="" className="h-10 rounded border border-black/15 px-2">
                <option value="" disabled>Choose a reason</option>
                {reasons.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
              </select>
            </label>
            <label className="grid gap-1">Note (optional)
              <input name="note" maxLength={2000} className="h-10 rounded border border-black/15 px-2" />
            </label>
            <button type="submit" className="btn border border-black/15 bg-white text-[#8C2703]">Mark lost</button>
            <span className="text-black/70">The client&apos;s link stops working.</span>
          </form>
        ) : null}
        <form action={duplicate}>
          <input type="hidden" name="id" value={quote.id} />
          <input type="hidden" name="back" value={back} />
          <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Duplicate</button>
        </form>
        {quote.current.status === "draft" && stage !== "lost" ? (
          <form action={confirmDraft}>
            <input type="hidden" name="id" value={quote.id} />
            <input type="hidden" name="version" value={quote.current.version} />
            <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Confirm into a job</button>
          </form>
        ) : null}
      </div>
    </details>
  );
}

/**
 * The quote in the job's frame (Sprint 7.4): a header with its stage, the version line (sent · viewed · expires), one next-step button
 * and More ▾; the tabs Request (the lead's answers, with "Use for this quote"), Menu (the draft), Versions (marks, changes, Send) and
 * Activity (change requests, follow-ups, calls, notes); and the rail with availability for the event day, "Booked before", the client,
 * tasks and the follow-up day.
 */
export async function QuoteDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Query> }) {
  const { id } = await params;
  const query = await searchParams;
  const notice = typeof query.notice === "string" ? query.notice : null;
  const link = typeof query.link === "string" && /^[A-Za-z0-9_-]{43}$/.test(query.link) ? query.link : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const quote = await getQuote(session.accessToken, id);
  if (!quote.ok) return <p role="alert">GeekAPI refused the quote ({quote.status}): {quote.detail}</p>;
  const row = quote.value;
  const [menuLists, placeLocations, papers, lists, tasks, people, jobs] = await Promise.all([
    getMenuLists(session.accessToken),
    listLocations(session.accessToken),
    proposalDocuments(session.accessToken, row.current.id),
    getQuoteLists(session.accessToken),
    listTasks(session.accessToken, "quote", row.id),
    listPeople(session.accessToken),
    listJobs(session.accessToken),
  ]);
  if (!placeLocations.ok) return <p role="alert">GeekAPI refused the location list ({placeLocations.status}): {placeLocations.detail}</p>;
  const placeZones = locationZones(placeLocations.value);
  const zone = placeZones.zoneOf(row.locationId);
  if (!zone) return <TimeZoneNotice names={placeZones.missing} />;
  const location = placeLocations.value.find((l) => l.id === row.locationId) ?? null;
  const today = todayIn(zone);
  const draft = row.current.status === "draft";
  const stage = row.pipeline?.stage ?? "new";
  const requested = (query.tab as string | undefined) ?? (stage === "new" && row.request ? "request" : "menu");
  const tab: Tab = TABS.find((t) => t.id === requested)?.id ?? "menu";
  const back = `/quotes/${row.id}?tab=${tab}`;
  const day = row.current.deliverByAt ? dayKey(row.current.deliverByAt, zone) : (row.request?.eventDate ?? null);
  const capacity = day ? await getCapacity(session.accessToken, row.locationId, day) : null;
  const dayJobs = day && jobs.ok
    ? jobs.value.filter((job) => job.status !== "cancelled" && job.locationId === row.locationId && dayKey(job.deliverByAt, zone) === day)
    : [];
  const clock = (iso: string | null) => (iso ? when(iso, zone, day ?? undefined) : "Not set");
  const stamp = (iso: string) => dayLabel(dayKey(iso, zone));
  const facts = row.proposal;
  const currentVersion = facts?.versions.find((v) => v.id === row.current.id);
  const versionLine = [
    `Version ${row.current.versionNumber}`,
    currentVersion?.sentAt ? `sent ${stamp(currentVersion.sentAt)}` : "not sent",
    currentVersion?.viewedAt ? `viewed ${stamp(currentVersion.viewedAt)}` : null,
    facts?.link?.expiresAt && (facts.link.state === "open" || facts.link.state === "locked")
      ? `expires ${dayLabel(dayKey(new Date(new Date(facts.link.expiresAt).getTime() - 60_000).toISOString(), zone))}` : null,
  ].filter(Boolean).join(" · ");
  const sinceDays = row.pipeline ? daysBetween(dayKey(row.pipeline.stageSince, zone), today) : 0;
  const openChanges = facts?.openChanges.length ?? 0;

  // "Use for this quote" (7.4): the request's guests and style, and its date with the draft's clock times, fill the Menu tab's form.
  const useRequest = query.use === "request" && draft && row.request ? row.request : null;
  const onDay = (iso: string | null) => {
    if (!iso) return "";
    const local = toLocalInput(iso, zone);
    return useRequest?.eventDate ? `${useRequest.eventDate}${local.slice(10)}` : local;
  };

  const tasksCard = (
    <TasksCard subjectKind="quote" subjectId={row.id} tasks={tasks} people={people.ok ? people.value : []} me={session.user.sub} today={today} back={back} />
  );

  return (
    <div className="flex flex-col gap-6">
      <StaffNotice notice={notice} />
      {link ? <p className="text-sm">The client&apos;s link is <span className="font-mono">/p/{link}</span> on the business&apos;s guest site. Sending again revokes it.</p> : null}

      <header className={`flex flex-col gap-3 border-l-4 pl-4 sm:flex-row sm:items-start sm:justify-between ${quoteTone}`}>
        <div className="grid gap-1">
          <p className="font-[var(--font-sora)] text-3xl font-black leading-[0.95] text-[#0B162A]">
            {who({ contactName: row.contactName, accountName: row.accountName, venue: row.current.venue ?? "" })}
          </p>
          <p>
            <span className="font-semibold">{STAGE_WORDS[stage] ?? words(stage)}</span>
            {row.pipeline ? ` · ${sinceDays === 1 ? "1 day" : `${sinceDays} days`} in stage` : ""}
            {row.pipeline?.lostReason ? ` · ${row.pipeline.lostReason}` : ""}
            {" · "}{day ? dayLabel(day) : "No date yet"}
            {openChanges > 0 ? <> · <Link href={`/quotes/${row.id}?tab=activity`} className="font-semibold text-[#8C2703]">{openChanges === 1 ? "1 change requested" : `${openChanges} changes requested`}</Link></> : null}
          </p>
          <p className="text-sm">{versionLine}</p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <NextStep quote={row} back={back} />
          <MoreMenu quote={row} back={back} reasons={lists.ok ? lists.value.lostReasons : []} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid min-w-0 content-start gap-4">
          <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Quote tabs">
            {TABS.map((t) => (
              <Link
                key={t.id}
                href={`/quotes/${row.id}?tab=${t.id}`}
                aria-current={t.id === tab ? "page" : undefined}
                className={`shrink-0 rounded-full border px-3 py-1 text-sm font-semibold no-underline ${t.id === tab ? "border-[#0B162A] bg-[#0B162A] text-white" : "border-black/15 text-[#0B162A]"}`}
              >
                {t.label}
              </Link>
            ))}
          </nav>

          {tab === "request" ? (
            <section className="flex flex-col gap-4">
              {row.requester ? (
                <dl className="grid gap-1 text-sm sm:grid-cols-[10rem_1fr]">
                  <dt className="font-semibold">Name</dt><dd>{row.requester.name ?? "Not given"}</dd>
                  {row.requester.company ? <><dt className="font-semibold">Company</dt><dd>{row.requester.company}</dd></> : null}
                  <dt className="font-semibold">Email</dt><dd>{row.requester.email ?? "Not given"}</dd>
                  <dt className="font-semibold">Phone</dt><dd>{row.requester.phone ?? "Not given"}</dd>
                </dl>
              ) : null}
              <dl className="grid gap-1 text-sm sm:grid-cols-[10rem_1fr]">
                <dt className="font-semibold">Source</dt><dd>{row.source ?? "Not recorded"}</dd>
                <dt className="font-semibold">Received</dt><dd>{row.receivedAt ? `${stamp(row.receivedAt)} at ${when(row.receivedAt, zone)}` : "Not recorded"}</dd>
              </dl>
              {row.request ? (
                <>
                  <dl className="grid gap-1 text-sm sm:grid-cols-[10rem_1fr]">
                    <dt className="font-semibold">Event date</dt><dd>{row.request.eventDate ? dayLabel(row.request.eventDate) : "Not given"}</dd>
                    <dt className="font-semibold">Guests, about</dt><dd>{row.request.approximateGuests ?? "Not given"}</dd>
                    <dt className="font-semibold">Service style</dt>
                    <dd>{row.request.serviceStyle === "not_sure" ? "Not sure" : row.request.serviceStyle ? words(row.request.serviceStyle) : "Not given"}</dd>
                    <dt className="font-semibold">Budget</dt><dd>{row.request.budget ?? "Not given"}</dd>
                    <dt className="font-semibold">Message</dt><dd className="whitespace-pre-line">{row.request.message ?? "None"}</dd>
                  </dl>
                  {draft ? (
                    <p>
                      <Link href={`/quotes/${row.id}?tab=menu&use=request`} className="btn w-fit border border-black/15 bg-white text-[#0B162A] no-underline">Use for this quote</Link>
                      <span className="ml-2 text-sm">Fills the date, guests and style on the Menu tab. Nothing is saved until you save there.</span>
                    </p>
                  ) : null}
                </>
              ) : <p className="text-sm">Staff started this quote; there are no request answers.</p>}
              {row.notes ? <p className="whitespace-pre-line text-sm"><span className="font-semibold">Notes:</span> {row.notes}</p> : null}
            </section>
          ) : null}

          {tab === "menu" ? (
            <section className="flex flex-col gap-6">
              <p className="text-sm">
                {row.current.venue ?? "No venue yet"}, {row.current.guestCount === null ? "guests to confirm" : `${row.current.guestCount} guests`},{" "}
                {row.current.serviceStyle ? words(row.current.serviceStyle) : "style to choose"}, version {row.current.versionNumber}
              </p>
              <div className="grid grid-cols-2 divide-x divide-y divide-black/10 border border-black/10 sm:grid-cols-4 sm:divide-y-0">
                {[["Kitchen ready", row.current.kitchenReadyAt], ["Driver pickup", row.current.driverPickupAt], ["Deliver by", row.current.deliverByAt], ["Serve ends", row.current.serveEndAt]].map(([label, iso]) => (
                  <p key={label} className="p-3"><span className="block font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{clock(iso)}</span><span className="mt-1 block text-sm">{label}</span></p>
                ))}
              </div>
              <NotesSummary kitchenNote={row.current.dietaryNotes} notes={row.current.eventNotes} />
              {draft ? <DraftEditor quote={row} zone={zone} accessToken={session.accessToken} allergens={menuLists.ok ? menuLists.value.allergens : undefined}
                useRequest={useRequest} onDay={onDay} /> : (
                <>
                  <MenuLines lines={menuRows(row.current.lines)} />
                  {row.fulfillmentId ? <p><Link href={`/jobs/${row.fulfillmentId}`} className="font-semibold text-[#0B162A] no-underline">Open the job</Link></p> : null}
                </>
              )}
            </section>
          ) : null}

          {tab === "versions" ? (
            <div className="flex flex-col gap-8">
              <ProposalPanel quote={row} zone={zone} draft={draft && stage !== "lost"} />
              <Papers papers={papers} />
            </div>
          ) : null}

          {tab === "activity" ? <QuoteActivity quote={row} zone={zone} back={back} /> : null}
        </div>

        <QuoteRail quote={row} zone={zone} day={day} location={location} capacity={capacity} dayJobs={dayJobs} today={today} back={back} tasks={tasksCard} />
      </div>
    </div>
  );
}

/** The Menu tab's draft form (3.6): every save writes the next version. "Use for this quote" fills it from the request. */
async function DraftEditor({
  quote,
  zone,
  accessToken,
  allergens,
  useRequest,
  onDay,
}: {
  quote: CateringQuote;
  zone: string;
  accessToken: string;
  allergens: Parameters<typeof EventFields>[0]["allergens"];
  useRequest: CateringQuote["request"] | null;
  onDay: (iso: string | null) => string;
}) {
  const items = await listItems(accessToken, quote.locationId);
  if (!items.ok) return <p role="alert">GeekAPI refused the menu ({items.status}): {items.detail}</p>;
  const style = useRequest?.serviceStyle && useRequest.serviceStyle !== "not_sure" ? useRequest.serviceStyle : quote.current.serviceStyle;
  const guests = useRequest?.approximateGuests ?? quote.current.guestCount ?? quote.request?.approximateGuests ?? undefined;
  const missingTimes = useRequest?.eventDate && !quote.current.deliverByAt;
  return (
    <section className="flex flex-col gap-4">
      <SheetHeading>Details</SheetHeading>
      {useRequest ? (
        <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm">
          The request&apos;s answers are filled in below{missingTimes ? `; set the times for ${dayLabel(useRequest.eventDate!)}` : ""}. Save to write them as the next version.
        </p>
      ) : null}
      <p className="text-sm">Version {quote.current.versionNumber}. Saving writes the next version and keeps the prices already on these lines. An optional line is offered and left out of the total.</p>
      <SaveBar
        key={`quote-${quote.current.version}${useRequest ? "-request" : ""}`}
        action={reviseDraftTab}
        hidden={{ id: quote.id }}
        labels={{
          guestCount: "Guest count", serviceStyle: "Service style", venue: "Venue", deliveryZoneId: "Delivery zone",
          kitchenReadyAt: "Kitchen ready", driverPickupAt: "Driver pickup", deliverByAt: "Deliver by", serveEndAt: "Serve end",
          lines: "Menu", dietaryNeeds: "Allergens and dietary needs", clientNote: "Client note", dietaryNotes: "Kitchen note",
          driverNote: "Driver and setup note", internalNote: "Internal note",
        }}
        lineNames={Object.fromEntries([...items.value.map((i) => [i.id, i.name]), ...quote.current.lines.map((l) => [l.cateringItemId, l.name])])}
        revision={quote.current.versionNumber}
        version={quote.current.version}
        timeZone={zone}
        unit="version"
        everySaveBumps
      >
        <EventFields
          allergens={allergens}
          items={items.value}
          selected={quote.current.lines}
          showPeople={false}
          defaults={{
            accountName: quote.accountName,
            contactName: quote.contactName,
            guestCount: guests,
            serviceStyle: style ?? undefined,
            venue: quote.current.venue ?? undefined,
            dietaryNotes: quote.current.dietaryNotes,
            eventNotes: quote.current.eventNotes,
            kitchenReadyAt: onDay(quote.current.kitchenReadyAt),
            driverPickupAt: onDay(quote.current.driverPickupAt),
            deliverByAt: onDay(quote.current.deliverByAt),
            serveEndAt: onDay(quote.current.serveEndAt),
          }}
        />
      </SaveBar>
    </section>
  );
}
