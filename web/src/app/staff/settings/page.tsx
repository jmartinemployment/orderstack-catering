import { Suspense } from "react";
import { SettingsFacts } from "@/app/staff/settings/settings-facts";
import { StaffPage } from "@/app/staff/staff-page";
import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[]; tab?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Settings"
      lede="Configure business profile, locations, ordering rules, billing, integrations, and operational lists."
    >
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-10 w-full max-w-xl" />
            <Skeleton className="h-64 w-full" />
          </div>
        }
      >
        <SettingsFacts searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
