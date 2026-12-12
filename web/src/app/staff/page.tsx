import Link from "next/link";
import { Suspense } from "react";
import { LiveUpdates } from "@/app/staff/live-updates";
import { StaffPage } from "@/app/staff/staff-page";
import { TodayFigures } from "@/app/staff/today-figures";

export default function TodayPage() {
  return (
    <StaffPage
      title="Today"
      action={
        <>
          <Link className="btn btn-primary no-underline" href="/jobs/new">New order</Link>
          <Link className="font-semibold text-[#0B162A] no-underline" href="/quotes/new">New quote</Link>
        </>
      }
    >
      <LiveUpdates />
      <Suspense fallback={<p className="text-base">Loading today’s book…</p>}>
        <TodayFigures />
      </Suspense>
    </StaffPage>
  );
}
