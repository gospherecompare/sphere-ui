import { describe, expect, it } from "vitest";
import { parseSearchIntent } from "./searchQuery";

describe("parseSearchIntent", () => {
  it("extracts the search term and rupee budget from natural-language input", () => {
    expect(parseSearchIntent("Latest Samsung under ₹20,000")).toEqual({
      query: "Samsung",
      maxPrice: 20000,
      productType: null,
    });
  });

  it("recognizes compact budgets and product categories", () => {
    expect(parseSearchIntent("Best Samsung TVs below 50k")).toEqual({
      query: "Samsung",
      maxPrice: 50000,
      productType: "tv",
    });
  });

  it("preserves model names when no search intent needs removing", () => {
    expect(parseSearchIntent("Samsung Galaxy S25 Ultra")).toEqual({
      query: "Samsung Galaxy S25 Ultra",
      maxPrice: null,
      productType: null,
    });
  });
});
