import { Suspense } from "react";
import { Proposal } from "@/app/p/[token]/proposal";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";
import { SiteHero } from "@/app/site-hero";

export default function ProposalPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <>
      <SiteHeader />
      <main>
        <SiteHero
          path="/p/current"
          title="Proposal"
          summary="Review this version and accept it from this link. No account."
        />
        <section className="container py-10">
          <Suspense fallback={<p>Loading the proposal.</p>}>
            <Proposal params={params} searchParams={searchParams} />
          </Suspense>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
