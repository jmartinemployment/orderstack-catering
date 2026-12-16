import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PortalShell } from "@/components/portal/portal-shell";
import { ProposalView } from "@/app/p/[token]/proposal-view";
import { openProposal, publicBusiness } from "@/lib/catering-public";

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

/**
 * The proposal link (Sprint 6), framed by the business's own brand (TenantBrand) and naming no platform. Each state of the link has
 * its own page (6.5); the first open is recorded for staff (6.1).
 */
async function Proposal({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!TOKEN.test(token)) notFound();
  const [proposal, business] = await Promise.all([openProposal(token), publicBusiness()]);
  if (!proposal.ok && proposal.status === 404) notFound();
  const brand = business.ok ? business.value.brand : null;
  const name = brand?.displayName ?? "us";
  return (
    <PortalShell brand={brand}>
      {proposal.ok ? (
        <ProposalView token={token} page={proposal.value} business={name} cardPayments={business.ok && business.value.cardPayments === true} />
      ) : (
        <p role="alert">This proposal could not be opened right now. Please try again in a moment.</p>
      )}
    </PortalShell>
  );
}

export default function ProposalPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<PortalShell brand={null}><p>Loading the proposal…</p></PortalShell>}>
      <Proposal params={params} />
    </Suspense>
  );
}
