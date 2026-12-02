import { cookies } from "next/headers";
import { EventFields } from "@/app/staff/event-form";
import { createPhoneJob } from "@/app/staff/jobs/actions";
import { listItems, listLocations } from "@/lib/catering-api";
import { readSession } from "@/lib/session";

export async function NewJobForm({ searchParams }: { searchParams: Promise<{ notice?: string | string[] }> }) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const locations = await listLocations(session.accessToken);
  if (!locations.ok) return <p role="alert">GeekAPI refused the locations ({locations.status}): {locations.detail}</p>;
  const location = locations.value[0];
  if (!location) return <p role="alert">GeekAPI returned no catering location.</p>;
  const items = await listItems(session.accessToken, location.id);
  if (!items.ok) return <p role="alert">GeekAPI refused the menu ({items.status}): {items.detail}</p>;
  return (
    <form action={createPhoneJob} className="grid gap-3">
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      <EventFields items={items.value} />
      <button type="submit" className="h-10 w-fit rounded-full bg-foreground px-4 text-sm text-background">Create job</button>
    </form>
  );
}
