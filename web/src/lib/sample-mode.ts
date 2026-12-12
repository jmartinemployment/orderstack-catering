import "server-only";
import { cookies } from "next/headers";
import { activeBusiness, DEMO_BUSINESS_ID } from "@/lib/active-business";
import { readSession } from "@/lib/session";

export const SAMPLE_COOKIE = "oc_sample";

export type ViewMode = "demo" | null;

/** Sample data is served only to the demo login acting for the demo business, so a real business never falls back to it (P1.1). */
export async function viewMode(): Promise<ViewMode> {
  const session = await readSession(await cookies());
  if (!session?.demo) return null;
  return (await activeBusiness(session.accessToken)) === DEMO_BUSINESS_ID ? "demo" : null;
}

export async function sampleOn(): Promise<boolean> {
  return (await viewMode()) === "demo";
}
