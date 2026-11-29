import { describe, expect, it } from "vitest";
import { normalizeMetaDescription } from "./metaDescription";

describe("normalizeMetaDescription", () => {
  it("normalizes whitespace without changing concise descriptions", () => {
    expect(normalizeMetaDescription("  Compare phones \n in India.  ")).toBe(
      "Compare phones in India.",
    );
  });

  it("removes markup from descriptions", () => {
    expect(normalizeMetaDescription("<p>Compare phones</p> in India.")).toBe(
      "Compare phones in India.",
    );
  });

  it("truncates long descriptions at a word boundary within 160 characters", () => {
    const description = `Compare phones in India. ${"Explore useful features and prices. ".repeat(8)}`;
    const normalized = normalizeMetaDescription(description);

    expect(normalized.length).toBeLessThanOrEqual(160);
    expect(normalized.endsWith("...")).toBe(true);
    expect(normalized).not.toMatch(/\s\.\.\.$/);
  });

  it("returns an empty description for empty input", () => {
    expect(normalizeMetaDescription("  ")).toBe("");
  });
});
