import Link from "next/link";
import { cookies } from "next/headers";
import { ActionRows } from "@/app/staff/action-rows";
import { SetupBanner } from "@/app/staff/setup-checklist";
import { CapacityMeter } from "@/app/staff/capacity-meter";
import { dollars, listLocations, getSetup } from "@/lib/catering-api";
import {
  getActionQueue,
  getCapacity,
  listJobs,
  listQuotes,
  myTasks,
  seeMe,
  type CateringJobSummary,
  type CateringQuoteSummary,
  type CateringTask,
} from "@/lib/catering-jobs";
import { taskDoneFromToday } from "@/app/staff/today-actions";
import { jobMoney } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";
import { activeBusiness } from "@/lib/active-business";
import { isSuperUser } from "@/lib/memberships";
import { friendlyError } from "@/lib/user-errors";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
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
    <Link href={href} className={`block p-4 no-underline transition-colors hover:bg-[var(--surface-hover)]/40 ${focus}`}>
      <span className={`block font-[var(--font-sora)] text-3xl font-extrabold leading-none ${alert ? "text-[#ff9473]" : "text-[var(--ink)]"}`}>
        {value}
      </span>
      <span className="mt-2 block text-sm font-semibold text-[var(--ink)]">{label}</span>
      <span className="mt-1 block text-sm text-[var(--ink-soft)]">{note}</span>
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

/** Sprint 7.7: the open quotes in one line each: how many, the longest any has sat in its stage, and what they are worth. */
function OpenQuotes({ quotes, today, zoneOf }: { quotes: CateringQuoteSummary[]; today: string; zoneOf: (locationId: string) => string }) {
  const aged = quotes
    .filter((q) => q.stageSince)
    .map((q) => ({ quote: q, days: Math.max(0, daysBetween(dayKey(q.stageSince!, zoneOf(q.locationId)), today)) }))
    .sort((a, b) => b.days - a.days);
  const oldest = aged[0];
  const valued = quotes.filter((q) => typeof q.valueCents === "number");
  const total = valued.reduce((sum, q) => sum + (q.valueCents ?? 0), 0);
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold text-[#0B162A]">Open quotes</h3>
      {quotes.length === 0 ? <p className="text-sm">None open.</p> : (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="font-semibold">Open</dt><dd><Link href="/quotes" className="text-[#0B162A]">{quotes.length}</Link></dd>
          <dt className="font-semibold">Oldest</dt>
          <dd>{oldest ? <Link href={`/quotes/${oldest.quote.id}`} className="text-[#0B162A]">{oldest.days === 1 ? "1 day" : `${oldest.days} days`} in {words(oldest.quote.stage ?? "new")}</Link> : "—"}</dd>
          <dt className="font-semibold">Value</dt>
          <dd>${dollars(total)}{valued.length < quotes.length ? `, ${quotes.length - valued.length} not priced yet` : ""}</dd>
        </dl>
      )}
    </div>
  );
}

/** Whole days from one YYYY-MM-DD to another. */
function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}

/** Sprint 7.5: My tasks, the signed-in person's own, due today and overdue, each with its box. */
function MyTasks({ tasks, today }: { tasks: CateringTask[]; today: string }) {
  const href = (task: CateringTask) =>
    task.subjectKind === "quote" ? `/quotes/${task.subjectId}` : task.subjectKind === "job" ? `/jobs/${task.subjectId}` : `/accounts/${task.subjectId}`;
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold text-[#0B162A]">My tasks</h3>
      {tasks.length === 0 ? <p className="text-sm">Nothing due.</p> : (
        <ul className="grid gap-2">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-start gap-2 text-sm">
              <form action={taskDoneFromToday}>
                <input type="hidden" name="taskId" value={task.id} />
                <button type="submit" aria-label={`Mark "${task.title}" done`}
                  className={`mt-0.5 h-5 w-5 rounded border-2 border-[#0B162A] bg-white ${focus}`} />
              </form>
              <span>
                <span className={task.dueOn < today ? "font-semibold text-[#8C2703]" : "font-semibold"}>{task.title}</span>
                {" · "}<Link href={href(task)} className="text-[#0B162A]">{task.subjectName ?? words(task.subjectKind)}</Link>
                {task.dueOn < today ? ` · overdue since ${dayLabel(task.dueOn)}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export async function TodayFigures({ searchParams }: { searchParams?: Promise<{ notice?: string | string[] }> } = {}) {
  const raw = searchParams ? (await searchParams).notice : undefined;
  const notice = typeof raw === "string" ? raw : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const active = await activeBusiness(session.accessToken);
  if (!active) {
    const superUser = isSuperUser(session.accessToken, session.user.roles);
    return (
      <Card className="p-6 flex flex-col gap-3">
        <h2 className="font-[var(--font-sora)] text-xl font-bold">No catering portal selected</h2>
        <p className="text-sm text-[var(--ink-soft)]">
          {superUser
            ? "Provision your first catering portal or select an existing portal from Host Portal Management."
            : "Your account is not assigned to a catering portal yet. Ask your caterer administrator for access."}
        </p>
        {superUser ? (
          <Link href="/admin/portals" className="btn btn-primary w-fit no-underline">
            Open Host Portal Management
          </Link>
        ) : null}
      </Card>
    );
  }

  const [locations, jobs, quotes, queue, setup] = await Promise.all([
    listLocations(session.accessToken),
    listJobs(session.accessToken),
    listQuotes(session.accessToken),
    getActionQueue(session.accessToken),
    getSetup(session.accessToken),
  ]);
  if (!locations.ok) {
    return <Alert tone="error">{friendlyError(locations.status, "load locations", locations.detail)}</Alert>;
  }
  if (!jobs.ok) {
    return <Alert tone="error">{friendlyError(jobs.status, "load jobs", jobs.detail)}</Alert>;
  }
  if (!quotes.ok) {
    return <Alert tone="error">{friendlyError(quotes.status, "load quotes", quotes.detail)}</Alert>;
  }

  // Each job's day is its own location's local day; "today" is the first location's (one location per business until 2.1's switcher).
  const zones = locationZones(locations.value);
  if (zones.missing.length > 0 || !zones.first) return <TimeZoneNotice names={zones.missing} />;
  const zoneOf = (locationId: string) => zones.zoneOf(locationId) ?? zones.first!;
  const day = (row: { deliverByAt: string; locationId: string }) => dayKey(row.deliverByAt, zoneOf(row.locationId));
  const today = todayIn(zones.first);
  // Sprint 7.5: Today records who is signed in, so others can give them tasks by name, and lists their own tasks.
  const [, tasks] = await Promise.all([seeMe(session.accessToken, session.user.name ?? null, session.user.email ?? null), myTasks(session.accessToken, today)]);
  const week = weekRange(today);
  const horizon = addDays(today, 30);
  const open = jobs.value.filter((job) => job.status !== "cancelled");
  const dueToday = byTime(open.filter((job) => day(job) === today));
  const upcoming = byTime(open.filter((job) => day(job) > today));
  const thisWeek = open.filter((job) => day(job) >= week.start && day(job) <= week.end);
  const awaiting = open.filter((job) => job.status === "draft" && day(job) >= today && day(job) <= horizon);
  // A short quote request has no time until staff fill it in (1.5); it waits after the timed quotes.
  // Sprint 7: a lost quote is not waiting.
  const openQuotes = quotes.value.filter((q) => q.stage !== "lost");
  const waiting = [...byTime(openQuotes.filter((q): q is CateringQuoteSummary & { deliverByAt: string } => q.deliverByAt !== null)),
    ...openQuotes.filter((q) => q.deliverByAt === null)];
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
  const missingBalance: CateringJobSummary[] = [];
  for (const job of open) {
    if (typeof job.balanceCents === "number") {
      balances.set(job.id, job.balanceCents);
      unpaid += job.balanceCents;
    } else {
      missingBalance.push(job);
    }
  }
  if (missingBalance.length > 0) {
    const monies = await Promise.all(missingBalance.map(async (job) => ({ id: job.id, money: await jobMoney(session.accessToken, job.id) })));
    if (monies.every((row) => row.money.ok)) {
      for (const row of monies) {
        const cents = row.money.ok ? row.money.value.balanceDueCents : 0;
        balances.set(row.id, cents);
        unpaid += cents;
      }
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
      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 divide-x divide-y divide-[var(--line)] lg:grid-cols-4 lg:divide-y-0">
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
      </Card>
      <div className={showDecisions ? "grid gap-10 lg:grid-cols-12" : "flex flex-col gap-10"}>
        <section className={`flex flex-col gap-4 ${showDecisions ? "lg:col-span-8" : ""}`}>
          <SheetHeading>Today&apos;s service</SheetHeading>
          {dueToday.length === 0 ? <p className="text-sm text-[var(--ink-soft)]">Nothing leaves today.</p> : null}
          {dueToday.length > 0 ? (
            <ul className="border-t border-[var(--line)]">
              {dueToday.map((job) => <JobTicket key={job.id} job={job} zone={zoneOf(job.locationId)} day={today} cents={balances.get(job.id)} />)}
            </ul>
          ) : null}
        </section>
        {showDecisions ? (
          <section className="flex flex-col gap-6 lg:col-span-4">
            <SheetHeading>Needs action</SheetHeading>
            {queue.ok ? <ActionRows rows={queue.value} zoneOf={zoneOf} /> : <Alert tone="error">{friendlyError(queue.status, "load the action queue", queue.detail)}</Alert>}
            {tasks.ok ? <MyTasks tasks={tasks.value} today={today} /> : <Alert tone="error">{friendlyError(tasks.status, "load your tasks", tasks.detail)}</Alert>}
            <OpenQuotes quotes={openQuotes} today={today} zoneOf={zoneOf} />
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
