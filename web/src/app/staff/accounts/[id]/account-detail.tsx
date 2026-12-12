import { cookies } from "next/headers";
import { linkToBooks, saveAccount } from "@/app/staff/accounts/actions";
import { dollars } from "@/lib/catering-api";
import { getAccount } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";
import { SheetHeading } from "@/app/staff/staff-ticket";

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
    <div className="flex flex-col gap-8">
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      <div className="border-l-4 border-brand-blue pl-4">
        <p className="font-[var(--font-sora)] text-3xl font-black leading-[0.95] text-[#0B162A]">{row.name}</p>
        <p className="mt-2">{row.billingEmail || "No billing email"}</p>
        <p className="mt-1 text-sm">
          {row.taxExempt ? "Tax-exempt" : "Taxed"}
          {row.creditLimitCents === null ? ", no credit limit" : `, limit $${dollars(row.creditLimitCents)}`}
        </p>
      </div>
      <section className="flex flex-col gap-4">
        <SheetHeading>Terms</SheetHeading>
        <form action={saveAccount} className="grid gap-3">
          <input type="hidden" name="id" value={row.id} />
          <label className="grid gap-1 text-sm">
            Terms
            <textarea name="terms" defaultValue={row.terms ?? ""} rows={3} className="rounded border border-black/10 px-2 py-1" />
          </label>
          <label className="grid gap-1 text-sm">
            Credit limit
            <input name="creditLimit" defaultValue={limit} inputMode="decimal" className="h-10 rounded border border-black/10 px-2" />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="taxExempt" defaultChecked={row.taxExempt} />
            Tax-exempt
          </label>
          <label className="grid gap-1 text-sm">
            Certificate
            <input name="taxCertificate" defaultValue={row.taxCertificate ?? ""} className="h-10 rounded border border-black/10 px-2" />
          </label>
          <label className="grid gap-1 text-sm">
            Certificate expiry
            <input type="date" name="taxCertificateExpiresOn" defaultValue={row.taxCertificateExpiresOn ?? ""} className="h-10 rounded border border-black/10 px-2" />
          </label>
          <p className="text-sm">An expired certificate does not remove tax. An empty credit limit is not a limit.</p>
          <button type="submit" className="btn btn-primary w-fit">Save account</button>
        </form>
      </section>
      <section className="flex flex-col gap-4">
        <SheetHeading>Geek-Accounting</SheetHeading>
        {row.accountGoCustomerId ? (
          <p>This account bills to Geek-Accounting customer <span className="font-semibold text-[#0B162A]">{row.accountGoCustomerId}</span>.</p>
        ) : (
          <form action={linkToBooks} className="flex flex-col gap-2">
            <input type="hidden" name="id" value={row.id} />
            <p className="text-sm">This account is not a Geek-Accounting customer yet. Sending a job&apos;s invoice also creates it.</p>
            <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A] w-fit">Create the customer in Geek-Accounting</button>
          </form>
        )}
      </section>
    </div>
  );
}
