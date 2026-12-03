import Link from "next/link";
import { Suspense } from "react";
import { KitchenBoard } from "@/app/staff/kitchen/kitchen-board";

export default function KitchenPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[]; notice?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Kitchen</h1>
        <Link href="/kitchen/recipes" className="text-sm underline">Recipes</Link>
      </div>
      <p className="text-sm text-zinc-500">Jobs are ordered by kitchen-ready time. Starting production does not change the revision.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading the kitchen…</p>}>
        <KitchenBoard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
