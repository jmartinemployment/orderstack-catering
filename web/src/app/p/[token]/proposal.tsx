import { notFound } from "next/navigation";
import { acceptLink } from "@/app/p/[token]/actions";
import { openProposal } from "@/lib/catering-public";
import { dollars } from "@/lib/catering-api";

export async function Proposal({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  const notice = typeof query.notice === "string" ? query.notice : null;
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return <p role="alert">That link does not exist.</p>;
  const proposal = await openProposal(token);
  // A host that serves no business, or a link that belongs to another business's host, is simply not found.
  if (!proposal.ok && proposal.status === 404) notFound();
  if (!proposal.ok) return <p role="alert">{proposal.detail}</p>;
  const row = proposal.value;
  return (
    <div className="flex flex-col gap-4">
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      <p className="text-sm text-zinc-500">Version {row.versionNumber} for {row.guestCount} guests at {row.venue}.</p>
      <ul className="flex flex-col gap-1 text-sm">
        {row.lines.map((line) => (
          <li key={line.id}>{line.quantity} × {line.name} · {dollars(line.unitPriceCents)}</li>
        ))}
      </ul>
      {row.refusal ? <p role="alert">{row.refusal}</p> : (
        <form action={acceptLink}>
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="bookingVersion" value={row.bookingVersion} />
          <button type="submit" className="btn btn-primary">Accept</button>
        </form>
      )}
    </div>
  );
}
