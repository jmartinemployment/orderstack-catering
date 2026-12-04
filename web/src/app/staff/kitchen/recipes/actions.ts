"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { listLocations } from "@/lib/catering-api";
import { saveRecipe, saveStation } from "@/lib/catering-production";
import { readSession } from "@/lib/session";

function back(message: string): never {
  redirect(`/kitchen/recipes?notice=${encodeURIComponent(message.slice(0, 300))}`);
}

async function locationId(accessToken: string, form: FormData): Promise<string> {
  const locations = await listLocations(accessToken);
  if (!locations.ok) back(`GeekAPI refused the locations (${locations.status}): ${locations.detail}`);
  const chosen = String(form.get("locationId") ?? "").trim();
  if (/^[0-9a-f-]{36}$/i.test(chosen) && locations.value.some((location) => location.id === chosen)) return chosen;
  if (locations.value.length !== 1) back("Choose the restaurant this station belongs to.");
  return locations.value[0].id;
}

export async function saveStationForm(form: FormData) {
  const session = await readSession(await cookies());
  if (!session) back("The staff session is missing. Sign in again.");
  const name = String(form.get("name") ?? "").trim();
  const sortRaw = String(form.get("sortOrder") ?? "").trim();
  if (name.length === 0) back("A station needs a name.");
  if (!/^-?\d+$/.test(sortRaw)) back("The station order is not a whole number.");
  const idRaw = String(form.get("id") ?? "").trim();
  if (idRaw !== "" && !/^[0-9a-f-]{36}$/i.test(idRaw)) back("That station is missing. Reload the page.");
  const locationIdValue = await locationId(session.accessToken, form);
  const saved = await saveStation(session.accessToken, {
    id: idRaw || undefined,
    locationId: locationIdValue,
    name,
    sortOrder: Number(sortRaw),
  });
  if (!saved.ok) back(`GeekAPI refused the station (${saved.status}): ${saved.detail}`);
  back(`Saved station ${saved.value.name}.`);
}

export async function saveRecipeForm(form: FormData) {
  const session = await readSession(await cookies());
  if (!session) back("The staff session is missing. Sign in again.");
  const itemId = String(form.get("cateringItemId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(itemId)) back("That menu item is missing. Reload the page.");
  const name = String(form.get("name") ?? "").trim();
  if (name.length === 0) back("A recipe needs a name.");
  const names = form.getAll("prepName").map((value) => String(value));
  const quantities = form.getAll("prepQuantity").map((value) => String(value).trim());
  const units = form.getAll("prepUnit").map((value) => String(value).trim());
  const stations = form.getAll("prepStation").map((value) => String(value));
  if (names.length !== quantities.length || names.length !== units.length || names.length !== stations.length) {
    back("The prep rows did not arrive together. Reload the page.");
  }
  const prepItems = [];
  for (let i = 0; i < names.length; i++) {
    const prepName = names[i].trim();
    const quantity = quantities[i];
    const unit = units[i];
    const stationId = stations[i];
    const blank = prepName === "" && quantity === "" && unit === "" && stationId === "";
    if (blank) continue;
    if (prepName === "" || unit === "" || !/^[0-9a-f-]{36}$/i.test(stationId) || !/^\d+(\.\d{1,3})?$/.test(quantity) || !(Number(quantity) > 0)) {
      back(`Prep row ${i + 1} needs a name, a quantity, a unit, and a station.`);
    }
    prepItems.push({
      stationId,
      name: prepName,
      quantityPerUnit: Number(quantity),
      unit,
      sortOrder: prepItems.length,
    });
  }
  if (prepItems.length === 0) back("A recipe needs at least one prep item.");
  const locationIdValue = await locationId(session.accessToken, form);
  const saved = await saveRecipe(session.accessToken, {
    locationId: locationIdValue,
    cateringItemId: itemId,
    name,
    prepItems,
  });
  if (!saved.ok) back(`GeekAPI refused the recipe (${saved.status}): ${saved.detail}`);
  back(`Saved recipe ${saved.value.name}.`);
}
