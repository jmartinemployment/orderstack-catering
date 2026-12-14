import { Suspense } from "react";
import { cookies } from "next/headers";
import { StaffPage } from "@/app/staff/staff-page";
import { StopRunner } from "@/app/staff/drive/stops/stop-runner";
import { myStops, productionLocations } from "@/lib/catering-production";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { locationZones, todayIn, formatTime } from "@/lib/local-time";
import { dayLabel } from "@/app/staff/staff-format";
import { readSession } from "@/lib/session";

type Params = { date?: string | string[]; stop?: string | string[] };
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

/** My stops (Sprint 9.6): the signed-in driver's stops on a phone, one at a time, in the order Drive set. */
export default function MyStopsPage({ searchParams }: { searchParams: Promise<Params> }) {
  return (
    <StaffPage title="My stops">
      <Suspense fallback={<p className="text-base">Loading your stops…</p>}>
        <Stops searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}

async function Stops({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const locations = await productionLocations(session.accessToken);
  if (!locations.ok) return <p role="alert">GeekAPI refused the locations ({locations.status}): {locations.detail}</p>;
  const zones = locationZones(locations.value);
  if (zones.missing.length > 0 || !zones.first) return <TimeZoneNotice names={zones.missing} />;
  const raw = one(params.date);
  const date = raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : todayIn(zones.first);
  const stops = await myStops(session.accessToken, date);
  if (!stops.ok) return <p role="alert">GeekAPI refused your stops ({stops.status}): {stops.detail}</p>;
  if (stops.value.length === 0) return <p className="text-lg">No stops for you on {dayLabel(date)}. Drive assigns them.</p>;
  const index = Math.min(Math.max(Number(one(params.stop) ?? "1") || 1, 1), stops.value.length) - 1;
  const stop = stops.value[index];
  const zone = zones.zoneOf(stop.locationId) ?? zones.first;
  return (
    <StopRunner
      key={`${stop.id}-${stop.revision}`}
      date={date}
      number={index + 1}
      of={stops.value.length}
      stop={stop}
      zone={zone}
      deliverBy={formatTime(stop.deliverByAt, zone)}
      times={{
        onMyWay: stop.onMyWayAt ? formatTime(stop.onMyWayAt, zone) : null,
        arrived: stop.arrivedAt ? formatTime(stop.arrivedAt, zone) : null,
        delivered: stop.proof ? formatTime(stop.proof.deliveredAt, zone) : null,
      }}
    />
  );
}
