import { Suspense } from "react";
import { Proposal } from "@/app/p/[token]/proposal";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";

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
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Proposal</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading the proposal…</p>}>
        <Proposal params={params} searchParams={searchParams} />
      </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
