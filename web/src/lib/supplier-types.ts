export type SupplierOrderingMode = "api" | "edi" | "email_po" | "csv_order_guide" | "manual";

export interface SupplierTemplate {
  slug: string;
  displayName: string;
  category: string;
  orderingMode: SupplierOrderingMode;
  websiteUrl?: string | null;
  requiredFields: string[];
  deliveryNotes?: string | null;
  active: boolean;
}

export interface SupplierOnlineReadiness {
  ready: boolean;
  missingFields: string[];
  errors: string[];
}

export interface PortalSupplier {
  id: string;
  templateSlug?: string | null;
  displayName: string;
  orderingMode: SupplierOrderingMode;
  accountNumber?: string | null;
  orderEndpointUrl?: string | null;
  orderEmail?: string | null;
  shipToAddress?: string | null;
  deliveryDays: string[];
  cutoffTime?: string | null;
  minimumOrderCents: number;
  hasCredentials: boolean;
  onlineOrderingEnabled: boolean;
  accountingVendorId?: string | null;
  readiness: SupplierOnlineReadiness;
  updatedAt: string;
}

export interface SupplierProduct {
  id: string;
  portalSupplierId: string;
  sku: string;
  name: string;
  packSize: string;
  unit: string;
  casePriceCents: number;
  allergens: string[];
  mayContainAllergens: string[];
  inStock: boolean;
  lastSyncedAt: string;
}

export interface CateringIngredient {
  id: string;
  name: string;
  defaultUnit: string;
  preferredSupplierProductId?: string | null;
  yieldPercent: number;
  parLevel: number;
  allergens: string[];
  mayContainAllergens: string[];
  unitCostCents: number;
  updatedAt: string;
}

export interface PurchaseOrderLine {
  id: string;
  supplierProductId?: string | null;
  sku: string;
  description: string;
  quantityOrdered: number;
  quantityReceived: number;
  unitPriceCents: number;
  receivedUnitPriceCents?: number | null;
}

export interface PurchaseOrder {
  id: string;
  portalSupplierId: string;
  supplierName: string;
  poNumber: string;
  status: "draft" | "submitted" | "acknowledged" | "received" | "cancelled";
  requestedDeliveryDate: string;
  subtotalCents: number;
  notes?: string | null;
  externalConfirmationId?: string | null;
  accountingBillId?: string | null;
  submittedAt?: string | null;
  receivedAt?: string | null;
  createdAt: string;
  lines: PurchaseOrderLine[];
}

export const FIELD_LABELS: Record<string, string> = {
  accountNumber: "Supplier Account Number",
  orderEmail: "Order Dispatch Email",
  orderEndpointUrl: "HTTPS Ordering Endpoint URL",
  apiCredentials: "API / EDI Credentials",
  shipToAddress: "Kitchen Ship-To Address",
  cutoffTime: "Daily Order Cutoff Time",
};

export function fieldLabel(key: string): string {
  return FIELD_LABELS[key] ?? key;
}

export function formatOrderingMode(mode: SupplierOrderingMode): string {
  switch (mode) {
    case "api":
      return "Online API";
    case "edi":
      return "EDI 850/855";
    case "email_po":
      return "Email PO";
    case "csv_order_guide":
      return "Order Guide CSV + Email PO";
    default:
      return "Manual / Pickup";
  }
}
