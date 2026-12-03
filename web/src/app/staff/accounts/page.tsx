import { Suspense } from "react";
import { AccountList } from "@/app/staff/accounts/account-list";

export default function AccountsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Accounts</h1>
      <p className="text-sm text-zinc-500">Terms and a tax-exempt certificate live on the account. Saving them does not change a job revision.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading accounts…</p>}>
        <AccountList />
      </Suspense>
    </main>
  );
}
