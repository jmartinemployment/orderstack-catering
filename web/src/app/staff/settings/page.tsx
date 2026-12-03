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
      lede="The location this kitchen cooks for. An empty tax rate is not a rate. A zone is a name, a minimum, and a fee."
    >
      <Suspense fallback={<p className="text-base">Loading the location…</p>}>
        <SettingsFacts searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
