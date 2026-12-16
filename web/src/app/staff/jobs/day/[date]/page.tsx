import Link from "next/link";
import { Suspense } from "react";
import { DayBoard } from "@/app/staff/jobs/day/[date]/day-board";
import { StaffPage } from "@/app/staff/staff-page";

export default function DispatchDayPage({ params }: { params: Promise<{ date: string }> }) {
  return (
    <StaffPage
      title="Dispatch"
      lede="Jobs delivering on this location day, in deliver-by order. Quotes stay off this board until confirmed."
      action={<Link className="font-semibold text-[var(--accent)] no-underline hover:underline" href="/jobs">All jobs</Link>}
    >
      <Suspense fallback={<p className="text-base">Loading the day…</p>}>
        <DayBoard params={params} />
      </Suspense>
    </StaffPage>
  );
}
