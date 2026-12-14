import Link from "next/link";
import { cookies } from "next/headers";
import { ItemEditor } from "@/app/staff/menu/item-editor";
import { EquipmentForm } from "@/app/staff/menu/equipment-form";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { activeScopes } from "@/lib/active-business";
import { chooseLocation, dollars, getMenuLists, listItems, listLocations, type CateringItem } from "@/lib/catering-api";
import { preferredLocationId } from "@/lib/location-preference";
import { readSession } from "@/lib/session";

type Params = { notice?: string | string[]; location?: string | string[]; q?: string | string[]; storefront?: string | string[]; inactive?: string | string[]; edit?: string | string[] };

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

function pricing(item: CateringItem): string {
  return item.pricingMode === "per_person" ? `Per person · serves ${item.servings ?? 1}` : "Fixed";
}

function leadTime(minutes: number): string {
  if (minutes === 0) return "None";
  if (minutes % 1440 === 0) return `${minutes / 1440} d`;
  if (minutes >= 60) return `${Math.round((minutes / 60) * 10) / 10} h`;
  return `${minutes} min`;
}

/**
 * /menu (Sprint 2.3): the location's items grouped by category, with search and filters for "On storefront" and "Inactive". An admin
 * opens an item (or a new one) in the editor; everyone else reads.
 */
export async function MenuEditor({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;

  const locations = await listLocations(session.accessToken);
  if (!locations.ok) return <p role="alert">GeekAPI refused the location list ({locations.status}): {locations.detail}</p>;
  if (locations.value.length === 0) return <p role="alert">GeekAPI returned no catering locations. The menu cannot be edited until a location exists.</p>;
  const location = chooseLocation(locations.value, await preferredLocationId(one(params.location) ?? null)) ?? locations.value[0];

  // Sales and kitchen read the menu; only catering.admin edits it (GeekAPI refuses their writes either way).
  const canEdit = (await activeScopes(session.accessToken)).has("catering.admin");
  const [items, lists] = await Promise.all([listItems(session.accessToken, location.id), getMenuLists(session.accessToken)]);
  if (!items.ok) return <p role="alert">GeekAPI refused the menu ({items.status}): {items.detail}</p>;
  const allergenLabel = new Map((lists.ok ? lists.value.allergens : []).map((a) => [a.key, a.label]));

  const q = (one(params.q) ?? "").trim().toLowerCase();
  const storefrontOnly = one(params.storefront) === "1";
  const showInactive = one(params.inactive) === "1";
  const shown = items.value.filter((item) =>
    (showInactive ? item.active === false : item.active !== false)
    && (!storefrontOnly || item.onStorefront !== false)
    && (!q || [item.name, item.category, item.description].some((v) => v?.toLowerCase().includes(q))));
  const byCategory = new Map<string, CateringItem[]>();
  for (const item of shown.sort((a, b) => a.name.localeCompare(b.name))) {
    const key = item.category?.trim() || "Uncategorized";
    byCategory.set(key, [...(byCategory.get(key) ?? []), item]);
  }
  const categories = [...byCategory.keys()].sort((a, b) => (a === "Uncategorized" ? 1 : b === "Uncategorized" ? -1 : a.localeCompare(b)));
  const editing = one(params.edit);
  const current = editing && editing !== "new" ? items.value.find((item) => item.id === editing) ?? null : null;
  const base = (extra: Record<string, string>) => {
    const query = new URLSearchParams({ location: location.id, ...(q ? { q } : {}), ...(storefrontOnly ? { storefront: "1" } : {}), ...(showInactive ? { inactive: "1" } : {}), ...extra });
    return `/menu?${query.toString()}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <StaffNotice notice={one(params.notice) ?? null} />
      <form method="get" className="flex flex-wrap items-end gap-3" role="search">
        <input type="hidden" name="location" value={location.id} />
        <label className="grid gap-1 text-sm">
          Search the menu
          <input name="q" defaultValue={one(params.q) ?? ""} placeholder="Name, category or description" className="h-10 w-64 rounded border border-black/15 px-2" />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="storefront" value="1" defaultChecked={storefrontOnly} />
          On storefront
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="inactive" value="1" defaultChecked={showInactive} />
          Inactive
        </label>
        <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Show</button>
        {canEdit ? <Link href={base({ edit: "new" })} className="btn btn-primary ml-auto no-underline">+ New item</Link> : null}
      </form>
      <p className="text-sm">{location.name}: {shown.length} {shown.length === 1 ? "item" : "items"}{showInactive ? " not offered" : ""}.</p>

      {categories.length === 0 ? <p>{q ? `No item matches “${q}”.` : "No items here yet."}</p> : null}
      {categories.map((category) => (
        <section key={category} className="flex flex-col gap-2">
          <h2 className="font-[var(--font-sora)] text-xl font-black text-[#0B162A]">{category}</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-black/60">
                <tr>
                  <th className="py-2 pr-3"><span className="sr-only">Photo</span></th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Pricing</th>
                  <th className="py-2 pr-3 text-right">Price</th>
                  <th className="py-2 pr-3">Lead time</th>
                  <th className="py-2 pr-3">Min / max</th>
                  <th className="py-2 pr-3">Allergens</th>
                  <th className="py-2">Storefront</th>
                </tr>
              </thead>
              <tbody>
                {byCategory.get(category)!.map((item) => (
                  <tr key={item.id} className="border-t border-black/10">
                    <td className="py-2 pr-3">
                      {item.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed link to the business's own photo
                        <img src={item.photoUrl} alt="" className="h-10 w-10 rounded object-cover" />
                      ) : (
                        <span className="block h-10 w-10 rounded bg-black/5" aria-hidden />
                      )}
                    </td>
                    <td className="py-2 pr-3">
                      {canEdit ? (
                        <Link href={base({ edit: item.id })} className="font-semibold text-[#0B162A]">{item.name}</Link>
                      ) : (
                        <span className="font-semibold text-[#0B162A]">{item.name}</span>
                      )}
                      {item.dietaryTags?.length ? <span className="block text-xs text-black/60">{item.dietaryTags.map((t) => t.replace("_", "-")).join(", ")}</span> : null}
                    </td>
                    <td className="py-2 pr-3">{pricing(item)}</td>
                    <td className="py-2 pr-3 text-right">${dollars(item.unitPriceCents)}</td>
                    <td className="py-2 pr-3">{leadTime(item.leadTimeMinutes)}</td>
                    <td className="py-2 pr-3">{item.minQty ?? "—"} / {item.maxQty ?? "—"}</td>
                    <td className="py-2 pr-3">
                      {item.allergens?.length ? (
                        <span className="flex flex-wrap gap-1">
                          {item.allergens.map((a) => (
                            <span key={a} title={allergenLabel.get(a) ?? a} className="rounded bg-[#C83803]/10 px-1.5 text-xs font-semibold text-[#8a2702]">
                              {(allergenLabel.get(a) ?? a).split(" ")[0]}
                            </span>
                          ))}
                        </span>
                      ) : "None"}
                    </td>
                    <td className="py-2">{item.onStorefront === false ? "Off" : "On"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {canEdit && editing && lists.ok && (editing === "new" || current) ? (
        <ItemEditor
          key={current ? `${current.id}-${current.version}` : "new"}
          item={current}
          locationId={location.id}
          lists={lists.value}
          categories={[...new Set(items.value.map((i) => i.category).filter((c): c is string => !!c))].sort()}
          closeHref={base({})}
          after={current ? <EquipmentForm item={current} back={base({ edit: current.id })} /> : null}
        />
      ) : null}
    </div>
  );
}
