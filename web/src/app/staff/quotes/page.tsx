import Link from "next/link";
import { Suspense } from "react";
import { QuotesList } from "@/app/staff/quotes/quotes-list";
import { StaffPage } from "@/app/staff/staff-page";

export default function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[]; q?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Quotes"
      lede="These are draft proposals. Confirming one creates the job."
      action={<Link className="btn btn-primary no-underline" href="/quotes/new">New quote</Link>}
    >
      <Suspense fallback={<p className="text-base">Loading quotes…</p>}>
        <QuotesList searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
