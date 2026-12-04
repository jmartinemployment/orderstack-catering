import "server-only";
import { cookies } from "next/headers";
import { readSession } from "@/lib/session";

export const SAMPLE_COOKIE = "oc_sample";

export type ViewMode = "demo" | null;

export async function viewMode(): Promise<ViewMode> {
  const session = await readSession(await cookies());
  return session?.demo ? "demo" : null;
}

export async function sampleOn(): Promise<boolean> {
  return (await viewMode()) === "demo";
}
