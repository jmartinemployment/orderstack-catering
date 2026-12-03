import Link from "next/link";
import { cookies } from "next/headers";
import { when, who } from "@/app/staff/staff-format";
import { listQuotes } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

export async function QuotesList({ searchParams }: { searchParams: Promise<{ notice?: string | string[] }> }) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const quotes = await listQuotes(session.accessToken);
  if (!quotes.ok) return <p role="alert">GeekAPI refused the quotes ({quotes.status}): {quotes.detail}</p>;
  return (
    <div className="flex flex-col gap-6">
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      {quotes.value.length === 0 ? <p>No draft quotes.</p> : null}
      {quotes.value.length > 0 ? (
        <ul className="border-t border-black/10">
          {quotes.value.map((quote) => (
            <li key={quote.id} className="border-b border-black/10">
              <Link href={`/quotes/${quote.id}`} className="flex items-baseline justify-between gap-6 py-3 no-underline">
                <span>
                  <span className="block font-semibold text-[#0B162A]">{who(quote)}</span>
                  <span className="mt-1 block text-sm">{quote.guestCount} guests, version {quote.versionNumber}</span>
                </span>
                <span className="shrink-0 text-sm">{when(quote.deliverByAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
