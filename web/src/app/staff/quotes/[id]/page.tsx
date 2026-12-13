import { Suspense } from "react";
import { QuoteDetail } from "@/app/staff/quotes/[id]/quote-detail";
import { StaffPage } from "@/app/staff/staff-page";

export default function QuotePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[]; link?: string | string[]; tab?: string | string[]; use?: string | string[] }>;
}) {
  return (
    <StaffPage title="Quote">
      <Suspense fallback={<p className="text-base">Loading the quote…</p>}>
        <QuoteDetail params={params} searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
