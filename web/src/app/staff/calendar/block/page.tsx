import Link from "next/link";
import { Suspense } from "react";
import { blockDayAction } from "@/app/staff/calendar/actions";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { StaffPage } from "@/app/staff/staff-page";
import { dayLabel } from "@/app/staff/staff-format";

type Params = { date?: string | string[]; location?: string | string[]; notice?: string | string[] };

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

/** "Block this day" (Sprint 8.3): why, and whether online ordering closes too (checked by default). */
export default function BlockDayPage({ searchParams }: { searchParams: Promise<Params> }) {
  return (
    <StaffPage title="Block a day" lede="Staff are warned on a blocked day and can continue with a reason.">
      <Suspense fallback={<p className="text-base">Loading…</p>}>
        <BlockDayForm searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}

async function BlockDayForm({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const date = one(params.date) ?? "";
  const location = one(params.location) ?? "";
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && /^[0-9a-f-]{36}$/i.test(location);
  return (
    <>
      <StaffNotice notice={one(params.notice) ?? null} />
      {valid ? (
        <form action={blockDayAction} className="grid max-w-xl gap-4">
          <input type="hidden" name="locationId" value={location} />
          <input type="hidden" name="date" value={date} />
          <p className="font-semibold text-[#0B162A]">{dayLabel(date)}</p>
          <label className="grid gap-1 text-sm">
            Reason (guests read &quot;Closed: reason&quot;)
            <input name="reason" required maxLength={80} placeholder="Christmas Day" className="h-10 rounded border border-black/15 px-2" />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="closeOnline" defaultChecked /> Also close online ordering
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" className="btn btn-primary">Block this day</button>
            <Link href={`/calendar?view=day&date=${date}&location=${location}`} className="font-semibold text-[#0B162A]">Back to the calendar</Link>
          </div>
        </form>
      ) : (
        <p role="alert">Choose a day on the calendar first. <Link href="/calendar" className="font-semibold">Open the calendar</Link></p>
      )}
    </>
  );
}
