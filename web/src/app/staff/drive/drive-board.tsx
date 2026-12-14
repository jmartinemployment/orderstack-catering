import Link from "next/link";
import { cookies } from "next/headers";
import { assignDriverAction, moveStopAction, voidDelivery } from "@/app/staff/drive/actions";
import { driveBoard, productionLocations } from "@/lib/catering-production";
import { listPeople } from "@/lib/catering-jobs";
import { dayLabel, when } from "@/app/staff/staff-format";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { locationZones, todayIn } from "@/lib/local-time";
import { readSession } from "@/lib/session";

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83803]";
const field = "h-10 rounded border border-black/15 px-2";

function chosenDay(raw: string | undefined, today: string): string {
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : today;
}

function shift(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + delta)).toISOString().slice(0, 10);
}

function map(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/**
 * Drive on a desktop (Sprint 9.5): the local day's deliveries as a table, in stop order. Each row names its pickup, client, address
 * with a map link, zone, deliver-by, guests, driver, vehicle, order (up and down) and status. Tick stops to print their driver sheets.
 * Drivers run their own stops on a phone at /drive/stops.
 */
export async function DriveBoard({ searchParams }: { searchParams: Promise<{ date?: string | string[]; notice?: string | string[] }> }) {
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
  const [day, people] = await Promise.all([driveBoard(session.accessToken, date), listPeople(session.accessToken)]);
  // A driver without sales or kitchen access runs their own stops instead.
  if (!day.ok && day.status === 403) {
    return <p className="text-lg">Your stops are on <Link href={`/drive/stops?date=${date}`} className="font-semibold">My stops</Link>.</p>;
  }
  if (!day.ok) return <p role="alert">GeekAPI refused the route ({day.status}): {day.detail}</p>;
  const order = day.value.map((stop) => stop.id).join(",");
  const drivers = people.ok ? people.value : [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <Link href={`/drive?date=${shift(date, -1)}`} className={`font-semibold text-[#0B162A] no-underline ${focus}`}>Previous day</Link>
        <span className="font-semibold">{dayLabel(date)}</span>
        <Link href={`/drive?date=${shift(date, 1)}`} className={`font-semibold text-[#0B162A] no-underline ${focus}`}>Next day</Link>
      </div>
      <p className="text-sm">
        Drivers open <Link href={`/drive/stops?date=${date}`} className="font-semibold">My stops</Link> on their phone; their list follows the order here.
      </p>
      <StaffNotice notice={notice} />
      {day.value.length === 0 ? <p>No deliveries on this day.</p> : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-black/60">
                <tr>
                  <th className="py-2 pr-2"><span className="sr-only">Print</span></th>
                  <th className="py-2 pr-3">Pickup</th>
                  <th className="py-2 pr-3">Client</th>
                  <th className="py-2 pr-3">Address</th>
                  <th className="py-2 pr-3">Zone</th>
                  <th className="py-2 pr-3">Deliver by</th>
                  <th className="py-2 pr-3 text-right">Guests</th>
                  <th className="py-2 pr-3">Driver and vehicle</th>
                  <th className="py-2 pr-3">Order</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {day.value.map((stop, index) => {
                  const zone = zoneOf(stop.locationId);
                  return (
                    <tr key={stop.id} className="border-t border-black/10 align-top">
                      <td className="py-2 pr-2">
                        <input type="checkbox" name="jobs" value={stop.id} form="print-driver-sheets" aria-label={`Print the driver sheet for ${stop.client ?? stop.venue}`} />
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap font-semibold">{when(stop.driverPickupAt, zone, date)}</td>
                      <td className="py-2 pr-3"><Link href={`/jobs/${stop.id}`} className="font-semibold text-[#0B162A]">{stop.client ?? stop.venue}</Link></td>
                      <td className="py-2 pr-3">
                        {stop.venue} <a href={map(stop.venue)} target="_blank" rel="noreferrer" className="font-semibold">Map</a>
                      </td>
                      <td className="py-2 pr-3">{stop.zoneName ?? "—"}</td>
                      <td className="py-2 pr-3 whitespace-nowrap">{when(stop.deliverByAt, zone, date)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{stop.guestCount}</td>
                      <td className="py-2 pr-3">
                        <form action={assignDriverAction} className="flex flex-wrap items-center gap-2">
                          <input type="hidden" name="date" value={date} />
                          <input type="hidden" name="id" value={stop.id} />
                          <label className="sr-only" htmlFor={`driver-${stop.id}`}>Driver</label>
                          <select id={`driver-${stop.id}`} name="driverId" defaultValue={stop.driverId ?? ""} className={field}>
                            <option value="">No driver</option>
                            {drivers.map((person) => <option key={person.userId} value={person.userId}>{person.name}</option>)}
                          </select>
                          <label className="sr-only" htmlFor={`vehicle-${stop.id}`}>Vehicle</label>
                          <input id={`vehicle-${stop.id}`} name="vehicle" maxLength={60} defaultValue={stop.vehicle ?? ""} placeholder="Vehicle" className={`${field} w-28`} />
                          <button type="submit" className={`btn border border-black/15 bg-white text-[#0B162A] ${focus}`}>Save</button>
                        </form>
                        {!stop.driverId ? <span className="mt-1 block font-semibold text-[#8a2702]">No driver</span> : null}
                      </td>
                      <td className="py-2 pr-3">
                        <div className="flex items-center gap-1">
                          <span className="w-6 tabular-nums">{index + 1}</span>
                          <form action={moveStopAction}>
                            <input type="hidden" name="date" value={date} />
                            <input type="hidden" name="id" value={stop.id} />
                            <input type="hidden" name="order" value={order} />
                            <input type="hidden" name="direction" value="up" />
                            <button type="submit" disabled={index === 0} aria-label={`Move ${stop.client ?? stop.venue} up`} className={`h-10 w-10 rounded border border-black/15 disabled:opacity-40 ${focus}`}>↑</button>
                          </form>
                          <form action={moveStopAction}>
                            <input type="hidden" name="date" value={date} />
                            <input type="hidden" name="id" value={stop.id} />
                            <input type="hidden" name="order" value={order} />
                            <input type="hidden" name="direction" value="down" />
                            <button type="submit" disabled={index === day.value.length - 1} aria-label={`Move ${stop.client ?? stop.venue} down`} className={`h-10 w-10 rounded border border-black/15 disabled:opacity-40 ${focus}`}>↓</button>
                          </form>
                        </div>
                      </td>
                      <td className="py-2">
                        {stop.proof ? (
                          <details>
                            <summary className={`cursor-pointer ${focus}`}>Delivered {when(stop.proof.deliveredAt, zone, date)} to {stop.proof.receivedBy}</summary>
                            <form action={voidDelivery} className="mt-2 grid gap-2">
                              <input type="hidden" name="date" value={date} />
                              <input type="hidden" name="id" value={stop.proof.id} />
                              <label className="grid gap-1">Void reason<input name="reason" className={field} /></label>
                              <button type="submit" className={`btn border border-black/15 bg-white text-[#0B162A] ${focus}`}>Void proof</button>
                            </form>
                          </details>
                        ) : stop.arrivedAt ? `Arrived ${when(stop.arrivedAt, zone, date)}`
                          : stop.onMyWayAt ? `On the way since ${when(stop.onMyWayAt, zone, date)}`
                            : stop.status.replaceAll("_", " ")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <form id="print-driver-sheets" action="/api/catering/papers" target="_blank" className="flex items-center gap-3">
            <input type="hidden" name="kind" value="beo_driver" />
            <button type="submit" className={`btn btn-primary ${focus}`}>Print driver sheets</button>
            <span className="text-sm">Prints the ticked stops.</span>
          </form>
        </>
      )}
    </div>
  );
}
