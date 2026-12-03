import Link from "next/link";
import { cookies } from "next/headers";
import { printLabels, releaseToDriver, startProduction } from "@/app/staff/kitchen/actions";
import { kitchenDay, type CateringKitchenTask } from "@/lib/catering-production";
import { readSession } from "@/lib/session";

function utcDay(raw: string | undefined): string {
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : new Date().toISOString().slice(0, 10);
}

function shift(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + delta)).toISOString().slice(0, 10);
}

function clock(iso: string): string {
  const match = iso.match(/T(\d{2}:\d{2})/);
  return match ? `${match[1]} UTC` : iso;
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
  const date = utcDay(typeof params.date === "string" ? params.date : undefined);
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const day = await kitchenDay(session.accessToken, date);
  if (!day.ok) return <p role="alert">GeekAPI refused the kitchen ({day.status}): {day.detail}</p>;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between text-sm">
        <Link href={`/kitchen?date=${shift(date, -1)}`} className="font-semibold text-[#0B162A] no-underline">Previous day</Link>
        <span>{date} UTC</span>
        <Link href={`/kitchen?date=${shift(date, 1)}`} className="font-semibold text-[#0B162A] no-underline">Next day</Link>
      </div>
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      {day.value.length === 0 ? <p>No jobs are kitchen-ready on this day.</p> : null}
      <ul className="flex flex-col">
        {day.value.map((job) => (
          <li key={job.id} className="border-b border-black/10 py-6 first:pt-0">
            <p className="font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{clock(job.kitchenReadyAt)}</p>
            <p className="mt-2 font-semibold text-[#0B162A]">{job.venue}</p>
            <p className="mt-1 text-sm">
              {job.guestCount} guests, {job.serviceStyle.replaceAll("_", " ")}, {job.status.replaceAll("_", " ")}, deliver {clock(job.deliverByAt)}
            </p>
            {job.dietaryNotes ? <p className="mt-2 text-sm">{job.dietaryNotes}</p> : null}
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
