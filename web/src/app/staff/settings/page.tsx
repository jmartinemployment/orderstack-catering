import { Suspense } from "react";
import { SettingsFacts } from "@/app/staff/settings/settings-facts";
import { StaffPage } from "@/app/staff/staff-page";

export default function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Settings"
      lede="Tax, the daily guest cap, and the delivery zones for each restaurant."
    >
      <Suspense fallback={<p className="text-base">Loading the location…</p>}>
        <SettingsFacts searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
