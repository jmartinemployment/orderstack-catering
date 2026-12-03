import { Suspense } from "react";
import { NewJobForm } from "@/app/staff/jobs/new/new-job-form";
import { StaffPage } from "@/app/staff/staff-page";

export default function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="New phone order"
      lede="This creates a fulfillment immediately. It is on the jobs board."
    >
      <Suspense fallback={<p className="text-base">Loading the menu…</p>}>
        <NewJobForm searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
