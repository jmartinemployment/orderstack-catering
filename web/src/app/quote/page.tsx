import { Suspense } from "react";
import { GuestShell } from "@/app/guest-shell";
import { QuoteForm } from "@/app/quote/quote-form";

/** /quote (blueprint 1.5): a short request, framed by the signed-in person's caterer's own brand. */
export default function QuotePage({
  searchParams,
}: {
  searchParams: Promise<{ location?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<GuestShell brand={null} nav={false}><p>Loading…</p></GuestShell>}>
      <QuoteForm searchParams={searchParams} />
    </Suspense>
  );
}
