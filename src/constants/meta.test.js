import { describe, expect, it } from "vitest";
import { smartphoneMeta } from "./meta";

const currentShortMonthYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
}).format(new Date());

describe("smartphone detail SEO titles", () => {
  it("uses the commit's dated India price and specs title format", () => {
    expect(smartphoneMeta.title({ name: "iPhone 17 Pro", brand: "Apple" })).toBe(
      `Apple iPhone 17 Pro Price in India, Specs & Features (${currentShortMonthYear}) | MobilesX`,
    );
  });

  it("does not repeat the brand when it is already in the model name", () => {
    expect(
      smartphoneMeta.title({ name: "Apple iPhone 17 Pro", brand: "Apple" }),
    ).toBe(
      `Apple iPhone 17 Pro Price in India, Specs & Features (${currentShortMonthYear}) | MobilesX`,
    );
  });

  it("uses the commit's dated description and three product highlights", () => {
    expect(
      smartphoneMeta.description({
        name: "iPhone 17 Pro",
        brand: "Apple",
        updatedAt: "2026-04-05T12:00:00",
        highlights: ["A19 Pro", "12GB RAM", "256GB Storage", "48MP Camera"],
      }),
    ).toBe(
      "Check the latest Apple iPhone 17 Pro price in India, full specifications, features, images, variants, launch date, availability, reviews, and comparisons on MobilesX. Updated 5th April, 2026. Key highlights: A19 Pro, 12GB RAM, 256GB Storage.",
    );
  });
});
