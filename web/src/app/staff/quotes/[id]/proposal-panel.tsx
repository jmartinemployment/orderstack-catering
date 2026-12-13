import Link from "next/link";
import { sendDraft } from "@/app/staff/quotes/actions";
import { dayKey, dayLabel, when, words } from "@/app/staff/staff-format";
import { SheetHeading } from "@/app/staff/staff-ticket";
import { dollars } from "@/lib/catering-api";
import type { CateringQuote } from "@/lib/catering-jobs";
import { todayIn } from "@/lib/local-time";

const field = "h-10 rounded border border-black/15 px-2";

/** "Dec 9 at 3:02 pm" in the location's time. */
function stamp(iso: string, zone: string): string {
  return `${dayLabel(dayKey(iso, zone))} at ${when(iso, zone)}`;
}

const STATE_WORDS: Record<string, string> = {
  open: "Open",
  locked: "Open, choices closed",
  accepted: "Accepted",
  superseded: "Superseded by a later version",
  expired: "Expired",
  revoked: "Revoked by a later Send",
};

/** Adds days to a YYYY-MM-DD day. */
function plusDays(day: string, days: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * The quote's Versions tab (Sprint 6, 7.4): the acceptance (6.3); the newest link with Viewed, Emailed and its state (6.1, 6.5, 6.10);
 * Send version N with its last day and the day choices close; Preview (6.7); and each version with its sent, viewed and accepted marks,
 * its changes from the version before, and "Offer together" (6.6). Change requests and the Activity are on the Activity tab.
 */
export function ProposalPanel({ quote, zone, draft }: { quote: CateringQuote; zone: string; draft: boolean }) {
  const facts = quote.proposal;
  if (!facts) return null;
  const link = facts.link;
  const today = todayIn(zone);
  const eventDay = quote.current.deliverByAt ? dayKey(quote.current.deliverByAt, zone) : null;
  const defaultExpiry = eventDay && eventDay < plusDays(today, 14) ? eventDay : plusDays(today, 14);
  const offerable = facts.versions.filter((v) => (v.status === "draft" || v.status === "superseded") && !v.chosenByClient && v.totalCents !== null);
  return (
    <section className="flex flex-col gap-4" aria-label="Proposal">
      <SheetHeading>Proposal</SheetHeading>

      {facts.acceptance ? (
        <div className="rounded border border-[#1f6b3a] p-3 text-sm">
          <p className="font-semibold">Accepted by {facts.acceptance.signerName} on {stamp(facts.acceptance.acceptedAt, zone)}</p>
          <p>
            Version {facts.acceptance.versionNumber}
            {facts.acceptance.chosenByClient ? `, with the client's choices as version ${facts.acceptance.acceptedVersionNumber}` : ""}
            {facts.acceptance.depositCents > 0
              ? ` · deposit $${dollars(facts.acceptance.depositCents)}, ${facts.acceptance.depositPaidCents >= facts.acceptance.depositCents ? "paid" : facts.acceptance.paymentFailed ? "payment failed" : "not paid yet"}`
              : ""}
            {facts.acceptance.confirmed ? " · confirmed" : " · waiting to be confirmed"}
          </p>
          {facts.acceptance.fulfillmentId ? (
            <Link href={`/jobs/${facts.acceptance.fulfillmentId}`} className="font-semibold text-[#0B162A] no-underline">Open the job</Link>
          ) : null}
        </div>
      ) : null}

      {link ? (
        <dl className="grid gap-1 text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="font-semibold">Link</dt>
          <dd>
            {link.versionNumbers.length > 1 ? `Versions ${link.versionNumbers.join(" and ")} together` : `Version ${link.versionNumbers[0]}`}
            {" · "}{STATE_WORDS[link.state] ?? words(link.state)}
          </dd>
          <dt className="font-semibold">Sent</dt><dd>{stamp(link.createdAt, zone)}{link.emailedTo ? `, emailed to ${link.emailedTo}` : ", not emailed"}</dd>
          <dt className="font-semibold">Viewed</dt><dd>{link.viewedAt ? `Viewed ${stamp(link.viewedAt, zone)}` : "Not opened yet"}</dd>
          {link.expiresAt ? <><dt className="font-semibold">Expires</dt><dd>{dayLabel(dayKey(new Date(new Date(link.expiresAt).getTime() - 60_000).toISOString(), zone))}</dd></> : null}
        </dl>
      ) : <p className="text-sm">Not sent yet.</p>}

      {draft ? (
        <form id="send" action={sendDraft} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="id" value={quote.id} />
          <label className="grid gap-1 text-sm">Link open until
            <input type="date" name="expiresOn" defaultValue={defaultExpiry} min={today} className={field} />
          </label>
          <label className="grid gap-1 text-sm">Choices close on (optional)
            <input type="date" name="choicesLockOn" min={plusDays(today, 1)} className={field} />
          </label>
          <button type="submit" className="btn btn-primary">Send version {quote.current.versionNumber}</button>
          <Link href={`/quotes/${quote.id}/preview`} className="btn border border-black/15 bg-white text-[#0B162A] no-underline">Preview</Link>
        </form>
      ) : null}

      <div>
        <h3 className="font-semibold text-[#0B162A]">Versions ({facts.versions.length})</h3>
        <form action={sendDraft} className="mt-2 grid gap-2">
          <input type="hidden" name="id" value={quote.id} />
          <input type="hidden" name="together" value="1" />
          <ul className="border-t border-black/10">
            {facts.versions.map((version) => {
              const canOffer = draft && offerable.some((v) => v.id === version.id);
              return (
                <li key={version.id} className="grid gap-1 border-b border-black/10 py-2 text-sm">
                  <div className="flex flex-wrap items-center gap-3">
                    {canOffer ? <input type="checkbox" name="versionIds" value={version.id} aria-label={`Offer version ${version.number}`} /> : <span className="w-4" />}
                    <span className="font-semibold">Version {version.number}</span>
                    <span>{words(version.status)}{version.chosenByClient ? ", chosen by the client" : ""}</span>
                    <span>{version.totalCents === null ? "incomplete" : `$${dollars(version.totalCents)}`}</span>
                    <span className="text-black/70">
                      {version.sentAt ? `sent ${stamp(version.sentAt, zone)}` : `saved ${stamp(version.createdAt, zone)}, not sent`}
                      {version.viewedAt ? ` · viewed ${stamp(version.viewedAt, zone)}` : ""}
                      {version.accepted ? " · accepted" : ""}
                    </span>
                  </div>
                  {version.changes && version.changes.length > 0 ? (
                    <p className="pl-7 text-black/70">Changed from version {version.number - 1}: {version.changes.join("; ")}</p>
                  ) : version.changes ? <p className="pl-7 text-black/70">No change a client would see from version {version.number - 1}.</p> : null}
                </li>
              );
            })}
          </ul>
          {draft && offerable.length > 1 ? (
            <div className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 text-sm">Link open until
                <input type="date" name="expiresOn" defaultValue={defaultExpiry} min={today} className={field} />
              </label>
              <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Offer together</button>
              <button type="submit" formAction={`/quotes/${quote.id}/preview`} formMethod="get" className="btn border border-black/15 bg-white text-[#0B162A]">Preview together</button>
              <span className="text-sm">Tick two or three. Accepting one closes the others.</span>
            </div>
          ) : null}
        </form>
      </div>

    </section>
  );
}
