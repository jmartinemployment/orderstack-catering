import Link from "next/link";
import { cookies } from "next/headers";
import { listAccounts } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";

export async function AccountList() {
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const accounts = await listAccounts(session.accessToken);
  if (!accounts.ok) return <p role="alert">GeekAPI refused the accounts ({accounts.status}): {accounts.detail}</p>;
  if (accounts.value.length === 0) return <p>No accounts yet. A phone order or a quote creates one.</p>;
  return (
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
  );
}
