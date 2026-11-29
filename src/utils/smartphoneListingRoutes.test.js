import { describe, expect, it } from "vitest";
import {
  SMARTPHONE_CANONICAL_LISTING_PATHS,
  buildSmartphoneDetailPath,
  buildSmartphoneFilterPath,
  parseSmartphoneDetailPath,
  parseSmartphoneListingPath,
} from "./smartphoneListingRoutes";

describe("smartphone canonical routes", () => {
  it("uses neutral canonical paths for smartphone discovery pages", () => {
    expect(SMARTPHONE_CANONICAL_LISTING_PATHS.all).toBe(
      "/smartphones/directory/all-models/list",
    );
    expect(buildSmartphoneFilterPath("trending")).toBe(
      "/tech/trending/smartphones",
    );
    expect(buildSmartphoneDetailPath("iPhone 17 Pro", "Apple")).toBe(
      "/smartphones/brands/apple/iphone-17-pro",
    );
  });

  it("maps old country-prefixed listing paths to neutral canonical URLs", () => {
    expect(
      parseSmartphoneListingPath(
        "/india/smartphones/brands/google/models",
      )?.canonicalPath,
    ).toBe("/smartphones/brands/google/models");
    expect(
      parseSmartphoneListingPath(
        "/india/smartphones/discover/trending/weekly",
      )?.canonicalPath,
    ).toBe("/tech/trending/smartphones");
    expect(
      parseSmartphoneListingPath("/trending/smartphones")?.canonicalPath,
    ).toBe("/tech/trending/smartphones");
  });

  it("maps old country-prefixed product paths to neutral canonical URLs", () => {
    expect(
      parseSmartphoneDetailPath(
        "/india/smartphones/brands/apple/iphone-17-pro",
      ),
    ).toMatchObject({
      brandSlug: "apple",
      modelSlug: "iphone-17-pro",
      canonicalPath: "/smartphones/brands/apple/iphone-17-pro",
      isLegacy: true,
    });
  });
});
