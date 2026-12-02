"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createItem, parseMenuWrite, updateItem } from "@/lib/catering-api";
import { readSession } from "@/lib/session";

function notice(message: string): never {
  redirect(`/menu?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

async function accessToken(): Promise<string> {
  const session = await readSession(await cookies());
  if (!session) notice("The staff session is missing. Sign in again.");
  return session.accessToken;
}

export async function createMenuItem(form: FormData) {
  const parsed = parseMenuWrite(form);
  if (!parsed.ok) notice(parsed.detail);
  const saved = await createItem(await accessToken(), parsed.value);
  if (!saved.ok) notice(`GeekAPI refused the new item (${saved.status}): ${saved.detail}`);
  notice(`Saved ${saved.value.name}.`);
}

export async function updateMenuItem(form: FormData) {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notice("The menu item id is missing.");
  if (!/^\d+$/.test(versionRaw)) notice("The item version is missing. Reload the menu.");
  const parsed = parseMenuWrite(form);
  if (!parsed.ok) notice(parsed.detail);
  const saved = await updateItem(await accessToken(), id, Number(versionRaw), parsed.value);
  if (!saved.ok && saved.status === 409) {
    notice("That save was refused because the item changed. The form now shows the current row.");
  }
  if (!saved.ok) notice(`GeekAPI refused the save (${saved.status}): ${saved.detail}`);
  notice(`Saved ${saved.value.name}.`);
}
