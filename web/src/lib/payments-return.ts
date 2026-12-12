import "server-only";
import { headers } from "next/headers";

/** Where Geek-POS and PayPal send the admin back: this staff host's /settings/payments (an origin the business registered with Geek-POS). */
export async function paymentsReturnUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("staff.localhost") ? "http" : "https");
  return `${proto}://${host}/settings/payments`;
}
