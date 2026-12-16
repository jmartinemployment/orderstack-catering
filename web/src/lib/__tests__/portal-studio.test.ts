import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { safeHex, safeHref } from "@/lib/portal-types";

const WEB_ROOT = path.resolve(__dirname, "../../..");

describe("White-label portal safety and shell migration", () => {
  it("sanitizes hex colors and rejects javascript: URLs", () => {
    expect(safeHex("#0B162A", "#000000")).toBe("#0B162A");
    expect(safeHex("javascript:alert(1)", "#0B162A")).toBe("#0B162A");
    expect(safeHref("/order")).toBe("/order");
    expect(safeHref("https://order.xyzcatering.com")).toBe("https://order.xyzcatering.com");
    expect(safeHref("javascript:alert(1)")).toBe("/portal");
    expect(safeHref("//evil.example")).toBe("/portal");
  });

  it("removes legacy GuestShell and hides platform branding when showPoweredBy is false", () => {
    expect(fs.existsSync(path.join(WEB_ROOT, "src/app/guest-shell.tsx"))).toBe(false);
    const shell = fs.readFileSync(path.join(WEB_ROOT, "src/components/portal/portal-shell.tsx"), "utf8");
    expect(shell).toContain("settings?.showPoweredBy");
  });

  it("updates marketing home away from false No account claims and leads with Launch Demonstration", () => {
    const home = fs.readFileSync(path.join(WEB_ROOT, "src/app/page.tsx"), "utf8");
    expect(home).not.toContain("No account.");
    expect(home).toContain("Launch Demonstration");
    expect(home).toContain("Portal Sign In");
    expect(home).toContain("geek-marketing");
  });
});
