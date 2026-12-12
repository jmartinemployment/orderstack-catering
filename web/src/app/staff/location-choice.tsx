import Link from "next/link";
import type { CateringLocation } from "@/lib/catering-api";

/** Shown when the business has several locations and none is chosen yet. */
export function LocationChoice({ path, locations }: { path: string; locations: CateringLocation[] }) {
  return (
    <div className="grid gap-2">
      <p className="font-semibold">Which location is this for?</p>
      <ul className="grid gap-1">
        {locations.map((l) => (
          <li key={l.id}>
            <Link href={`${path}?location=${l.id}`} className="underline">
              {l.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
