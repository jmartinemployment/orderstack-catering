import { Suspense } from "react";
import { JobDetail } from "@/app/staff/jobs/[id]/job-detail";
import { LiveUpdates } from "@/app/staff/live-updates";
import { StaffPage } from "@/app/staff/staff-page";

export default function JobPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <StaffPage title="Job">
      <LiveUpdates />
      <Suspense fallback={<p className="text-base">Loading the job…</p>}>
        <JobDetail params={params} searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
