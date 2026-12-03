import { EventFields } from "@/app/staff/event-form";
import { requestGuestQuote } from "@/app/quote/actions";
import { publicMenu } from "@/lib/catering-public";

export async function QuoteForm({ searchParams }: { searchParams: Promise<{ notice?: string | string[] }> }) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const menu = await publicMenu();
  if (!menu.ok) return <p role="alert">GeekAPI refused the menu ({menu.status}): {menu.detail}</p>;
  return (
    <form action={requestGuestQuote} className="grid gap-3">
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      <EventFields items={menu.value} includeContactSource />
      <button type="submit" className="h-10 w-fit rounded-full bg-foreground px-4 text-sm text-background">Request quote</button>
    </form>
  );
}
