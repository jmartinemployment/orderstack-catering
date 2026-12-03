import { Suspense } from "react";
import { QuoteForm } from "@/app/quote/quote-form";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";

export default function QuotePage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Request a quote</h1>
      <p className="text-sm text-zinc-500">No account. This stays a quote until staff confirm it or you accept a link they send.</p>
      <Suspense fallback={<p className="text-zinc-500">Loading the menu…</p>}>
        <QuoteForm searchParams={searchParams} />
      </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
