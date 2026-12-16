import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { PortalShell } from "@/components/portal/portal-shell";
import { acceptInviteAction, continueAsClientAction } from "@/app/invite/actions";
import { inviteStatus } from "@/lib/catering-clients";
import { readSession } from "@/lib/session";

type Search = Promise<{ code?: string | string[]; notice?: string | string[] }>;

const field = "h-11 w-full rounded border border-[var(--guest-line)] bg-[var(--guest-field)] px-3 text-[var(--guest-fg)]";
const primary =
  "inline-flex h-11 w-fit items-center justify-center rounded bg-[var(--tenant-accent)] px-5 font-semibold text-[var(--tenant-on-accent)] hover:bg-[var(--tenant-accent-hover)]";

/** Opaque client invitation acceptance (/invite?code=...): zero tenant slugs in the URL. */
export default function InvitePage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<PortalShell brand={null} nav={false}><p>Loading invitation...</p></PortalShell>}>
      <InviteView searchParams={searchParams} />
    </Suspense>
  );
}

async function InviteView({ searchParams }: { searchParams: Search }) {
  const search = await searchParams;
  const code = typeof search.code === "string" ? search.code.trim() : "";
  const notice = typeof search.notice === "string" ? search.notice : null;
  if (!code || code.length > 200) notFound();

  const session = await readSession(await cookies());
  if (!session) notFound();

  const status = await inviteStatus(session.accessToken, code);
  if (!status.ok && status.status === 404) notFound();
  if (!status.ok) {
    return (
      <PortalShell brand={null} nav={false} account>
        <p role="alert">This invitation could not be loaded right now. Try again in a moment.</p>
      </PortalShell>
    );
  }

  const { brand, businessId, login } = status.value;
  const name = brand.displayName;
  if (login?.status === "active") {
    return (
      <PortalShell brand={brand} nav account>
        <section className="grid max-w-xl gap-4">
          <h1 className="text-2xl font-semibold">You are already a client of {name}</h1>
          <p>{login.customerName ? `You order as ${login.customerName}.` : "Your portal account is ready."}</p>
          <form action={continueAsClientAction}>
            <input type="hidden" name="businessId" value={businessId} />
            <button type="submit" className={primary}>Open portal</button>
          </form>
        </section>
      </PortalShell>
    );
  }

  const user = session.user;
  return (
    <PortalShell brand={brand} nav={false} account>
      <section className="grid max-w-xl gap-4">
        {notice ? <p role="alert" className="font-semibold text-[var(--guest-bad)]">{notice}</p> : null}
        <h1 className="text-2xl font-semibold">Accept {name}&apos;s portal invitation</h1>
        <p>You are signed in as {user.email ?? "this account"}. Confirm your details below to activate access to {name}&apos;s client portal.</p>
        <form action={acceptInviteAction} className="grid gap-3">
          <input type="hidden" name="code" value={code} />
          <label className="grid gap-1 text-sm">
            Your name
            <input name="name" required maxLength={120} defaultValue={user.name ?? ""} autoComplete="name" className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Company
            <input name="company" maxLength={160} autoComplete="organization" className={field} />
          </label>
          <label className="grid gap-1 text-sm">
            Phone
            <input name="phone" type="tel" maxLength={40} autoComplete="tel" className={field} />
          </label>
          <button type="submit" className={primary}>Accept invitation</button>
        </form>
      </section>
    </PortalShell>
  );
}
