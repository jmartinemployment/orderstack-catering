"use server";

import { redirect } from "next/navigation";
import { acceptProposal } from "@/lib/catering-public";

export async function acceptLink(form: FormData) {
  const token = String(form.get("token") ?? "");
  const versionRaw = String(form.get("bookingVersion") ?? "");
  if (!/^[A-Za-z0-9_-]{43}$/.test(token) || !/^\d+$/.test(versionRaw)) {
    redirect("/p/missing");
  }
  const saved = await acceptProposal(token, Number(versionRaw));
  const message = saved.ok ? "This proposal is now a job." : saved.detail;
  redirect(`/p/${token}?notice=${encodeURIComponent(message.slice(0, 300))}`);
}
