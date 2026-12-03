import { Suspense } from "react";
import { DriveBoard } from "@/app/staff/drive/drive-board";

export default function DrivePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[]; notice?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Drive</h1>
      <p className="text-sm text-zinc-500">Stops are ordered by driver pickup. A pickup order is not on this list. Proof is recorded when the job is out for delivery, and a proof is voided rather than deleted.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading the route…</p>}>
        <DriveBoard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
