import Link from "next/link";
import { cookies } from "next/headers";
import { createCustomer } from "@/app/staff/accounts/actions";
import { ConnectBooksLink, StaffNotice } from "@/app/staff/connect-books-notice";
import { customersConnected, listCustomers, type CateringCustomer } from "@/lib/catering-ledger";
import { accountStats, type AccountStats } from "@/lib/catering-jobs";
import { dollars } from "@/lib/catering-api";
import { dayLabel } from "@/app/staff/staff-format";
import { readSession } from "@/lib/session";

const SORTS = [
  ["days", "Days since last order"],
  ["name", "Name"],
  ["spend", "Spend, 12 months"],
  ["jobs", "Jobs, 12 months"],
] as const;
type Sort = (typeof SORTS)[number][0];

/** Sprint 10.1: sorting by days since gives the call list, the longest-quiet client first; never-ordered clients last. */
function sorted(customers: CateringCustomer[], stats: Map<string, AccountStats>, sort: Sort): CateringCustomer[] {
  const of = (c: CateringCustomer) => stats.get(c.id);
  return [...customers].sort((a, b) => {
    if (sort === "name") return a.name.localeCompare(b.name);
    if (sort === "spend") return (of(b)?.spend12Cents ?? 0) - (of(a)?.spend12Cents ?? 0) || a.name.localeCompare(b.name);
    if (sort === "jobs") return (of(b)?.jobs12 ?? 0) - (of(a)?.jobs12 ?? 0) || a.name.localeCompare(b.name);
    return (of(b)?.daysSince ?? -1) - (of(a)?.daysSince ?? -1) || a.name.localeCompare(b.name);
  });
}

/** The business's customers (P2.3): they live in its Geek-Accounting workspace, and this list follows it as it changes. */
export async function AccountList({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; notice?: string | string[]; new?: string | string[]; sort?: string | string[] }>;
}) {
  const query = await searchParams;
  // New ▾ › Customer (Sprint 2.1) opens this page with the new-customer form ready.
  const startNew = query.new === "1";
  const search = typeof query.q === "string" ? query.q.trim() : "";
  const notice = typeof query.notice === "string" ? query.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const sort: Sort = SORTS.find(([value]) => value === query.sort)?.[0] ?? "days";
  const [customers, connected, stats] = await Promise.all([
    listCustomers(session.accessToken, search),
    customersConnected(session.accessToken),
    accountStats(session.accessToken),
  ]);
  if (!customers.ok) return <p role="alert">GeekAPI refused the customers ({customers.status}): {customers.detail}</p>;
  const byId = new Map((stats.ok ? stats.value : []).map((s) => [s.customerId, s]));
  const rows = sorted(customers.value, byId, sort);
  const canCreate = connected.ok && connected.value;
  return (
    <div className="flex flex-col gap-10">
      <StaffNotice notice={notice} />
      {canCreate ? null : <p role="status" className="text-sm"><ConnectBooksLink /></p>}
      <form method="get" className="flex flex-wrap items-end gap-2" role="search">
        <label className="grid gap-1 text-sm">
          Find a customer
          <input name="q" defaultValue={search} placeholder="Name, email or phone" className="h-10 w-72 rounded border border-black/10 px-2" />
        </label>
        <label className="grid gap-1 text-sm">
          Sort by
          <select name="sort" defaultValue={sort} className="h-10 rounded border border-black/10 px-2">
            {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Show</button>
        {search ? <Link href="/accounts" className="text-sm">Show all</Link> : null}
      </form>
      {customers.value.length === 0 ? (
        <p>{search ? `No customer matches “${search}”.` : "No customers yet. A phone order, a sent proposal, or the form below creates one."}</p>
      ) : (
        <>
          {stats.ok ? null : <p role="alert" className="text-sm">GeekAPI refused the account numbers ({stats.status}): {stats.detail}</p>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-black/60">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Main contact</th>
                  <th className="py-2 pr-3 text-right">Jobs (12 mo)</th>
                  <th className="py-2 pr-3 text-right">Spend (12 mo)</th>
                  <th className="py-2 pr-3">Last order</th>
                  <th className="py-2 pr-3 text-right">Days since</th>
                  <th className="py-2 pr-3">Terms</th>
                  <th className="py-2">Tax</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((customer) => {
                  const primary = customer.contacts.find((contact) => contact.isPrimary) ?? customer.contacts[0];
                  const figures = byId.get(customer.id);
                  const exempt = customer.settings.taxExempt
                    ? customer.settings.taxCertificateExpiresOn ? `Exempt until ${dayLabel(customer.settings.taxCertificateExpiresOn)}` : "Exempt"
                    : "Taxed";
                  return (
                    <tr key={customer.id} className="border-t border-black/10 align-top">
                      <td className="py-2 pr-3"><Link href={`/accounts/${customer.id}`} className="font-semibold text-[#0B162A]">{customer.name}</Link></td>
                      <td className="py-2 pr-3">{primary ? [primary.name, primary.phone].filter(Boolean).join(" · ") : "—"}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{figures?.jobs12 ?? 0}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">${dollars(figures?.spend12Cents ?? 0)}</td>
                      <td className="py-2 pr-3">{figures?.lastOrderOn ? dayLabel(figures.lastOrderOn) : "Never"}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{figures?.daysSince ?? "—"}</td>
                      <td className="py-2 pr-3">{customer.terms ?? "—"}{customer.settings.payLater ? " · pay later" : ""}</td>
                      <td className="py-2">{exempt}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      {canCreate ? (
        <section id="new-customer" className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-[#0B162A]">New customer</h2>
          <form action={createCustomer} className="grid gap-3 sm:max-w-md">
            <label className="grid gap-1 text-sm">
              Name (a company, or the person&apos;s own name)
              <input name="name" required autoFocus={startNew} className="h-10 rounded border border-black/10 px-2" />
            </label>
            <label className="grid gap-1 text-sm">
              Email
              <input name="email" type="email" className="h-10 rounded border border-black/10 px-2" />
            </label>
            <label className="grid gap-1 text-sm">
              Phone
              <input name="phone" className="h-10 rounded border border-black/10 px-2" />
            </label>
            <button type="submit" className="btn btn-primary w-fit">Create in Geek-Accounting</button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
