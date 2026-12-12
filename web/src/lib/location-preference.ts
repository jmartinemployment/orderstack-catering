import "server-only";
import { cookies } from "next/headers";

/** The location the staff frame's switcher chose (Sprint 2.1); a page's ?location= still wins. */
export const LOCATION_COOKIE = "oc_location";

export async function preferredLocationId(chosen?: string | null): Promise<string | null> {
  if (chosen) return chosen;
  const value = (await cookies()).get(LOCATION_COOKIE)?.value ?? null;
  return value && /^[0-9a-f-]{36}$/i.test(value) ? value : null;
}
