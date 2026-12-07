import "server-only";
import { isDemoAccount } from "@/lib/demo-account";
import { accountGoConfig, type AccountGoConfig } from "@/lib/env";

export type AccountGoBooks = {
  email: string;
  companyName: string;
  companySlug: string;
  booksUrl: string;
  clientsUrl: string;
  customers: AccountGoCustomer[];
  invoices: AccountGoInvoice[];
};

export type AccountGoCustomer = {
  id: string;
  name: string;
  email: string | null;
  balance: number | null;
};

export type AccountGoInvoice = {
  id: string;
  no: string | null;
  customerName: string;
  invoiceDate: string | null;
  posted: boolean;
};

export type AccountGoBooksResult =
  | { kind: "skipped" }
  | { kind: "unconfigured" }
  | { kind: "error"; detail: string }
  | { kind: "ok"; value: AccountGoBooks };

type CachedSession = { token: string; orgSlug: string; companyName: string; expiresAt: number };

let cachedSession: CachedSession | null = null;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

async function callJson(url: URL, init: RequestInit): Promise<{ ok: true; value: unknown } | { ok: false; status: number; detail: string }> {
  const response = await fetch(url, { ...init, cache: "no-store" });
  const text = (await response.text()).trim();
  if (!response.ok) {
    return { ok: false, status: response.status, detail: (text || `AccountGo answered ${response.status}.`).slice(0, 300) };
  }
  if (!text) return { ok: true, value: null };
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, status: 502, detail: "AccountGo returned something that is not JSON." };
  }
}

async function mintSession(config: AccountGoConfig): Promise<CachedSession> {
  const now = Date.now();
  if (cachedSession && cachedSession.expiresAt > now + 30_000) return cachedSession;
  const minted = await callJson(new URL("/api/integrations/catering/session", `${config.apiUrl}/`), {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Catering-Integration-Key": config.integrationKey,
    },
    body: JSON.stringify({ email: config.actorEmail }),
  });
  if (!minted.ok) throw new Error(`AccountGo session failed (${minted.status}): ${minted.detail}`);
  const body = asRecord(minted.value);
  const token = asString(body?.accessToken);
  if (!token) throw new Error("AccountGo session did not include an access token.");
  const orgs = Array.isArray(body?.organizations) ? body.organizations : [];
  const match =
    orgs.map(asRecord).find((org) => asString(org?.slug) === config.orgSlug) ??
    orgs.map(asRecord).find((org) => asString(org?.slug) != null) ??
    null;
  const orgSlug = asString(match?.slug) ?? config.orgSlug;
  const companyName = asString(match?.name) ?? orgSlug;
  cachedSession = { token, orgSlug, companyName, expiresAt: now + 10 * 60 * 1000 };
  return cachedSession;
}

async function authed(config: AccountGoConfig, session: CachedSession, path: string): Promise<unknown> {
  const result = await callJson(new URL(path, `${config.apiUrl}/`), {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${session.token}`,
      "X-AccountGo-Org": session.orgSlug,
    },
  });
  if (!result.ok) throw new Error(`AccountGo ${path} failed (${result.status}): ${result.detail}`);
  return result.value;
}

function readCustomers(value: unknown): AccountGoCustomer[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(asRecord)
    .filter((row): row is Record<string, unknown> => row != null)
    .map((row) => ({
      id: asString(row.id) ?? "",
      name: asString(row.name) ?? "Customer",
      email: asString(row.email),
      balance: asNumber(row.balance),
    }))
    .filter((row) => row.id.length > 0);
}

function readInvoices(value: unknown): AccountGoInvoice[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(asRecord)
    .filter((row): row is Record<string, unknown> => row != null)
    .map((row) => ({
      id: asString(row.id) ?? "",
      no: asString(row.no),
      customerName: asString(row.customerName) ?? "Unknown",
      invoiceDate: asString(row.invoiceDate),
      posted: row.posted === true,
    }))
    .filter((row) => row.id.length > 0)
    .slice(0, 8);
}

export async function loadDemoBooks(user: { email?: string; name?: string }): Promise<AccountGoBooksResult> {
  if (!isDemoAccount(user)) return { kind: "skipped" };
  const config = accountGoConfig();
  if (!config) return { kind: "unconfigured" };
  try {
    const session = await mintSession(config);
    const [customers, invoices] = await Promise.all([
      authed(config, session, "/api/Sales/Customers"),
      authed(config, session, "/api/Sales/SalesInvoices"),
    ]);
    return {
      kind: "ok",
      value: {
        email: config.actorEmail,
        companyName: session.companyName,
        companySlug: session.orgSlug,
        booksUrl: `${config.webUrl}/org/${session.orgSlug}/sales`,
        clientsUrl: `${config.webUrl}/org/${session.orgSlug}/sales/clients`,
        customers: readCustomers(customers),
        invoices: readInvoices(invoices),
      },
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : "AccountGo did not answer.";
    return { kind: "error", detail: detail.slice(0, 300) };
  }
}
