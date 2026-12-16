import "server-only";
import { businessHeader } from "@/lib/active-business";
import type { CateringResult } from "@/lib/catering-api";
import { oauthConfig } from "@/lib/env";
import { sampleOn } from "@/lib/sample-mode";
import type {
  CateringIngredient,
  PortalSupplier,
  PurchaseOrder,
  SupplierOrderingMode,
  SupplierTemplate,
} from "@/lib/supplier-types";

const DEMO_TEMPLATES: SupplierTemplate[] = [
  {
    slug: "sysco",
    displayName: "Sysco",
    category: "Broadline Foodservice",
    orderingMode: "csv_order_guide",
    websiteUrl: "https://shop.sysco.com",
    requiredFields: ["accountNumber", "orderEmail", "shipToAddress", "cutoffTime"],
    deliveryNotes: "Supports Sysco Shop order-guide CSV imports, emailed POs, and EDI 850.",
    active: true,
  },
  {
    slug: "us_foods",
    displayName: "US Foods",
    category: "Broadline Foodservice",
    orderingMode: "csv_order_guide",
    websiteUrl: "https://order.usfoods.com",
    requiredFields: ["accountNumber", "orderEmail", "shipToAddress", "cutoffTime"],
    deliveryNotes: "Supports US Foods order-guide CSV imports, emailed POs, and EDI.",
    active: true,
  },
  {
    slug: "pfg",
    displayName: "Performance Foodservice (PFG)",
    category: "Broadline Foodservice",
    orderingMode: "email_po",
    websiteUrl: "https://www.performancefoodservice.com",
    requiredFields: ["accountNumber", "orderEmail", "shipToAddress"],
    deliveryNotes: "Supports CustomerFirst order guides and emailed purchase orders.",
    active: true,
  },
  {
    slug: "gfs",
    displayName: "Gordon Food Service (GFS)",
    category: "Broadline Foodservice",
    orderingMode: "email_po",
    websiteUrl: "https://www.gfs.com",
    requiredFields: ["accountNumber", "orderEmail", "shipToAddress"],
    deliveryNotes: "Supports Gordon Ordering exports and emailed purchase orders.",
    active: true,
  },
  {
    slug: "baldor",
    displayName: "Baldor Specialty Foods",
    category: "Produce & Specialty",
    orderingMode: "api",
    websiteUrl: "https://www.baldorfood.com",
    requiredFields: ["accountNumber", "orderEndpointUrl", "apiCredentials", "shipToAddress"],
    deliveryNotes: "Fresh produce, dairy, and specialty chef ingredients.",
    active: true,
  },
  {
    slug: "custom",
    displayName: "Custom / Local Purveyor",
    category: "Local / Specialty",
    orderingMode: "email_po",
    websiteUrl: null,
    requiredFields: ["orderEmail", "shipToAddress"],
    deliveryNotes: "Local bakery, butcher, produce farm, or specialty purveyor.",
    active: true,
  },
];

const DEMO_SUPPLIERS: PortalSupplier[] = [
  {
    id: "demo-sup-sysco",
    templateSlug: "sysco",
    displayName: "Sysco South Florida",
    orderingMode: "csv_order_guide",
    accountNumber: "SYS-305884",
    orderEmail: "miami.orders@sysco.example",
    shipToAddress: "1200 Brickell Bay Dr, Kitchen Dock B, Miami, FL 33131",
    deliveryDays: ["Mon", "Wed", "Fri"],
    cutoffTime: "16:00",
    minimumOrderCents: 35000,
    hasCredentials: false,
    onlineOrderingEnabled: true,
    readiness: { ready: true, missingFields: [], errors: [] },
    updatedAt: "2026-12-15T12:00:00Z",
  },
  {
    id: "demo-sup-baldor",
    templateSlug: "baldor",
    displayName: "Baldor Specialty Foods",
    orderingMode: "api",
    accountNumber: "",
    orderEndpointUrl: "",
    shipToAddress: "1200 Brickell Bay Dr, Miami, FL 33131",
    deliveryDays: ["Tue", "Thu"],
    cutoffTime: "15:00",
    minimumOrderCents: 20000,
    hasCredentials: false,
    onlineOrderingEnabled: false,
    readiness: { ready: false, missingFields: ["accountNumber", "orderEndpointUrl", "apiCredentials"], errors: [] },
    updatedAt: "2026-12-15T12:00:00Z",
  },
];

const DEMO_POS: PurchaseOrder[] = [
  {
    id: "demo-po-1",
    portalSupplierId: "demo-sup-sysco",
    supplierName: "Sysco South Florida",
    poNumber: "PO-20261215-A4F102",
    status: "submitted",
    requestedDeliveryDate: "2026-12-18",
    subtotalCents: 64200,
    notes: "Deliver before 7:00 AM to Kitchen Dock B",
    externalConfirmationId: "EMAIL-PO-20261215-A4F102",
    createdAt: "2026-12-15T14:00:00Z",
    submittedAt: "2026-12-15T14:05:00Z",
    lines: [
      {
        id: "demo-line-1",
        sku: "SYS-1001",
        description: "Organic Chicken Breast (40 lb case)",
        quantityOrdered: 3,
        quantityReceived: 0,
        unitPriceCents: 14200,
      },
      {
        id: "demo-line-2",
        sku: "SYS-2044",
        description: "Aged Parmesan Block (10 lb)",
        quantityOrdered: 2,
        quantityReceived: 0,
        unitPriceCents: 10800,
      },
    ],
  },
];

async function supplierReq<T>(accessToken: string, path: string, init?: RequestInit): Promise<CateringResult<T>> {
  const apiBase = oauthConfig.geekApiUrl;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/json",
    ...(await businessHeader(accessToken)),
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (init?.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  try {
    const res = await fetch(`${apiBase}${path}`, { ...init, headers, cache: "no-store" });
    if (!res.ok) return { ok: false, status: res.status, detail: (await res.text()).slice(0, 300) || res.statusText };
    return { ok: true, value: (await res.json()) as T };
  } catch {
    return { ok: false, status: 503, detail: "Could not reach the catering supplier service." };
  }
}

export async function listSupplierTemplates(accessToken: string): Promise<CateringResult<SupplierTemplate[]>> {
  if (await sampleOn()) return { ok: true, value: DEMO_TEMPLATES };
  return supplierReq<SupplierTemplate[]>(accessToken, "/api/catering/supplier-templates");
}

export async function listPortalSuppliers(accessToken: string): Promise<CateringResult<PortalSupplier[]>> {
  if (await sampleOn()) return { ok: true, value: DEMO_SUPPLIERS };
  return supplierReq<PortalSupplier[]>(accessToken, "/api/catering/suppliers");
}

export async function savePortalSupplier(
  accessToken: string,
  id: string | null,
  payload: {
    templateSlug?: string | null;
    displayName: string;
    orderingMode: SupplierOrderingMode;
    accountNumber?: string | null;
    orderEndpointUrl?: string | null;
    orderEmail?: string | null;
    shipToAddress?: string | null;
    deliveryDays?: string[];
    cutoffTime?: string | null;
    minimumOrderCents: number;
    apiCredentialsPlain?: string | null;
    onlineOrderingEnabled: boolean;
  },
): Promise<CateringResult<PortalSupplier>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode does not save live supplier connections." };
  return supplierReq<PortalSupplier>(accessToken, id ? `/api/catering/suppliers/${id}` : "/api/catering/suppliers", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(payload),
  });
}

export async function importSupplierCsv(
  accessToken: string,
  supplierId: string,
  csv: string,
): Promise<CateringResult<{ imported: number }>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode does not save CSV imports." };
  return supplierReq<{ imported: number }>(accessToken, `/api/catering/suppliers/${supplierId}/products/import-csv`, {
    method: "POST",
    body: JSON.stringify({ csv }),
  });
}

export async function listIngredients(accessToken: string): Promise<CateringResult<CateringIngredient[]>> {
  if (await sampleOn()) {
    return {
      ok: true,
      value: [
        {
          id: "demo-ing-1",
          name: "Organic Chicken Breast",
          defaultUnit: "lb",
          yieldPercent: 82,
          parLevel: 40,
          allergens: [],
          mayContainAllergens: [],
          unitCostCents: 355,
          updatedAt: "2026-12-15T12:00:00Z",
        },
        {
          id: "demo-ing-2",
          name: "Aged Parmesan Cheese",
          defaultUnit: "lb",
          yieldPercent: 95,
          parLevel: 10,
          allergens: ["Milk"],
          mayContainAllergens: [],
          unitCostCents: 1080,
          updatedAt: "2026-12-15T12:00:00Z",
        },
      ],
    };
  }
  return supplierReq<CateringIngredient[]>(accessToken, "/api/catering/ingredients");
}

export async function saveIngredient(
  accessToken: string,
  payload: {
    name: string;
    defaultUnit: string;
    yieldPercent: number;
    parLevel: number;
    allergens: string[];
    mayContainAllergens: string[];
    unitCostCents: number;
  },
): Promise<CateringResult<CateringIngredient>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode does not save ingredients." };
  return supplierReq<CateringIngredient>(accessToken, "/api/catering/ingredients", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listPurchaseOrders(accessToken: string): Promise<CateringResult<PurchaseOrder[]>> {
  if (await sampleOn()) return { ok: true, value: DEMO_POS };
  return supplierReq<PurchaseOrder[]>(accessToken, "/api/catering/purchase-orders");
}

export async function createPurchaseOrder(
  accessToken: string,
  payload: {
    portalSupplierId: string;
    requestedDeliveryDate: string;
    notes?: string | null;
    lines: { sku: string; description: string; quantityOrdered: number; unitPriceCents: number }[];
  },
): Promise<CateringResult<PurchaseOrder>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode does not create live purchase orders." };
  return supplierReq<PurchaseOrder>(accessToken, "/api/catering/purchase-orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function submitPurchaseOrder(accessToken: string, id: string): Promise<CateringResult<{ order: PurchaseOrder }>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode does not transmit online POs." };
  return supplierReq<{ order: PurchaseOrder }>(accessToken, `/api/catering/purchase-orders/${id}/submit`, {
    method: "POST",
  });
}

export async function receivePurchaseOrder(
  accessToken: string,
  id: string,
  payload: {
    invoiceNumber?: string | null;
    invoiceTotalCents: number;
    notes?: string | null;
    lines: { lineId: string; quantityReceived: number }[];
  },
): Promise<CateringResult<PurchaseOrder>> {
  if (await sampleOn()) return { ok: false, status: 409, detail: "Demonstration mode does not record receiving logs." };
  return supplierReq<PurchaseOrder>(accessToken, `/api/catering/purchase-orders/${id}/receive`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
