import "server-only";
import { cookies } from "next/headers";

export const SAMPLE_COOKIE = "oc_sample";

export async function sampleOn(): Promise<boolean> {
  const jar = await cookies();
  return jar.get(SAMPLE_COOKIE)?.value === "1";
}
