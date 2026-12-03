import { Suspense } from "react";
import { SettingsFacts } from "@/app/staff/settings/settings-facts";

export default function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      <p className="text-sm text-zinc-500">The location this kitchen cooks for. An empty tax rate is not a rate. A zone is a name, a minimum, and a fee.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading the location…</p>}>
        <SettingsFacts searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
