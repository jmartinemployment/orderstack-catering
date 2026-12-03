import { Suspense } from "react";
import { NewQuoteForm } from "@/app/staff/quotes/new/new-quote-form";
import { StaffPage } from "@/app/staff/staff-page";

export default function NewQuotePage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="New quote"
      lede="This saves a draft. It does not create a job."
    >
      <Suspense fallback={<p className="text-base">Loading the menu…</p>}>
        <NewQuoteForm searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
