"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  createZone,
  deleteZone,
  parseFileRetention,
  parseLocationWrite,
  parseZoneWrite,
  setFileRetention,
  updateLocation,
} from "@/lib/catering-api";
import { readSession } from "@/lib/session";

function notice(message: string): never {
  redirect(`/settings?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

async function accessToken(): Promise<string> {
  const session = await readSession(await cookies());
  if (!session) notice("The staff session is missing. Sign in again.");
  return session.accessToken;
}

export async function saveLocation(form: FormData) {
  const id = String(form.get("id") ?? "");
  const versionRaw = String(form.get("version") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notice("The location id is missing.");
  if (!/^\d+$/.test(versionRaw)) notice("The location version is missing. Reload settings.");
  const parsed = parseLocationWrite(form);
  if (!parsed.ok) notice(parsed.detail);
  const saved = await updateLocation(await accessToken(), id, Number(versionRaw), parsed.value);
  if (!saved.ok && saved.status === 409) notice("That save was refused because the location changed. Reload settings.");
  if (!saved.ok) notice(`GeekAPI refused the location (${saved.status}): ${saved.detail}`);
  notice(`Saved ${saved.value.name}.`);
}

export async function addZone(form: FormData) {
  const parsed = parseZoneWrite(form);
  if (!parsed.ok) notice(parsed.detail);
  const saved = await createZone(await accessToken(), parsed.value);
  if (!saved.ok) notice(`GeekAPI refused the zone (${saved.status}): ${saved.detail}`);
  notice(`Saved zone ${saved.value.name}.`);
}

export async function removeZone(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notice("The zone id is missing.");
  const removed = await deleteZone(await accessToken(), id);
  if (!removed.ok) notice(`GeekAPI refused the zone removal (${removed.status}): ${removed.detail}`);
  notice(`Removed zone ${removed.value.name}.`);
}

export async function saveFileRetention(form: FormData) {
  const parsed = parseFileRetention(form);
  if (!parsed.ok) notice(parsed.detail);
  const saved = await setFileRetention(await accessToken(), parsed.value);
  if (!saved.ok) notice(`GeekAPI refused the file retention (${saved.status}): ${saved.detail}`);
  notice(
    saved.value.days === null
      ? "Delivery photos and signatures are kept until you set a period."
      : `Delivery photos and signatures are now deleted ${saved.value.days} days after upload.`,
  );
}
