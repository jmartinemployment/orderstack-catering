import type { CateringDeliveryZone, CateringItem, CateringLocation } from "@/lib/catering-api";
import type { CateringJob, CateringLine, CateringQuote, CateringQuoteSummary } from "@/lib/catering-jobs";
import type { CateringAccount, CateringJobMoney } from "@/lib/catering-ledger";
import type { CateringDriverStop, CateringKitchenStop, CateringKitchenTask, CateringRecipe, CateringStation } from "@/lib/catering-production";
import { taipaDemo } from "@/lib/taipa-demo";

const locations: CateringLocation[] = taipaDemo.locations.map((location) => ({
  id: location.id,
  name: location.name,
  taxRatePpm: location.taxRatePpm ?? 0,
  dailyGuestCap: location.name.includes("Kendall") ? 200 : 120,
  version: 1,
}));

const locationName = new Map(locations.map((location) => [location.id, location.name]));
const kendallId = taipaDemo.locations.find((location) => location.name.includes("Kendall"))?.id ?? taipaDemo.locations[0].id;
const gablesId = taipaDemo.locations.find((location) => location.name.includes("Coral"))?.id ?? kendallId;

function gablesItemId(id: string): string {
  return `${id.slice(0, 14)}a${id.slice(15)}`;
}

type MenuCard = { id: string; locationId: string; name: string; category: string; unitPriceCents: number };

const kendallCards: MenuCard[] = taipaDemo.items
  .filter((item) => item.name.trim().length > 0 && item.unitPriceCents > 0)
  .map((item) => ({
    id: item.id,
    locationId: item.locationId,
    name: item.name,
    category: item.category,
    unitPriceCents: item.unitPriceCents,
  }));

const menuCards: MenuCard[] = [
  ...kendallCards,
  ...kendallCards.map((item) => ({ ...item, id: gablesItemId(item.id), locationId: gablesId })),
];

const items: CateringItem[] = menuCards.map((item) => ({
  id: item.id,
  locationId: item.locationId,
  name: item.name,
  pricingMode: "fixed",
  servings: null,
  leadTimeMinutes: 20,
  minQty: 1,
  maxQty: 24,
  unitPriceCents: item.unitPriceCents,
  version: 1,
}));

const accounts: CateringAccount[] = [
  { id: "a1111111-1111-4111-8111-111111111111", locationId: kendallId, name: "Kendall dining room", billingEmail: "dining@taipa.example", terms: "Due when the table closes.", creditLimitCents: 250000, taxExempt: false, taxCertificate: null, taxCertificateExpiresOn: null },
  { id: "a2222222-2222-4222-8222-222222222222", locationId: kendallId, name: "Kendall pickup counter", billingEmail: "pickup@taipa.example", terms: "Paid when the order is placed.", creditLimitCents: 50000, taxExempt: false, taxCertificate: null, taxCertificateExpiresOn: null },
  { id: "a3333333-3333-4333-8333-333333333333", locationId: kendallId, name: "Kendall delivery", billingEmail: "delivery@taipa.example", terms: "Paid before the driver leaves.", creditLimitCents: 75000, taxExempt: false, taxCertificate: null, taxCertificateExpiresOn: null },
  { id: "a4444444-4444-4444-8444-444444444444", locationId: gablesId, name: "Coral Gables dining room", billingEmail: "gables@taipa.example", terms: "Due when the table closes.", creditLimitCents: 200000, taxExempt: false, taxCertificate: null, taxCertificateExpiresOn: null },
];

const zones: CateringDeliveryZone[] = [
  { id: "b1111111-1111-4111-8111-111111111111", locationId: kendallId, name: "West Kendall", minimumSubtotalCents: 2500, feeCents: 500 },
  { id: "b2222222-2222-4222-8222-222222222222", locationId: kendallId, name: "The Hammocks", minimumSubtotalCents: 4000, feeCents: 800 },
  { id: "b3333333-3333-4333-8333-333333333333", locationId: gablesId, name: "Coral Gables", minimumSubtotalCents: 2500, feeCents: 500 },
  { id: "b4444444-4444-4444-8444-444444444444", locationId: gablesId, name: "Coconut Grove", minimumSubtotalCents: 4000, feeCents: 800 },
];

function dayStamp(offset: number, clock: string): string {
  const now = new Date();
  const [hour, minute] = clock.split(":").map(Number);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset, hour, minute, 0)).toISOString();
}

function shiftClock(clock: string, minutes: number): string {
  const [hour, minute] = clock.split(":").map(Number);
  const total = (hour * 60 + minute + minutes + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function serviceStyle(type: string): string {
  if (type === "delivery") return "drop_off";
  if (type === "pickup" || type === "takeout") return "pickup";
  return "on_site";
}

function jobStatus(status: string): string {
  if (status === "cancelled") return "cancelled";
  if (status === "preparing") return "in_production";
  if (status === "ready") return "out_for_delivery";
  if (status === "pending") return "draft";
  return "confirmed";
}

function guests(lines: readonly { quantity: number; drink: boolean }[]): number {
  const food = lines.filter((line) => !line.drink).reduce((sum, line) => sum + line.quantity, 0);
  if (food > 0) return food;
  const drinks = lines.reduce((sum, line) => sum + line.quantity, 0);
  return Math.max(1, drinks);
}

function taxNote(locationId: string): string {
  const ppm = locations.find((location) => location.id === locationId)?.taxRatePpm;
  if (ppm == null || ppm <= 0) return "No tax rate is set for this location.";
  const percent = (ppm / 10000).toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
  return `Location tax ${percent}%.`;
}

type Built = { job: CateringJob; money: CateringJobMoney };

function build(): Built[] {
  return taipaDemo.orders.map((order) => {
    const style = serviceStyle(order.type);
    const status = jobStatus(order.status);
    const name = locationName.get(order.locationId) ?? "Taipa";
    const account = style === "drop_off" ? accounts[2] : style === "pickup" ? accounts[1] : accounts[0];
    const zone = style === "drop_off" ? zones.find((row) => row.locationId === order.locationId && row.feeCents === 500) ?? null : null;
    const lead = order.lines.find((line) => !line.drink)?.name ?? order.lines[0]?.name ?? name;
    const venue = style === "drop_off" ? `${name}, ${zone?.name ?? "delivery"}` : style === "pickup" ? `${name}, pickup` : name;
    const lines: CateringLine[] = order.lines.map((line, index) => ({
      id: `${order.id}-${index + 1}`,
      cateringItemId: line.itemId,
      name: line.name,
      pricingMode: "fixed",
      servings: null,
      quantity: line.quantity,
      unitPriceCents: line.unitPriceCents,
    }));
    const due = order.subtotalCents + order.taxCents + order.deliveryFeeCents;
    const applied = order.paid ? due : 0;
    const job: CateringJob = {
      id: order.id,
      accountId: account.id,
      accountName: account.name,
      contactName: lead,
      channel: "storefront",
      serviceStyle: style,
      guestCount: guests(order.lines),
      venue,
      status,
      revision: 1,
      deliverByAt: dayStamp(order.offset, order.clock),
      version: 1,
      locationId: order.locationId,
      dietaryNotes: null,
      kitchenReadyAt: dayStamp(order.offset, shiftClock(order.clock, -25)),
      driverPickupAt: dayStamp(order.offset, shiftClock(order.clock, -15)),
      serveEndAt: dayStamp(order.offset, shiftClock(order.clock, 45)),
      lines,
      deliveryZoneId: zone?.id ?? null,
      deliveryZoneName: zone?.name ?? null,
      deliveryFeeCents: order.deliveryFeeCents,
    };
    return {
      job,
      money: {
        subtotalCents: order.subtotalCents,
        appliedCents: applied,
        balanceDueCents: due - applied,
        taxExemptApplies: false,
        taxNote: taxNote(order.locationId),
        payments: order.paid
          ? [{ id: `${order.id}-pay`, amountCents: due, purpose: "balance", voidedAt: null, voidReason: null }]
          : [],
        taxCents: order.taxCents,
        deliveryFeeCents: order.deliveryFeeCents,
      },
    };
  });
}

const built = build();
const jobs = built.map((row) => row.job);
const moneyById = new Map(built.map((row) => [row.job.id, row.money]));

function missing(detail: string) {
  return { ok: false as const, status: 404, detail };
}

function onDay(iso: string, date: string) {
  return iso.slice(0, 10) === date;
}

export function sampleLocations() {
  return locations;
}

export function sampleZones(locationId: string): CateringDeliveryZone[] {
  return zones.filter((zone) => zone.locationId === locationId);
}

export function sampleItems(locationId: string) {
  return items.filter((item) => item.locationId === locationId);
}

export function sampleMenu(locationId: string): MenuCard[] {
  return menuCards.filter((item) => item.locationId === locationId);
}

export function sampleAccounts(): CateringAccount[] {
  return accounts;
}

export function sampleAccount(id: string) {
  const account = accounts.find((row) => row.id === id);
  return account ? { ok: true as const, value: account } : missing("That account does not exist.");
}

export function sampleJobList(status?: string, channel?: string) {
  return jobs.filter((job) => (!status || job.status === status) && (!channel || job.channel === channel));
}

export function sampleJob(id: string) {
  const job = jobs.find((row) => row.id === id);
  return job ? { ok: true as const, value: job } : missing("That job does not exist.");
}

export function sampleMoney(id: string) {
  const money = moneyById.get(id);
  return money ? { ok: true as const, value: money } : missing("That job does not exist.");
}

function itemByName(locationId: string, name: string): CateringItem | undefined {
  return items.find((item) => item.locationId === locationId && item.name === name);
}

function quoteLines(locationId: string, picks: { name: string; quantity: number }[]): CateringLine[] {
  return picks.flatMap((pick, index) => {
    const item = itemByName(locationId, pick.name);
    if (!item) return [];
    return [{
      id: `${item.id}-q${index + 1}`,
      cateringItemId: item.id,
      name: item.name,
      pricingMode: "fixed" as const,
      servings: null,
      quantity: pick.quantity,
      unitPriceCents: item.unitPriceCents,
    }];
  });
}

const quoteSpecs: { id: string; locationId: string; accountName: string; contactName: string; guestCount: number; venue: string; offset: number; clock: string; picks: { name: string; quantity: number }[] }[] = [
  {
    id: "c1111111-1111-4111-8111-111111111111",
    locationId: kendallId,
    accountName: "Kendall dining room",
    contactName: "Friday lunch",
    guestCount: 18,
    venue: "Taipa Kendall",
    offset: 4,
    clock: "12:00",
    picks: [
      { name: "Ceviche Clásico - Fish", quantity: 8 },
      { name: "Causa - Chicken", quantity: 6 },
      { name: "Aji de Gallina", quantity: 6 },
      { name: "Cusqueña", quantity: 8 },
    ],
  },
  {
    id: "c2222222-2222-4222-8222-222222222222",
    locationId: kendallId,
    accountName: "Kendall delivery",
    contactName: "Sunday family table",
    guestCount: 12,
    venue: "Taipa Kendall, West Kendall",
    offset: 6,
    clock: "17:30",
    picks: [
      { name: "Pollo Saltado", quantity: 4 },
      { name: "Arroz con Mariscos al Cilantro", quantity: 4 },
      { name: "Papa a la Huancaina", quantity: 4 },
    ],
  },
  {
    id: "c3333333-3333-4333-8333-333333333333",
    locationId: gablesId,
    accountName: "Coral Gables dining room",
    contactName: "Saturday dinner",
    guestCount: 24,
    venue: "Taipa Coral Gables",
    offset: 5,
    clock: "19:00",
    picks: [
      { name: "Ceviche de Ají Amarillo - Pescado", quantity: 10 },
      { name: "Anticucho", quantity: 8 },
      { name: "Seco de Res", quantity: 8 },
    ],
  },
];

function builtQuote(spec: (typeof quoteSpecs)[number]): CateringQuote {
  const deliverByAt = dayStamp(spec.offset, spec.clock);
  return {
    id: spec.id,
    bookingId: spec.id,
    locationId: spec.locationId,
    fulfillmentId: null,
    accountName: spec.accountName,
    contactName: spec.contactName,
    source: "phone",
    notes: `${spec.guestCount} guests. Prices are the menu prices.`,
    current: {
      id: `${spec.id}-v1`,
      versionNumber: 1,
      guestCount: spec.guestCount,
      serviceStyle: spec.venue.includes("West Kendall") ? "drop_off" : "on_site",
      venue: spec.venue,
      dietaryNotes: null,
      kitchenReadyAt: dayStamp(spec.offset, shiftClock(spec.clock, -25)),
      driverPickupAt: dayStamp(spec.offset, shiftClock(spec.clock, -15)),
      deliverByAt,
      serveEndAt: dayStamp(spec.offset, shiftClock(spec.clock, 90)),
      status: "draft",
      version: 1,
      lines: quoteLines(spec.locationId, spec.picks),
    },
  };
}

const quotes = quoteSpecs.map(builtQuote);

export function sampleQuotes(): CateringQuoteSummary[] {
  return quotes.map((quote) => ({
    id: quote.id,
    accountName: quote.accountName,
    contactName: quote.contactName,
    versionNumber: quote.current.versionNumber,
    guestCount: quote.current.guestCount,
    venue: quote.current.venue,
    deliverByAt: quote.current.deliverByAt,
    version: quote.current.version,
  }));
}

export function sampleQuote(id: string): { ok: true; value: CateringQuote } | { ok: false; status: number; detail: string } {
  const quote = quotes.find((row) => row.id === id);
  return quote ? { ok: true, value: quote } : missing("That quote does not exist.");
}

export function sampleKitchen(date: string): CateringKitchenStop[] {
  return jobs
    .filter((job) => onDay(job.kitchenReadyAt, date) && ["confirmed", "in_production", "out_for_delivery"].includes(job.status))
    .sort((a, b) => a.kitchenReadyAt.localeCompare(b.kitchenReadyAt))
    .map((job) => ({
      id: job.id,
      venue: job.venue,
      serviceStyle: job.serviceStyle,
      guestCount: job.guestCount,
      status: job.status,
      revision: job.revision,
      version: job.version,
      kitchenReadyAt: job.kitchenReadyAt,
      deliverByAt: job.deliverByAt,
      dietaryNotes: job.dietaryNotes,
      tasks: job.lines.map((line): CateringKitchenTask => ({
        stationName: "Kitchen",
        stationSort: 1,
        name: line.name,
        quantity: line.quantity,
        unit: "each",
        hasRecipe: recipeItemIds.has(line.cateringItemId),
      })),
    }));
}

export function sampleDrive(date: string): CateringDriverStop[] {
  return jobs
    .filter((job) => onDay(job.deliverByAt, date) && job.serviceStyle === "drop_off" && ["confirmed", "in_production", "out_for_delivery"].includes(job.status))
    .sort((a, b) => a.driverPickupAt.localeCompare(b.driverPickupAt))
    .map((job) => ({
      id: job.id,
      venue: job.venue,
      serviceStyle: job.serviceStyle,
      guestCount: job.guestCount,
      status: job.status,
      revision: job.revision,
      version: job.version,
      driverPickupAt: job.driverPickupAt,
      deliverByAt: job.deliverByAt,
      dietaryNotes: job.dietaryNotes,
      lines: job.lines,
      proof: null,
    }));
}

const stationNames = ["Ceviche", "Cold", "Wok", "Grill", "Bar"] as const;

const stationIds: Record<string, Record<(typeof stationNames)[number], string>> = {
  [kendallId]: {
    Ceviche: "c5111111-1111-4111-8111-111111111101",
    Cold: "c5111111-1111-4111-8111-111111111102",
    Wok: "c5111111-1111-4111-8111-111111111103",
    Grill: "c5111111-1111-4111-8111-111111111104",
    Bar: "c5111111-1111-4111-8111-111111111105",
  },
  [gablesId]: {
    Ceviche: "c6111111-1111-4111-8111-111111111101",
    Cold: "c6111111-1111-4111-8111-111111111102",
    Wok: "c6111111-1111-4111-8111-111111111103",
    Grill: "c6111111-1111-4111-8111-111111111104",
    Bar: "c6111111-1111-4111-8111-111111111105",
  },
};

function stationIdFor(locationId: string, name: (typeof stationNames)[number], index: number): string {
  return stationIds[locationId]?.[name] ?? `c7111111-1111-4111-8111-11111111110${index + 1}`;
}

export function sampleStations(locationId: string): CateringStation[] {
  return stationNames.map((name, index) => ({ id: stationIdFor(locationId, name, index), locationId, name, sortOrder: index + 1 }));
}

const recipeBook: { dish: string; station: (typeof stationNames)[number]; prep: { name: string; quantity: number; unit: string }[] }[] = [
  { dish: "Ceviche Clásico - Fish", station: "Ceviche", prep: [{ name: "Corvina", quantity: 6, unit: "oz" }, { name: "Lime juice", quantity: 2, unit: "oz" }, { name: "Red onion", quantity: 1, unit: "oz" }] },
  { dish: "Causa - Chicken", station: "Cold", prep: [{ name: "Yellow potato", quantity: 8, unit: "oz" }, { name: "Ají amarillo", quantity: 1, unit: "oz" }, { name: "Pulled chicken", quantity: 3, unit: "oz" }] },
  { dish: "Aji de Gallina", station: "Wok", prep: [{ name: "Pulled chicken", quantity: 5, unit: "oz" }, { name: "Walnut sauce", quantity: 3, unit: "oz" }, { name: "White rice", quantity: 6, unit: "oz" }] },
  { dish: "Anticucho", station: "Grill", prep: [{ name: "Beef heart", quantity: 6, unit: "oz" }, { name: "Ají panca", quantity: 1, unit: "oz" }, { name: "Potato", quantity: 4, unit: "oz" }] },
  { dish: "Pollo Saltado", station: "Wok", prep: [{ name: "Chicken", quantity: 6, unit: "oz" }, { name: "Tomato and onion", quantity: 3, unit: "oz" }, { name: "French fries", quantity: 4, unit: "oz" }] },
  { dish: "Seco de Res", station: "Grill", prep: [{ name: "Beef", quantity: 6, unit: "oz" }, { name: "Cilantro sauce", quantity: 3, unit: "oz" }, { name: "Canario beans", quantity: 4, unit: "oz" }] },
];

export function sampleRecipes(locationId: string): CateringRecipe[] {
  return recipeBook.flatMap((recipe) => {
    const item = itemByName(locationId, recipe.dish);
    if (!item) return [];
    const stationId = stationIdFor(locationId, recipe.station, stationNames.indexOf(recipe.station));
    return [{
      id: `${item.id}-recipe`,
      locationId,
      cateringItemId: item.id,
      name: item.name,
      prepItems: recipe.prep.map((prep, index) => ({
        id: `${item.id}-prep-${index + 1}`,
        stationId,
        stationName: recipe.station,
        stationSort: stationNames.indexOf(recipe.station) + 1,
        name: prep.name,
        quantityPerUnit: prep.quantity,
        unit: prep.unit,
        sortOrder: index + 1,
      })),
    }];
  });
}

const recipeItemIds = new Set(locations.flatMap((location) => sampleRecipes(location.id).map((recipe) => recipe.cateringItemId)));
