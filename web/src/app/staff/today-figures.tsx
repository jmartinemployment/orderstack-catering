import Link from "next/link";
import { cookies } from "next/headers";
import { dollars, listLocations } from "@/lib/catering-api";
import { listJobs, listQuotes, type CateringJobSummary, type CateringQuoteSummary } from "@/lib/catering-jobs";
import { jobMoney } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";

const statusLabel: Record<string, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  in_production: "In production",
  out_for_delivery: "Out for delivery",
  cancelled: "Cancelled",
};

function words(value: string): string {
  return value.replaceAll("_", " ");
}

function when(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function who(row: { contactName: string | null; accountName: string | null; venue: string }): string {
  return row.contactName || row.accountName || row.venue || "Untitled";
}

function byTime<T extends { deliverByAt: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => new Date(a.deliverByAt).getTime() - new Date(b.deliverByAt).getTime());
}

function Signal({ href, label, value }: { href: string; label: string; value: string }) {
  return (
    <Link href={href} className="no-underline">
      <span className="block font-[var(--font-sora)] text-3xl font-black leading-none text-[#0B162A]">{value}</span>
      <span className="mt-1 block text-sm">{label}</span>
    </Link>
  );
}

function Rows({
  title,
  empty,
  rows,
}: {
  title: string;
  empty: string;
  rows: { href: string; name: string; detail: string; when: string }[];
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-[var(--font-sora)] text-2xl font-black leading-[0.95] text-[#0B162A]">{title}</h2>
      {rows.length === 0 ? <p>{empty}</p> : null}
      {rows.length > 0 ? (
        <ul className="border-t border-black/10">
          {rows.map((row) => (
            <li key={row.href} className="border-b border-black/10">
              <Link href={row.href} className="flex items-baseline justify-between gap-6 py-3 no-underline">
                <span>
                  <span className="block font-semibold text-[#0B162A]">{row.name}</span>
                  <span className="mt-1 block text-sm">{row.detail}</span>
                </span>
                <span className="shrink-0 text-sm">{row.when}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function jobRow(job: CateringJobSummary) {
  return {
    href: `/jobs/${job.id}`,
    name: who(job),
    detail: `${job.guestCount} guests, ${words(job.serviceStyle)}, ${statusLabel[job.status] ?? words(job.status)}`,
    when: when(job.deliverByAt),
  };
}

function quoteRow(quote: CateringQuoteSummary) {
  return {
    href: `/quotes/${quote.id}`,
    name: who(quote),
    detail: `${quote.guestCount} guests, version ${quote.versionNumber}`,
    when: when(quote.deliverByAt),
  };
}

export async function TodayFigures() {
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;

  const [locations, jobs, quotes] = await Promise.all([
    listLocations(session.accessToken),
    listJobs(session.accessToken),
    listQuotes(session.accessToken),
  ]);
  if (!locations.ok) {
    return <p role="alert">GeekAPI refused the location list ({locations.status}): {locations.detail}</p>;
  }
  if (!jobs.ok) {
    return <p role="alert">GeekAPI refused the jobs ({jobs.status}): {jobs.detail}</p>;
  }
  if (!quotes.ok) {
    return <p role="alert">GeekAPI refused the quotes ({quotes.status}): {quotes.detail}</p>;
  }

  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  const open = jobs.value.filter((job) => job.status !== "cancelled");
  const dueToday = byTime(open.filter((job) => job.deliverByAt.slice(0, 10) === today));
  const upcoming = byTime(open.filter((job) => job.deliverByAt.slice(0, 10) > today));
  const unconfirmed = open.filter((job) => job.status === "draft");
  const overdue = byTime(open.filter((job) => new Date(job.deliverByAt).getTime() < now && job.deliverByAt.slice(0, 10) !== today));
  const waiting = byTime(quotes.value);

  const warnings = locations.value.flatMap((location) => {
    if (location.dailyGuestCap == null) return [];
    const guests = dueToday.filter((job) => job.locationId === location.id).reduce((sum, job) => sum + job.guestCount, 0);
    if (guests <= location.dailyGuestCap) return [];
    return [`${location.name} is over its daily guest cap: ${guests} guests due, cap ${location.dailyGuestCap}.`];
  });

  let unpaid: number | null = 0;
  if (open.length > 0) {
    const monies = await Promise.all(open.map((job) => jobMoney(session.accessToken, job.id)));
    unpaid = monies.every((money) => money.ok)
      ? monies.reduce((sum, money) => sum + (money.ok ? money.value.balanceDueCents : 0), 0)
      : null;
  }

  const heading = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <div className="flex flex-col gap-10">
      <p className="text-base">{heading}, UTC</p>
      {warnings.length > 0 ? (
        <ul role="alert" className="flex flex-col gap-2 text-[#8C2703]">
          {warnings.map((warning) => <li key={warning}>{warning}</li>)}
        </ul>
      ) : null}
      <div className="grid grid-cols-2 gap-6 border-b border-black/10 pb-6 sm:grid-cols-3 lg:grid-cols-5">
        <Signal href={`/jobs/day/${today}`} label="Due today" value={String(dueToday.length)} />
        <Signal href="/jobs?status=draft" label="Unconfirmed" value={String(unconfirmed.length)} />
        <Signal href="/quotes" label="Quotes waiting" value={String(waiting.length)} />
        <Signal href="#overdue" label="Overdue" value={String(overdue.length)} />
        {unpaid !== null ? <Signal href="/jobs" label="Unpaid" value={`$${dollars(unpaid)}`} /> : null}
      </div>
      <Rows title="Due today" empty="Nothing is due today." rows={dueToday.map(jobRow)} />
      <Rows title="Upcoming" empty="No later jobs are on the book." rows={upcoming.map(jobRow)} />
      <Rows title="Quotes waiting" empty="No quotes are waiting." rows={waiting.map(quoteRow)} />
      <div id="overdue">
        <Rows title="Overdue" empty="Nothing is past its deliver-by time." rows={overdue.map(jobRow)} />
      </div>
    </div>
  );
}
