import { Suspense } from "react";
import { QuoteForm } from "@/app/quote/quote-form";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";
import { SiteHero } from "@/app/site-hero";

export default function QuotePage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <>
      <SiteHeader />
      <main>
        <SiteHero
          path="/quote"
          title="Request a quote"
          summary="No account. This stays a quote until staff confirm it or you accept a link they send."
        />
        <section className="container py-10">
          <Suspense fallback={<p>Loading the menu.</p>}>
            <QuoteForm searchParams={searchParams} />
          </Suspense>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
