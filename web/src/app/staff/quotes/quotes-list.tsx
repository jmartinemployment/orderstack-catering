import Link from "next/link";
import { cookies } from "next/headers";
import { markContacted, markLost } from "@/app/staff/quotes/actions";
import { dayKey, quoteDay, railDay, who, words } from "@/app/staff/staff-format";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { dollars, listLocations } from "@/lib/catering-api";
import { getQuoteLists, listQuotes, type CateringQuoteSummary, type QuoteStage } from "@/lib/catering-jobs";
import { locationZones, todayIn } from "@/lib/local-time";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { readSession } from "@/lib/session";

type Params = { notice?: string | string[]; q?: string | string[]; stage?: string | string[]; view?: string | string[] };

/** The strip and the board's columns, in pipeline order (7.2, 7.3). A confirmed quote is a job and is not listed. */
const STAGES: { id: QuoteStage; label: string }[] = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "sent", label: "Sent" },
  { id: "viewed", label: "Viewed" },
  { id: "accepted", label: "Accepted" },
  { id: "lost", label: "Lost (30 days)" },
];

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : "");

/** Whole days from one YYYY-MM-DD to another. */
function daysBetween(from: string, to: string): number {
  return Math.max(0, Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000));
}

function plural(n: number): string {
  return n === 1 ? "1 day" : `${n} days`;
}

/** The follow-up date: amber with "due" on its day, red with "overdue" after, so the state never rests on color alone. */
function FollowUp({ on, today }: { on: string | null | undefined; today: string }) {
  if (!on) return <span>—</span>;
  if (on < today) return <span className="rounded bg-[#C83803]/10 px-1 font-semibold text-[#8a2702]">{railDay(on)} · overdue</span>;
  if (on === today) return <span className="rounded bg-amber-100 px-1 font-semibold text-amber-900">{railDay(on)} · due</span>;
  return <span>{railDay(on)}</span>;
}

/** A board card's menu (7.3): Mark contacted on a new quote, Mark lost with a reason on any open one before acceptance. */
function CardMenu({ quote, here, reasons }: { quote: CateringQuoteSummary; here: string; reasons: string[] }) {
  const current = quote.stage ?? "new";
  if (current === "accepted" || current === "lost") return null;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-semibold text-[#0B162A]">More</summary>
      <div className="mt-2 grid gap-2">
        {current === "new" ? (
          <form action={markContacted}>
            <input type="hidden" name="id" value={quote.id} />
            <input type="hidden" name="back" value={here} />
            <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Mark contacted</button>
          </form>
        ) : null}
        <form action={markLost} className="grid gap-2">
          <input type="hidden" name="id" value={quote.id} />
          <input type="hidden" name="back" value={here} />
          <label className="grid gap-1">Why was it lost?
            <select name="reason" required defaultValue="" className="h-10 rounded border border-black/15 px-2">
              <option value="" disabled>Choose a reason</option>
              {reasons.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
            </select>
          </label>
          <button type="submit" className="btn border border-black/15 bg-white text-[#8C2703]">Mark lost</button>
        </form>
      </div>
    </details>
  );
}

/**
 * The Quotes list and board (Sprint 7.2, 7.3): the stage strip counts each stage and filters (?stage=sent); the list shows client,
 * event date, guests, value, stage, days in stage, last activity and the follow-up; the board (?view=board) is one column per stage
 * with the same quotes, so the two always agree. Cards are not dragged: three stages are the system's. A card's menu offers Mark
 * contacted and Mark lost.
 */
export async function QuotesList({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const notice = one(params.notice) || null;
  const q = one(params.q).trim().slice(0, 100);
  const view = one(params.view) === "board" ? "board" : "list";
  const stage = STAGES.find((s) => s.id === one(params.stage))?.id ?? null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const [locations, quotes, lists] = await Promise.all([
    listLocations(session.accessToken),
    listQuotes(session.accessToken),
    getQuoteLists(session.accessToken),
  ]);
  if (!locations.ok) return <p role="alert">GeekAPI refused the location list ({locations.status}): {locations.detail}</p>;
  if (!quotes.ok) return <p role="alert">GeekAPI refused the quotes ({quotes.status}): {quotes.detail}</p>;
  const zones = locationZones(locations.value);
  if (zones.missing.length > 0 || !zones.first) return <TimeZoneNotice names={zones.missing} />;
  const zoneOf = (locationId: string) => zones.zoneOf(locationId) ?? zones.first!;
  const today = todayIn(zones.first);
  const reasons = lists.ok ? lists.value.lostReasons : [];

  // ?q= (Sprint 2.7, from the frame search's "See all quotes"): the customer, contact or venue. It narrows both views and the counts.
  const term = q.toLowerCase();
  const matched = term
    ? quotes.value.filter((quote) => [quote.accountName, quote.contactName, quote.venue].some((v) => v?.toLowerCase().includes(term)) || quote.id.startsWith(term))
    : quotes.value;
  const stageOf = (quote: CateringQuoteSummary): QuoteStage => quote.stage ?? "new";
  const counts = new Map(STAGES.map((s) => [s.id, matched.filter((quote) => stageOf(quote) === s.id).length]));
  const openCount = matched.filter((quote) => stageOf(quote) !== "lost").length;
  const shown = stage ? matched.filter((quote) => stageOf(quote) === stage) : matched.filter((quote) => stageOf(quote) !== "lost");

  const href = (next: { view?: string; stage?: string | null }) => {
    const query = new URLSearchParams();
    const v = next.view ?? view;
    const s = next.stage === undefined ? stage : next.stage;
    if (v === "board") query.set("view", "board");
    if (s) query.set("stage", s);
    if (q) query.set("q", q);
    const text = query.toString();
    return text ? `/quotes?${text}` : "/quotes";
  };
  const here = href({});
  const inStage = (quote: CateringQuoteSummary) => (quote.stageSince ? plural(daysBetween(dayKey(quote.stageSince, zoneOf(quote.locationId)), today)) : "—");
  const value = (quote: CateringQuoteSummary) => (typeof quote.valueCents === "number" ? `$${dollars(quote.valueCents)}` : "Not priced");
  const client = (quote: CateringQuoteSummary) => who({ ...quote, venue: quote.venue ?? "" });

  return (
    <div className="flex flex-col gap-6">
      <StaffNotice notice={notice} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <nav aria-label="View" className="inline-flex overflow-hidden rounded border border-black/15">
          <Link href={href({ view: "list" })} aria-current={view === "list" ? "page" : undefined}
            className={`px-4 py-2 font-semibold no-underline ${view === "list" ? "bg-[#0B162A] text-white" : "bg-white text-[#0B162A]"}`}>List</Link>
          <Link href={href({ view: "board" })} aria-current={view === "board" ? "page" : undefined}
            className={`px-4 py-2 font-semibold no-underline ${view === "board" ? "bg-[#0B162A] text-white" : "bg-white text-[#0B162A]"}`}>Board</Link>
        </nav>
        <form method="get" role="search" className="flex flex-wrap items-end gap-3">
          {view === "board" ? <input type="hidden" name="view" value="board" /> : null}
          {stage ? <input type="hidden" name="stage" value={stage} /> : null}
          <label className="grid gap-1 text-sm">
            Search quotes
            <input name="q" defaultValue={q} maxLength={100} placeholder="Customer, contact or venue" className="h-10 w-72 max-w-full rounded border border-black/15 px-2" />
          </label>
          <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Show</button>
        </form>
      </div>

      <nav aria-label="Stages" className="flex flex-wrap gap-x-1 gap-y-2 text-sm">
        <Link href={href({ stage: null })} aria-current={stage === null ? "page" : undefined}
          className={`rounded px-2 py-1 no-underline ${stage === null ? "bg-[#0B162A] text-white" : "text-[#0B162A]"}`}>All open {openCount}</Link>
        {STAGES.map((s) => (
          <Link key={s.id} href={href({ stage: s.id })} aria-current={stage === s.id ? "page" : undefined}
            className={`rounded px-2 py-1 no-underline ${stage === s.id ? "bg-[#0B162A] text-white" : "text-[#0B162A]"}`}>
            {s.label} {counts.get(s.id)}
          </Link>
        ))}
      </nav>

      {view === "list" ? (
        shown.length === 0 ? <p>{q ? `No quote matches “${q}”.` : stage ? `No quotes are ${STAGES.find((s) => s.id === stage)!.label.toLowerCase()}.` : "No open quotes."}</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-black/15">
                  {["Client", "Event date", "Guests", "Value", "Stage", "In stage", "Last", "Follow up"].map((h) => (
                    <th key={h} scope="col" className="py-2 pr-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((quote) => (
                  <tr key={quote.id} className="border-b border-black/10">
                    <td className="py-2 pr-3"><Link href={`/quotes/${quote.id}`} className="font-semibold text-[#0B162A]">{client(quote)}</Link></td>
                    <td className="py-2 pr-3">{quoteDay(quote, zoneOf(quote.locationId))}</td>
                    <td className="py-2 pr-3">{quote.guestCount ?? "—"}</td>
                    <td className="py-2 pr-3">{value(quote)}</td>
                    <td className="py-2 pr-3">{words(stageOf(quote))}{quote.lostReason ? ` · ${quote.lostReason}` : ""}</td>
                    <td className="py-2 pr-3">{inStage(quote)}</td>
                    <td className="py-2 pr-3">{quote.lastActivityAt ? railDay(dayKey(quote.lastActivityAt, zoneOf(quote.locationId))) : "—"}</td>
                    <td className="py-2 pr-3"><FollowUp on={quote.followUpOn} today={today} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6" aria-label="Board">
          {STAGES.filter((s) => !stage || s.id === stage).map((column) => {
            const cards = matched.filter((quote) => stageOf(quote) === column.id);
            return (
              <section key={column.id} className="flex flex-col gap-2 rounded border border-black/10 p-2" aria-label={column.label}>
                <h2 className="text-sm font-bold text-[#0B162A]">{column.label} <span className="font-normal">{cards.length}</span></h2>
                {cards.length === 0 ? <p className="text-sm text-black/60">None</p> : cards.map((quote) => (
                  <article key={quote.id} className="grid gap-1 rounded border border-black/10 bg-white p-2 text-sm">
                    <Link href={`/quotes/${quote.id}`} className="font-semibold text-[#0B162A]">{client(quote)}</Link>
                    <p>{quoteDay(quote, zoneOf(quote.locationId))} · {quote.guestCount === null ? "guests to confirm" : `${quote.guestCount} guests`}</p>
                    <p>{value(quote)} · {inStage(quote)} in stage</p>
                    {quote.followUpOn ? <p>Follow up <FollowUp on={quote.followUpOn} today={today} /></p> : null}
                    {quote.lostReason ? <p>{quote.lostReason}</p> : null}
                    <CardMenu quote={quote} here={here} reasons={reasons} />
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
