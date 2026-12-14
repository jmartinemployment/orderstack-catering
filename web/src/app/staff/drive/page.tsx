import { Suspense } from "react";
import { DriveBoard } from "@/app/staff/drive/drive-board";
import { StaffPage } from "@/app/staff/staff-page";

export default function DrivePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[]; notice?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Drive"
      lede="The day's deliveries in stop order: assign drivers and vehicles, and move stops up or down. Drivers record each stop on their phone; a proof is voided rather than deleted."
    >
      <Suspense fallback={<p className="text-base">Loading the route…</p>}>
        <DriveBoard searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
