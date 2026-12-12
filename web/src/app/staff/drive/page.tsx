import { Suspense } from "react";
import { DriveBoard } from "@/app/staff/drive/drive-board";
import { LiveUpdates } from "@/app/staff/live-updates";
import { StaffPage } from "@/app/staff/staff-page";

export default function DrivePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[]; notice?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Drive"
      lede="Stops are ordered by driver pickup. A pickup order is not on this list. Proof is recorded when the job is out for delivery, and a proof is voided rather than deleted."
    >
      <LiveUpdates />
      <Suspense fallback={<p className="text-base">Loading the route…</p>}>
        <DriveBoard searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
