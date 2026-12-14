import Link from "next/link";
import { cookies } from "next/headers";
import { printLabels, releaseToDriver, startProduction } from "@/app/staff/kitchen/actions";
import { kitchenDay, productionLocations, type CateringKitchenTask } from "@/lib/catering-production";
import { dayLabel, when } from "@/app/staff/staff-format";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { locationZones, todayIn } from "@/lib/local-time";
import { PAPER_KINDS } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

function chosenDay(raw: string | undefined, today: string): string {
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : today;
}

function shift(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + delta)).toISOString().slice(0, 10);
}

function groups(tasks: CateringKitchenTask[]): { station: string; tasks: CateringKitchenTask[] }[] {
  const order: string[] = [];
  const byStation = new Map<string, CateringKitchenTask[]>();
  for (const task of tasks) {
    const list = byStation.get(task.stationName);
    if (list) list.push(task);
    else {
      order.push(task.stationName);
      byStation.set(task.stationName, [task]);
    }
  }
  return order.map((station) => ({ station, tasks: byStation.get(station) ?? [] }));
}

export async function KitchenBoard({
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
  const day = await kitchenDay(session.accessToken, date);
  if (!day.ok) return <p role="alert">GeekAPI refused the kitchen ({day.status}): {day.detail}</p>;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between text-sm">
        <Link href={`/kitchen?date=${shift(date, -1)}`} className="font-semibold text-[#0B162A] no-underline">Previous day</Link>
        <span>{dayLabel(date)}</span>
        <Link href={`/kitchen?date=${shift(date, 1)}`} className="font-semibold text-[#0B162A] no-underline">Next day</Link>
      </div>
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      {day.value.length === 0 ? <p>No jobs are kitchen-ready on this day.</p> : (
        // Sprint 8.7: one PDF of a paper for every job on this kitchen day.
        <form action="/api/catering/papers" target="_blank" className="flex flex-wrap items-end gap-3 text-sm">
          {day.value.map((job) => <input key={job.id} type="hidden" name="jobs" value={job.id} />)}
          <label className="grid gap-1">Paper
            <select name="kind" defaultValue="beo_kitchen" className="h-10 rounded border border-black/15 px-2">
              {PAPER_KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <button type="submit" className="btn btn-primary">Print day</button>
        </form>
      )}
      <ul className="flex flex-col">
        {day.value.map((job) => (
          <li key={job.id} className="border-b border-black/10 py-6 first:pt-0">
            <p className="font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{when(job.kitchenReadyAt, zoneOf(job.locationId), date)}</p>
            <p className="mt-2 font-semibold text-[#0B162A]">{job.venue}</p>
            <p className="mt-1 text-sm">
              {job.guestCount} guests, {job.serviceStyle.replaceAll("_", " ")}, {job.status.replaceAll("_", " ")}, deliver {when(job.deliverByAt, zoneOf(job.locationId), date)}
            </p>
            {job.dietaryNotes ? <p className="mt-2 text-sm">Kitchen: {job.dietaryNotes}</p> : null}
            {(job.dietaryNeeds ?? []).map((need, i) => (
              <p key={i} className="mt-1 text-sm font-semibold text-[#8a2702]">{need.guests} {need.guests === 1 ? "guest" : "guests"}: {need.need}</p>
            ))}
            {groups(job.tasks).map((group) => (
              <div key={group.station} className="mt-3">
                <p className="text-sm font-medium">{group.station}</p>
                <ul className="mt-1 flex flex-col gap-1">
                  {group.tasks.map((task, index) => (
                    <li key={`${task.name}-${index}`} className="text-lg">
                      {task.quantity} {task.unit} · {task.name}
                      {task.hasRecipe ? "" : " · no recipe"}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="mt-4 flex flex-wrap gap-2">
              {job.status === "confirmed" ? (
                <form action={startProduction}>
                  <input type="hidden" name="date" value={date} />
                  <input type="hidden" name="id" value={job.id} />
                  <input type="hidden" name="version" value={job.version} />
                  <button type="submit" className="btn btn-primary">Start production</button>
                </form>
              ) : null}
              {job.status === "in_production" ? (
                <form action={releaseToDriver}>
                  <input type="hidden" name="date" value={date} />
                  <input type="hidden" name="id" value={job.id} />
                  <input type="hidden" name="version" value={job.version} />
                  <button type="submit" className="btn btn-primary">Release to driver</button>
                </form>
              ) : null}
              <form action={printLabels}>
                <input type="hidden" name="date" value={date} />
                <input type="hidden" name="id" value={job.id} />
                <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Labels</button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
