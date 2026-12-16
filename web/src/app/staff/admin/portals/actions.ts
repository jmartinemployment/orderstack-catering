"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { provisionPortal } from "@/lib/catering-portal";
import { isSuperUser } from "@/lib/memberships";
import { readSession } from "@/lib/session";

function back(message: string): never {
  redirect(`/admin/portals?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

export async function provisionPortalAction(form: FormData) {
  const session = await readSession(await cookies());
  if (!session || !isSuperUser(session.accessToken, session.user.roles)) {
    back("Only platform SuperUsers can provision new portals.");
  }
  const name = String(form.get("name") ?? "").trim();
  const slug = String(form.get("slug") ?? "").trim().toLowerCase();
  const locationName = String(form.get("locationName") ?? "Main Kitchen").trim();
  const timeZone = String(form.get("timeZone") ?? "America/New_York").trim();
  const ownerEmail = String(form.get("ownerEmail") ?? "").trim() || null;

  if (!name || !slug) back("Business name and slug are required.");
  const res = await provisionPortal(session.accessToken, {
    name,
    slug,
    locationName,
    timeZone,
    ownerEmail,
  });
  if (!res.ok) back(res.detail);
  back(`Provisioned portal "${res.value.business.name}" (${res.value.business.slug}) with starter pages and default configuration.`);
}
