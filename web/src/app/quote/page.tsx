import { Suspense } from "react";
import { QuoteForm } from "@/app/quote/quote-form";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";
import { SiteHero } from "@/app/site-hero";

export default function QuotePage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[]; location?: string | string[] }>;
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
        <section className="min-h-screen bg-[#024059] py-10 text-white [&_input]:bg-white [&_input]:text-black [&_p]:text-white [&_select]:bg-white [&_select]:text-black">
          <div className="container">
          <Suspense fallback={<p>Loading the menu.</p>}>
            <QuoteForm searchParams={searchParams} />
          </Suspense>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
