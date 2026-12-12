import Link from "next/link";
import { cookies } from "next/headers";
import { listLocations } from "@/lib/catering-api";
import { listJobs, type CateringJobSummary } from "@/lib/catering-jobs";
import { locationZones, todayIn } from "@/lib/local-time";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { readSession } from "@/lib/session";
import { dayKey, dayLabel, jobStatus, statusLabel, statusTone, when, who, words } from "@/app/staff/staff-format";
import { BookRow } from "@/app/staff/staff-ticket";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83803]";

function parseMonth(raw: string | undefined, today: string): { year: number; month: number } {
  if (raw && /^\d{4}-\d{2}$/.test(raw)) {
    const [year, month] = raw.split("-").map(Number);
    if (month >= 1 && month <= 12 && year >= 2000 && year <= 2100) return { year, month };
  }
  const [year, month] = today.split("-").map(Number);
  return { year, month };
}

function shiftMonth(year: number, month: number, delta: number): string {
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthCells(year: number, month: number): (string | null)[] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: first.getUTCDay() }, () => null);
  for (let day = 1; day <= count; day += 1) {
    cells.push(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function byTime(rows: CateringJobSummary[]): CateringJobSummary[] {
  return [...rows].sort((a, b) => a.deliverByAt.localeCompare(b.deliverByAt) || a.venue.localeCompare(b.venue));
}

export async function MonthBoard({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = typeof params.month === "string" ? params.month : undefined;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const [locations, jobs] = await Promise.all([listLocations(session.accessToken), listJobs(session.accessToken)]);
  if (!locations.ok) return <p role="alert">GeekAPI refused the location list ({locations.status}): {locations.detail}</p>;
  if (!jobs.ok) return <p role="alert">GeekAPI refused the jobs ({jobs.status}): {jobs.detail}</p>;
  const zones = locationZones(locations.value);
  if (zones.missing.length > 0 || !zones.first) return <TimeZoneNotice names={zones.missing} />;
  const zoneOf = (locationId: string) => zones.zoneOf(locationId) ?? zones.first!;
  const { year, month } = parseMonth(raw, todayIn(zones.first));

  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  const inMonth = byTime(jobs.value.filter((job) => dayKey(job.deliverByAt, zoneOf(job.locationId)).startsWith(prefix)));
  const byDay = new Map<string, CateringJobSummary[]>();
  for (const job of inMonth) {
    const day = dayKey(job.deliverByAt, zoneOf(job.locationId));
    const list = byDay.get(day);
    if (list) list.push(job);
    else byDay.set(day, [job]);
  }

  const today = todayIn(zones.first);
  const title = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
  const cells = monthCells(year, month);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4 text-sm">
        <Link href={`/calendar?month=${shiftMonth(year, month, -1)}`} className={`font-semibold text-[#0B162A] no-underline ${focus}`}>Previous month</Link>
        <span className="font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{title}</span>
        <Link href={`/calendar?month=${shiftMonth(year, month, 1)}`} className={`font-semibold text-[#0B162A] no-underline ${focus}`}>Next month</Link>
      </div>
      <p><Link href="/calendar" className={`font-semibold text-[#0B162A] no-underline ${focus}`}>This month</Link></p>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Status colors">
        {Object.entries(statusLabel).map(([status, label]) => (
          <li key={status} className="flex items-center gap-2">
            <span className={`inline-block h-3 border-l-4 ${statusTone[status] ?? "border-black/30"}`} />
            {label}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-6 md:hidden">
        {inMonth.length === 0 ? <p>Nothing is booked this month.</p> : null}
        {[...byDay.entries()].map(([day, rows]) => (
          <div key={day} className="flex flex-col gap-3">
            <h3 className="font-semibold text-[#0B162A]">
              <Link href={`/jobs/day/${day}`} className={`no-underline ${focus}`}>{dayLabel(day)}</Link>
            </h3>
            <ul className="border-t border-black/10">
              {rows.map((job) => (
                <BookRow
                  key={job.id}
                  href={`/jobs/${job.id}`}
                  when={when(job.deliverByAt, zoneOf(job.locationId), day)}
                  title={who(job)}
                  detail={`${job.venue}, ${job.guestCount} guests, ${words(job.serviceStyle)}`}
                  status={jobStatus(job.status, job.serviceStyle)}
                  tone={statusTone[job.status] ?? "border-black/30"}
                />
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <div className="grid min-w-[52rem] grid-cols-7 border-l border-t border-black/10">
          {weekdays.map((weekday) => (
            <div key={weekday} className="border-b border-r border-black/10 px-2 py-2 text-sm font-semibold text-[#0B162A]">
              {weekday}
            </div>
          ))}
          {cells.map((day, index) => {
            const rows = day ? byDay.get(day) ?? [] : [];
            const shown = rows.slice(0, 3);
            const rest = rows.length - shown.length;
            return (
              <div key={day ?? `empty-${index}`} className="min-h-32 border-b border-r border-black/10 p-2">
                {day ? (
                  <Link
                    href={`/jobs/day/${day}`}
                    className={`font-semibold no-underline ${focus} ${day === today ? "text-[#C83803]" : "text-[#0B162A]"}`}
                  >
                    {Number(day.slice(8))}
                  </Link>
                ) : null}
                <ul className="mt-1 flex flex-col">
                  {shown.map((job) => (
                    <li key={job.id}>
                      <Link
                        href={`/jobs/${job.id}`}
                        className={`mt-1 block truncate border-l-2 pl-1 text-sm no-underline ${focus} ${statusTone[job.status] ?? "border-black/30"}`}
                      >
                        <span className="font-semibold text-[#0B162A]">{when(job.deliverByAt, zoneOf(job.locationId))}</span>{" "}
                        <span className="text-[#0B162A]">{who(job)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {day && rest > 0 ? (
                  <Link href={`/jobs/day/${day}`} className={`mt-1 block text-sm font-semibold text-[#0B162A] no-underline ${focus}`}>
                    {rest} more
                  </Link>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
