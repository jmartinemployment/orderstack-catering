import { Suspense } from "react";
import { QuoteDetail } from "@/app/staff/quotes/[id]/quote-detail";

export default function QuotePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[]; link?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Quote</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading the quote…</p>}>
        <QuoteDetail params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
