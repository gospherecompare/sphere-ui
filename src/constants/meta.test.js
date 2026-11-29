import { describe, expect, it } from "vitest";
import { smartphoneMeta } from "./meta";

describe("smartphone detail SEO titles", () => {
  it("uses the current brand, model, and concise title format", () => {
    expect(smartphoneMeta.title({ name: "iPhone 17 Pro", brand: "Apple" })).toBe(
      "Apple iPhone 17 Pro | Price, Specs & Features | MobilesX",
    );
  });

  it("does not repeat the brand when it is already in the model name", () => {
    expect(
      smartphoneMeta.title({ name: "Apple iPhone 17 Pro", brand: "Apple" }),
    ).toBe("Apple iPhone 17 Pro | Price, Specs & Features | MobilesX");
  });
});
