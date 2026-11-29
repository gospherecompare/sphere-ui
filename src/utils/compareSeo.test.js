import { describe, expect, it } from "vitest";
import { buildCompareSeoMetadata } from "./compareSeo";

describe("comparison SEO titles", () => {
  it("uses the updated landing page title", () => {
    expect(buildCompareSeoMetadata().title).toBe(
      "Compare Smartphones, TVs & Laptops | MobilesX",
    );
  });

  it("includes price, specs, and differences for two-device comparisons", () => {
    expect(
      buildCompareSeoMetadata(["iPhone 17 Pro", "Pixel 10"]).title,
    ).toBe(
      "iPhone 17 Pro vs Pixel 10: Price, Specs & Differences | MobilesX",
    );
  });

  it("includes price, specs, and differences for three-device comparisons", () => {
    expect(
      buildCompareSeoMetadata(["iPhone 17 Pro", "Pixel 10", "Galaxy S26"]).title,
    ).toBe(
      "Compare iPhone 17 Pro, Pixel 10 & Galaxy S26: Prices, Specs & Differences | MobilesX",
    );
  });
});
