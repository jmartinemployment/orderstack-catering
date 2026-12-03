import Link from "next/link";
import { Suspense } from "react";
import { MonthBoard } from "@/app/staff/calendar/month-board";
import { StaffPage } from "@/app/staff/staff-page";

export default function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Calendar"
      lede="A month of jobs, colored by status. A quote stays off this month until it is confirmed into a job."
      action={<Link className="btn btn-primary no-underline" href="/jobs/new">New order</Link>}
    >
      <Suspense fallback={<p className="text-base">Loading the month…</p>}>
        <MonthBoard searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
