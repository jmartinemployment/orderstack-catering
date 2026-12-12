import Link from "next/link";
import { cookies } from "next/headers";
import { loadDemoBooks } from "@/lib/accountgo";
import { listAccounts } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";
import { SheetHeading } from "@/app/staff/staff-ticket";

function money(value: number | null): string {
  if (value == null) return "";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function day(value: string | null): string {
  if (!value) return "";
  const stamp = value.slice(0, 10);
  return stamp.length === 10 ? stamp : value;
}

export async function AccountList() {
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const [accounts, books] = await Promise.all([
    listAccounts(session.accessToken),
    loadDemoBooks(session.user),
  ]);
  if (!accounts.ok) return <p role="alert">GeekAPI refused the accounts ({accounts.status}): {accounts.detail}</p>;
  return (
    <div className="flex flex-col gap-10">
      {accounts.value.length === 0 ? (
        <p>No accounts yet. A phone order or a quote creates one.</p>
      ) : (
        <ul className="border-t border-black/10">
          {accounts.value.map((account) => (
            <li key={account.id} className="border-b border-black/10">
              <Link href={`/accounts/${account.id}`} className="flex items-baseline justify-between gap-6 py-3 no-underline">
                <span className="font-semibold text-[#0B162A]">{account.name}</span>
                <span className="shrink-0 text-sm">{account.taxExempt ? "Tax-exempt" : "Taxed"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {books.kind === "error" ? (
        <p role="alert">Geek-Accounting refused the books: {books.detail}</p>
      ) : null}
      {books.kind === "ok" ? (
        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <SheetHeading>Geek-Accounting</SheetHeading>
              <p className="mt-1 text-sm">
                Signed in as {books.value.email} on {books.value.companyName}.
              </p>
            </div>
            <a href={books.value.booksUrl} className="text-sm font-semibold text-[#C83803] no-underline">
              Open books
            </a>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#0B162A]">Clients</p>
            {books.value.customers.length === 0 ? (
              <p className="mt-2 text-sm">No clients in these books yet.</p>
            ) : (
              <ul className="mt-2 border-t border-black/10">
                {books.value.customers.map((customer) => (
                  <li key={customer.id} className="flex items-baseline justify-between gap-6 border-b border-black/10 py-2 text-sm">
                    <a href={books.value.clientsUrl} className="font-semibold text-[#0B162A] no-underline">
                      {customer.name}
                    </a>
                    <span className="shrink-0">{customer.balance == null ? (customer.email || "") : money(customer.balance)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-[#0B162A]">Invoices</p>
            {books.value.invoices.length === 0 ? (
              <p className="mt-2 text-sm">No sales invoices yet.</p>
            ) : (
              <ul className="mt-2 border-t border-black/10">
                {books.value.invoices.map((invoice) => (
                  <li key={invoice.id} className="flex items-baseline justify-between gap-6 border-b border-black/10 py-2 text-sm">
                    <span className="font-semibold text-[#0B162A]">
                      {invoice.no || invoice.id} · {invoice.customerName}
                    </span>
                    <span className="shrink-0">{invoice.posted ? "Posted" : "Draft"}{day(invoice.invoiceDate) ? ` · ${day(invoice.invoiceDate)}` : ""}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}
