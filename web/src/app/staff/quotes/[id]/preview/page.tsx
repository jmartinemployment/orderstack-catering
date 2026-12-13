import { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { ProposalView } from "@/app/p/[token]/proposal-view";
import { StaffPage } from "@/app/staff/staff-page";
import { getBusinessSettings } from "@/lib/catering-api";
import { previewQuote } from "@/lib/catering-jobs";
import type { ProposalPage } from "@/lib/catering-public";
import { readSession } from "@/lib/session";

/** The client's page inside the business's own frame, at one width. */
function Frame({ label, width, page, name, logoUrl }: { label: string; width: string; page: ProposalPage; name: string; logoUrl: string | null }) {
  return (
    <figure className="grid gap-2">
      <figcaption className="text-sm font-semibold">{label}</figcaption>
      <div className={`guest overflow-hidden rounded border border-black/15 ${width}`}>
        <div className="border-b border-[var(--guest-line)] px-4 py-3 font-semibold">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link to the business's own logo
            <img src={logoUrl} alt={name} className="h-10 max-w-48 object-contain" />
          ) : name}
        </div>
        <div className="px-4 py-6">
          <ProposalView token={null} page={page} business={name} cardPayments={false} preview />
        </div>
      </div>
    </figure>
  );
}

async function Preview({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ versionIds?: string | string[] }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const versions = (Array.isArray(query.versionIds) ? query.versionIds : query.versionIds ? [query.versionIds] : [])
    .filter((v) => /^[0-9a-f-]{36}$/i.test(v)).slice(0, 3);
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const [page, settings] = await Promise.all([previewQuote(session.accessToken, id, versions), getBusinessSettings(session.accessToken)]);
  if (!page.ok) return <p role="alert">GeekAPI refused the preview ({page.status}): {page.detail}</p>;
  const name = settings.ok ? settings.value.name : "Your business";
  const logoUrl = settings.ok ? settings.value.logoUrl : null;
  return (
    <div className="grid gap-6">
      <p role="status" className="sticky top-0 z-10 rounded bg-[#8a4b00] px-4 py-2 font-semibold text-white">
        Preview — not sent. The client sees these totals; nothing here is recorded.{" "}
        <Link href={`/quotes/${id}`} className="text-white underline">Back to the quote</Link>
      </p>
      <div className="flex flex-wrap items-start gap-8">
        <Frame label="Web width" width="w-full max-w-[64rem]" page={page.value} name={name} logoUrl={logoUrl} />
        <Frame label="Phone width" width="w-[390px] max-w-full" page={page.value} name={name} logoUrl={logoUrl} />
      </div>
    </div>
  );
}

/** Staff preview (Sprint 6.7): the client page at web width and at phone width, under "Preview — not sent". */
export default function PreviewPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ versionIds?: string | string[] }>;
}) {
  return (
    <StaffPage title="Proposal preview">
      <Suspense fallback={<p>Loading the preview…</p>}>
        <Preview {...props} />
      </Suspense>
    </StaffPage>
  );
}

