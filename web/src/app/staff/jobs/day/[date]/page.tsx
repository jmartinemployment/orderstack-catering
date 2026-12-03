import Link from "next/link";
import { Suspense } from "react";
import { DayBoard } from "@/app/staff/jobs/day/[date]/day-board";

export default function DispatchDayPage({ params }: { params: Promise<{ date: string }> }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Dispatch</h1>
        <Link href="/jobs" className="text-sm underline">All jobs</Link>
      </div>
      <p className="text-sm text-zinc-500">Jobs that deliver on this UTC day, in deliver-by order. A quote stays off this board until it is confirmed.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading the day…</p>}>
        <DayBoard params={params} />
      </Suspense>
    </main>
  );
}
