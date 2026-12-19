import { describe, expect, it } from "vitest";
import { buildCompareSeoMetadata } from "./compareSeo";

describe("comparison SEO titles", () => {
  it("uses the commit's comparison landing page title", () => {
    expect(buildCompareSeoMetadata().title).toBe(
      "Compare Smartphones, TVs and Devices | MobilesX",
    );
  });

  it("uses the commit's compact title and description for two-device comparisons", () => {
    expect(
      buildCompareSeoMetadata(["iPhone 17 Pro", "Pixel 10"]).title,
    ).toBe(
      "iPhone 17 Pro vs Pixel 10: Specs & Price | MobilesX",
    );
    expect(
      buildCompareSeoMetadata(["iPhone 17 Pro", "Pixel 10"]).description,
    ).toBe(
      "Compare iPhone 17 Pro and Pixel 10 on price, specifications, features, and performance in India with current product details on MobilesX.",
    );
  });

  it("uses the commit's bounded title and description for three-device comparisons", () => {
    expect(
      buildCompareSeoMetadata(["iPhone 17 Pro", "Pixel 10", "Galaxy S26"]).title,
    ).toBe(
      "iPhone 17 Pro vs Pixel... (y4kky): Specs & Price | MobilesX",
    );
  });

  it("keeps titles unique when a shortened product name loses a model word", () => {
    const standard = buildCompareSeoMetadata([
      "Karbonn Rebel 4G",
      "REDMI 15C 5G",
    ]).title;
    const pro = buildCompareSeoMetadata([
      "Karbonn Rebel Pro 4G",
      "REDMI 15C 5G",
    ]).title;

    expect(pro).not.toBe(standard);
    expect(pro.length).toBeLessThanOrEqual(60);
  });
});
