import Link from "next/link";
import { cookies } from "next/headers";
import { dayKey, dayLabel, jobStatus, statusTone, when, who, words } from "@/app/staff/staff-format";
import { dollars, listLocations } from "@/lib/catering-api";
import { locationZones, todayIn } from "@/lib/local-time";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { listJobs, PAPER_KINDS, type CateringJobSummary } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

const statuses = [
  { id: "", label: "In progress" },
  { id: "confirmed", label: "Confirmed" },
  { id: "in_production", label: "In production" },
  { id: "out_for_delivery", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
  { id: "completed", label: "Completed" },
  { id: "draft", label: "Draft" },
  { id: "cancelled", label: "Cancelled" },
];

const channels = [
  { id: "", label: "Every channel" },
  { id: "phone", label: "Phone" },
  { id: "storefront", label: "Storefront" },
  { id: "proposal", label: "Proposal" },
];

const sorts = [
  { id: "deliver", label: "Deliver-by" },
  { id: "created", label: "Newest" },
  { id: "total", label: "Largest total" },
] as const;

type Sort = (typeof sorts)[number]["id"];
type Params = { status?: string | string[]; channel?: string | string[]; notice?: string | string[]; q?: string | string[]; sort?: string | string[] };
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

function filterClass(current: boolean): string {
  return `border-b-2 pb-0.5 font-semibold no-underline ${current ? "border-[#C83803] text-[#0B162A]" : "border-transparent text-[#0B162A]"}`;
}

function sorted(jobs: CateringJobSummary[], sort: Sort): CateringJobSummary[] {
  const rows = [...jobs];
  if (sort === "created") return rows.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  if (sort === "total") return rows.sort((a, b) => (b.totalCents ?? 0) - (a.totalCents ?? 0));
  return rows.sort((a, b) => a.deliverByAt.localeCompare(b.deliverByAt));
}

/**
 * /jobs (Sprint 2.7): search (?q= matches the customer, contact, venue or job number) with the status and channel filters, a sort
 * chooser, and the columns checkbox, deliver-by, client, service, guests, status, revision, total, balance (red when past due) and
 * channel. On a phone each row is a card.
 */
export async function JobsList({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const notice = one(params.notice) ?? null;
  const status = one(params.status);
  const channel = one(params.channel);
  const q = (one(params.q) ?? "").trim().slice(0, 100);
  const sort: Sort = sorts.find((s) => s.id === one(params.sort))?.id ?? "deliver";
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const [locations, jobs] = await Promise.all([listLocations(session.accessToken), listJobs(session.accessToken, status, channel, q || undefined)]);
  if (!locations.ok) return <p role="alert">GeekAPI refused the location list ({locations.status}): {locations.detail}</p>;
  if (!jobs.ok) return <p role="alert">GeekAPI refused the jobs ({jobs.status}): {jobs.detail}</p>;
  const zones = locationZones(locations.value);
  if (zones.missing.length > 0 || !zones.first) return <TimeZoneNotice names={zones.missing} />;
  const zoneOf = (locationId: string) => zones.zoneOf(locationId) ?? zones.first!;
  const today = todayIn(zones.first);
  const href = (change: Partial<Record<"status" | "channel" | "q" | "sort", string | undefined>>) => {
    const next = { status, channel, q: q || undefined, sort: sort === "deliver" ? undefined : sort, ...change };
    const query = new URLSearchParams(Object.entries(next).filter((e): e is [string, string] => !!e[1]));
    return query.size ? `/jobs?${query.toString()}` : "/jobs";
  };
  const rows = sorted(jobs.value, sort);
  const kind = channel ? `${words(channel)} jobs` : "jobs";
  const where = status ? `with status ${words(status)}` : "in progress";
  const money = (cents: number | undefined) => (cents === undefined ? "—" : `$${dollars(cents)}`);
  const deliver = (job: CateringJobSummary) => `${dayLabel(dayKey(job.deliverByAt, zoneOf(job.locationId)))}, ${when(job.deliverByAt, zoneOf(job.locationId))}`;
  const balance = (job: CateringJobSummary) => (
    <span className={job.pastDue ? "font-semibold text-[#8a2702]" : ""}>
      {money(job.balanceCents)}
      {job.pastDue ? " past due" : ""}
    </span>
  );

  return (
    <div className="flex flex-col gap-6">
      <p><Link href={`/jobs/day/${today}`} className="font-semibold text-[#0B162A] no-underline">Today’s dispatch</Link></p>
      <form method="get" role="search" className="flex flex-wrap items-end gap-3">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        {channel ? <input type="hidden" name="channel" value={channel} /> : null}
        <label className="grid gap-1 text-sm">
          Search jobs
          <input name="q" defaultValue={q} maxLength={100} placeholder="Customer, contact, venue or job number" className="h-10 w-72 rounded border border-black/15 px-2" />
        </label>
        <label className="grid gap-1 text-sm">
          Sort by
          <select name="sort" defaultValue={sort} className="h-10 rounded border border-black/15 px-2">
            {sorts.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Show</button>
        {q ? <Link href={href({ q: undefined })} className="text-sm font-semibold text-[#0B162A]">Clear search</Link> : null}
      </form>
      <nav className="flex flex-col gap-3 text-sm" aria-label="Job filters">
        <p className="flex flex-wrap gap-x-4 gap-y-2">
          {statuses.map((item) => (
            <Link key={item.id || "in-progress"} href={href({ status: item.id || undefined })} className={filterClass(item.id === (status ?? ""))}>
              {item.label}
            </Link>
          ))}
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-2">
          {channels.map((item) => (
            <Link key={item.id || "every-channel"} href={href({ channel: item.id || undefined })} className={filterClass(item.id === (channel ?? ""))}>
              {item.label}
            </Link>
          ))}
        </p>
      </nav>
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      {rows.length === 0 ? (
        <p>
          {q ? `No ${kind} ${where} match “${q}”.` : `No ${kind} ${where}.`} <Link href="/jobs/new" className="font-semibold">New phone order</Link>
        </p>
      ) : null}
      {rows.length > 0 ? (
        // Sprint 8.7: tick jobs, choose a paper, and print them as one PDF.
        <form action="/api/catering/papers" target="_blank" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end gap-3 text-sm">
            <label className="grid gap-1">Paper
              <select name="kind" defaultValue="beo_kitchen" className="h-10 rounded border border-black/15 px-2">
                {PAPER_KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Print selected</button>
          </div>
          <table className="hidden w-full text-left text-sm sm:table">
            <thead className="text-xs uppercase tracking-wide text-black/60">
              <tr>
                <th className="py-2 pr-2"><span className="sr-only">Select</span></th>
                <th className="py-2 pr-3">Deliver by</th>
                <th className="py-2 pr-3">Client</th>
                <th className="py-2 pr-3">Service</th>
                <th className="py-2 pr-3 text-right">Guests</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3 text-right">Rev.</th>
                <th className="py-2 pr-3 text-right">Total</th>
                <th className="py-2 pr-3 text-right">Balance</th>
                <th className="py-2">Channel</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((job) => (
                <tr key={job.id} className={`border-t border-black/10 border-l-4 ${statusTone[job.status] ?? "border-l-black/30"}`}>
                  <td className="py-2 pl-2 pr-2"><input type="checkbox" name="jobs" value={job.id} aria-label={`Select ${who(job)}`} /></td>
                  <td className="py-2 pr-3 whitespace-nowrap">{deliver(job)}</td>
                  <td className="py-2 pr-3"><Link href={`/jobs/${job.id}`} className="font-semibold text-[#0B162A]">{who(job)}</Link></td>
                  <td className="py-2 pr-3">{words(job.serviceStyle)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{job.guestCount}</td>
                  <td className="py-2 pr-3">{jobStatus(job.status, job.serviceStyle)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{job.revision}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{money(job.totalCents)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{balance(job)}</td>
                  <td className="py-2">{words(job.channel)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="grid gap-3 sm:hidden">
            {rows.map((job) => (
              <li key={job.id} className={`rounded border border-black/10 border-l-4 p-3 text-sm ${statusTone[job.status] ?? "border-l-black/30"}`}>
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/jobs/${job.id}`} className="font-semibold text-[#0B162A]">{who(job)}</Link>
                  <input type="checkbox" name="jobs" value={job.id} aria-label={`Select ${who(job)}`} />
                </div>
                <p>{deliver(job)} · {words(job.serviceStyle)} · {job.guestCount} guests</p>
                <p>{jobStatus(job.status, job.serviceStyle)} · revision {job.revision} · {words(job.channel)}</p>
                <p>Total {money(job.totalCents)} · Balance {balance(job)}</p>
              </li>
            ))}
          </ul>
        </form>
      ) : null}
    </div>
  );
}
