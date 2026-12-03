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
    <ul className="flex flex-col gap-2 text-sm">
      {accounts.value.map((account) => (
        <li key={account.id}>
          <Link href={`/accounts/${account.id}`} className="underline">{account.name}</Link>
          {account.taxExempt ? " · tax-exempt" : ""}
        </li>
      ))}
    </ul>
  );
}
