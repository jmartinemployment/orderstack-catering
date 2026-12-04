import type { CateringDeliveryZone, CateringItem, CateringLocation } from "@/lib/catering-api";
import type { CateringJob, CateringLine, CateringQuote, CateringQuoteSummary } from "@/lib/catering-jobs";
import type { CateringAccount, CateringJobMoney } from "@/lib/catering-ledger";
import type { CateringDriverStop, CateringKitchenStop, CateringKitchenTask, CateringRecipe, CateringStation } from "@/lib/catering-production";
import { taipaDemo } from "@/lib/taipa-demo";

const locations: CateringLocation[] = taipaDemo.locations.map((location) => ({
  id: location.id,
  name: location.name,
  taxRatePpm: location.taxRatePpm,
  dailyGuestCap: null,
  version: 1,
}));

const locationName = new Map(locations.map((location) => [location.id, location.name]));

const items: CateringItem[] = taipaDemo.items.map((item) => ({
  id: item.id,
  locationId: item.locationId,
  name: item.name,
  pricingMode: "fixed",
  servings: null,
  leadTimeMinutes: 20,
  minQty: 1,
  maxQty: null,
  unitPriceCents: item.unitPriceCents,
  version: 1,
}));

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
    const venue = style === "drop_off" ? `${name}, delivery` : style === "pickup" ? `${name}, pickup` : name;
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
      accountId: null,
      accountName: name,
      contactName: order.number,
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
      deliveryZoneId: null,
      deliveryZoneName: null,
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

export function sampleZones(_locationId: string): CateringDeliveryZone[] {
  return [];
}

export function sampleItems(locationId: string) {
  return items.filter((item) => item.locationId === locationId);
}

export function sampleAccounts(): CateringAccount[] {
  return [];
}

export function sampleAccount(_id: string) {
  return missing("That account does not exist.");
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

export function sampleQuotes(): CateringQuoteSummary[] {
  return [];
}

export function sampleQuote(_id: string): { ok: true; value: CateringQuote } | { ok: false; status: number; detail: string } {
  return missing("That quote does not exist.");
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
        hasRecipe: false,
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

export function sampleStations(locationId: string): CateringStation[] {
  return [{ id: `${locationId}-station`, locationId, name: "Kitchen", sortOrder: 1 }];
}

export function sampleRecipes(_locationId: string): CateringRecipe[] {
  return [];
}
