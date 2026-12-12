import "server-only";
import { businessHeader } from "@/lib/active-business";
import { oauthConfig } from "@/lib/env";

export interface MyBusiness {
  id: string;
  name: string;
  slug: string;
  scopes: string[];
}

export type BusinessResult<T> = { ok: true; value: T } | { ok: false; status: number; detail: string };

async function detail(response: Response): Promise<string> {
  const text = (await response.text()).trim();
  return text ? text.slice(0, 300) : `GeekAPI answered ${response.status}.`;
}

/** The businesses in the person's token, named, with their scopes in each. */
export async function listMyBusinesses(accessToken: string): Promise<BusinessResult<MyBusiness[]>> {
  const response = await fetch(new URL("/api/catering/businesses/mine", `${oauthConfig.geekApiUrl}/`), {
    headers: { Accept: "application/json", Authorization: `Bearer ${accessToken}`, ...(await businessHeader(accessToken)) },
    cache: "no-store",
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await detail(response) };
  return { ok: true, value: (await response.json()) as MyBusiness[] };
}

/** Creates a business and its first location; GeekAPI records the caller as its catering.admin in GeekOAuth. */
export async function createBusiness(
  accessToken: string,
  write: { name: string; slug: string; locationName: string; timeZone: string },
): Promise<BusinessResult<{ business: { id: string; name: string } }>> {
  const response = await fetch(new URL("/api/catering/businesses", `${oauthConfig.geekApiUrl}/`), {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(write),
    cache: "no-store",
  });
  if (!response.ok) return { ok: false, status: response.status, detail: await detail(response) };
  return { ok: true, value: (await response.json()) as { business: { id: string; name: string } } };
}
