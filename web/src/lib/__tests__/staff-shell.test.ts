import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const WEB_ROOT = path.resolve(__dirname, "../../..");

describe("Staff shell and dashboard regressions", () => {
  it("strips marketing SiteHeader/SiteFooter from staff layout and wires mobile sheet + live updates", () => {
    const layout = fs.readFileSync(path.join(WEB_ROOT, "src/app/staff/layout.tsx"), "utf8");
    expect(layout).not.toMatch(/import.*SiteHeader|<SiteHeader/);
    expect(layout).not.toMatch(/import.*SiteFooter|<SiteFooter/);
    expect(layout).toContain("MobileNavSheet");
    expect(layout).toContain("LiveUpdates");
    expect(layout).toContain("DemoRibbon");
  });

  it("reads job.balanceCents directly in TodayFigures before falling back to jobMoney", () => {
    const today = fs.readFileSync(path.join(WEB_ROOT, "src/app/staff/today-figures.tsx"), "utf8");
    expect(today).toContain('typeof job.balanceCents === "number"');
    expect(today).toContain("missingBalance");
  });

  it("splits settings into URL-synced tabs", () => {
    const settings = fs.readFileSync(path.join(WEB_ROOT, "src/app/staff/settings/settings-facts.tsx"), "utf8");
    expect(settings).toContain('href={`/settings?tab=${tab.id}`}');
    expect(settings).toContain('"general"');
    expect(settings).toContain('"locations"');
    expect(settings).toContain('"ordering"');
    expect(settings).toContain('"billing"');
    expect(settings).toContain('"integrations"');
    expect(settings).toContain('"lists"');
  });
});
