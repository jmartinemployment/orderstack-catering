import Link from "next/link";
import { cookies } from "next/headers";
import { recordDelivery, voidDelivery } from "@/app/staff/drive/actions";
import { driverDay, productionLocations } from "@/lib/catering-production";
import { dayLabel, when } from "@/app/staff/staff-format";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { locationZones, todayIn } from "@/lib/local-time";
import { readSession } from "@/lib/session";

function chosenDay(raw: string | undefined, today: string): string {
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : today;
}

function shift(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + delta)).toISOString().slice(0, 10);
}

export async function DriveBoard({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[]; notice?: string | string[] }>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const locations = await productionLocations(session.accessToken);
  if (!locations.ok) return <p role="alert">GeekAPI refused the locations ({locations.status}): {locations.detail}</p>;
  const zones = locationZones(locations.value);
  if (zones.missing.length > 0 || !zones.first) return <TimeZoneNotice names={zones.missing} />;
  const zoneOf = (locationId: string) => zones.zoneOf(locationId) ?? zones.first!;
  const date = chosenDay(typeof params.date === "string" ? params.date : undefined, todayIn(zones.first));
  const day = await driverDay(session.accessToken, date);
  if (!day.ok) return <p role="alert">GeekAPI refused the route ({day.status}): {day.detail}</p>;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between text-sm">
        <Link href={`/drive?date=${shift(date, -1)}`} className="font-semibold text-[#0B162A] no-underline">Previous day</Link>
        <span>{dayLabel(date)}</span>
        <Link href={`/drive?date=${shift(date, 1)}`} className="font-semibold text-[#0B162A] no-underline">Next day</Link>
      </div>
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      {day.value.length === 0 ? <p>No deliveries on this day.</p> : null}
      <ol className="flex flex-col">
        {day.value.map((stop, index) => (
          <li key={stop.id} className="border-b border-black/10 py-6 first:pt-0">
            <p className="text-sm">Stop {index + 1}</p>
            <p className="mt-1 font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{when(stop.driverPickupAt, zoneOf(stop.locationId), date)}</p>
            <p className="mt-2 font-semibold text-[#0B162A]">{stop.venue}</p>
            <p className="mt-1 text-sm">
              Deliver {when(stop.deliverByAt, zoneOf(stop.locationId), date)}, {stop.guestCount} guests, {stop.serviceStyle.replaceAll("_", " ")}, {stop.status.replaceAll("_", " ")}
            </p>
            {stop.driverNote ? <p className="mt-2 text-sm">Driver and setup: {stop.driverNote}</p> : null}
            <ul className="mt-3 flex flex-col gap-1">
              {stop.lines.map((line) => (
                <li key={line.id}>{line.quantity} × {line.name}</li>
              ))}
            </ul>
            {stop.proof ? (
              <form action={voidDelivery} className="mt-4 grid gap-2">
                <p className="text-sm">Received by {stop.proof.receivedBy} at {when(stop.proof.deliveredAt, zoneOf(stop.locationId), date)}.{stop.proof.note ? ` ${stop.proof.note}` : ""}</p>
                <input type="hidden" name="date" value={date} />
                <input type="hidden" name="id" value={stop.proof.id} />
                <label className="grid gap-1 text-sm">
                  Void reason
                  <input name="reason" defaultValue={session.demo ? "Guest refused the bag." : undefined} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
                </label>
                <button type="submit" className="h-10 rounded border border-black/15 px-3 text-sm dark:border-white/20">Void proof</button>
              </form>
            ) : stop.status === "out_for_delivery" ? (
              <form action={recordDelivery} className="mt-4 grid gap-2">
                <input type="hidden" name="date" value={date} />
                <input type="hidden" name="id" value={stop.id} />
                <label className="grid gap-1 text-sm">
                  Received by
                  <input name="receivedBy" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
                </label>
                <label className="grid gap-1 text-sm">
                  Note
                  <input name="note" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
                </label>
                <button type="submit" className="btn btn-primary">Record delivery</button>
              </form>
            ) : (
              <p className="mt-4 text-sm">Proof waits until this job is out for delivery.</p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
