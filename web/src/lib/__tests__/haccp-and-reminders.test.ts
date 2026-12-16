import { describe, expect, it } from "vitest";
import { HACCP_COLD_MAX_F, HACCP_HOT_MIN_F, isHaccpTempSafe } from "@/lib/haccp-rules";

describe("HACCP food-safety thresholds", () => {
  it("flags danger zone temperatures (between 41F and 135F) accurately", () => {
    expect(isHaccpTempSafe(38, null, HACCP_COLD_MAX_F)).toBe(true);
    expect(isHaccpTempSafe(41, null, HACCP_COLD_MAX_F)).toBe(true);
    expect(isHaccpTempSafe(43.5, null, HACCP_COLD_MAX_F)).toBe(false);
    expect(isHaccpTempSafe(135, HACCP_HOT_MIN_F, null)).toBe(true);
    expect(isHaccpTempSafe(165, HACCP_HOT_MIN_F, null)).toBe(true);
    expect(isHaccpTempSafe(129, HACCP_HOT_MIN_F, null)).toBe(false);
    expect(isHaccpTempSafe(90)).toBe(false);
  });
});
