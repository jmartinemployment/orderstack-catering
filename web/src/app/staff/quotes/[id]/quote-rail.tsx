import Link from "next/link";
import { CapacityMeter, capacityLoad } from "@/app/staff/capacity-meter";
import { setFollowUp } from "@/app/staff/quotes/actions";
import { dayKey, dayLabel, when, who, words } from "@/app/staff/staff-format";
import type { CateringResult, CateringLocation } from "@/lib/catering-api";
import type { CateringCapacity, CateringJobSummary, CateringQuote } from "@/lib/catering-jobs";

const heading = "text-xs font-bold uppercase tracking-wide text-black/60";
const field = "h-10 rounded border border-black/15 px-2";

/**
 * The quote's right rail (Sprint 7.4): availability on the event day (the capacity meter, that day's jobs, and whether the day is
 * blocked) so a full day shows before anything is sent; "Booked before" or "New client"; the account; and the follow-up day. The
 * tasks card is passed in. Below the tabs on a phone.
 */
export function QuoteRail({
  quote,
  zone,
  day,
  location,
  capacity,
  dayJobs,
  today,
  back,
  tasks,
}: {
  quote: CateringQuote;
  zone: string;
  day: string | null;
  location: CateringLocation | null;
  capacity: CateringResult<CateringCapacity> | null;
  dayJobs: CateringJobSummary[];
  today: string;
  back: string;
  tasks: React.ReactNode;
}) {
  const pipeline = quote.pipeline;
  const blocked = day ? location?.ordering?.blockedDays?.find((b) => b.date === day) : undefined;
  const load = capacity?.ok ? capacityLoad(capacity.value) : null;
  const openFollowUp = pipeline && ["new", "contacted", "sent", "viewed"].includes(pipeline.stage);
  return (
    <aside className="grid content-start gap-5 text-sm">
      <section className="grid gap-2" aria-label="Availability">
        <p className={heading}>Availability</p>
        {!day ? <p>No event date yet.</p> : (
          <>
            <p className="font-semibold">{dayLabel(day)}</p>
            {blocked ? <p className="font-semibold text-[#8a2702]">A blocked day: {blocked.reason}</p> : null}
            {capacity?.ok ? (
              <>
                <CapacityMeter label="that day" day={capacity.value} />
                {load !== null && load >= 1 ? (
                  <p className="font-semibold text-[#8a2702]">The day&apos;s cap is reached before this quote is added.</p>
                ) : null}
              </>
            ) : capacity ? <p role="alert">Capacity did not load ({capacity.status}).</p> : null}
            {dayJobs.length === 0 ? <p>No other jobs that day.</p> : (
              <ul className="grid gap-1">
                {dayJobs.map((job) => (
                  <li key={job.id}>
                    <Link href={`/jobs/${job.id}`} className="text-[#0B162A]">{when(job.deliverByAt, zone, day)} · {who(job)}</Link>
                    <span className="text-black/70"> · {job.guestCount} guests · {words(job.status)}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <section className="grid gap-1" aria-label="Client">
        <p className={heading}>Client</p>
        {quote.customerId ? (
          <Link href={`/accounts/${quote.customerId}`} className="font-semibold text-[#0B162A]">{quote.accountName || quote.contactName || "Customer"}</Link>
        ) : (
          <p className="font-semibold">{quote.requester?.company ?? quote.requester?.name ?? quote.contactName ?? "Not named yet"}</p>
        )}
        {quote.contactName && quote.contactName !== quote.accountName ? <p>{quote.contactName}</p> : null}
        {quote.requester?.email ? <a href={`mailto:${quote.requester.email}`}>{quote.requester.email}</a> : null}
        {quote.requester?.phone ? <a href={`tel:${quote.requester.phone.replace(/[^\d+]/g, "")}`} className="font-semibold text-[#0B162A]">{quote.requester.phone}</a> : null}
        <p>
          {pipeline && pipeline.bookedBefore > 0
            ? `Booked before: ${pipeline.bookedBefore} ${pipeline.bookedBefore === 1 ? "job" : "jobs"}${pipeline.lastBookedAt ? `, last ${dayLabel(dayKey(pipeline.lastBookedAt, zone))}` : ""}`
            : "New client"}
        </p>
      </section>

      {tasks}

      <section className="grid gap-2" aria-label="Follow-up">
        <p className={heading}>Follow up</p>
        {!openFollowUp ? <p>{pipeline?.stage === "lost" ? "Lost quotes have no follow-up." : "Accepted and confirmed quotes have no follow-up."}</p> : (
          <form action={setFollowUp} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={quote.id} />
            <input type="hidden" name="back" value={back} />
            <label className="grid gap-1">
              {pipeline?.followUpOn
                ? pipeline.followUpOn < today ? `Overdue since ${dayLabel(pipeline.followUpOn)}` : pipeline.followUpOn === today ? "Due today" : `On ${dayLabel(pipeline.followUpOn)}`
                : "Not set"}
              <input type="date" name="followUpOn" defaultValue={pipeline?.followUpOn ?? ""} min={today} className={field} />
            </label>
            <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Save</button>
          </form>
        )}
      </section>
    </aside>
  );
}
