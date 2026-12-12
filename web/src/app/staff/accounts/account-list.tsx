import Link from "next/link";
import { cookies } from "next/headers";
import { createCustomer } from "@/app/staff/accounts/actions";
import { ConnectBooksLink, StaffNotice } from "@/app/staff/connect-books-notice";
import { customersConnected, listCustomers } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";

/** The business's customers (P2.3): they live in its Geek-Accounting workspace, and this list follows it as it changes. */
export async function AccountList({ searchParams }: { searchParams: Promise<{ q?: string | string[]; notice?: string | string[]; new?: string | string[] }> }) {
  const query = await searchParams;
  // New ▾ › Customer (Sprint 2.1) opens this page with the new-customer form ready.
  const startNew = query.new === "1";
  const search = typeof query.q === "string" ? query.q.trim() : "";
  const notice = typeof query.notice === "string" ? query.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const [customers, connected] = await Promise.all([listCustomers(session.accessToken, search), customersConnected(session.accessToken)]);
  if (!customers.ok) return <p role="alert">GeekAPI refused the customers ({customers.status}): {customers.detail}</p>;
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
        <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Search</button>
        {search ? <Link href="/accounts" className="text-sm">Show all</Link> : null}
      </form>
      {customers.value.length === 0 ? (
        <p>{search ? `No customer matches “${search}”.` : "No customers yet. A phone order, a sent proposal, or the form below creates one."}</p>
      ) : (
        <ul className="border-t border-black/10">
          {customers.value.map((customer) => {
            const primary = customer.contacts.find((contact) => contact.isPrimary) ?? customer.contacts[0];
            return (
              <li key={customer.id} className="border-b border-black/10">
                <Link href={`/accounts/${customer.id}`} className="flex items-baseline justify-between gap-6 py-3 no-underline">
                  <span>
                    <span className="font-semibold text-[#0B162A]">{customer.name}</span>
                    {primary && primary.name !== customer.name ? <span className="ml-2 text-sm">{primary.name}</span> : null}
                  </span>
                  <span className="shrink-0 text-sm">
                    {[customer.settings.taxExempt ? "Tax-exempt" : null, customer.settings.payLater ? "Pay later" : null, customer.terms]
                      .filter(Boolean)
                      .join(" · ") || "Taxed"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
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
