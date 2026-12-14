import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { GuestShell } from "@/app/guest-shell";
import { continueAsClient, joinAction } from "@/app/join/[slug]/actions";
import { joinStatus } from "@/lib/catering-clients";
import { isSlug } from "@/lib/guest-host";
import { readSession } from "@/lib/session";

type Params = Promise<{ slug: string }>;
type Search = Promise<{ invite?: string | string[]; notice?: string | string[] }>;

const field = "h-11 w-full rounded border border-[var(--guest-line)] bg-[var(--guest-field)] px-3 text-[var(--guest-fg)]";
const primary =
  "inline-flex h-11 w-fit items-center justify-center rounded bg-[var(--tenant-accent)] px-5 font-semibold text-[var(--tenant-on-accent)] hover:bg-[var(--tenant-accent-hover)]";

/**
 * /join/{slug}: a caterer's own link for its clients (Settings shows it), and where an invitation lands (?invite=). The person signs in
 * (or creates a sign-in) first; then they ask to join, or with an invitation for their email they are a client at once.
 */
export default function JoinPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return (
    <Suspense fallback={<GuestShell brand={null} nav={false}><p>Loading…</p></GuestShell>}>
      <Join params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Join({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { slug } = await params;
  const search = await searchParams;
  if (!isSlug(slug)) notFound();
  const invite = typeof search.invite === "string" && search.invite.length <= 200 ? search.invite : null;
  const notice = typeof search.notice === "string" ? search.notice : null;
  const session = await readSession(await cookies());
  if (!session) notFound();
  const status = await joinStatus(session.accessToken, slug);
  if (!status.ok && status.status === 404) notFound();
  if (!status.ok) {
    return <GuestShell brand={null} nav={false} account><p role="alert">This page isn&apos;t available right now. Try again in a moment.</p></GuestShell>;
  }
  const { brand, businessId, login } = status.value;
  const name = brand.displayName;
  const shell = (body: React.ReactNode) => (
    <GuestShell brand={brand} nav={login?.status === "active"} account>
      <section className="grid max-w-xl gap-4">
        {notice ? <p role="alert" className="font-semibold text-[var(--guest-bad)]">{notice}</p> : null}
        {body}
      </section>
    </GuestShell>
  );

  if (login?.status === "active") {
    return shell(
      <>
        <h1 className="text-2xl font-semibold">You&apos;re a client of {name}</h1>
        <p>{login.customerName ? `You order as ${login.customerName}.` : "Your account is ready."}</p>
        <form action={continueAsClient}>
          <input type="hidden" name="businessId" value={businessId} />
          <button type="submit" className={primary}>Continue to order</button>
        </form>
      </>,
    );
  }
  if (login?.status === "pending" && !invite) {
    return shell(
      <>
        <h1 className="text-2xl font-semibold">Your request is with {name}</h1>
        <p>We&apos;ll email {login.email} as soon as {name} approves it. Then sign in here to order.</p>
      </>,
    );
  }
  if ((login?.status === "declined" || login?.status === "removed") && !invite) {
    return shell(
      <>
        <h1 className="text-2xl font-semibold">{name}</h1>
        <p>Your access here was declined or ended. Contact {name}{brand.replyToEmail ? ` at ${brand.replyToEmail}` : ""}.</p>
      </>,
    );
  }

  const user = session.user;
  return shell(
    <>
      <h1 className="text-2xl font-semibold">{invite ? `Accept ${name}'s invitation` : `Order online from ${name}`}</h1>
      <p>
        {invite
          ? `You're signed in as ${user.email ?? "this account"}. The invitation works for the email it was sent to.`
          : `Tell ${name} who you are. They'll approve your account, and you can then order, see your orders and quotes, and reorder.`}
      </p>
      <form action={joinAction} className="grid gap-3">
        <input type="hidden" name="slug" value={slug} />
        {invite ? <input type="hidden" name="invite" value={invite} /> : null}
        <label className="grid gap-1 text-sm">Your name<input name="name" required maxLength={120} defaultValue={user.name ?? ""} autoComplete="name" className={field} /></label>
        <label className="grid gap-1 text-sm">Company<input name="company" maxLength={160} autoComplete="organization" className={field} /></label>
        <label className="grid gap-1 text-sm">Phone<input name="phone" type="tel" maxLength={40} autoComplete="tel" className={field} /></label>
        <button type="submit" className={primary}>{invite ? "Accept the invitation" : "Ask to join"}</button>
      </form>
    </>,
  );
}
