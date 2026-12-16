import Link from "next/link";
import { cookies } from "next/headers";
import { printLabels, releaseToDriver, startProduction, togglePrep } from "@/app/staff/kitchen/actions";
import { HaccpCheckForm } from "@/app/staff/kitchen/haccp-check-form";
import { kitchenDay, productionLocations, type CateringKitchenStop, type CateringKitchenTask } from "@/lib/catering-production";
import { dayLabel, when } from "@/app/staff/staff-format";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { locationZones, todayIn } from "@/lib/local-time";
import { PAPER_KINDS } from "@/lib/catering-jobs";
import { SERVICE_STYLES } from "@/lib/catering-api";
import { readSession } from "@/lib/session";

export type KitchenParams = { date?: string | string[]; notice?: string | string[]; view?: string | string[]; station?: string | string[] };

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);
const big = "min-h-11 px-4 text-base";
const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83803]";

function chosenDay(raw: string | undefined, today: string): string {
  return raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : today;
}

function shift(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + delta)).toISOString().slice(0, 10);
}

function styleWord(style: string): string {
  return SERVICE_STYLES.find(([value]) => value === style)?.[1] ?? style.replaceAll("_", " ");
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

function quantity(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

/** One prep task's checkbox: a button that ticks or unticks it, at least 44 px, with "changed" when a revision moved it since. */
function PrepCheck({ job, task, back, label }: { job: CateringKitchenStop; task: CateringKitchenTask; back: string; label: string }) {
  const check = job.checks?.find((c) => c.key === task.key);
  const done = check?.state === "checked";
  if (!task.key) return <span className="text-lg">{label}</span>;
  return (
    <form action={togglePrep}>
      <input type="hidden" name="id" value={job.id} />
      <input type="hidden" name="key" value={task.key} />
      <input type="hidden" name="done" value={done ? "0" : "1"} />
      <input type="hidden" name="back" value={back} />
      <button
        type="submit"
        role="checkbox"
        aria-checked={done}
        className={`flex min-h-11 w-full items-center gap-3 rounded px-2 text-left text-lg ${focus} ${done ? "text-black/60 line-through" : "text-[#0B162A]"}`}
      >
        <span aria-hidden className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border-2 ${done ? "border-[#0B162A] bg-[#0B162A] text-white" : "border-black/40"}`}>
          {done ? "✓" : ""}
        </span>
        <span>{label}</span>
        {check?.state === "changed" ? <span className="rounded bg-amber-100 px-2 text-sm font-semibold text-amber-900 no-underline">changed</span> : null}
      </button>
    </form>
  );
}

function JobCard({ job, zone, date, back }: { job: CateringKitchenStop; zone: string; date: string; back: string }) {
  return (
    <article className="flex min-w-full snap-center flex-col gap-3 rounded border border-black/10 p-4 md:min-w-0">
      <h3 className="font-[var(--font-sora)] text-2xl font-black leading-tight text-[#0B162A]">
        {when(job.kitchenReadyAt, zone, date)} ready · {job.client ?? job.venue} · {job.guestCount} guests · {styleWord(job.serviceStyle)} · rev {job.revision}
      </h3>
      <p className="text-base">
        {job.venue} · deliver {when(job.deliverByAt, zone, date)} · {job.status.replaceAll("_", " ")}
      </p>
      {job.changedSincePrinted ? (
        <p role="status" className="rounded border border-amber-500 bg-amber-100 px-3 py-2 text-base font-semibold text-amber-900">
          ⚠ {job.changedSincePrinted}
        </p>
      ) : null}
      {job.allergenBand ? (
        <p className="rounded bg-[#8a2702] px-3 py-2 text-base font-bold tracking-wide text-white">{job.allergenBand}</p>
      ) : null}
      {job.dietaryNotes ? <p className="text-base">Kitchen: {job.dietaryNotes}</p> : null}
      {groups(job.tasks).map((group) => (
        <section key={group.station} className="grid gap-1">
          <p className="text-sm font-bold uppercase tracking-wide text-black/60">{group.station}</p>
          <ul className="grid gap-1 sm:grid-cols-2">
            {group.tasks.map((task, index) => (
              <li key={`${task.key ?? task.name}-${index}`}>
                <PrepCheck job={job} task={task} back={back}
                  label={`${task.name} ${quantity(task.quantity)} ${task.unit}${task.hasRecipe ? "" : " · no recipe"}`} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <HaccpCheckForm jobId={job.id} defaultStage="kitchen_hold" />
      <div className="mt-2 flex flex-wrap gap-2">
        <form action="/api/catering/papers" target="_blank">
          <input type="hidden" name="kind" value="beo_kitchen" />
          <input type="hidden" name="jobs" value={job.id} />
          <button type="submit" className={`btn border border-black/15 bg-white text-[#0B162A] ${big} ${focus}`}>
            {job.printedRevision ? "Reprint kitchen sheet" : "Print kitchen sheet"}
          </button>
        </form>
        <form action={printLabels}>
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="id" value={job.id} />
          <button type="submit" className={`btn border border-black/15 bg-white text-[#0B162A] ${big} ${focus}`}>Labels{job.hasLabels ? "" : " (not printed)"}</button>
        </form>
        {job.status === "confirmed" ? (
          <form action={startProduction} className="sm:ml-auto">
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="id" value={job.id} />
            <input type="hidden" name="version" value={job.version} />
            <button type="submit" className={`btn btn-primary ${big} ${focus}`}>Start production</button>
          </form>
        ) : null}
        {job.status === "in_production" ? (
          <form action={releaseToDriver} className="sm:ml-auto">
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="id" value={job.id} />
            <input type="hidden" name="version" value={job.version} />
            <button type="submit" className={`btn btn-primary ${big} ${focus}`}>Release to driver ▸</button>
          </form>
        ) : null}
      </div>
    </article>
  );
}

/** One prep item across the day's jobs, for the station view. */
interface StationRow {
  key: string;
  station: string;
  name: string;
  unit: string;
  total: number;
  firstReady: string;
  shares: { job: CateringKitchenStop; task: CateringKitchenTask }[];
}

function stationRows(jobs: CateringKitchenStop[]): StationRow[] {
  const rows = new Map<string, StationRow>();
  for (const job of jobs) {
    for (const task of job.tasks) {
      const key = `${task.stationName}|${task.name}|${task.unit}`;
      const row = rows.get(key) ?? { key, station: task.stationName, name: task.name, unit: task.unit, total: 0, firstReady: job.kitchenReadyAt, shares: [] };
      row.total += task.quantity;
      if (job.kitchenReadyAt < row.firstReady) row.firstReady = job.kitchenReadyAt;
      row.shares.push({ job, task });
      rows.set(key, row);
    }
  }
  return [...rows.values()].sort((a, b) => a.firstReady.localeCompare(b.firstReady) || a.name.localeCompare(b.name));
}

/**
 * Kitchen (Sprint 9.1 to 9.4): the day's jobs by kitchen-ready time, tablet first. A card says what changed since its kitchen sheet was
 * printed, shows the allergen band, and lets the kitchen tick each prep task; a revision clears only the ticks it changed. By station
 * totals one prep item across the day's jobs, with each job's share to tick. The board follows the live stream: a revision, a tick on
 * another tablet or a release shows at once.
 */
export async function KitchenBoard({ searchParams }: { searchParams: Promise<KitchenParams> }) {
  const params = await searchParams;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const locations = await productionLocations(session.accessToken);
  if (!locations.ok) return <p role="alert">Could not load the locations : {locations.detail}</p>;
  const zones = locationZones(locations.value);
  if (zones.missing.length > 0 || !zones.first) return <TimeZoneNotice names={zones.missing} />;
  const zoneOf = (locationId: string) => zones.zoneOf(locationId) ?? zones.first!;
  const date = chosenDay(one(params.date), todayIn(zones.first));
  const view = one(params.view) === "station" ? "station" : "job";
  const day = await kitchenDay(session.accessToken, date);
  if (!day.ok) return <p role="alert">Could not load the kitchen : {day.detail}</p>;
  const stations = [...new Set(day.value.flatMap((job) => job.tasks.map((task) => task.stationName)))];
  const station = one(params.station) && stations.includes(one(params.station)!) ? one(params.station)! : "";
  const query = (change: Record<string, string>) => {
    const next = { date, view, station, ...change };
    return `/kitchen?${new URLSearchParams(Object.entries(next).filter(([, value]) => value))}`;
  };
  const back = query({});

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-base">
        <Link href={query({ date: shift(date, -1) })} className={`font-semibold text-[#0B162A] no-underline ${focus}`}>Previous day</Link>
        <span className="font-semibold">{dayLabel(date)}</span>
        <Link href={query({ date: shift(date, 1) })} className={`font-semibold text-[#0B162A] no-underline ${focus}`}>Next day</Link>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <nav aria-label="Kitchen view" className="flex overflow-hidden rounded border border-black/15">
          {(["job", "station"] as const).map((value) => (
            <Link key={value} href={query({ view: value })} aria-current={view === value ? "page" : undefined}
              className={`flex min-h-11 items-center px-4 font-semibold no-underline ${focus} ${view === value ? "bg-[#0B162A] text-white" : "text-[#0B162A]"}`}>
              {value === "job" ? "By job" : "By station"}
            </Link>
          ))}
        </nav>
        {view === "station" && stations.length > 0 ? (
          <form action="/kitchen" className="flex items-end gap-2">
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="view" value="station" />
            <label className="grid gap-1 text-sm">Station
              <select name="station" defaultValue={station} className="min-h-11 rounded border border-black/15 px-2 text-base">
                <option value="">Every station</option>
                {stations.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <button type="submit" className={`btn border border-black/15 bg-white text-[#0B162A] ${big} ${focus}`}>Show</button>
          </form>
        ) : null}
        {day.value.length > 0 ? (
          // Sprint 8.7: one PDF of a paper for every job on this kitchen day.
          <form action="/api/catering/papers" target="_blank" className="flex flex-wrap items-end gap-2 sm:ml-auto">
            {day.value.map((job) => <input key={job.id} type="hidden" name="jobs" value={job.id} />)}
            <label className="grid gap-1 text-sm">Paper
              <select name="kind" defaultValue="beo_kitchen" className="min-h-11 rounded border border-black/15 px-2 text-base">
                {PAPER_KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <button type="submit" className={`btn btn-primary ${big} ${focus}`}>Print day</button>
          </form>
        ) : null}
      </div>
      <StaffNotice notice={one(params.notice) ?? null} />
      {day.value.length === 0 ? <p className="text-lg">No jobs are kitchen-ready on this day.</p> : null}

      {view === "job" && day.value.length > 0 ? (
        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:flex-col md:overflow-visible" aria-label="The day's jobs">
          {day.value.map((job) => <JobCard key={job.id} job={job} zone={zoneOf(job.locationId)} date={date} back={back} />)}
        </div>
      ) : null}

      {view === "station" && day.value.length > 0 ? (
        <ul className="grid gap-3">
          {stationRows(day.value).filter((row) => !station || row.station === station).map((row) => {
            const done = row.shares.filter(({ job, task }) => job.checks?.some((c) => c.key === task.key && c.state === "checked")).length;
            return (
              <li key={row.key} className="rounded border border-black/10">
                <details>
                  <summary className={`flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 px-4 py-2 text-lg ${focus}`}>
                    <span className="font-semibold text-[#0B162A]">{row.name} · {quantity(row.total)} {row.unit}</span>
                    <span className="text-base">
                      {row.shares.length} {row.shares.length === 1 ? "job" : "jobs"} · first ready {when(row.firstReady, zoneOf(row.shares[0].job.locationId), date)}
                      {station ? "" : ` · ${row.station}`} · {done} of {row.shares.length} done
                    </span>
                  </summary>
                  <ul className="grid gap-1 border-t border-black/10 px-4 py-2">
                    {row.shares.map(({ job, task }) => (
                      <li key={job.id}>
                        <PrepCheck job={job} task={task} back={back}
                          label={`${quantity(task.quantity)} ${task.unit} · ${job.client ?? job.venue} · ready ${when(job.kitchenReadyAt, zoneOf(job.locationId), date)}`} />
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
