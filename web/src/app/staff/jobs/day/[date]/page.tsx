import Link from "next/link";
import { Suspense } from "react";
import { DayBoard } from "@/app/staff/jobs/day/[date]/day-board";
import { StaffPage } from "@/app/staff/staff-page";

export default function DispatchDayPage({ params }: { params: Promise<{ date: string }> }) {
  return (
    <StaffPage
      title="Dispatch"
      lede="Jobs that deliver on this UTC day, in deliver-by order. A quote stays off this board until it is confirmed."
      action={<Link className="font-semibold text-[#0B162A] no-underline" href="/jobs">All jobs</Link>}
    >
      <Suspense fallback={<p className="text-base">Loading the day…</p>}>
        <DayBoard params={params} />
      </Suspense>
    </StaffPage>
  );
}
