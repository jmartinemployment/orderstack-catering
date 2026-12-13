import type { CateringDeliveryZone, CateringItem } from "@/lib/catering-api";
import { dollars, SERVICE_STYLES as styles } from "@/lib/catering-api";
import type { CateringLine, EventNotes } from "@/lib/catering-jobs";
import type { ClockRules } from "@/lib/clock-rules";
import { ClockStrip } from "@/app/staff/clock-strip";
import { CustomerPicker } from "@/app/staff/customer-picker";
import { LineEditor } from "@/app/staff/line-editor";
import { NotesFields } from "@/app/staff/notes-fields";
import type { CateringCustomer } from "@/lib/catering-ledger";

export function EventFields({
  items,
  selected,
  defaults,
  includeContactSource,
  eventOnly,
  showPeople = true,
  zones,
  clockRules,
  customers,
  defaultCustomerId,
  allergens,
  sources,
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
    eventNotes?: EventNotes | null;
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
  /** When given (the job form and /jobs/new, 1.2), the clocks are a strip that derives three of them from deliver-by. */
  clockRules?: ClockRules | null;
  /** The business's Geek-Accounting customers to choose from (P2.3); absent when it has not connected Geek-Accounting. */
  customers?: CateringCustomer[] | null;
  defaultCustomerId?: string | null;
  /** The business's allergen list, to tag a dietary need (Sprint 2.5). */
  allergens?: { key: string; label: string }[];
  /** Sprint 7.1: the business's lead sources (Settings › Lists); without them the source is typed. */
  sources?: string[];
}) {
  return (
    <>
      {eventOnly || !showPeople ? null : (
        <>
      {customers ? <CustomerPicker customers={customers} defaultCustomerId={defaultCustomerId} /> : null}
      <label className="grid gap-1 text-sm">
        {customers ? "New customer: company (leave empty for a person)" : "Company"}
        <input name="accountName" defaultValue={defaults?.accountName ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
      </label>
      <label className="grid gap-1 text-sm">
        Contact name
        <input name="contactName" defaultValue={defaults?.contactName ?? ""} required={includeContactSource && !customers} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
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
            {sources && sources.length > 0 ? (
              <select name="source" defaultValue={defaults?.source && sources.includes(defaults.source) ? defaults.source : ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15">
                <option value="">Not recorded</option>
                {sources.map((source) => <option key={source} value={source}>{source}</option>)}
              </select>
            ) : (
              <input name="source" defaultValue={defaults?.source ?? ""} className="h-10 rounded border border-black/10 px-2 dark:border-white/15" />
            )}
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
      <NotesFields kitchenNote={defaults?.dietaryNotes} notes={defaults?.eventNotes} allergens={allergens} />
      {clockRules ? (
        <ClockStrip
          rules={clockRules}
          initialStyle={defaults?.serviceStyle ?? "drop_off"}
          initialZoneId={defaults?.deliveryZoneId ?? null}
          initial={{
            kitchenReadyAt: defaults?.kitchenReadyAt ?? "",
            driverPickupAt: defaults?.driverPickupAt ?? "",
            deliverByAt: defaults?.deliverByAt ?? "",
            serveEndAt: defaults?.serveEndAt ?? "",
          }}
        />
      ) : (
        <>
          <Clock name="kitchenReadyAt" label="Kitchen ready" defaultValue={defaults?.kitchenReadyAt} />
          <Clock name="driverPickupAt" label="Driver pickup" defaultValue={defaults?.driverPickupAt} />
          <Clock name="deliverByAt" label="Deliver by" defaultValue={defaults?.deliverByAt} />
          <Clock name="serveEndAt" label="Serve end" defaultValue={defaults?.serveEndAt} />
        </>
      )}
      {eventOnly ? null : (
        <LineEditor items={items} selected={selected} initialGuests={defaults?.guestCount ?? 1} zones={zones} />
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
