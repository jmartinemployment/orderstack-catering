import Link from "next/link";
import { cookies } from "next/headers";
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
    <div className="flex flex-col gap-4">
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      {quotes.value.length === 0 ? <p>No draft quotes.</p> : null}
      <ul className="flex flex-col gap-3">
        {quotes.value.map((quote) => (
          <li key={quote.id}>
            <Link href={`/quotes/${quote.id}`} className="block rounded border border-black/10 px-3 py-2 dark:border-white/15">
              <span className="font-medium">{quote.contactName || quote.accountName || quote.venue}</span>
              <span className="mt-1 block text-sm text-zinc-500">
                {quote.guestCount} guests · version {quote.versionNumber}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
