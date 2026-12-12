import Link from "next/link";
import { TIME_ZONE_MISSING } from "@/lib/local-time";

/** Shown in place of times while a location has no time zone (1.1): nothing assumes one. */
export function TimeZoneNotice({ names }: { names: string[] }) {
  return (
    <p role="alert" className="border border-[#8C2703]/30 px-3 py-2 text-[#8C2703]">
      {names.length > 0 ? `${names.join(", ")}: ` : ""}
      {TIME_ZONE_MISSING}{" "}
      <Link href="/settings" className="font-semibold">Open Settings</Link>
    </p>
  );
}
