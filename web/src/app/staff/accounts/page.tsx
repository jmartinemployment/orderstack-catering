import { Suspense } from "react";
import { AccountList } from "@/app/staff/accounts/account-list";
import { StaffPage } from "@/app/staff/staff-page";

export default function AccountsPage() {
  return (
    <StaffPage
      title="Accounts"
      lede="Terms and a tax-exempt certificate live on the account. The demo staff person also sees Geek-Accounting books for demo@geekatyourspot.com."
    >
      <Suspense fallback={<p className="text-base">Loading accounts…</p>}>
        <AccountList />
      </Suspense>
    </StaffPage>
  );
}
