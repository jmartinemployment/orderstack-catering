import Link from "next/link";
import { Suspense } from "react";
import { QuotesList } from "@/app/staff/quotes/quotes-list";
import { StaffPage } from "@/app/staff/staff-page";

export default function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[]; q?: string | string[]; stage?: string | string[]; view?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Quotes"
      lede="Every open quote, its stage, how long it has been there, and when to follow up. Confirming one creates the job."
      action={<Link className="btn btn-primary no-underline" href="/quotes/new">New quote</Link>}
    >
      <Suspense fallback={<p className="text-base">Loading quotes…</p>}>
        <QuotesList searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
