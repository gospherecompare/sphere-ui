import { describe, expect, it } from "vitest";
import { formatSearchDetails, parseSearchIntent } from "./searchQuery";

describe("formatSearchDetails", () => {
  it("keeps useful specs when the API includes an invalid value", () => {
    expect(formatSearchDetails({
      variant_types: ["256GB", "512GB"],
      key_features: ["6.3 inches", "[object Object]", "120 Hz"],
    })).toBe("256GB · 6.3 inches · 120 Hz");
  });

  it("handles missing, duplicate and non-text details", () => {
    expect(formatSearchDetails({ variant_types: "128GB", key_features: [{}] })).toBe("");
    expect(formatSearchDetails({ variant_types: ["128GB"], key_features: ["128GB"] })).toBe("128GB");
  });
});

describe("parseSearchIntent", () => {
  it("extracts product type and a price ceiling", () => {
    expect(parseSearchIntent("Best phones under ₹20k")).toEqual({
      query: "",
      maxPrice: 20000,
      productType: "smartphone",
    });
  });

  it("keeps descriptive terms while recognizing device type", () => {
    expect(parseSearchIntent("Samsung TVs")).toEqual({
      query: "Samsung",
      maxPrice: null,
      productType: "tv",
    });
  });

  it("preserves ordinary queries without search intent", () => {
    expect(parseSearchIntent("Galaxy S26 Ultra")).toEqual({
      query: "Galaxy S26 Ultra",
      maxPrice: null,
      productType: null,
    });
  });
});
