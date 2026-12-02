import { Suspense } from "react";
import { NewQuoteForm } from "@/app/staff/quotes/new/new-quote-form";

export default function NewQuotePage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">New quote</h1>
      <p className="text-sm text-zinc-500">This saves a draft. It does not create a job.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading the menu…</p>}>
        <NewQuoteForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
