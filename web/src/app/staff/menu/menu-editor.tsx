import { cookies } from "next/headers";
import { createMenuItem, updateMenuItem } from "@/app/staff/menu/actions";
import { dollars, listItems, listLocations, type CateringItem } from "@/lib/catering-api";
import { sampleMenu } from "@/lib/sample-book";
import { sampleOn } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";

export async function MenuEditor({ searchParams }: { searchParams: Promise<{ notice?: string | string[] }> }) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;

  const locations = await listLocations(session.accessToken);
  if (!locations.ok) {
    return (
      <p role="alert">
        GeekAPI refused the location list ({locations.status}): {locations.detail}
      </p>
    );
  }
  if (locations.value.length === 0) {
    return <p role="alert">GeekAPI returned no catering locations. The menu cannot be edited until a location exists.</p>;
  }

  if (await sampleOn()) {
    return (
      <div className="flex flex-col gap-10">
        {locations.value.map((location) => {
          const cards = sampleMenu(location.id);
          const categories = [...new Set(cards.map((card) => card.category))];
          return (
            <section key={location.id} className="flex flex-col gap-6">
              <h2 className="font-[var(--font-sora)] text-2xl font-black leading-[0.95] text-[#0B162A]">{location.name}</h2>
              {categories.map((category) => (
                <div key={category}>
                  <h3 className="font-semibold text-[#0B162A]">{category}</h3>
                  <ul className="border-t border-black/10">
                    {cards.filter((card) => card.category === category).map((card) => (
                      <li key={card.id} className="flex items-baseline justify-between gap-6 border-b border-black/10 py-3">
                        <span className="font-semibold text-[#0B162A]">{card.name}</span>
                        <span className="shrink-0">${dollars(card.unitPriceCents)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          );
        })}
      </div>
    );
  }

  const groups = await Promise.all(
    locations.value.map(async (location) => ({ location, items: await listItems(session.accessToken, location.id) })),
  );

  return (
    <div className="flex flex-col gap-10">
      {notice ? (
        <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">
          {notice}
        </p>
      ) : null}
      {groups.map(({ location, items }) => (
        <section key={location.id} className="flex flex-col gap-4">
          <h2 className="font-[var(--font-sora)] text-2xl font-black leading-[0.95] text-[#0B162A]">{location.name}</h2>
          {!items.ok ? (
            <p role="alert">
              GeekAPI refused the menu ({items.status}): {items.detail}
            </p>
          ) : (
            items.value.map((item) => <ItemForm key={`${item.id}-${item.version}`} item={item} />)
          )}
          <CreateForm locationId={location.id} />
        </section>
      ))}
    </div>
  );
}

function ItemForm({ item }: { item: CateringItem }) {
  return (
    <form action={updateMenuItem} className="grid gap-3 rounded border border-black/10 p-4 dark:border-white/15">
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="version" value={item.version} />
      <input type="hidden" name="locationId" value={item.locationId} />
      <Fields
        name={item.name}
        pricingMode={item.pricingMode}
        servings={item.servings}
        leadTimeMinutes={item.leadTimeMinutes}
        minQty={item.minQty}
        maxQty={item.maxQty}
        unitPrice={dollars(item.unitPriceCents)}
      />
      <button type="submit" className="h-10 w-fit rounded-full bg-foreground px-4 text-sm text-background">
        Save {item.name}
      </button>
    </form>
  );
}

function CreateForm({ locationId }: { locationId: string }) {
  return (
    <form action={createMenuItem} className="grid gap-3 rounded border border-dashed border-black/15 p-4 dark:border-white/20">
      <h3 className="font-medium">New item</h3>
      <input type="hidden" name="locationId" value={locationId} />
      <Fields name="" pricingMode="per_person" servings={1} leadTimeMinutes={0} minQty={null} maxQty={null} unitPrice="" />
      <button type="submit" className="h-10 w-fit rounded-full border border-black/10 px-4 text-sm dark:border-white/15">
        Add item
      </button>
    </form>
  );
}

function Fields({
  name,
  pricingMode,
  servings,
  leadTimeMinutes,
  minQty,
  maxQty,
  unitPrice,
}: {
  name: string;
  pricingMode: "per_person" | "fixed";
  servings: number | null;
  leadTimeMinutes: number;
  minQty: number | null;
  maxQty: number | null;
  unitPrice: string;
}) {
  return (
    <>
      <label className="grid gap-1 text-sm">
        Name
        <input name="name" defaultValue={name} required className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <label className="grid gap-1 text-sm">
        Pricing
        <select name="pricingMode" defaultValue={pricingMode} className="h-10 rounded border border-black/10 px-2 dark:border-white/15">
          <option value="per_person">Per person</option>
          <option value="fixed">Fixed</option>
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Servings (required for per person, blank for fixed)
        <input
          name="servings"
          defaultValue={servings ?? ""}
          inputMode="numeric"
          className="h-10 rounded border border-black/10 px-2 dark:border-white/15"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Lead time (minutes)
        <input
          name="leadTimeMinutes"
          defaultValue={leadTimeMinutes}
          required
          inputMode="numeric"
          className="h-10 rounded border border-black/10 px-2 dark:border-white/15"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Minimum quantity
        <input name="minQty" defaultValue={minQty ?? ""} inputMode="numeric" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <label className="grid gap-1 text-sm">
        Maximum quantity
        <input name="maxQty" defaultValue={maxQty ?? ""} inputMode="numeric" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <label className="grid gap-1 text-sm">
        Unit price (dollars)
        <input name="unitPrice" defaultValue={unitPrice} required inputMode="decimal" className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
    </>
  );
}
