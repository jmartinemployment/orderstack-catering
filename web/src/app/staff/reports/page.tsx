import { Suspense } from "react";
import { ReportBoard, type ReportParams } from "@/app/staff/reports/report-board";
import { StaffPage } from "@/app/staff/staff-page";

export default function ReportsPage({ searchParams }: { searchParams: Promise<ReportParams> }) {
  return (
    <StaffPage title="Reports" lede="Sales, the quote pipeline, what is due, items, accounts and margin, counted on each job's local deliver-by day.">
      <Suspense fallback={<p className="text-base">Loading the report…</p>}>
        <ReportBoard searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
