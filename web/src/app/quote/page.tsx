import { Suspense } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { QuoteForm } from "@/app/quote/quote-form";

/** /quote (blueprint 1.5): a short request, framed by the signed-in person's caterer's own brand. */
export default function QuotePage({
  searchParams,
}: {
  searchParams: Promise<{ location?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<PortalShell brand={null} nav={false}><p>Loading…</p></PortalShell>}>
      <QuoteForm searchParams={searchParams} />
    </Suspense>
  );
}
