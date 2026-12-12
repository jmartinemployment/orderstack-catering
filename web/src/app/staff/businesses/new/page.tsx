import { Suspense } from "react";
import { createBusinessAction } from "@/app/staff/businesses/actions";
import { StaffPage } from "@/app/staff/staff-page";
import { TimeZoneSelect } from "@/app/staff/time-zone-select";

async function Notice({ searchParams }: { searchParams: Promise<{ notice?: string | string[] }> }) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  return notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm">{notice}</p> : null;
}

export default function NewBusinessPage({ searchParams }: { searchParams: Promise<{ notice?: string | string[] }> }) {
  return (
    <StaffPage title="New business" lede="Your business gets its own web address, and you become its admin.">
      <form action={createBusinessAction} className="grid max-w-xl gap-4">
        <Suspense fallback={null}>
          <Notice searchParams={searchParams} />
        </Suspense>
        <label className="grid gap-1">
          <span className="font-semibold">Business name</span>
          <input name="name" required maxLength={120} className="rounded border border-black/20 px-3 py-2" />
        </label>
        <label className="grid gap-1">
          <span className="font-semibold">Web address</span>
          <span className="text-sm">Lowercase letters, digits, and hyphens. Guests order at this-name.geek-cater.geekatyourspot.com.</span>
          <input
            name="slug"
            required
            minLength={2}
            maxLength={42}
            pattern="[a-z0-9]([a-z0-9-]*[a-z0-9])?"
            className="rounded border border-black/20 px-3 py-2"
          />
        </label>
        <label className="grid gap-1">
          <span className="font-semibold">First location</span>
          <input name="locationName" required maxLength={120} className="rounded border border-black/20 px-3 py-2" />
        </label>
        <label className="grid gap-1">
          <span className="font-semibold">Its time zone</span>
          <TimeZoneSelect required />
        </label>
        <button type="submit" className="w-fit rounded bg-[#C83803] px-4 py-2 font-semibold text-white">
          Create business
        </button>
      </form>
    </StaffPage>
  );
}
