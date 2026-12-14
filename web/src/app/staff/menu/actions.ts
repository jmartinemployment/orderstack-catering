"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  createItem,
  parseMenuWrite,
  startMenuPhotoUpload,
  updateBusinessSettings,
  updateItem,
  type CateringItem,
  type MenuWrite,
} from "@/lib/catering-api";
import { readSession } from "@/lib/session";
import { saveItemEquipment } from "@/lib/catering-jobs";

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/**
 * What a save tells the item editor (Sprint 2.3). A stale save (someone saved the item first) comes back with the current row and the
 * person's own values, so the editor keeps their edits beside what is saved now.
 */
export type MenuSaveState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "conflict"; message: string; current: CateringItem; submitted: MenuWrite };

function back(path: string, message: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}notice=${encodeURIComponent(message.slice(0, 300))}`);
}

export async function saveMenuItem(_previous: MenuSaveState, form: FormData): Promise<MenuSaveState> {
  const session = await readSession(await cookies());
  if (!session) return { status: "error", message: "The staff session is missing. Sign in again." };
  const parsed = parseMenuWrite(form);
  if (!parsed.ok) return { status: "error", message: parsed.detail };
  const id = String(form.get("id") ?? "");
  const list = `/menu?location=${parsed.value.locationId}`;

  if (!id) {
    const created = await createItem(session.accessToken, parsed.value);
    if (!created.ok) return { status: "error", message: `GeekAPI refused the new item (${created.status}): ${created.detail}` };
    back(list, `Saved ${created.value.name}.`);
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { status: "error", message: "The menu item id is missing." };
  const versionRaw = String(form.get("version") ?? "");
  if (!/^\d+$/.test(versionRaw)) return { status: "error", message: "The item version is missing. Reload the menu." };

  const saved = await updateItem(session.accessToken, id, Number(versionRaw), parsed.value);
  if (!saved.ok && saved.status === 409) {
    if (saved.current) {
      return {
        status: "conflict",
        message: "Someone saved this item while you were editing. Your changes are kept below, with what is saved now beside each field.",
        current: saved.current,
        submitted: parsed.value,
      };
    }
    return { status: "error", message: "Someone saved this item while you were editing. Reload it and try again." };
  }
  if (!saved.ok) return { status: "error", message: `GeekAPI refused the save (${saved.status}): ${saved.detail}` };
  back(list, `Saved ${saved.value.name}.`);
}

/** Step one of a photo upload: a signed PUT link for an image of this type. The editor then keeps the key with the item. */
export async function beginMenuPhotoUpload(contentType: string): Promise<{ ok: true; key: string; uploadUrl: string } | { ok: false; detail: string }> {
  if (!(PHOTO_TYPES as readonly string[]).includes(contentType)) return { ok: false, detail: "A photo is a JPEG, PNG or WebP image." };
  const session = await readSession(await cookies());
  if (!session) return { ok: false, detail: "The staff session is missing. Sign in again." };
  const started = await startMenuPhotoUpload(session.accessToken, contentType);
  return started.ok ? { ok: true, key: started.value.key, uploadUrl: started.value.uploadUrl } : { ok: false, detail: started.detail };
}

/** Settings › Lists (Sprint 2.3): the allergen list menu items use. */
export async function saveAllergenList(form: FormData) {
  const list = String(form.get("allergenList") ?? "");
  if (list !== "us" && list !== "uk_eu") back("/settings", "Choose the US or the UK and EU allergen list.");
  const session = await readSession(await cookies());
  if (!session) back("/settings", "The staff session is missing. Sign in again.");
  const saved = await updateBusinessSettings(session.accessToken, { name: null, logoKey: null, proposalTerms: null, allergenList: list });
  if (!saved.ok) back("/settings", `GeekAPI refused the allergen list (${saved.status}): ${saved.detail}`);
  back("/settings", list === "us" ? "Menu items now use the nine US major allergens." : "Menu items now use the 14 UK and EU allergens.");
}

/** Sprint 8.5: what an item needs packed, for every so many ordered. A line with no name is dropped. */
export async function saveEquipmentAction(form: FormData) {
  const raw = String(form.get("back") ?? "/menu");
  const path = raw.startsWith("/menu") ? raw : "/menu";
  const itemId = String(form.get("itemId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(itemId)) back(path, "That item is missing.");
  const session = await readSession(await cookies());
  if (!session) back(path, "The staff session is missing. Sign in again.");
  const equipment: { name: string; quantity: number; perUnits: number }[] = [];
  for (let i = 0; form.has(`eq.${i}.name`); i += 1) {
    const name = String(form.get(`eq.${i}.name`) ?? "").trim();
    if (!name) continue;
    equipment.push({ name, quantity: Number(form.get(`eq.${i}.quantity`)), perUnits: Number(form.get(`eq.${i}.per`)) });
  }
  const saved = await saveItemEquipment(session.accessToken, itemId, equipment);
  if (!saved.ok) back(path, saved.status === 400 ? saved.detail : `GeekAPI refused the equipment (${saved.status}): ${saved.detail}`);
  back(path, saved.value.length === 0 ? "This item needs nothing packed." : `Equipment saved: ${saved.value.map((e) => e.name).join(", ")}.`);
}
