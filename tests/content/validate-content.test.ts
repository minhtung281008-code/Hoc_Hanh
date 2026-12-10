import { describe, it, expect } from "vitest";
import { validateAllContent } from "@/lib/content/validator";

describe("validateAllContent", () => {
  it("accepts valid 13-module track stubs (py-m1..py-m7, sql-m1..sql-m6)", async () => {
    const res = await validateAllContent();
    expect(res.errors).toEqual([]);
    expect(res.valid).toBe(true);
    expect(res.stats.modules).toBe(13);
  });
  it("rejects Bro Code PyQt5 (>33720s), SQL Stored Procedures (>9240s), or missing reference solutions", async () => {
    const bad = await validateAllContent("tests/fixtures/invalid-content");
    expect(bad.valid).toBe(false);
    const msg = bad.errors.join("\n");
    expect(msg).toMatch(/33720/);
    expect(msg).toMatch(/9240/);
    expect(msg).toMatch(/solution/i);
  });
});
