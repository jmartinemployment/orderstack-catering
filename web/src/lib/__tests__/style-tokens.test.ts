import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const WEB_ROOT = path.resolve(__dirname, "../../..");

describe("Geek Style Guide & dark-first tokens", () => {
  it("uses overflow-x: clip and dark-first Geek tokens in globals.css", () => {
    const css = fs.readFileSync(path.join(WEB_ROOT, "src/app/globals.css"), "utf8");
    expect(css).toContain("overflow-x: clip;");
    expect(css).not.toMatch(/html,\s*body\s*\{[^}]*overflow-x:\s*hidden/);
    expect(css).toContain("--canvas: #0b162a;");
    expect(css).toContain("--surface: #132340;");
    expect(css).toContain("--accent: #c83803;");
    expect(css).toContain("--accent-hover: #8c4e2a;");
    expect(css).toContain('[data-theme="light"]');
    expect(css).toContain(".geek-marketing .text-xl");
    expect(css).not.toMatch(/^\.text-xl\s*\{/m);
  });

  it("loads Sora 600/700/800 and sets data-theme=dark in root layout", () => {
    const layout = fs.readFileSync(path.join(WEB_ROOT, "src/app/layout.tsx"), "utf8");
    expect(layout).toContain('weight: ["600", "700", "800"]');
    expect(layout).toContain('data-theme="dark"');
  });
});
