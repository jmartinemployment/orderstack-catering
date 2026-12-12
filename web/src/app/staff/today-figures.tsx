import Link from "next/link";
import { cookies } from "next/headers";
import { ActionRows } from "@/app/staff/action-rows";
import { SetupBanner } from "@/app/staff/setup-checklist";
import { CapacityMeter } from "@/app/staff/capacity-meter";
import { dollars, listLocations, getSetup } from "@/lib/catering-api";
import { getActionQueue, getCapacity, listJobs, listQuotes, type CateringJobSummary, type CateringQuoteSummary } from "@/lib/catering-jobs";
import { jobMoney } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";
import {
  addDays,
  dayKey,
  dayLabel,
  quoteDay,
  quoteDetail,
  quoteTone,
  railDay,
  jobStatus,
  statusTone,
  weekRange,
  when,
  who,
  words,
} from "@/app/staff/staff-format";
import { BookRow, SheetHeading } from "@/app/staff/staff-ticket";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { locationZones, todayIn } from "@/lib/local-time";

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83803]";

function byTime<T extends { deliverByAt: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => new Date(a.deliverByAt).getTime() - new Date(b.deliverByAt).getTime());
}

function guests(rows: { guestCount: number }[]): number {
  return rows.reduce((sum, row) => sum + row.guestCount, 0);
}

function Metric({
  href,
  value,
  label,
  note,
  alert,
}: {
  href: string;
  value: string;
  label: string;
  note: string;
  alert?: boolean;
}) {
  return (
    <Link href={href} className={`block p-4 no-underline ${focus}`}>
      <span className={`block font-[var(--font-sora)] text-3xl font-black leading-none ${alert ? "text-[#8C2703]" : "text-[#0B162A]"}`}>
        {value}
      </span>
      <span className="mt-2 block text-sm font-semibold text-[#0B162A]">{label}</span>
      <span className="mt-1 block text-sm">{note}</span>
    </Link>
  );
}

function jobAside(cents: number | undefined): { aside?: string; asideClass?: string } {
  if (cents === undefined) return {};
  return {
    aside: `$${dollars(cents)}`,
    asideClass: cents > 0 ? "font-semibold text-[#8C2703]" : undefined,
  };
}

function JobTicket({ job, zone, day, cents }: { job: CateringJobSummary; zone: string; day?: string; cents?: number }) {
  const money = jobAside(cents);
  return (
    <BookRow
      href={`/jobs/${job.id}`}
      when={when(job.deliverByAt, zone, day)}
      title={who(job)}
      detail={`${job.venue}, ${job.guestCount} guests, ${words(job.serviceStyle)}`}
      status={jobStatus(job.status, job.serviceStyle)}
      tone={statusTone[job.status] ?? "border-black/30"}
      aside={money.aside}
      asideClass={money.asideClass}
    />
  );
}

function QuoteTicket({ quote, zone }: { quote: CateringQuoteSummary; zone: string }) {
  return (
    <BookRow
      href={`/quotes/${quote.id}`}
      when={quoteDay(quote, zone)}
      title={who({ ...quote, venue: quote.venue ?? "" })}
      detail={quoteDetail(quote, zone)}
      status="Quote"
      tone={quoteTone}
    />
  );
}

export async function TodayFigures({ searchParams }: { searchParams?: Promise<{ notice?: string | string[] }> } = {}) {
  const raw = searchParams ? (await searchParams).notice : undefined;
  const notice = typeof raw === "string" ? raw : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;

  const [locations, jobs, quotes, queue, setup] = await Promise.all([
    listLocations(session.accessToken),
    listJobs(session.accessToken),
    listQuotes(session.accessToken),
    getActionQueue(session.accessToken),
    getSetup(session.accessToken),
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

  // Each job's day is its own location's local day; "today" is the first location's (one location per business until 2.1's switcher).
  const zones = locationZones(locations.value);
  if (zones.missing.length > 0 || !zones.first) return <TimeZoneNotice names={zones.missing} />;
  const zoneOf = (locationId: string) => zones.zoneOf(locationId) ?? zones.first!;
  const day = (row: { deliverByAt: string; locationId: string }) => dayKey(row.deliverByAt, zoneOf(row.locationId));
  const today = todayIn(zones.first);
  const week = weekRange(today);
  const horizon = addDays(today, 30);
  const open = jobs.value.filter((job) => job.status !== "cancelled");
  const dueToday = byTime(open.filter((job) => day(job) === today));
  const upcoming = byTime(open.filter((job) => day(job) > today));
  const thisWeek = open.filter((job) => day(job) >= week.start && day(job) <= week.end);
  const awaiting = open.filter((job) => job.status === "draft" && day(job) >= today && day(job) <= horizon);
  // A short quote request has no time until staff fill it in (1.5); it waits after the timed quotes.
  const waiting = [...byTime(quotes.value.filter((q): q is CateringQuoteSummary & { deliverByAt: string } => q.deliverByAt !== null)),
    ...quotes.value.filter((q) => q.deliverByAt === null)];
  const comingDays = new Map<string, CateringJobSummary[]>();
  for (const job of upcoming) {
    const list = comingDays.get(day(job));
    if (list) list.push(job);
    else comingDays.set(day(job), [job]);
  }

  // Sprint 2.8: the capacity strip, today and tomorrow at each location, in that location's own day.
  const strip = await Promise.all(locations.value.flatMap((location) => {
    const first = todayIn(zoneOf(location.id));
    return [first, addDays(first, 1)].map(async (date, i) => ({
      key: `${location.id}-${date}`,
      label: `${i === 0 ? "today" : "tomorrow"}${locations.value.length > 1 ? ` at ${location.name}` : ""}`,
      capacity: await getCapacity(session.accessToken, location.id, date),
    }));
  }));

  const balances = new Map<string, number>();
  let unpaid: number | null = 0;
  if (open.length > 0) {
    const monies = await Promise.all(open.map(async (job) => ({ id: job.id, money: await jobMoney(session.accessToken, job.id) })));
    if (monies.every((row) => row.money.ok)) {
      unpaid = monies.reduce((sum, row) => {
        const cents = row.money.ok ? row.money.value.balanceDueCents : 0;
        balances.set(row.id, cents);
        return sum + cents;
      }, 0);
    } else {
      unpaid = null;
    }
  }

  const heading = dayLabel(today);
  const nextQuote = waiting[0];
  // Sprint 3.7: Needs action always shows, even empty ("Nothing needs you right now.").
  const showDecisions = true;

  return (
    <div className="flex flex-col gap-10">
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      {setup.ok ? <SetupBanner steps={setup.value.steps} /> : null}
      <p className="text-base">{heading}</p>
      <div className="grid gap-2 sm:grid-cols-2" aria-label="Capacity">
        {strip.map((cell) =>
          cell.capacity.ok ? (
            <CapacityMeter key={cell.key} label={cell.label} day={cell.capacity.value} />
          ) : (
            <p key={cell.key} role="alert" className="text-sm">Capacity {cell.label} did not load ({cell.capacity.status}).</p>
          ),
        )}
      </div>
      <div className="grid grid-cols-2 divide-x divide-y divide-black/10 border border-black/10 lg:grid-cols-4 lg:divide-y-0">
        <Metric
          href="/calendar"
          value={String(thisWeek.length)}
          label="This week"
          note={thisWeek.length === 0 ? "No events this week" : `${guests(thisWeek)} guests`}
        />
        <Metric
          href="/jobs?status=draft"
          value={String(awaiting.length)}
          label="Awaiting confirmation"
          note={awaiting.length === 0 ? "None in the next 30 days" : `${guests(awaiting)} guests, next 30 days`}
        />
        <Metric
          href="/quotes"
          value={String(waiting.length)}
          label="Quotes waiting"
          note={nextQuote ? (nextQuote.deliverByAt ? `Next delivers ${railDay(day({ ...nextQuote, deliverByAt: nextQuote.deliverByAt }))}` : "A request to fill in") : "None waiting"}
        />
        <Metric
          href="/jobs"
          value={unpaid === null ? "Not loaded" : `$${dollars(unpaid)}`}
          label="Unpaid"
          note={unpaid === null ? "Balances did not load" : unpaid > 0 ? "Still owed on open jobs" : "Nothing is owed"}
          alert={unpaid !== null && unpaid > 0}
        />
      </div>
      <div className={showDecisions ? "grid gap-10 lg:grid-cols-12" : "flex flex-col gap-10"}>
        <section className={`flex flex-col gap-4 ${showDecisions ? "lg:col-span-8" : ""}`}>
          <SheetHeading>Today&apos;s service</SheetHeading>
          {dueToday.length === 0 ? <p>Nothing leaves today.</p> : null}
          {dueToday.length > 0 ? (
            <ul className="border-t border-black/10">
              {dueToday.map((job) => <JobTicket key={job.id} job={job} zone={zoneOf(job.locationId)} day={today} cents={balances.get(job.id)} />)}
            </ul>
          ) : null}
        </section>
        {showDecisions ? (
          <section className="flex flex-col gap-6 lg:col-span-4">
            <SheetHeading>Needs action</SheetHeading>
            {queue.ok ? <ActionRows rows={queue.value} zoneOf={zoneOf} /> : <p role="alert">GeekAPI refused the action queue ({queue.status}): {queue.detail}</p>}
            {waiting.length > 0 ? (
              <div className="flex flex-col gap-3">
                <h3 className="font-semibold text-[#0B162A]">Quotes</h3>
                <ul className="border-t border-black/10">
                  {waiting.map((quote) => <QuoteTicket key={quote.id} quote={quote} zone={zoneOf(quote.locationId)} />)}
                </ul>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>
      {upcoming.length > 0 ? (
        <section className="flex flex-col gap-6">
          <SheetHeading>Coming up</SheetHeading>
          {[...comingDays.entries()].map(([date, rows]) => (
            <div key={date} className="flex flex-col gap-3">
              <h3 className="font-semibold text-[#0B162A]">{dayLabel(date)}</h3>
              <ul className="border-t border-black/10">
                {rows.map((job) => <JobTicket key={job.id} job={job} zone={zoneOf(job.locationId)} day={date} cents={balances.get(job.id)} />)}
              </ul>
            </div>
          ))}
        </section>
      ) : (
        <p>{open.length === 0 && waiting.length === 0 ? "The book is clear. New order starts a job. New quote saves a draft." : "Nothing is booked after today."}</p>
      )}
    </div>
  );
}
