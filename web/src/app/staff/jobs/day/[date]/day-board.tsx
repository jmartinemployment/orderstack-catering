import Link from "next/link";
import { cookies } from "next/headers";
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

function clock(iso: string): string {
  const match = iso.match(/T(\d{2}:\d{2})/);
  return match ? `${match[1]} UTC` : iso;
}

export async function DayBoard({ params }: { params: Promise<{ date: string }> }) {
  const { date: raw } = await params;
  const date = parseDay(raw);
  if (!date) return <p role="alert">That address is not a day.</p>;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const jobs = await listJobs(session.accessToken);
  if (!jobs.ok) return <p role="alert">GeekAPI refused the jobs ({jobs.status}): {jobs.detail}</p>;
  const due = jobs.value
    .filter((job) => job.deliverByAt.slice(0, 10) === date)
    .sort((a, b) => a.deliverByAt.localeCompare(b.deliverByAt) || a.venue.localeCompare(b.venue));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm">
        <Link href={`/jobs/day/${shift(date, -1)}`} className="underline">Previous day</Link>
        <span>{date} UTC</span>
        <Link href={`/jobs/day/${shift(date, 1)}`} className="underline">Next day</Link>
      </div>
      {due.length === 0 ? <p>No jobs deliver on this day.</p> : null}
      <ul className="flex flex-col gap-3">
        {due.map((job) => (
          <li key={job.id}>
            <Link href={`/jobs/${job.id}`} className="block rounded border border-black/10 px-3 py-2 dark:border-white/15">
              <span className="text-2xl font-semibold">{clock(job.deliverByAt)}</span>
              <span className="mt-1 block font-medium">{job.contactName || job.accountName || job.venue}</span>
              <span className="mt-1 block text-sm text-zinc-500">
                {job.venue} · {job.guestCount} guests · {job.serviceStyle} · {job.status} · revision {job.revision}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
