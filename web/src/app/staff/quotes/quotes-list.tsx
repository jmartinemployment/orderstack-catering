import { cookies } from "next/headers";
import { dayKey, quoteTone, railDay, when, who } from "@/app/staff/staff-format";
import { BookRow } from "@/app/staff/staff-ticket";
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
            <BookRow
              key={quote.id}
              href={`/quotes/${quote.id}`}
              when={railDay(dayKey(quote.deliverByAt))}
              title={who(quote)}
              detail={`${when(quote.deliverByAt)}, ${quote.venue}, ${quote.guestCount} guests, version ${quote.versionNumber}`}
              status="Quote"
              tone={quoteTone}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
