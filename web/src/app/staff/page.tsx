import { Suspense } from "react";
import { TodayFigures } from "@/app/staff/today-figures";

export default function TodayPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Today</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading today’s figures…</p>}>
        <TodayFigures />
      </Suspense>
    </main>
  );
}
