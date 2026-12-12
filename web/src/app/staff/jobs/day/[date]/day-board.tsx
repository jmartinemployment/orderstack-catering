import Link from "next/link";
import { cookies } from "next/headers";
import { dayKey, dayLabel, statusLabel, statusTone, when, who, words } from "@/app/staff/staff-format";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { listLocations } from "@/lib/catering-api";
import { locationZones } from "@/lib/local-time";
import { BookRow } from "@/app/staff/staff-ticket";
import { listJobs } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

function parseDay(raw: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const [year, month, date] = raw.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, date));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== date) return null;
  return raw;
}

function shift(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + delta)).toISOString().slice(0, 10);
}

export async function DayBoard({ params }: { params: Promise<{ date: string }> }) {
  const { date: raw } = await params;
  const date = parseDay(raw);
  if (!date) return <p role="alert">That address is not a day.</p>;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const [locations, jobs] = await Promise.all([listLocations(session.accessToken), listJobs(session.accessToken)]);
  if (!locations.ok) return <p role="alert">GeekAPI refused the location list ({locations.status}): {locations.detail}</p>;
  if (!jobs.ok) return <p role="alert">GeekAPI refused the jobs ({jobs.status}): {jobs.detail}</p>;
  const zones = locationZones(locations.value);
  if (zones.missing.length > 0 || !zones.first) return <TimeZoneNotice names={zones.missing} />;
  const zoneOf = (locationId: string) => zones.zoneOf(locationId) ?? zones.first!;
  const due = jobs.value
    .filter((job) => dayKey(job.deliverByAt, zoneOf(job.locationId)) === date)
    .sort((a, b) => a.deliverByAt.localeCompare(b.deliverByAt) || a.venue.localeCompare(b.venue));
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between text-sm">
        <Link href={`/jobs/day/${shift(date, -1)}`} className="font-semibold text-[#0B162A] no-underline">Previous day</Link>
        <span>{dayLabel(date)}</span>
        <Link href={`/jobs/day/${shift(date, 1)}`} className="font-semibold text-[#0B162A] no-underline">Next day</Link>
      </div>
      {due.length === 0 ? <p>No jobs deliver on this day.</p> : null}
      {due.length > 0 ? (
        <ul className="border-t border-black/10">
          {due.map((job) => (
            <BookRow
              key={job.id}
              href={`/jobs/${job.id}`}
              when={when(job.deliverByAt, zoneOf(job.locationId), date)}
              title={who(job)}
              detail={`${job.venue}, ${job.guestCount} guests, ${words(job.serviceStyle)}`}
              status={statusLabel[job.status] ?? words(job.status)}
              tone={statusTone[job.status] ?? "border-black/30"}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
