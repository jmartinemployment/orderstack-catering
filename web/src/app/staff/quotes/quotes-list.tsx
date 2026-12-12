import { cookies } from "next/headers";
import { dayKey, quoteTone, railDay, when, who } from "@/app/staff/staff-format";
import { BookRow } from "@/app/staff/staff-ticket";
import { listLocations } from "@/lib/catering-api";
import { listQuotes } from "@/lib/catering-jobs";
import { locationZones } from "@/lib/local-time";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { readSession } from "@/lib/session";

export async function QuotesList({ searchParams }: { searchParams: Promise<{ notice?: string | string[] }> }) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const [locations, quotes] = await Promise.all([listLocations(session.accessToken), listQuotes(session.accessToken)]);
  if (!locations.ok) return <p role="alert">GeekAPI refused the location list ({locations.status}): {locations.detail}</p>;
  if (!quotes.ok) return <p role="alert">GeekAPI refused the quotes ({quotes.status}): {quotes.detail}</p>;
  const zones = locationZones(locations.value);
  if (zones.missing.length > 0 || !zones.first) return <TimeZoneNotice names={zones.missing} />;
  const zoneOf = (locationId: string) => zones.zoneOf(locationId) ?? zones.first!;
  return (
    <div className="flex flex-col gap-6">
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      {quotes.value.length === 0 ? <p>No draft quotes.</p> : null}
      {quotes.value.length > 0 ? (
        <ul className="border-t border-black/10">
          {quotes.value.map((quote) => (
            <BookRow
              key={quote.id}
              href={`/quotes/${quote.id}`}
              when={railDay(dayKey(quote.deliverByAt, zoneOf(quote.locationId)))}
              title={who(quote)}
              detail={`${when(quote.deliverByAt, zoneOf(quote.locationId))}, ${quote.venue}, ${quote.guestCount} guests, version ${quote.versionNumber}`}
              status="Quote"
              tone={quoteTone}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
