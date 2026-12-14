import Link from "next/link";
import { Suspense } from "react";
import { CalendarBoard, type CalendarParams } from "@/app/staff/calendar/calendar-board";
import { StaffPage } from "@/app/staff/staff-page";

export default function CalendarPage({ searchParams }: { searchParams: Promise<CalendarParams> }) {
  return (
    <StaffPage
      title="Calendar"
      lede="Plan the week: jobs by status, open quotes as outlined holds, and each day against its caps."
      action={<Link className="btn btn-primary no-underline" href="/jobs/new">New order</Link>}
    >
      <Suspense fallback={<p className="text-base">Loading the calendar…</p>}>
        <CalendarBoard searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
