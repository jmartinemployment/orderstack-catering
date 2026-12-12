import Link from "next/link";
import type { GuestBusiness } from "@/lib/catering-public";

/** A guest picks the location when the business has several (P1.3). */
export function GuestLocationChoice({ path, business }: { path: string; business: GuestBusiness }) {
  return (
    <div className="grid gap-2">
      <p className="font-semibold">Which {business.brand.displayName} location?</p>
      <ul className="grid gap-1">
        {business.locations.map((l) => (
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
