import Link from "next/link";
import { cookies } from "next/headers";
import { listItems, listLocations } from "@/lib/catering-api";
import { listJobs, listQuotes } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

export async function TodayFigures() {
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;

  const locations = await listLocations(session.accessToken);
  if (!locations.ok) {
    return (
      <p role="alert">
        GeekAPI refused the location list ({locations.status}): {locations.detail}
      </p>
    );
  }

  const counts = await Promise.all(
    locations.value.map(async (location) => {
      const items = await listItems(session.accessToken, location.id);
      return { location, items };
    }),
  );
  const failed = counts.find((row) => !row.items.ok);
  if (failed && !failed.items.ok) {
    return (
      <p role="alert">
        GeekAPI refused the menu for {failed.location.name} ({failed.items.status}): {failed.items.detail}
      </p>
    );
  }

  const jobs = await listJobs(session.accessToken);
  if (!jobs.ok) {
    return <p role="alert">GeekAPI refused the jobs ({jobs.status}): {jobs.detail}</p>;
  }
  const quotes = await listQuotes(session.accessToken);
  if (!quotes.ok) {
    return <p role="alert">GeekAPI refused the quotes ({quotes.status}): {quotes.detail}</p>;
  }
  const today = new Date().toISOString().slice(0, 10);
  const dueToday = jobs.value.filter((job) => job.deliverByAt.slice(0, 10) === today);
  const due = dueToday.length;
  const warnings = locations.value.flatMap((location) => {
    if (location.dailyGuestCap == null) return [];
    const guests = dueToday.filter((job) => job.locationId === location.id).reduce((sum, job) => sum + job.guestCount, 0);
    if (guests <= location.dailyGuestCap) return [];
    return [`${location.name} is over its daily guest cap: ${guests} guests due, cap ${location.dailyGuestCap}.`];
  });
  const itemCount = counts.reduce((sum, row) => sum + (row.items.ok ? row.items.value.length : 0), 0);
  return (
    <div className="flex flex-col gap-4">
      {warnings.length > 0 ? (
        <ul role="alert" className="flex flex-col gap-2">
          {warnings.map((warning) => <li key={warning}>{warning}</li>)}
        </ul>
      ) : null}
    <dl className="grid gap-4 sm:grid-cols-4">
      <div>
        <dt className="text-sm text-zinc-500">Locations</dt>
        <dd className="text-2xl font-semibold">{locations.value.length}</dd>
      </div>
      <div>
        <dt className="text-sm text-zinc-500">Menu items</dt>
        <dd className="text-2xl font-semibold">{itemCount}</dd>
      </div>
      <div>
        <dt className="text-sm text-zinc-500">Jobs due today (UTC)</dt>
        <dd className="text-2xl font-semibold">
          <Link href={`/jobs/day/${today}`} className="underline">{due}</Link>
        </dd>
      </div>
      <div>
        <dt className="text-sm text-zinc-500">Draft quotes</dt>
        <dd className="text-2xl font-semibold">{quotes.value.length}</dd>
      </div>
    </dl>
    </div>
  );
}
