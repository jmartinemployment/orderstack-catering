import { Suspense } from "react";
import { NewJobForm } from "@/app/staff/jobs/new/new-job-form";
import { StaffPage } from "@/app/staff/staff-page";

export default function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[]; location?: string | string[]; customer?: string | string[]; reorder?: string | string[]; new?: string | string[]; from?: string | string[]; date?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="New phone order"
      lede="Find the customer, reorder or start empty, and save the job at revision 1. Warnings never block; continuing past one keeps your reason."
    >
      <Suspense fallback={<p className="text-base">Loading the menu…</p>}>
        <NewJobForm searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
