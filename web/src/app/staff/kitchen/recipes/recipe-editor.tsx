import { cookies } from "next/headers";
import { saveRecipeForm, saveStationForm } from "@/app/staff/kitchen/recipes/actions";
import { listItems, listLocations, type CateringItem } from "@/lib/catering-api";
import { listRecipes, listStations, type CateringRecipe, type CateringStation } from "@/lib/catering-production";
import { readSession } from "@/lib/session";

const slots = [0, 1, 2, 3, 4, 5];

export async function RecipeEditor({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const locations = await listLocations(session.accessToken);
  if (!locations.ok) return <p role="alert">GeekAPI refused the locations ({locations.status}): {locations.detail}</p>;
  if (locations.value.length === 0) return <p role="alert">Catering has no location.</p>;
  const groups = await Promise.all(locations.value.map(async (location) => {
    const [stations, recipes, items] = await Promise.all([
      listStations(session.accessToken, location.id),
      listRecipes(session.accessToken, location.id),
      listItems(session.accessToken, location.id),
    ]);
    return { location, stations, recipes, items };
  }));
  return (
    <div className="flex flex-col gap-10">
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      {groups.map((group) => (
        <LocationRecipes key={group.location.id} name={group.location.name} locationId={group.location.id} stations={group.stations} recipes={group.recipes} items={group.items} filled={session.demo === true} />
      ))}
    </div>
  );
}

function LocationRecipes({
  filled = false,
  name,
  locationId,
  stations,
  recipes,
  items,
}: {
  filled?: boolean;
  name: string;
  locationId: string;
  stations: Awaited<ReturnType<typeof listStations>>;
  recipes: Awaited<ReturnType<typeof listRecipes>>;
  items: Awaited<ReturnType<typeof listItems>>;
}) {
  if (!stations.ok) return <p role="alert">GeekAPI refused the stations ({stations.status}): {stations.detail}</p>;
  if (!recipes.ok) return <p role="alert">GeekAPI refused the recipes ({recipes.status}): {recipes.detail}</p>;
  if (!items.ok) return <p role="alert">GeekAPI refused the menu ({items.status}): {items.detail}</p>;
  return <LocationRecipeForms filled={filled} name={name} locationId={locationId} stations={stations.value} recipes={recipes.value} items={items.value} />;
}

function LocationRecipeForms({
  filled = false,
  name,
  locationId,
  stations,
  recipes,
  items,
}: {
  filled?: boolean;
  name: string;
  locationId: string;
  stations: CateringStation[];
  recipes: CateringRecipe[];
  items: CateringItem[];
}) {
  const recipeByItem = new Map(recipes.map((recipe) => [recipe.cateringItemId, recipe]));
  return (
    <section className="flex flex-col gap-8">
      <h2 className="font-[var(--font-sora)] text-2xl font-black leading-[0.95] text-[#0B162A]">{name}</h2>
      <form action={saveStationForm} className="grid gap-3 rounded border border-black/10 p-4 dark:border-white/15">
        <h3 className="text-lg font-medium">New station</h3>
        <input type="hidden" name="locationId" value={locationId} />
        <label className="grid gap-1 text-sm">
          Name
          <input name="name" required defaultValue={filled ? "Pastry" : ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
        </label>
        <label className="grid gap-1 text-sm">
          Order
          <input name="sortOrder" defaultValue={filled ? "6" : "0"} inputMode="numeric" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
        </label>
        <button type="submit" className="h-10 rounded bg-black px-3 text-sm text-white dark:bg-white dark:text-black">Save station</button>
      </form>
      {stations.length === 0 ? <p>No stations yet. A recipe needs one.</p> : null}
      <ul className="flex flex-col gap-3">
        {stations.map((station) => (
          <li key={station.id}>
            <form action={saveStationForm} className="grid gap-2 rounded border border-black/10 p-3 dark:border-white/15 sm:grid-cols-[1fr_6rem_auto]">
              <input type="hidden" name="locationId" value={locationId} />
              <input type="hidden" name="id" value={station.id} />
              <input name="name" defaultValue={station.name} aria-label={`${station.name} name`} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
              <input name="sortOrder" defaultValue={station.sortOrder} aria-label={`${station.name} order`} inputMode="numeric" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
              <button type="submit" className="h-10 rounded border border-black/15 px-3 text-sm dark:border-white/20">Save</button>
            </form>
          </li>
        ))}
      </ul>
      {items.map((item) => {
        const recipe = recipeByItem.get(item.id);
        const prep = recipe?.prepItems ?? [];
        return (
          <form key={item.id} action={saveRecipeForm} className="grid gap-3 rounded border border-black/10 p-4 dark:border-white/15">
            <h2 className="text-lg font-medium">{item.name}</h2>
            <input type="hidden" name="locationId" value={locationId} />
            <input type="hidden" name="cateringItemId" value={item.id} />
            <label className="grid gap-1 text-sm">
              Recipe name
              <input name="name" defaultValue={recipe?.name ?? item.name} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
            </label>
            {slots.map((slot) => {
              const row = prep[slot];
              return (
                <div key={slot} className="grid gap-2 sm:grid-cols-[1fr_6rem_6rem_1fr]">
                  <input name="prepName" defaultValue={row?.name ?? ""} placeholder="Prep item" aria-label={`${item.name} prep ${slot + 1} name`} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
                  <input name="prepQuantity" defaultValue={row ? String(row.quantityPerUnit) : ""} placeholder="Qty" inputMode="decimal" aria-label={`${item.name} prep ${slot + 1} quantity`} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
                  <input name="prepUnit" defaultValue={row?.unit ?? ""} placeholder="Unit" aria-label={`${item.name} prep ${slot + 1} unit`} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
                  <select name="prepStation" defaultValue={row?.stationId ?? ""} aria-label={`${item.name} prep ${slot + 1} station`} className="h-10 rounded border border-black/10 px-2 dark:border-white/15">
                    <option value="">Station</option>
                    {stations.map((station) => (
                      <option key={station.id} value={station.id}>{station.name}</option>
                    ))}
                  </select>
                </div>
              );
            })}
            <button type="submit" className="h-10 rounded bg-black px-3 text-sm text-white dark:bg-white dark:text-black">Save recipe</button>
          </form>
        );
      })}
    </section>
  );
}
