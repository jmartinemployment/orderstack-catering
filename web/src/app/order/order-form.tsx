import { EventFields } from "@/app/staff/event-form";
import { placeGuestOrder } from "@/app/order/actions";
import { publicMenu, publicZones } from "@/lib/catering-public";

export async function OrderForm({ searchParams }: { searchParams: Promise<{ notice?: string | string[] }> }) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const menu = await publicMenu();
  if (!menu.ok) return <p role="alert">GeekAPI refused the menu ({menu.status}): {menu.detail}</p>;
  const zones = await publicZones();
  return (
    <form action={placeGuestOrder} className="grid gap-3">
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      {!zones.ok ? <p role="alert">GeekAPI refused the zones ({zones.status}): {zones.detail}</p> : null}
      <EventFields items={menu.value} zones={zones.ok ? zones.value : []} />
      <button type="submit" className="h-10 w-fit rounded-full bg-foreground px-4 text-sm text-background">Place order</button>
    </form>
  );
}
