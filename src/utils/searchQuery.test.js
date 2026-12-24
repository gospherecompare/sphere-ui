import { describe, expect, it } from "vitest";
import { parseSearchIntent } from "./searchQuery";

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
