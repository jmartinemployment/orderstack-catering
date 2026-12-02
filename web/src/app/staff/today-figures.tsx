import { cookies } from "next/headers";
import { listItems, listLocations } from "@/lib/catering-api";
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

  const itemCount = counts.reduce((sum, row) => sum + (row.items.ok ? row.items.value.length : 0), 0);
  return (
    <dl className="grid gap-4 sm:grid-cols-3">
      <div>
        <dt className="text-sm text-zinc-500">Locations</dt>
        <dd className="text-2xl font-semibold">{locations.value.length}</dd>
      </div>
      <div>
        <dt className="text-sm text-zinc-500">Menu items</dt>
        <dd className="text-2xl font-semibold">{itemCount}</dd>
      </div>
      <div>
        <dt className="text-sm text-zinc-500">Jobs today</dt>
        <dd className="text-base leading-7">Stage 2 holds the day’s jobs. This screen does not invent a count.</dd>
      </div>
    </dl>
  );
}
