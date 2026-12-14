import { savePackDefaultsAction, saveRoomAction } from "@/app/staff/settings/actions";
import { SERVICE_STYLES } from "@/lib/catering-api";
import type { PackDefaults, Room } from "@/lib/catering-jobs";

const field = "h-10 rounded border border-black/10 px-2";

/**
 * Settings › Papers, pack defaults (Sprint 8.5): what each service style always takes, as a count for every so many guests, rounded
 * up. The pack list adds each item's own equipment (Menu) to these.
 */
export function PackDefaultsForm({ defaults }: { defaults: PackDefaults }) {
  return (
    <form action={savePackDefaultsAction} className="grid gap-4">
      <p className="text-sm">What each service style always takes. &quot;1 Chafing dish for every 25 guests&quot; packs 2 for 40 guests.</p>
      {SERVICE_STYLES.map(([style, label]) => {
        const rows = [...(defaults.styles[style] ?? []), { name: "", quantity: 1, perGuests: 1 }, { name: "", quantity: 1, perGuests: 1 }];
        return (
          <fieldset key={style} className="grid gap-2">
            <legend className="mb-1 font-semibold">{label}</legend>
            {rows.map((row, i) => (
              <div key={i} className="flex flex-wrap items-end gap-2 text-sm">
                <label className="grid gap-1">Count
                  <input type="number" name={`${style}.${i}.quantity`} min={1} max={1000} defaultValue={row.quantity} className={`${field} w-20`} />
                </label>
                <label className="grid gap-1">What
                  <input name={`${style}.${i}.name`} maxLength={80} defaultValue={row.name} placeholder={i >= rows.length - 2 ? "Add something" : undefined} className={`${field} w-48`} />
                </label>
                <label className="grid gap-1">For every … guests
                  <input type="number" name={`${style}.${i}.per`} min={1} max={10000} defaultValue={row.perGuests} className={`${field} w-24`} />
                </label>
              </div>
            ))}
          </fieldset>
        );
      })}
      <p className="text-sm">Clear a name to remove that line.</p>
      <button type="submit" className="btn w-fit border border-black/15 bg-white text-[#0B162A]">Save pack defaults</button>
    </form>
  );
}

/**
 * Settings › Rooms (Sprint 8.4): the location's party rooms and how many each seats. A room turned off is no longer offered on a job;
 * a job that already holds it keeps it.
 */
export function RoomsSettings({ locationId, rooms }: { locationId: string; rooms: Room[] }) {
  return (
    <div className="grid gap-3">
      <p className="font-semibold">Party rooms</p>
      {rooms.length === 0 ? <p className="text-sm">No room yet. A party-room job picks one of these rooms.</p> : null}
      {rooms.map((room) => (
        <form key={room.id} action={saveRoomAction} className="flex flex-wrap items-end gap-2 text-sm">
          <input type="hidden" name="id" value={room.id} />
          <input type="hidden" name="locationId" value={locationId} />
          <label className="grid gap-1">Name
            <input name="name" required maxLength={60} defaultValue={room.name} className={`${field} w-44`} />
          </label>
          <label className="grid gap-1">Seats
            <input type="number" name="capacity" required min={1} max={10000} defaultValue={room.capacity} className={`${field} w-24`} />
          </label>
          <label className="flex h-10 items-center gap-2">
            <input type="checkbox" name="active" defaultChecked={room.active} /> Offered
          </label>
          <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Save room</button>
        </form>
      ))}
      <form action={saveRoomAction} className="flex flex-wrap items-end gap-2 text-sm">
        <input type="hidden" name="locationId" value={locationId} />
        <input type="hidden" name="active" value="on" />
        <label className="grid gap-1">New room
          <input name="name" required maxLength={60} placeholder="Patio" className={`${field} w-44`} />
        </label>
        <label className="grid gap-1">Seats
          <input type="number" name="capacity" required min={1} max={10000} placeholder="40" className={`${field} w-24`} />
        </label>
        <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Add room</button>
      </form>
    </div>
  );
}
