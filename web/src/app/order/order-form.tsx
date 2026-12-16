import Link from "next/link";
import { notFound } from "next/navigation";
import { GuestLocationChoice } from "@/app/guest-location";
import { PortalShell } from "@/components/portal/portal-shell";
import { cookies } from "next/headers";
import { Storefront, type StorefrontClient, type StorefrontStart } from "@/app/order/storefront";
import { myClientLogin } from "@/lib/catering-clients";
import { guestLocation, guestOrder, publicBusiness, publicMenu, publicSpecialMenus, publicZones } from "@/lib/catering-public";
import { readSession } from "@/lib/session";
import { localDay, todayIn, toLocalInput } from "@/lib/local-time";

/** A week after a local date ("2026-12-18" → "2026-12-25"). */
function weekAfter(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 7);
  return d.toISOString().slice(0, 10);
}

/** A signed-in person who is no caterer's client yet: the caterer's own link is the way in. */
function NoCaterer() {
  return (
    <PortalShell brand={null} nav={false} account>
      <section className="grid max-w-xl gap-3">
        <h1 className="text-2xl font-semibold">Which caterer?</h1>
        <p>You&apos;re signed in, but not as a client of a caterer yet. Open the link your caterer gave you, or the invitation they emailed, to join them.</p>
      </section>
    </PortalShell>
  );
}

/**
 * /order for the signed-in person's caterer. A client orders as their own account: their details are filled in, and a house account pays
 * on invoice without a code. "Order again" (?again=link) starts from that order: the same service, place, guests and cart, one week later
 * at the same time. Nothing here names a staff field or a system.
 */
export async function OrderForm({ searchParams }: { searchParams: Promise<{ location?: string | string[]; again?: string | string[]; menu?: string | string[] }> }) {
  const params = await searchParams;
  const session = await readSession(await cookies());
  const business = await publicBusiness();
  if (!business.ok && business.status === 404) {
    if (session) return <NoCaterer />;
    notFound();
  }
  if (!business.ok) {
    return <PortalShell brand={null} account={session !== null}><p role="alert">Ordering is not available right now. Please try again in a moment, or call us.</p></PortalShell>;
  }
  const brand = business.value.brand;
  if (business.value.orderingOpen === false) {
    return (
      <PortalShell brand={brand} account={session !== null}>
        <p role="status">Online ordering isn&apos;t open yet. Call us or <Link href="/quote" className="underline">request a quote</Link>.</p>
      </PortalShell>
    );
  }

  const again = typeof params.again === "string" ? await guestOrder(params.again) : null;
  const previous = again?.ok ? again.value : null;
  const chosen = previous?.locationId ?? (typeof params.location === "string" ? params.location : null);
  const locationId = guestLocation(business.value, chosen);
  if (!locationId) return <PortalShell brand={brand} account={session !== null}><GuestLocationChoice path="/order" business={business.value} /></PortalShell>;
  const location = business.value.locations.find((place) => place.id === locationId)!;
  if (!location.timeZone) {
    return <PortalShell brand={brand} account={session !== null}><p role="status">Online ordering isn&apos;t open yet. Call us or <Link href="/quote" className="underline">request a quote</Link>.</p></PortalShell>;
  }
  // Sprint 5.8: a special menu's own link shows only that menu, only on its dates.
  const slug = typeof params.menu === "string" && /^[a-z0-9-]{2,42}$/i.test(params.menu) ? params.menu.toLowerCase() : null;
  const [menu, zones, specials] = await Promise.all([publicMenu(locationId, slug), publicZones(locationId), publicSpecialMenus(locationId)]);
  if (slug && !menu.ok && menu.status === 404) {
    return <PortalShell brand={brand} account={session !== null}><p role="status">That menu isn&apos;t offered any more. <Link href="/order" className="underline">See the menu</Link>.</p></PortalShell>;
  }
  const special = slug && specials.ok ? specials.value.find((m) => m.slug === slug) ?? null : null;
  if (!menu.ok) return <PortalShell brand={brand} account={session !== null}><p role="alert">The menu is not available right now. Please try again in a moment, or call us.</p></PortalShell>;

  let start: StorefrontStart | null = null;
  if (previous) {
    const date = localDay(previous.deliverByAt, location.timeZone);
    const zip = previous.venue.match(/(\d{5})(?:-\d{4})?\s*$/)?.[1] ?? "";
    start = {
      delivery: previous.delivery,
      address: previous.delivery ? previous.venue.replace(/,?\s*\d{5}(?:-\d{4})?\s*$/, "") : "",
      zip,
      date: weekAfter(date),
      time: toLocalInput(previous.deliverByAt, location.timeZone).slice(11, 16),
      guests: previous.guestCount,
      cart: previous.lines.map((line) => ({
        itemId: line.cateringItemId,
        quantity: line.quantity,
        picks: line.choices.map((c) => ({ groupId: c.groupId, optionIds: c.picks.map((p) => p.id) })),
      })),
      againNumber: previous.number,
    };
  }

  // The portal: a client's own sign-in, so checkout knows who is ordering and how they may pay.
  const me = session ? await myClientLogin(session.accessToken) : null;
  const client: StorefrontClient | null = me?.ok
    ? { name: me.value.name, email: me.value.email, phone: me.value.phone, company: me.value.customerName ?? me.value.company, payLater: me.value.payLater }
    : null;

  return (
    <PortalShell brand={brand} account={session !== null}>
      <Storefront
        client={client}
        locationId={locationId}
        timeZone={location.timeZone}
        today={todayIn(location.timeZone)}
        styles={location.onlineStyles ?? ["pickup", "drop_off"]}
        leadHours={location.leadHours ?? 24}
        cardPayments={business.value.cardPayments === true}
        businessName={brand.displayName}
        items={menu.value.map((item) => ({
          id: item.id,
          name: item.name,
          category: item.category ?? null,
          description: item.description ?? null,
          photoUrl: item.photoUrl ?? null,
          dietaryTags: item.dietaryTags ?? [],
          pricingMode: item.pricingMode,
          servings: item.servings,
          unitPriceCents: item.unitPriceCents,
          leadTimeMinutes: item.leadTimeMinutes,
          minQty: item.minQty,
          maxQty: item.maxQty,
          choiceGroups: item.choiceGroups ?? [],
          onStorefront: item.onStorefront !== false,
        }))}
        menu={special}
        specials={specials.ok ? specials.value : []}
        zones={zones.ok ? zones.value.map(({ id, name, minimumSubtotalCents, feeCents, postalCodes }) => ({ id, name, minimumSubtotalCents, feeCents, postalCodes: postalCodes ?? [] })) : []}
        start={start}
      />
    </PortalShell>
  );
}
