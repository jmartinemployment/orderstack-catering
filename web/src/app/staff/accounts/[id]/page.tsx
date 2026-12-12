import { Suspense } from "react";
import { AccountDetail } from "@/app/staff/accounts/[id]/account-detail";
import { LiveUpdates } from "@/app/staff/live-updates";
import { StaffPage } from "@/app/staff/staff-page";

export default function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <StaffPage title="Customer">
      <LiveUpdates />
      <Suspense fallback={<p className="text-base">Loading the customer…</p>}>
        <AccountDetail params={params} searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
