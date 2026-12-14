import { saveEquipmentAction } from "@/app/staff/menu/actions";
import type { CateringItem } from "@/lib/catering-api";

const field = "h-10 rounded border border-black/15 px-2";

/**
 * Sprint 8.5: what an item needs packed, as a count for every so many ordered, rounded up ("1 Tongs for every 1 ordered"). The pack list
 * adds these to the service style's pack defaults (Settings › Papers). Saved on its own, so it never races the item's own save.
 */
export function EquipmentForm({ item, back }: { item: CateringItem; back: string }) {
  const rows = [...(item.equipment ?? []), { name: "", quantity: 1, perUnits: 1 }, { name: "", quantity: 1, perUnits: 1 }];
  return (
    <form action={saveEquipmentAction} className="grid gap-3">
      <input type="hidden" name="itemId" value={item.id} />
      <input type="hidden" name="back" value={back} />
      <p className="text-sm font-bold uppercase tracking-wide text-black/60">Equipment to pack</p>
      {rows.map((row, i) => (
        <div key={i} className="flex flex-wrap items-end gap-2 text-sm">
          <label className="grid gap-1">Count
            <input type="number" name={`eq.${i}.quantity`} min={1} max={1000} defaultValue={row.quantity} className={`${field} w-20`} />
          </label>
          <label className="grid gap-1">What
            <input name={`eq.${i}.name`} maxLength={80} defaultValue={row.name} placeholder={row.name ? undefined : "Tongs"} className={`${field} w-40`} />
          </label>
          <label className="grid gap-1">For every … ordered
            <input type="number" name={`eq.${i}.per`} min={1} max={10000} defaultValue={row.perUnits} className={`${field} w-24`} />
          </label>
        </div>
      ))}
      <p className="text-sm">Clear a name to remove that line.</p>
      <button type="submit" className="btn w-fit border border-black/15 bg-white text-[#0B162A]">Save equipment</button>
    </form>
  );
}
