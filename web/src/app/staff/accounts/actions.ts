"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { linkAccountToBooks, updateAccount } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";

function notice(id: string, message: string): never {
  redirect(`/accounts/${id}?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

function cents(raw: string): number | null {
  if (raw === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const [dollars, fraction = ""] = raw.split(".");
  return Number(dollars) * 100 + Number(fraction.padEnd(2, "0"));
}

export async function saveAccount(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/accounts?notice=That%20account%20is%20missing.");
  const session = await readSession(await cookies());
  if (!session) notice(id, "The staff session is missing. Sign in again.");
  const limit = cents(String(form.get("creditLimit") ?? "").trim());
  if (String(form.get("creditLimit") ?? "").trim() !== "" && limit === null) notice(id, "The credit limit is not an amount.");
  const expires = String(form.get("taxCertificateExpiresOn") ?? "").trim();
  if (expires !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(expires)) notice(id, "The certificate expiry is not a date.");
  const saved = await updateAccount(session.accessToken, id, {
    terms: String(form.get("terms") ?? "").trim() || null,
    creditLimitCents: limit,
    taxExempt: form.get("taxExempt") === "on",
    taxCertificate: String(form.get("taxCertificate") ?? "").trim() || null,
    taxCertificateExpiresOn: expires || null,
  });
  if (!saved.ok) notice(id, `GeekAPI refused the account (${saved.status}): ${saved.detail}`);
  notice(id, "The account terms are saved. A job revision was not changed.");
}

export async function linkToBooks(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/accounts?notice=That%20account%20is%20missing.");
  const session = await readSession(await cookies());
  if (!session) notice(id, "The staff session is missing. Sign in again.");
  const linked = await linkAccountToBooks(session.accessToken, id);
  if (!linked.ok) notice(id, `Geek Accounting did not take the customer (${linked.status}): ${linked.detail}`);
  notice(id, `This account bills to Geek Accounting customer ${linked.value.accountGoCustomerId ?? ""}.`.trim());
}
