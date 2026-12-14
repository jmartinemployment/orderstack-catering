import { Suspense } from "react";
import { cookies } from "next/headers";
import { approveAction, declineAction, removeAction, withdrawAction } from "@/app/staff/clients/actions";
import { InviteForm } from "@/app/staff/clients/invite-form";
import { StaffPage } from "@/app/staff/staff-page";
import { activeBusiness } from "@/lib/active-business";
import { listMyBusinesses } from "@/lib/catering-businesses";
import { clientRoster } from "@/lib/catering-clients";
import { listCustomers } from "@/lib/catering-ledger";
import { oauthConfig } from "@/lib/env";
import { readSession } from "@/lib/session";

type Search = Promise<{ notice?: string | string[] }>;

export default function ClientsPage({ searchParams }: { searchParams: Search }) {
  return (
    <StaffPage
      title="Client sign-ins"
      lede="Clients sign in to this same site and see your brand, your menu and only their own account. Approve who asks through your link, or invite an account's contacts."
    >
      <Suspense fallback={<p className="text-base">Loading clients…</p>}>
        <ClientsBoard searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const button = "rounded border border-black/15 px-3 py-1.5 text-sm font-semibold hover:bg-black/5";

async function ClientsBoard({ searchParams }: { searchParams: Search }) {
  const search = await searchParams;
  const notice = typeof search.notice === "string" ? search.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p role="alert">Sign in again to see your clients.</p>;
  const [roster, customers, businesses, businessId] = await Promise.all([
    clientRoster(session.accessToken),
    listCustomers(session.accessToken),
    listMyBusinesses(session.accessToken),
    activeBusiness(session.accessToken),
  ]);
  if (!roster.ok) return <p role="alert">Clients aren&apos;t available right now ({roster.status}): {roster.detail}</p>;
  const slug = businesses.ok ? businesses.value.find((b) => b.id.toLowerCase() === businessId)?.slug ?? null : null;
  const link = slug ? new URL(`/join/${slug}`, oauthConfig.appOrigin).toString() : null;
  const accounts = customers.ok
    ? customers.value.filter((c) => !c.archived).map((c) => ({ id: c.id, name: c.name, contacts: c.contacts.map(({ id, name, email }) => ({ id, name, email })) }))
    : [];
  const pending = roster.value.logins.filter((l) => l.status === "pending");
  const active = roster.value.logins.filter((l) => l.status === "active");

  return (
    <div className="grid gap-10">
      {notice ? <p role="status" className="rounded border border-black/15 bg-black/5 px-3 py-2">{notice}</p> : null}

      <section className="grid gap-2">
        <h2 className="text-xl font-semibold">Your sign-up link</h2>
        {link ? (
          <>
            <p>Put this on your website and in your emails. New clients sign in (or create a sign-in), then ask to join; you approve them here.</p>
            <p className="break-all rounded border border-black/15 px-3 py-2 font-mono text-sm">{link}</p>
          </>
        ) : <p>Your link isn&apos;t available right now.</p>}
      </section>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Waiting for approval{pending.length ? ` (${pending.length})` : ""}</h2>
        {pending.length === 0 ? <p>No one is waiting.</p> : (
          <ul className="grid gap-3">
            {pending.map((p) => (
              <li key={p.userId} className="grid gap-2 rounded border border-black/15 p-3">
                <p><span className="font-semibold">{p.name}</span> · {p.email}{p.company ? ` · ${p.company}` : ""}{p.phone ? ` · ${p.phone}` : ""} · asked {day(p.createdAt)}</p>
                <div className="flex flex-wrap items-end gap-2">
                  <form action={approveAction} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="userId" value={p.userId} />
                    <label className="grid gap-1 text-sm">
                      Orders as
                      <select name="customerId" defaultValue="" className="h-9 rounded border border-black/15 px-2">
                        <option value="">A new account: {p.company ?? p.name}</option>
                        {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                      </select>
                    </label>
                    <button type="submit" className={button}>Approve</button>
                  </form>
                  <form action={declineAction}>
                    <input type="hidden" name="userId" value={p.userId} />
                    <button type="submit" className={button}>Decline</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Clients{active.length ? ` (${active.length})` : ""}</h2>
        {active.length === 0 ? <p>No clients sign in yet.</p> : (
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-black/15"><th className="py-2">Name</th><th>Email</th><th>Account</th><th>Since</th><th /></tr></thead>
            <tbody>
              {active.map((c) => (
                <tr key={c.userId} className="border-b border-black/10">
                  <td className="py-2 font-semibold">{c.name}</td>
                  <td>{c.email}</td>
                  <td>{c.customerName ?? c.customerId}{c.payLater ? " · invoice" : ""}</td>
                  <td>{c.decidedAt ? day(c.decidedAt) : ""}</td>
                  <td className="text-right">
                    <form action={removeAction}>
                      <input type="hidden" name="userId" value={c.userId} />
                      <button type="submit" className={button}>Remove</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Invite a client</h2>
        <p>They get an email from you with a link. It works once, for 14 days, for that email address.</p>
        {accounts.length > 0 ? <InviteForm accounts={accounts} /> : <p>Add the account under Customers first.</p>}
        {roster.value.invites.length > 0 ? (
          <ul className="grid gap-2">
            {roster.value.invites.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-black/10 px-3 py-2">
                <span>{i.name} · {i.email} · {i.customerName ?? i.customerId} · expires {day(i.expiresAt)}</span>
                <form action={withdrawAction}>
                  <input type="hidden" name="inviteId" value={i.id} />
                  <button type="submit" className={button}>Withdraw</button>
                </form>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
