import type { CateringDeliveryZone, CateringItem } from "@/lib/catering-api";
import { dollars } from "@/lib/catering-api";
import type { CateringLine } from "@/lib/catering-jobs";

const styles = [
  ["pickup", "Pickup"],
  ["drop_off", "Drop-off"],
  ["buffet", "Buffet"],
  ["plated", "Plated"],
  ["on_site", "On-site"],
  ["party_room", "Party room"],
] as const;

export function EventFields({
  items,
  selected,
  defaults,
  includeContactSource,
  eventOnly,
  showPeople = true,
  zones,
}: {
  items: CateringItem[];
  selected?: CateringLine[];
  defaults?: {
    accountName?: string | null;
    contactName?: string | null;
    guestCount?: number;
    serviceStyle?: string;
    venue?: string;
    dietaryNotes?: string | null;
    contactEmail?: string | null;
    contactPhone?: string | null;
    source?: string | null;
    notes?: string | null;
    deliveryZoneId?: string | null;
    kitchenReadyAt?: string;
    driverPickupAt?: string;
    deliverByAt?: string;
    serveEndAt?: string;
  };
  includeContactSource?: boolean;
  eventOnly?: boolean;
  showPeople?: boolean;
  zones?: CateringDeliveryZone[];
}) {
  const chosen = new Map((selected ?? []).map((line) => [line.cateringItemId, line]));
  return (
    <>
      {eventOnly || !showPeople ? null : (
        <>
      <label className="grid gap-1 text-sm">
        Account name
        <input name="accountName" defaultValue={defaults?.accountName ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <label className="grid gap-1 text-sm">
        Contact name
        <input name="contactName" defaultValue={defaults?.contactName ?? ""} required={includeContactSource} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <label className="grid gap-1 text-sm">
        Contact email
        <input name="contactEmail" type="email" defaultValue={defaults?.contactEmail ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <label className="grid gap-1 text-sm">
        Contact phone
        <input name="contactPhone" defaultValue={defaults?.contactPhone ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
        </>
      )}
      {includeContactSource ? (
        <>
          <label className="grid gap-1 text-sm">
            Lead source
            <input name="source" defaultValue={defaults?.source ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
          </label>
          <label className="grid gap-1 text-sm">
            Notes
            <input name="notes" defaultValue={defaults?.notes ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
          </label>
        </>
      ) : null}
      <label className="grid gap-1 text-sm">
        Service
        <select name="serviceStyle" defaultValue={defaults?.serviceStyle ?? "drop_off"} className="h-10 rounded border border-black/10 px-2 dark:border-white/15">
          {styles.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      {zones && zones.length > 0 ? (
        <label className="grid gap-1 text-sm">
          Delivery zone
          <select name="deliveryZoneId" defaultValue={defaults?.deliveryZoneId ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15">
            <option value="">No zone</option>
            {zones.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.name} · minimum ${dollars(zone.minimumSubtotalCents)} · fee ${dollars(zone.feeCents)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <label className="grid gap-1 text-sm">
        Guest count
        <input name="guestCount" type="number" min={1} required defaultValue={defaults?.guestCount ?? 1} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <label className="grid gap-1 text-sm">
        Venue
        <input name="venue" required defaultValue={defaults?.venue ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <label className="grid gap-1 text-sm">
        Dietary notes
        <input name="dietaryNotes" defaultValue={defaults?.dietaryNotes ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <Clock name="kitchenReadyAt" label="Kitchen-ready (UTC)" defaultValue={defaults?.kitchenReadyAt} />
      <Clock name="driverPickupAt" label="Driver pickup (UTC)" defaultValue={defaults?.driverPickupAt} />
      <Clock name="deliverByAt" label="Deliver by (UTC)" defaultValue={defaults?.deliverByAt} />
      <Clock name="serveEndAt" label="Serve end (UTC)" defaultValue={defaults?.serveEndAt} />
      {eventOnly ? null : (
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Menu</legend>
          <p className="text-sm text-zinc-500">Per-person quantities follow the guest count. A fixed item keeps the quantity you type and the menu price at save.</p>
          {items.map((item) => {
            const existing = chosen.get(item.id);
            return (
              <label key={item.id} className="flex items-center justify-between gap-3 text-sm">
                <span>
                  {item.name} · {item.pricingMode === "per_person" ? `per person, serves ${item.servings}` : "fixed"} · ${dollars(item.unitPriceCents)}
                </span>
                {item.pricingMode === "per_person" ? (
                  <input type="checkbox" name={`per-${item.id}`} defaultChecked={existing !== undefined} />
                ) : (
                  <input
                    name={`fixed-${item.id}`}
                    inputMode="numeric"
                    placeholder="Qty"
                    defaultValue={existing?.quantity ?? ""}
                    className="h-10 w-20 rounded border border-black/10 px-2 dark:border-white/15"
                  />
                )}
              </label>
            );
          })}
        </fieldset>
      )}
    </>
  );
}

function Clock({ name, label, defaultValue }: { name: string; label: string; defaultValue?: string }) {
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <input name={name} type="datetime-local" required defaultValue={defaultValue ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
    </label>
  );
}
