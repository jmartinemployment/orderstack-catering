import Link from "next/link";
import { Suspense } from "react";
import { JobsList } from "@/app/staff/jobs/jobs-list";
import { StaffPage } from "@/app/staff/staff-page";

export default function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[]; channel?: string | string[]; notice?: string | string[]; q?: string | string[]; sort?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Jobs"
      lede="This list is fulfillments in progress. A quote stays off it until a version is confirmed."
      action={<Link className="btn btn-primary no-underline" href="/jobs/new">New order</Link>}
    >
      <Suspense fallback={<p className="text-base">Loading jobs…</p>}>
        <JobsList searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
