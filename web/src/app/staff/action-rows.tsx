import Link from "next/link";
import { acceptFromToday, confirmFromToday, declineFromToday, followUpFromToday } from "@/app/staff/today-actions";
import { dayKey, dayLabel, when } from "@/app/staff/staff-format";
import { dollars } from "@/lib/catering-api";
import type { ActionRow } from "@/lib/catering-jobs";

/** A row's one sentence (Sprint 3.7). */
function sentence(row: ActionRow): string {
  const who = row.clientName ?? "A job";
  if (row.kind === "accept_order") return `Storefront order · ${who} · ${row.guestCount} guests · over the auto-accept limit`;
  if (row.kind === "proposal_accepted") return `Proposal accepted · ${who} · ${row.guestCount} guests${row.note ? ` · ${row.note.toLowerCase()}` : ""}`;
  if (row.kind === "change_requested") return `Change requested · ${who} · “${row.note ?? ""}”`;
  if (row.kind === "follow_up") return `${row.note ?? "Follow-up due"} · ${row.clientName ?? "A quote"}`;
  if (row.kind === "reprint") return `Changed after print · ${who} · ${row.note ?? "the kitchen sheet is out of date"}`;
  if (row.kind === "no_driver") return `No driver · ${who}`;
  if (row.kind === "no_labels") return `${row.note ?? "No labels"} · ${who}`;
  if (row.kind === "confirm") return `${who}, ${row.guestCount} guests, is a draft waiting to be confirmed.`;
  if (row.kind === "overdue") return `${who} is past its deliver-by and not delivered.`;
  if (row.kind === "installment_past_due") return `${row.installment ?? "Balance"} past due · ${who} · $${dollars(row.balanceCents)}`;
  if (row.kind === "dispute") {
    const reason = row.note ? row.note.replaceAll("_", " ").toLowerCase() : "no reason given";
    return `Dispute opened · ${who} · $${dollars(row.balanceCents)} · ${reason}`;
  }
  if (row.kind === "installment_due") return `${row.installment ?? "Balance"} due today · ${who} · $${dollars(row.balanceCents)}`;
  return `${who} was delivered and owes $${dollars(row.balanceCents)}.`;
}

/**
 * Needs action (Sprint 3.7): one action row per thing to do, by due time: one sentence, the record, the due time, and one button.
 * An empty queue says so.
 */
export function ActionRows({ rows, zoneOf }: { rows: ActionRow[]; zoneOf: (locationId: string) => string }) {
  if (rows.length === 0) return <p>Nothing needs you right now.</p>;
  return (
    <ul className="border-t border-black/10">
      {rows.map((row) => {
        const zone = zoneOf(row.locationId);
        const late = row.kind === "overdue" || row.kind === "installment_past_due" || row.kind === "dispute";
        const money = row.kind === "collect" || row.kind === "installment_due" || row.kind === "installment_past_due" || row.kind === "dispute";
        return (
          <li key={`${row.kind}-${row.jobId}`} className="grid gap-2 border-b border-black/10 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <p className={late ? "font-semibold text-[#8C2703]" : "font-semibold text-[#0B162A]"}>{sentence(row)}</p>
              <p className="text-sm">
                {row.kind === "change_requested" || row.kind === "follow_up" ? (
                  <Link href={`/quotes/${row.jobId}`} className="text-[#0B162A]">Quote {row.jobId.slice(0, 8)}</Link>
                ) : (
                  <Link href={`/jobs/${row.jobId}`} className="text-[#0B162A]">Job {row.jobId.slice(0, 8)}</Link>
                )}
                {" · "}{row.kind === "collect" ? "Delivered" : row.kind === "installment_past_due" ? "Since" : row.kind === "dispute" ? "Answer by"
                  : row.kind === "change_requested" ? "Asked" : row.kind === "proposal_accepted" ? "Event" : "Due"} {dayLabel(dayKey(row.dueAt, zone))}
                {row.kind === "follow_up" ? null : `, ${when(row.dueAt, zone)}`}
              </p>
            </div>
            {row.kind === "accept_order" ? (
              <div className="flex flex-wrap items-start gap-2">
                <form action={acceptFromToday}>
                  <input type="hidden" name="jobId" value={row.jobId} />
                  <input type="hidden" name="version" value={row.version} />
                  <input type="hidden" name="client" value={row.clientName ?? "The guest"} />
                  <button type="submit" className="btn btn-primary">Accept</button>
                </form>
                <details>
                  <summary className="btn cursor-pointer list-none border border-black/15 bg-white text-[#0B162A]">Decline</summary>
                  <form action={declineFromToday} className="mt-2 grid gap-2">
                    <input type="hidden" name="jobId" value={row.jobId} />
                    <input type="hidden" name="version" value={row.version} />
                    <input type="hidden" name="client" value={row.clientName ?? "The guest"} />
                    <label className="grid gap-1 text-sm">
                      Why? The guest is emailed this.
                      <input name="reason" required maxLength={500} placeholder="We're fully booked that day." className="h-10 rounded border border-black/15 px-2" />
                    </label>
                    <button type="submit" className="btn border border-black/15 bg-white text-[#8C2703]">Decline and refund</button>
                  </form>
                </details>
              </div>
            ) : row.kind === "proposal_accepted" ? (
              <form action={confirmFromToday}>
                <input type="hidden" name="jobId" value={row.jobId} />
                <input type="hidden" name="version" value={row.version} />
                <input type="hidden" name="client" value={row.clientName ?? "The job"} />
                <button type="submit" className="btn btn-primary">Confirm into a job</button>
              </form>
            ) : row.kind === "change_requested" ? (
              <Link href={`/quotes/${row.jobId}`} className="btn border border-black/15 bg-white text-[#0B162A] no-underline">Open quote</Link>
            ) : row.kind === "follow_up" ? (
              <form action={followUpFromToday}>
                <input type="hidden" name="quoteId" value={row.jobId} />
                <input type="hidden" name="client" value={row.clientName ?? "The quote"} />
                <button type="submit" className="btn btn-primary">Follow up</button>
              </form>
            ) : row.kind === "confirm" ? (
              <form action={confirmFromToday}>
                <input type="hidden" name="jobId" value={row.jobId} />
                <input type="hidden" name="version" value={row.version} />
                <input type="hidden" name="client" value={row.clientName ?? "The job"} />
                <button type="submit" className="btn btn-primary">Confirm</button>
              </form>
            ) : row.kind === "reprint" ? (
              // Sprint 9.1: reprinting records the print, which clears this row and the kitchen card's band.
              <form action="/api/catering/papers" target="_blank">
                <input type="hidden" name="kind" value="beo_kitchen" />
                <input type="hidden" name="jobs" value={row.jobId} />
                <button type="submit" className="btn btn-primary">Reprint</button>
              </form>
            ) : row.kind === "no_driver" ? (
              <Link href={`/drive?date=${dayKey(row.dueAt, zone)}`} className="btn border border-black/15 bg-white text-[#0B162A] no-underline">Assign a driver</Link>
            ) : row.kind === "overdue" || row.kind === "no_labels" ? (
              <Link href={`/jobs/${row.jobId}`} className="btn border border-black/15 bg-white text-[#0B162A] no-underline">Open job</Link>
            ) : money ? (
              <Link href={`/jobs/${row.jobId}?tab=money`} className="btn border border-black/15 bg-white text-[#0B162A] no-underline">Open billing</Link>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
