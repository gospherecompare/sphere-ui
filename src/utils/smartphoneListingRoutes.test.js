import { describe, expect, it } from "vitest";
import {
  SMARTPHONE_CANONICAL_LISTING_PATHS,
  buildSmartphoneDetailPath,
  buildSmartphoneFilterPath,
  matchesCanonicalSmartphoneProduct,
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

  it("accepts only the approved brand and model product route", () => {
    expect(
      parseSmartphoneDetailPath("/smartphones/brands/apple/iphone-17-pro"),
    ).toMatchObject({
      brandSlug: "apple",
      modelSlug: "iphone-17-pro",
      canonicalPath: "/smartphones/brands/apple/iphone-17-pro",
    });
    expect(
      parseSmartphoneDetailPath("/smartphones/iphone-17-pro-price-in-india"),
    ).toBeNull();
    expect(
      parseSmartphoneDetailPath(
        "/smartphones/iphone-17-pro-price-in-india/price-history",
      ),
    ).toBeNull();
  });

  it("rejects API products that do not exactly match canonical brand and model", () => {
    const requestedRoute = { brandSlug: "infinix", modelSlug: "gt-50-pro" };
    expect(
      matchesCanonicalSmartphoneProduct(
        {
          brand: "Infinix",
          name: "Infinix GT 50 Pro",
          slug: "infinix-gt-50-pro",
        },
        requestedRoute,
      ),
    ).toBe(true);
    expect(
      matchesCanonicalSmartphoneProduct(
        {
          brand: "Vivo",
          name: "Vivo T5 Pro 5G",
          slug: "vivo-t5-pro-5g",
        },
        requestedRoute,
      ),
    ).toBe(false);
    expect(
      matchesCanonicalSmartphoneProduct(
        {
          brand: "Infinix",
          slug: "vivo-t5-pro-5g",
          name: "Infinix GT 50 Pro",
        },
        requestedRoute,
      ),
    ).toBe(false);
  });

  it("does not parse discontinued smartphone URL aliases", () => {
    const retiredPaths = [
      "/smartphones/filter/new",
      "/smartphones/filter/upcoming",
      "/smartphones/filter/trending",
      "/smartphones/filter/under-10000",
      "/smartphones/latest",
      "/smartphones/top",
      "/smartphones/upcoming",
      "/smartphones/brand/apple",
      "/smartphones/feature/5g",
      "/smartphones/feature/5g/brand/apple",
      "/smartphones/brand/apple/feature/5g",
      "/smartphones/discover/trending/weekly",
      "/trending/smartphones",
      "/india/smartphones/brands/apple/models",
      "/smartphone/iphone-17-pro",
      "/smartphones",
      "/smartphone",
    ];

    for (const path of retiredPaths) {
      expect(parseSmartphoneListingPath(path), path).toBeNull();
    }

    expect(
      parseSmartphoneDetailPath("/india/smartphones/brands/apple/iphone-17-pro"),
    ).toBeNull();
    expect(parseSmartphoneDetailPath("/smartphone/iphone-17-pro")).toBeNull();
  });
});
