import { cookies } from "next/headers";
import { quoteDay, quoteDetail, quoteTone, who } from "@/app/staff/staff-format";
import { BookRow } from "@/app/staff/staff-ticket";
import { listLocations } from "@/lib/catering-api";
import { listQuotes } from "@/lib/catering-jobs";
import { locationZones } from "@/lib/local-time";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { readSession } from "@/lib/session";

export async function QuotesList({ searchParams }: { searchParams: Promise<{ notice?: string | string[]; q?: string | string[] }> }) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const q = (typeof params.q === "string" ? params.q : "").trim().slice(0, 100);
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const [locations, quotes] = await Promise.all([listLocations(session.accessToken), listQuotes(session.accessToken)]);
  if (!locations.ok) return <p role="alert">GeekAPI refused the location list ({locations.status}): {locations.detail}</p>;
  if (!quotes.ok) return <p role="alert">GeekAPI refused the quotes ({quotes.status}): {quotes.detail}</p>;
  const zones = locationZones(locations.value);
  if (zones.missing.length > 0 || !zones.first) return <TimeZoneNotice names={zones.missing} />;
  const zoneOf = (locationId: string) => zones.zoneOf(locationId) ?? zones.first!;
  // ?q= (Sprint 2.7, from the frame search's "See all quotes"): the customer, contact or venue.
  const term = q.toLowerCase();
  const shown = term
    ? quotes.value.filter((quote) => [quote.accountName, quote.contactName, quote.venue].some((v) => v?.toLowerCase().includes(term)) || quote.id.startsWith(term))
    : quotes.value;
  return (
    <div className="flex flex-col gap-6">
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      <form method="get" role="search" className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">
          Search quotes
          <input name="q" defaultValue={q} maxLength={100} placeholder="Customer, contact or venue" className="h-10 w-72 rounded border border-black/15 px-2" />
        </label>
        <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Show</button>
      </form>
      {shown.length === 0 ? <p>{q ? `No quote matches “${q}”.` : "No draft quotes."}</p> : null}
      {shown.length > 0 ? (
        <ul className="border-t border-black/10">
          {shown.map((quote) => (
            <BookRow
              key={quote.id}
              href={`/quotes/${quote.id}`}
              when={quoteDay(quote, zoneOf(quote.locationId))}
              title={who({ ...quote, venue: quote.venue ?? "" })}
              detail={quoteDetail(quote, zoneOf(quote.locationId))}
              status="Quote"
              tone={quoteTone}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
