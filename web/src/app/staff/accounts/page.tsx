import { Suspense } from "react";
import { AccountList } from "@/app/staff/accounts/account-list";
import { LiveUpdates } from "@/app/staff/live-updates";
import { StaffPage } from "@/app/staff/staff-page";

export default function AccountsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; notice?: string | string[] }> }) {
  return (
    <StaffPage
      title="Customers"
      lede="Customers and their contacts live in this business's Geek-Accounting workspace; changes made there show here as they happen. Tax-exempt certificates, PO and cost-center rules, pay-later and delivery notes are kept here."
    >
      <LiveUpdates />
      <Suspense fallback={<p className="text-base">Loading customers…</p>}>
        <AccountList searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
