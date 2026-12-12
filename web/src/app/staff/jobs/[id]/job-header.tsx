import Link from "next/link";
import { cancelJobAction, moveJobStep } from "@/app/staff/jobs/[id]/job-actions";
import { issueInvoiceInBooks, sendInvoiceToBooks } from "@/app/staff/jobs/money-actions";
import { dayKey, dayLabel, jobStatus, when, who, words } from "@/app/staff/staff-format";
import { dollars } from "@/lib/catering-api";
import type { CateringJob } from "@/lib/catering-jobs";
import type { CateringDocumentInfo, CateringJobMoney } from "@/lib/catering-ledger";

const menuButton = "cursor-pointer list-none rounded-full border border-black/15 bg-white px-3 py-1.5 text-sm font-semibold text-[#0B162A]";
const menuPanel = "absolute right-0 z-20 mt-1 grid w-72 gap-2 rounded border border-black/10 bg-white p-3 text-sm text-black shadow-lg";

/** The stepper's steps (Sprint 3.2). A pickup has no "Out"; its Delivered reads "Picked up". */
function steps(pickup: boolean): { status: string; label: string }[] {
  return [
    { status: "draft", label: "Draft" },
    { status: "confirmed", label: "Confirmed" },
    { status: "in_production", label: "In production" },
    ...(pickup ? [] : [{ status: "out_for_delivery", label: "Out" }]),
    { status: "delivered", label: pickup ? "Picked up" : "Delivered" },
    { status: "completed", label: "Completed" },
  ];
}

/** The one next-step button: the move and its words, or a link when the step is recorded elsewhere. */
function nextStep(job: CateringJob): { status: string; label: string } | { href: string; label: string } | null {
  const pickup = job.serviceStyle === "pickup";
  switch (job.status) {
    case "draft": return { status: "confirmed", label: "Confirm" };
    case "confirmed": return { status: "in_production", label: "Start production ▸" };
    case "in_production": return pickup ? { status: "delivered", label: "Mark picked up ▸" } : { status: "out_for_delivery", label: "Send out ▸" };
    case "out_for_delivery": return { href: "/drive", label: "Record delivery on Drive ▸" };
    case "delivered": return { status: "completed", label: "Complete ▸" };
    default: return null;
  }
}

function NextButton({ job }: { job: CateringJob }) {
  const next = nextStep(job);
  if (!next) return null;
  if ("href" in next) return <Link href={next.href} className="btn btn-primary no-underline">{next.label}</Link>;
  return (
    <form action={moveJobStep}>
      <input type="hidden" name="id" value={job.id} />
      <input type="hidden" name="version" value={job.version} />
      <input type="hidden" name="status" value={next.status} />
      <button type="submit" className="btn btn-primary">{next.label}</button>
    </form>
  );
}

/**
 * The job header (Sprint 3.2): account · contact; date · service · guests · channel; the status stepper with one next-step button (no
 * status drop-down anywhere); "Revision N · deposit · balance"; and the Papers, Send and More menus. On a phone it compresses to the
 * client, the status, the next step and the balance (3.8).
 */
export function JobHeader({
  job,
  zone,
  money,
  papers,
  canSendInvoice,
  sendNote,
  lifecycleNote = null,
}: {
  job: CateringJob;
  zone: string;
  money: CateringJobMoney | null;
  papers: CateringDocumentInfo[];
  canSendInvoice: boolean;
  sendNote: string;
  /** Sprint 4.7: said when the owner has not approved the newer Geek-Accounting consent. */
  lifecycleNote?: string | null;
}) {
  const day = dayKey(job.deliverByAt, zone);
  const pickup = job.serviceStyle === "pickup";
  const list = steps(pickup);
  const at = list.findIndex((s) => s.status === job.status);
  const cancelled = job.status === "cancelled";
  const closed = cancelled || job.status === "completed";
  const deposit = money?.payments.some((p) => p.purpose === "deposit" && !p.voidedAt) ? "Deposit paid" : "No deposit";
  const balance = money ? (
    <span className={money.balanceDueCents > 0 ? "font-semibold text-[#8a2702]" : ""}>Balance ${dollars(money.balanceDueCents)}</span>
  ) : <span>Balance not loaded</span>;
  // Papers: the newest of each kind for this revision.
  const latest = new Map<string, CateringDocumentInfo>();
  for (const paper of papers) if (!paper.voidedAt && (!latest.has(paper.kind) || paper.revision > latest.get(paper.kind)!.revision)) latest.set(paper.kind, paper);

  return (
    <header className="grid gap-3 border-b border-black/10 pb-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-[var(--font-sora)] text-2xl font-black leading-tight text-[#0B162A] sm:text-3xl">
          {job.accountName ?? who(job)}
          {job.contactName && job.contactName !== job.accountName ? <span className="text-lg font-semibold"> · {job.contactName}</span> : null}
        </p>
        <p className="hidden text-sm sm:block">{job.partName ? `${job.partName} · ` : ""}{dayLabel(day)} · {words(job.serviceStyle)} · {job.guestCount} guests · {words(job.channel)}</p>
      </div>
      <p className="text-sm sm:hidden">{dayLabel(day)}, {when(job.deliverByAt, zone, day)} · {job.guestCount} guests</p>

      {cancelled ? (
        <p className="w-fit rounded bg-black/10 px-2 py-0.5 text-sm font-semibold">Cancelled</p>
      ) : (
        <>
          <ol className="hidden flex-wrap items-center gap-1 text-sm sm:flex" aria-label="Status">
            {list.map((step, i) => (
              <li key={step.status} className="flex items-center gap-1" aria-current={i === at ? "step" : undefined}>
                {i > 0 ? <span aria-hidden className="text-black/30">─</span> : null}
                <span aria-hidden className={i <= at ? "text-[#C83803]" : "text-black/30"}>{i <= at ? "●" : "○"}</span>
                <span className={i === at ? "font-semibold" : ""}>{step.label}</span>
              </li>
            ))}
          </ol>
          <p className="w-fit rounded bg-black/5 px-2 py-0.5 text-sm font-semibold sm:hidden">{jobStatus(job.status, job.serviceStyle)}</p>
        </>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-sm">
          <span className="hidden sm:inline">Revision {job.revision} · {deposit} · </span>
          {balance}
        </p>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {closed ? null : <NextButton job={job} />}
          <details className="relative">
            <summary className={menuButton}>Papers ▾</summary>
            <div className={menuPanel}>
              {latest.size === 0 ? <p>No papers for this job yet.</p> : [...latest.values()].map((paper) => (
                <a key={paper.id} href={`/api/catering/documents/${paper.id}`} className="font-semibold text-[#0B162A] no-underline">
                  {words(paper.kind)} · revision {paper.revision}
                </a>
              ))}
              <Link href={`/jobs/${job.id}?tab=papers`} className="text-xs">All papers</Link>
            </div>
          </details>
          <details className="relative">
            <summary className={menuButton}>Send ▾</summary>
            <div className={menuPanel}>
              {canSendInvoice ? (
                <>
                  <form action={sendInvoiceToBooks} className="grid gap-1">
                    <input type="hidden" name="id" value={job.id} />
                    <button type="submit" className="btn border border-black/15 bg-white text-left text-[#0B162A]">Send the booking&apos;s invoice to Geek-Accounting</button>
                    <span className="text-xs">
                      One invoice per booking. A draft takes this revision; an issued one with nothing paid is voided and reissued; after a payment, a
                      change goes on a delta invoice or a credit note.
                    </span>
                  </form>
                  <form action={issueInvoiceInBooks}>
                    <input type="hidden" name="id" value={job.id} />
                    <button type="submit" className="font-semibold text-[#0B162A]">Issue the draft invoice</button>
                  </form>
                  {lifecycleNote ? <p className="text-xs text-[#8a2702]">{lifecycleNote}</p> : null}
                </>
              ) : <p>{sendNote}</p>}
            </div>
          </details>
          <details className="relative">
            <summary className={menuButton}>More ▾</summary>
            <div className={menuPanel}>
              <Link href={`/jobs/new?from=${job.id}`} className="font-semibold text-[#0B162A] no-underline">Duplicate to a new date</Link>
              {closed ? null : <Link href={`/jobs/${job.id}?addPart=1`} className="font-semibold text-[#0B162A] no-underline">Add a part (another drop on this booking)</Link>}
              {closed ? null : (
                <form action={cancelJobAction} className="grid gap-2 border-t border-black/10 pt-2">
                  <input type="hidden" name="id" value={job.id} />
                  <input type="hidden" name="version" value={job.version} />
                  <label className="grid gap-1">
                    Cancel: why?
                    <textarea name="reason" required maxLength={500} rows={2} className="rounded border border-black/15 px-2 py-1" />
                  </label>
                  <button type="submit" className="btn w-fit border border-[#C83803]/50 bg-white text-[#8a2702]">Cancel job</button>
                </form>
              )}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
