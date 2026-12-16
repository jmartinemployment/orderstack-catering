import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { friendlyError } from "@/lib/user-errors";

const APP_DIR = path.resolve(__dirname, "../../app");

function walkTs(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTs(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe("friendlyError and user-facing copy hygiene", () => {
  it("maps HTTP errors cleanly without leaking internal names", () => {
    expect(friendlyError(401, "save settings")).toContain("Sign in again");
    expect(friendlyError(403, "edit menu")).toContain("permission");
    expect(friendlyError(404, "load quote")).toContain("could not find");
    expect(friendlyError(400, "save supplier", "Account number is required.")).toBe("Account number is required.");
    expect(friendlyError(500, "save order", "GeekAPI NpgsqlException at line 42")).not.toMatch(/geekapi|npgsql/i);
  });

  it("never exposes GeekAPI or UTC day in non-comment UI code under src/app", () => {
    const offenders: string[] = [];
    for (const file of walkTs(APP_DIR)) {
      const lines = fs.readFileSync(file, "utf8").split("\n");
      lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("//") || trimmed.startsWith("*") || trimmed.startsWith("/*")) return;
        if (line.includes("GeekAPI") || line.includes("UTC day")) {
          offenders.push(`${path.relative(APP_DIR, file)}:${index + 1}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });
});
