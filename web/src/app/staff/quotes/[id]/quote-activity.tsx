import { logActivity } from "@/app/staff/quotes/actions";
import { dayKey, dayLabel, when } from "@/app/staff/staff-format";
import type { CateringQuote } from "@/lib/catering-jobs";

const field = "rounded border border-black/15 px-2";

/** "Dec 9 at 3:02 pm" in the location's time. */
function stamp(iso: string, zone: string): string {
  return `${dayLabel(dayKey(iso, zone))} at ${when(iso, zone)}`;
}

/**
 * The quote's Activity tab (Sprint 7.4): open change requests first, then a form to log a follow-up, a call or a note (a follow-up
 * or a call moves the follow-up day forward), then everything that happened, newest first.
 */
export function QuoteActivity({ quote, zone, back }: { quote: CateringQuote; zone: string; back: string }) {
  const facts = quote.proposal;
  const changes = facts?.openChanges ?? [];
  const activity = facts?.activity ?? [];
  return (
    <section className="flex flex-col gap-4" aria-label="Activity">
      {changes.length > 0 ? (
        <ul className="grid gap-2">
          {changes.map((change) => (
            <li key={change.id} className="rounded border border-[#C83803] p-3 text-sm">
              <p className="font-semibold text-[#8C2703]">Change requested by {change.name} on version {change.versionNumber}</p>
              <p className="whitespace-pre-line">&ldquo;{change.body}&rdquo;</p>
              <p className="text-black/70">{change.email} · {stamp(change.createdAt, zone)} · Saving a new version or sending again answers it.</p>
            </li>
          ))}
        </ul>
      ) : null}

      <form action={logActivity} className="grid gap-2 rounded border border-black/10 p-3 text-sm">
        <input type="hidden" name="id" value={quote.id} />
        <input type="hidden" name="back" value={back} />
        <fieldset className="flex flex-wrap gap-4">
          <legend className="mb-1 font-semibold">Log</legend>
          <label className="flex items-center gap-2"><input type="radio" name="kind" value="follow_up" defaultChecked /> Follow-up</label>
          <label className="flex items-center gap-2"><input type="radio" name="kind" value="call" /> Call</label>
          <label className="flex items-center gap-2"><input type="radio" name="kind" value="note" /> Note</label>
        </fieldset>
        <label className="grid gap-1">What happened (a note needs words)
          <textarea name="body" maxLength={2000} rows={3} className={field} />
        </label>
        <button type="submit" className="btn w-fit btn-primary">Save to activity</button>
      </form>

      {activity.length === 0 ? <p className="text-sm">Nothing yet.</p> : (
        <ul className="grid gap-1 text-sm">
          {activity.map((entry, i) => (
            <li key={`${entry.kind}-${entry.at}-${i}`}><span className="text-black/70">{stamp(entry.at, zone)}</span> · {entry.text}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
