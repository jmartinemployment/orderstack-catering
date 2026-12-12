import { timeZoneChoices } from "@/lib/local-time";

/** A location's IANA time zone (1.1). Every time Geek-Cater shows for the location is in this zone. */
export function TimeZoneSelect({ defaultValue, required }: { defaultValue?: string | null; required?: boolean }) {
  return (
    <select
      name="timeZone"
      required={required}
      defaultValue={defaultValue ?? ""}
      className="h-10 rounded border border-black/10 bg-white px-2"
    >
      {defaultValue ? null : <option value="">Choose a time zone</option>}
      {timeZoneChoices().map((zone) => (
        <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>
      ))}
    </select>
  );
}
