import Link from "next/link";
import { Suspense } from "react";
import { JobsList } from "@/app/staff/jobs/jobs-list";

export default function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[]; channel?: string | string[]; notice?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Jobs</h1>
        <Link href="/jobs/new" className="text-sm underline">New phone order</Link>
      </div>
      <p className="text-sm text-zinc-500">This list is fulfillments in progress. A quote stays off it until a version is confirmed.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading jobs…</p>}>
        <JobsList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
