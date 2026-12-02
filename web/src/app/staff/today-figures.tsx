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
  const due = jobs.value.filter((job) => job.deliverByAt.slice(0, 10) === today).length;
  const itemCount = counts.reduce((sum, row) => sum + (row.items.ok ? row.items.value.length : 0), 0);
  return (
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
        <dd className="text-2xl font-semibold">{due}</dd>
      </div>
      <div>
        <dt className="text-sm text-zinc-500">Draft quotes</dt>
        <dd className="text-2xl font-semibold">{quotes.value.length}</dd>
      </div>
    </dl>
  );
}
