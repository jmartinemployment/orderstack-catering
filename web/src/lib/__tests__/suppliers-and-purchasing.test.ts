import { describe, expect, it } from "vitest";
import { fieldLabel, formatOrderingMode } from "@/lib/supplier-types";

describe("Food supplier field labels and ordering modes", () => {
  it("maps required online-ordering field keys to clear human labels", () => {
    expect(fieldLabel("accountNumber")).toBe("Supplier Account Number");
    expect(fieldLabel("orderEndpointUrl")).toBe("HTTPS Ordering Endpoint URL");
    expect(fieldLabel("apiCredentials")).toBe("API / EDI Credentials");
    expect(fieldLabel("shipToAddress")).toBe("Kitchen Ship-To Address");
  });

  it("formats supplier ordering modes cleanly", () => {
    expect(formatOrderingMode("api")).toBe("Online API");
    expect(formatOrderingMode("csv_order_guide")).toBe("Order Guide CSV + Email PO");
    expect(formatOrderingMode("manual")).toBe("Manual / Pickup");
  });
});
