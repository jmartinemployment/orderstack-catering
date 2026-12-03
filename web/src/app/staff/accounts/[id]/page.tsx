import { Suspense } from "react";
import { AccountDetail } from "@/app/staff/accounts/[id]/account-detail";

export default function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Account</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading the account…</p>}>
        <AccountDetail params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
