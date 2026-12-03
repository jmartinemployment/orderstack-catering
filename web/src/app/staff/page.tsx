import Link from "next/link";
import { Suspense } from "react";
import { TodayFigures } from "@/app/staff/today-figures";

export default function TodayPage() {
  return (
    <main className="flex flex-col gap-8 px-6 py-8 lg:px-10">
      <header className="flex flex-col gap-4 border-b border-black/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-[var(--font-sora)] text-4xl font-black leading-[0.95] text-[#0B162A]">Today</h1>
        <div className="flex items-center gap-4">
          <Link className="btn btn-primary no-underline" href="/jobs/new">New order</Link>
          <Link className="font-semibold text-[#0B162A] no-underline" href="/quotes/new">New quote</Link>
        </div>
      </header>
      <Suspense fallback={<p className="text-base">Loading today’s book…</p>}>
        <TodayFigures />
      </Suspense>
    </main>
  );
}
