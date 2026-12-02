import Link from "next/link";
import { Suspense } from "react";
import { QuotesList } from "@/app/staff/quotes/quotes-list";

export default function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Quotes</h1>
        <Link href="/quotes/new" className="text-sm underline">New quote</Link>
      </div>
      <p className="text-sm text-zinc-500">These are draft proposals. Confirming one creates the job.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading quotes…</p>}>
        <QuotesList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
