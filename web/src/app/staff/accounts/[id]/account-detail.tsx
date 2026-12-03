import { cookies } from "next/headers";
import { saveAccount } from "@/app/staff/accounts/actions";
import { dollars } from "@/lib/catering-api";
import { getAccount } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";

export async function AccountDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const notice = typeof query.notice === "string" ? query.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const account = await getAccount(session.accessToken, id);
  if (!account.ok) return <p role="alert">GeekAPI refused the account ({account.status}): {account.detail}</p>;
  const row = account.value;
  const limit = row.creditLimitCents === null ? "" : (row.creditLimitCents / 100).toFixed(2);
  return (
    <form action={saveAccount} className="grid gap-3">
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      <input type="hidden" name="id" value={row.id} />
      <p className="text-sm">{row.name}{row.billingEmail ? ` · ${row.billingEmail}` : ""}</p>
      <label className="grid gap-1 text-sm">
        Terms
        <textarea name="terms" defaultValue={row.terms ?? ""} rows={3} className="rounded border border-black/10 px-2 py-1 dark:border-white/15" />
      </label>
      <label className="grid gap-1 text-sm">
        Credit limit
        <input name="creditLimit" defaultValue={limit} inputMode="decimal" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="taxExempt" defaultChecked={row.taxExempt} />
        Tax-exempt
      </label>
      <label className="grid gap-1 text-sm">
        Certificate
        <input name="taxCertificate" defaultValue={row.taxCertificate ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <label className="grid gap-1 text-sm">
        Certificate expiry
        <input type="date" name="taxCertificateExpiresOn" defaultValue={row.taxCertificateExpiresOn ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <p className="text-sm text-zinc-500">{row.creditLimitCents === null ? "No credit limit." : `Limit ${dollars(row.creditLimitCents)}.`}</p>
      <button type="submit" className="h-10 w-fit rounded-full bg-foreground px-4 text-sm text-background">Save account</button>
    </form>
  );
}
