import "server-only";
import { cookies } from "next/headers";
import { readSession } from "@/lib/session";

export const SAMPLE_COOKIE = "oc_sample";

export type ViewMode = "demo" | "sample" | null;

export async function viewMode(): Promise<ViewMode> {
  const jar = await cookies();
  const session = await readSession(jar);
  if (session?.demo) return "demo";
  if (jar.get(SAMPLE_COOKIE)?.value === "1") return "sample";
  return null;
}

export async function sampleOn(): Promise<boolean> {
  return (await viewMode()) !== null;
}
