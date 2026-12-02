import { Suspense } from "react";
import { NewJobForm } from "@/app/staff/jobs/new/new-job-form";

export default function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">New phone order</h1>
      <p className="text-sm text-zinc-500">This creates a fulfillment immediately. It is on the jobs board.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading the menu…</p>}>
        <NewJobForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
