import Link from "next/link";
import { cookies } from "next/headers";
import { LocationChoice } from "@/app/staff/location-choice";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { ViewMemory } from "@/app/staff/calendar/view-memory";
import { unblockDayAction } from "@/app/staff/calendar/actions";
import { chooseLocation, listLocations, SERVICE_STYLES, type CateringLocation } from "@/lib/catering-api";
import { getCalendar, PAPER_KINDS, type CalendarDay, type CalendarHold, type CalendarJob, type Room } from "@/lib/catering-jobs";
import { formatTime, todayIn, toLocalInput } from "@/lib/local-time";
import { preferredLocationId } from "@/lib/location-preference";
import { readSession } from "@/lib/session";
import { addDays, dayKey, dayLabel, jobStatus, statusLabel, statusTone, weekRange, who } from "@/app/staff/staff-format";

const VIEWS = [
  ["month", "Month"],
  ["week", "Week"],
  ["day", "Day"],
  ["list", "List"],
] as const;
type View = (typeof VIEWS)[number][0];

const CHANNELS = [
  ["phone", "Phone"],
  ["storefront", "Storefront"],
  ["proposal", "Quote"],
] as const;

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83803]";
const field = "h-10 rounded border border-black/15 px-2";
const hatch = { backgroundImage: "repeating-linear-gradient(135deg, rgba(11,22,42,0.08) 0 6px, transparent 6px 12px)" };
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export type CalendarParams = {
  view?: string | string[];
  date?: string | string[];
  status?: string | string[];
  channel?: string | string[];
  style?: string | string[];
  quotes?: string | string[];
  location?: string | string[];
  notice?: string | string[];
};

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

/** A short service-style word for a card. */
function styleWord(style: string): string {
  return SERVICE_STYLES.find(([value]) => value === style)?.[1] ?? style.replaceAll("_", " ");
}

function monthOf(date: string): { first: string; last: string } {
  const [year, month] = date.split("-").map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const prefix = date.slice(0, 8);
  return { first: `${prefix}01`, last: `${prefix}${String(days).padStart(2, "0")}` };
}

function shiftMonth(date: string, delta: number): string {
  const [year, month] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + delta, 1)).toISOString().slice(0, 10);
}

/** The days a view reads: a month with its leading and trailing weeks (at most six weeks), a week, or one day. */
function rangeOf(view: View, date: string): { from: string; to: string } {
  if (view === "day") return { from: date, to: date };
  if (view === "month") {
    const { first, last } = monthOf(date);
    return { from: weekRange(first).start, to: weekRange(last).end };
  }
  const week = weekRange(date);
  return { from: week.start, to: week.end };
}

function daysOf(from: string, to: string): string[] {
  const out: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) out.push(day);
  return out;
}

/** Minutes after the local midnight of `day` an instant falls at, clamped to the day. */
function minutesOn(iso: string, zone: string, day: string): number {
  const local = toLocalInput(iso, zone);
  if (local.slice(0, 10) < day) return 0;
  if (local.slice(0, 10) > day) return 24 * 60;
  return Number(local.slice(11, 13)) * 60 + Number(local.slice(14, 16));
}

/** Jobs or guests against the cap, in the capacity colors with words when near or over. */
function load(day: CalendarDay): { tone: string; words: string | null } {
  const loads = [day.guestCap ? day.guests / day.guestCap : null, day.jobCap ? day.jobs / day.jobCap : null].filter((n): n is number => n !== null);
  const top = loads.length ? Math.max(...loads) : null;
  if (top !== null && top > 1) return { tone: "text-[#8a2702] font-semibold", words: "Over cap" };
  if (top !== null && top >= 1) return { tone: "text-[#8a2702] font-semibold", words: "At cap" };
  if (top !== null && top >= 0.8) return { tone: "text-amber-900 font-semibold", words: "Near cap" };
  return { tone: "", words: null };
}

function DayFigures({ day }: { day: CalendarDay }) {
  const { tone, words } = load(day);
  const guests = day.guestCap ? `${day.guests}/${day.guestCap}` : `${day.guests}`;
  return (
    <span className={`text-sm tabular-nums ${tone}`}>
      {day.jobs} {day.jobs === 1 ? "job" : "jobs"} · {guests} guests{words ? ` · ${words}` : ""}
    </span>
  );
}

function Blocked({ day }: { day: CalendarDay }) {
  if (!day.blockedReason) return null;
  return (
    <p className="mt-1 text-sm font-semibold text-[#0B162A]">
      Closed: {day.blockedReason}
      {day.blockedCloseOnline ? "" : " (online ordering open)"}
    </p>
  );
}

function JobCard({ job, zone, compact = false }: { job: CalendarJob; zone: string; compact?: boolean }) {
  return (
    <Link
      href={`/jobs/${job.id}`}
      className={`block border-l-4 bg-white px-2 py-1 text-sm text-[#0B162A] no-underline dark:bg-transparent ${focus} ${statusTone[job.status] ?? "border-black/30"}`}
    >
      <span className="font-semibold">{formatTime(job.deliverByAt, zone)}</span> {who(job)}
      {compact ? null : (
        <span className="block">
          {job.guestCount} · {styleWord(job.serviceStyle)}
          {job.roomName ? ` · ${job.roomName}` : ""}
          {job.status === "cancelled" ? " · Cancelled" : ""}
        </span>
      )}
    </Link>
  );
}

function HoldCard({ hold, zone, compact = false }: { hold: CalendarHold; zone: string; compact?: boolean }) {
  const name = hold.contactName || hold.accountName || "Quote";
  return (
    <Link
      href={`/quotes/${hold.leadId}`}
      className={`block border border-dashed border-brand-teal-blue px-2 py-1 text-sm text-[#0B162A] no-underline ${focus}`}
    >
      <span className="font-semibold">{hold.deliverByAt ? formatTime(hold.deliverByAt, zone) : "Time not set"}</span> {name}?
      {compact ? null : <span className="block">{hold.guestCount ?? "?"} · Quote, {hold.stage.toLowerCase()}</span>}
    </Link>
  );
}

function CellActions({ day, location }: { day: string; location: string }) {
  return (
    <details className="mt-2 text-sm">
      <summary className={`cursor-pointer font-semibold text-[#0B162A] ${focus}`}>Add</summary>
      <ul className="mt-1 grid gap-1">
        <li><Link href={`/jobs/new?location=${location}&date=${day}`} className="underline">New phone order on {dayLabel(day)}</Link></li>
        <li><Link href={`/calendar/block?location=${location}&date=${day}`} className="underline">Block this day</Link></li>
      </ul>
    </details>
  );
}

/** Each job in a lane gets the first column free at its start, so jobs at the same time sit side by side. */
function columns(jobs: { start: number; end: number }[]): { column: number; of: number }[] {
  const ends: number[] = [];
  const placed = jobs.map((job) => {
    let column = ends.findIndex((end) => end <= job.start);
    if (column < 0) column = ends.length;
    ends[column] = job.end;
    return column;
  });
  return placed.map((column) => ({ column, of: Math.max(1, ends.length) }));
}

function DayTimeline({ day, jobs, holds, rooms, zone }: { day: string; jobs: CalendarJob[]; holds: CalendarHold[]; rooms: Room[]; zone: string }) {
  const spans = jobs.map((job) => ({
    job,
    start: minutesOn(job.kitchenReadyAt, zone, day),
    deliver: minutesOn(job.deliverByAt, zone, day),
    end: Math.max(minutesOn(job.serveEndAt, zone, day), minutesOn(job.kitchenReadyAt, zone, day) + 30),
  }));
  const first = Math.min(7 * 60, ...spans.map((s) => Math.floor(s.start / 60) * 60));
  const last = Math.max(21 * 60, ...spans.map((s) => Math.ceil(s.end / 60) * 60));
  const hours = Array.from({ length: (last - first) / 60 }, (_, i) => first + i * 60);
  const usedRooms = rooms.filter((room) => room.active || jobs.some((job) => job.roomId === room.id));
  const lanes: { key: string; name: string; jobs: typeof spans }[] =
    usedRooms.length > 0
      ? [
          ...usedRooms.map((room) => ({ key: room.id, name: `${room.name} (${room.capacity})`, jobs: spans.filter((s) => s.job.roomId === room.id) })),
          { key: "none", name: "No room", jobs: spans.filter((s) => !s.job.roomId || !usedRooms.some((room) => room.id === s.job.roomId)) },
        ]
      : [{ key: "all", name: "Jobs", jobs: spans }];
  const scale = 1; // a pixel a minute

  return (
    <div className="flex flex-col gap-4">
      {holds.length > 0 ? (
        <section aria-label="Quote holds" className="grid gap-2">
          <p className="text-sm font-semibold text-[#0B162A]">Quote holds (not counted)</p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {holds.map((hold) => <li key={hold.leadId}><HoldCard hold={hold} zone={zone} /></li>)}
          </ul>
        </section>
      ) : null}
      <p className="text-sm">Each job runs from kitchen ready to serve end; the line marks deliver-by.</p>
      <div className="overflow-x-auto">
        <div className="flex min-w-max">
          <div className="w-16 shrink-0">
            <div className="h-8" />
            <div className="relative" style={{ height: (last - first) * scale }}>
              {hours.map((minute) => (
                <span key={minute} className="absolute right-2 text-xs tabular-nums" style={{ top: (minute - first) * scale - 6 }}>
                  {formatHour(minute)}
                </span>
              ))}
            </div>
          </div>
          {lanes.map((lane) => {
            const sorted = [...lane.jobs].sort((a, b) => a.start - b.start);
            const placed = columns(sorted);
            return (
              <div key={lane.key} className="w-56 shrink-0 border-l border-black/10">
                <p className="flex h-8 items-center px-2 text-sm font-semibold text-[#0B162A]">{lane.name}</p>
                <div className="relative" style={{ height: (last - first) * scale }}>
                  {hours.map((minute) => (
                    <div key={minute} className="absolute inset-x-0 border-t border-black/5" style={{ top: (minute - first) * scale }} />
                  ))}
                  {sorted.map((span, i) => {
                    const { column, of } = placed[i];
                    return (
                      <div
                        key={span.job.id}
                        className="absolute overflow-hidden"
                        style={{
                          top: (span.start - first) * scale,
                          height: Math.max(28, (span.end - span.start) * scale),
                          left: `${(column / of) * 100}%`,
                          width: `${100 / of}%`,
                        }}
                      >
                        <div className="relative h-full border border-black/10 bg-[#F5F7FA] dark:bg-white/5">
                          <JobCard job={span.job} zone={zone} />
                          <div
                            className="absolute inset-x-0 border-t-2 border-[#C83803]"
                            style={{ top: (span.deliver - span.start) * scale }}
                            aria-hidden
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function formatHour(minute: number): string {
  const h = Math.floor(minute / 60) % 24;
  return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "am" : "pm"}`;
}

/**
 * The calendar (Sprint 8.1, 8.2): Month, Week, Day and List views of one location, with "Today", arrows and a date to jump to. Filters
 * narrow the jobs by status, channel and service style; "Show quotes" draws open quotes' holds as outlines without changing a day's
 * totals. Day headers count jobs and guests against the caps; a blocked day is hatched with its reason. A card opens its record; "Add"
 * on a day offers a new phone order on that day and "Block this day". Moving a job happens on the job screen, where its revision shows.
 */
export async function CalendarBoard({ searchParams }: { searchParams: Promise<CalendarParams> }) {
  const params = await searchParams;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const locations = await listLocations(session.accessToken);
  if (!locations.ok) return <p role="alert">GeekAPI refused the locations ({locations.status}): {locations.detail}</p>;
  if (locations.value.length === 0) return <p role="alert">GeekAPI returned no catering location.</p>;
  const location = chooseLocation(locations.value, await preferredLocationId(one(params.location) ?? null));
  if (!location) return <LocationChoice path="/calendar" locations={locations.value} />;
  if (!location.timeZone) return <TimeZoneNotice names={[location.name]} />;
  const zone = location.timeZone;
  const today = todayIn(zone);

  const explicitView = VIEWS.some(([value]) => value === one(params.view));
  const view: View = explicitView ? (one(params.view) as View) : "week";
  const rawDate = one(params.date);
  const date = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : today;
  const status = one(params.status) ?? "";
  const channel = one(params.channel) ?? "";
  const style = one(params.style) ?? "";
  const showQuotes = one(params.quotes) === "1";

  const state = { view, date, status, channel, style, quotes: showQuotes ? "1" : "", location: locations.value.length > 1 ? location.id : "" };
  const href = (change: Partial<typeof state>) => {
    const next = { ...state, ...change };
    const query = new URLSearchParams(Object.entries(next).filter(([, value]) => value) as [string, string][]);
    return `/calendar?${query}`;
  };
  const memoryQuery = new URLSearchParams(Object.entries({ ...state, view: "" }).filter(([, value]) => value) as [string, string][]).toString();

  const { from, to } = rangeOf(view, date);
  const calendar = await getCalendar(session.accessToken, location.id, from, to);
  if (!calendar.ok) return <p role="alert">GeekAPI refused the calendar ({calendar.status}): {calendar.detail}</p>;

  const jobs = calendar.value.jobs.filter(
    (job) =>
      (status === "all" ? true : status ? job.status === status : job.status !== "cancelled") &&
      (!channel || job.channel === channel) &&
      (!style || job.serviceStyle === style),
  );
  const holds = showQuotes ? calendar.value.holds : [];
  const days = new Map(calendar.value.days.map((day) => [day.date, day]));
  const jobsOn = (day: string) => jobs.filter((job) => dayKey(job.deliverByAt, zone) === day);
  const holdsOn = (day: string) => holds.filter((hold) => hold.date === day);
  const step = view === "day" ? addDays(date, -1) : view === "month" ? shiftMonth(date, -1) : addDays(date, -7);
  const next = view === "day" ? addDays(date, 1) : view === "month" ? shiftMonth(date, 1) : addDays(date, 7);
  const title =
    view === "day"
      ? dayLabel(date)
      : view === "month"
        ? new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(`${date.slice(0, 8)}01T12:00:00Z`))
        : `${dayLabel(from)} – ${dayLabel(to)}`;

  return (
    <div className="flex flex-col gap-6">
      <ViewMemory view={view} explicit={explicitView} query={memoryQuery} />
      <StaffNotice notice={one(params.notice) ?? null} />

      <div className="flex flex-wrap items-center gap-3">
        <Link href={href({ date: today })} className={`btn border border-black/15 bg-white text-[#0B162A] no-underline ${focus}`}>Today</Link>
        <Link href={href({ date: step })} aria-label="Earlier" className={`btn border border-black/15 bg-white text-[#0B162A] no-underline ${focus}`}>‹</Link>
        <Link href={href({ date: next })} aria-label="Later" className={`btn border border-black/15 bg-white text-[#0B162A] no-underline ${focus}`}>›</Link>
        <form action="/calendar" className="flex items-center gap-2">
          {Object.entries(state).filter(([key, value]) => key !== "date" && value).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
          <label className="sr-only" htmlFor="calendar-date">Go to day</label>
          <input id="calendar-date" type="date" name="date" defaultValue={date} className={field} />
          <button type="submit" className={`btn border border-black/15 bg-white text-[#0B162A] ${focus}`}>Go</button>
        </form>
        <span className="font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">{title}</span>
        <nav aria-label="Calendar view" className="flex overflow-hidden rounded border border-black/15 sm:ml-auto">
          {VIEWS.map(([value, label]) => (
            <Link
              key={value}
              href={href({ view: value })}
              aria-current={view === value ? "page" : undefined}
              className={`px-3 py-2 text-sm font-semibold no-underline ${focus} ${view === value ? "bg-[#0B162A] text-white" : "text-[#0B162A]"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <form action="/calendar" className="flex flex-wrap items-end gap-3 text-sm">
        <input type="hidden" name="view" value={view} />
        <input type="hidden" name="date" value={date} />
        {locations.value.length > 1 ? (
          <label className="grid gap-1">Location
            <select name="location" defaultValue={location.id} className={field}>
              {locations.value.map((l: CateringLocation) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
        ) : null}
        <label className="grid gap-1">Status
          <select name="status" defaultValue={status} className={field}>
            <option value="">Not cancelled</option>
            {Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            <option value="all">Every status</option>
          </select>
        </label>
        <label className="grid gap-1">Channel
          <select name="channel" defaultValue={channel} className={field}>
            <option value="">Every channel</option>
            {CHANNELS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="grid gap-1">Service style
          <select name="style" defaultValue={style} className={field}>
            <option value="">Every style</option>
            {SERVICE_STYLES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="flex h-10 items-center gap-2">
          <input type="checkbox" name="quotes" value="1" defaultChecked={showQuotes} /> Show quotes
        </label>
        <button type="submit" className={`btn border border-black/15 bg-white text-[#0B162A] ${focus}`}>Apply</button>
      </form>

      <form action="/api/catering/papers" target="_blank" className="flex flex-wrap items-end gap-3 text-sm">
        <input type="hidden" name="locationId" value={location.id} />
        <input type="hidden" name="date" value={date} />
        <label className="grid gap-1">Paper
          <select name="kind" defaultValue="beo_kitchen" className={field}>
            {PAPER_KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button type="submit" className={`btn btn-primary ${focus}`}>Print {dayLabel(date)}</button>
      </form>

      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="What the colors mean">
        {Object.entries(statusLabel).map(([value, label]) => (
          <li key={value} className="flex items-center gap-2">
            <span className={`inline-block h-3 border-l-4 ${statusTone[value] ?? "border-black/30"}`} />
            {label}
          </li>
        ))}
        <li className="flex items-center gap-2"><span className="inline-block h-3 w-4 border border-dashed border-brand-teal-blue" /> Quote hold</li>
        <li className="flex items-center gap-2"><span className="inline-block h-3 w-4 border border-black/10" style={hatch} /> Blocked day</li>
      </ul>

      {view === "day" ? (
        <section className="flex flex-col gap-4">
          <DayHeading day={date} figures={days.get(date)} location={location.id} />
          {jobsOn(date).length === 0 && holdsOn(date).length === 0 ? <p>Nothing on {dayLabel(date)}.</p> : null}
          <DayTimeline day={date} jobs={jobsOn(date)} holds={holdsOn(date)} rooms={calendar.value.rooms} zone={zone} />
        </section>
      ) : null}

      {view === "week" ? (
        <div className="grid gap-3 md:grid-cols-7 md:gap-0 md:border-l md:border-t md:border-black/10">
          {daysOf(from, to).map((day) => {
            const figures = days.get(day);
            return (
              <section key={day} className="min-h-40 border border-black/10 p-2 md:border-l-0 md:border-t-0" style={figures?.blockedReason ? hatch : undefined}>
                <h3 className="font-semibold">
                  <Link href={href({ view: "day", date: day })} className={`no-underline ${focus} ${day === today ? "text-[#C83803]" : "text-[#0B162A]"}`}>
                    {dayLabel(day)}
                  </Link>
                </h3>
                {figures ? <DayFigures day={figures} /> : null}
                {figures ? <Blocked day={figures} /> : null}
                <ul className="mt-2 grid gap-1">
                  {jobsOn(day).map((job) => <li key={job.id}><JobCard job={job} zone={zone} /></li>)}
                  {holdsOn(day).map((hold) => <li key={hold.leadId}><HoldCard hold={hold} zone={zone} /></li>)}
                </ul>
                <CellActions day={day} location={location.id} />
              </section>
            );
          })}
        </div>
      ) : null}

      {view === "list" ? (
        <div className="flex flex-col gap-6">
          {daysOf(from, to).map((day) => {
            const figures = days.get(day);
            const rows = jobsOn(day);
            const dayHolds = holdsOn(day);
            return (
              <section key={day} className="break-inside-avoid">
                <h3 className="flex flex-wrap items-baseline gap-x-3 border-b border-black/10 pb-1 font-semibold text-[#0B162A]">
                  <Link href={href({ view: "day", date: day })} className={`no-underline ${focus}`}>{dayLabel(day)}</Link>
                  {figures ? <DayFigures day={figures} /> : null}
                </h3>
                {figures ? <Blocked day={figures} /> : null}
                {rows.length === 0 && dayHolds.length === 0 ? <p className="py-2 text-sm">Nothing booked.</p> : (
                  <ul className="divide-y divide-black/10">
                    {rows.map((job) => (
                      <li key={job.id} className="grid gap-1 py-2 text-sm sm:grid-cols-[6rem_1fr_auto]">
                        <span className="font-semibold tabular-nums">{formatTime(job.deliverByAt, zone)}</span>
                        <Link href={`/jobs/${job.id}`} className={`text-[#0B162A] no-underline ${focus}`}>
                          <span className="font-semibold">{who(job)}</span> · {job.guestCount} guests · {styleWord(job.serviceStyle)} · {job.venue}
                          {job.roomName ? ` · ${job.roomName}` : ""}
                        </Link>
                        <span className={`border-l-4 pl-2 ${statusTone[job.status] ?? "border-black/30"}`}>{jobStatus(job.status, job.serviceStyle)}</span>
                      </li>
                    ))}
                    {dayHolds.map((hold) => (
                      <li key={hold.leadId} className="grid gap-1 py-2 text-sm sm:grid-cols-[6rem_1fr_auto]">
                        <span className="font-semibold tabular-nums">{hold.deliverByAt ? formatTime(hold.deliverByAt, zone) : "—"}</span>
                        <Link href={`/quotes/${hold.leadId}`} className={`text-[#0B162A] no-underline ${focus}`}>
                          <span className="font-semibold">{hold.contactName || hold.accountName || "Quote"}?</span> · {hold.guestCount ?? "?"} guests
                        </Link>
                        <span className="border border-dashed border-brand-teal-blue px-2">Quote, {hold.stage.toLowerCase()}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      ) : null}

      {view === "month" ? (
        <>
          <div className="flex flex-col gap-4 md:hidden">
            {daysOf(from, to).filter((day) => jobsOn(day).length > 0 || holdsOn(day).length > 0 || days.get(day)?.blockedReason).map((day) => (
              <section key={day}>
                <h3 className="font-semibold"><Link href={href({ view: "day", date: day })} className={`text-[#0B162A] no-underline ${focus}`}>{dayLabel(day)}</Link></h3>
                {days.get(day) ? <Blocked day={days.get(day)!} /> : null}
                <ul className="mt-1 grid gap-1">
                  {jobsOn(day).map((job) => <li key={job.id}><JobCard job={job} zone={zone} /></li>)}
                  {holdsOn(day).map((hold) => <li key={hold.leadId}><HoldCard hold={hold} zone={zone} /></li>)}
                </ul>
              </section>
            ))}
          </div>
          <div className="hidden md:block">
            <div className="grid grid-cols-7 border-l border-t border-black/10">
              {weekdays.map((weekday) => (
                <div key={weekday} className="border-b border-r border-black/10 px-2 py-2 text-sm font-semibold text-[#0B162A]">{weekday}</div>
              ))}
              {daysOf(from, to).map((day) => {
                const figures = days.get(day);
                const rows = [...jobsOn(day).map((job) => ({ key: job.id, node: <JobCard job={job} zone={zone} compact /> })),
                  ...holdsOn(day).map((hold) => ({ key: hold.leadId, node: <HoldCard hold={hold} zone={zone} compact /> }))];
                const shown = rows.slice(0, 3);
                const inMonth = day.slice(0, 7) === date.slice(0, 7);
                return (
                  <div key={day} className={`min-h-32 border-b border-r border-black/10 p-2 ${inMonth ? "" : "opacity-60"}`} style={figures?.blockedReason ? hatch : undefined}>
                    <Link href={href({ view: "day", date: day })} className={`font-semibold no-underline ${focus} ${day === today ? "text-[#C83803]" : "text-[#0B162A]"}`}>
                      {Number(day.slice(8))}
                    </Link>
                    {figures && figures.jobs > 0 ? <span className="ml-2"><DayFigures day={figures} /></span> : null}
                    {figures ? <Blocked day={figures} /> : null}
                    <ul className="mt-1 grid gap-1">{shown.map((row) => <li key={row.key}>{row.node}</li>)}</ul>
                    {rows.length > shown.length ? (
                      <Link href={href({ view: "day", date: day })} className={`mt-1 block text-sm font-semibold text-[#0B162A] no-underline ${focus}`}>
                        {rows.length - shown.length} more
                      </Link>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function DayHeading({ day, figures, location }: { day: string; figures: CalendarDay | undefined; location: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-black/10 pb-3" style={figures?.blockedReason ? hatch : undefined}>
      {figures ? <DayFigures day={figures} /> : null}
      {figures?.blockedReason ? (
        <form action={unblockDayAction} className="flex flex-wrap items-center gap-2">
          <Blocked day={figures} />
          <input type="hidden" name="locationId" value={location} />
          <input type="hidden" name="date" value={day} />
          <button type="submit" className={`btn border border-black/15 bg-white text-[#0B162A] ${focus}`}>Unblock</button>
        </form>
      ) : (
        <Link href={`/calendar/block?location=${location}&date=${day}`} className={`font-semibold text-[#0B162A] ${focus}`}>Block this day</Link>
      )}
      <Link href={`/jobs/new?location=${location}&date=${day}`} className={`font-semibold text-[#0B162A] ${focus}`}>New phone order on {dayLabel(day)}</Link>
    </div>
  );
}
