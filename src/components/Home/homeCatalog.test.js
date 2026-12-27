import { describe, expect, it } from "vitest";
import { catalogProduct, mostSearchedPicks, phonePairs, phonesInBudget, priceDifference, searchCatalog, searchCollection } from "./homeCatalog";
import { productRowsFromPayload } from "./homeData";

const phone = (product_id, name, overrides = {}) =>
  catalogProduct({ product_id, name, product_type: "smartphone", ...overrides });

describe("homepage catalog", () => {
  it("keeps the first three distinct published search results in API order", () => {
    const smartphones = [
      { product_id: 9, name: "Hidden", published: false },
      { product_id: 3, name: "Apple iPhone 17", search_count: 8 },
      { product_id: 3, name: "Duplicate" },
      { product_id: 2, name: "Z model", search_count: 4 },
      { product_id: 1, name: "A model", search_count: 4 },
      { product_id: 4, name: "Fourth" },
    ];
    const picks = mostSearchedPicks({ smartphones });
    expect(picks.map((item) => item.name)).toEqual(["Apple iPhone 17", "Z model", "A model"]);
    expect(picks[0].path).toBe("/smartphones/apple-iphone-17-price-in-india");
  });

  it("supports partial and unavailable search rankings without inventing picks", () => {
    expect(mostSearchedPicks(null)).toEqual([]);
    expect(mostSearchedPicks({ smartphones: [] })).toEqual([]);
    expect(mostSearchedPicks({ smartphones: [{ product_id: 7, name: "Solo" }] })).toHaveLength(1);
  });

  it("respects hidden products and score and comparison preferences", () => {
    expect(phone(1, "Hidden", { published: false })).toBeNull();
    expect(phone(2, "No score", { trend_score: 99 }).score).toBeNull();
    expect(phone(3, "Private score", {
      spec_score: 82, allow_spec_score: false, allow_compare: false,
    })).toMatchObject({ score: null, canCompare: false });
  });

  it("uses TV variant photos, store prices and screen specifications", () => {
    const tvs = [{
      name: "Example 4K TV", display_json: { panel_type: "Mini LED" },
      variants: [{
        screen_size: "43 inch", images: ["tv.jpg"], base_price: 35999, store_prices: [{ price: 32999 }],
      }],
    }];
    const [raw] = productRowsFromPayload({ tvs });
    expect(catalogProduct(raw, "tvs")).toMatchObject({
      type: "tvs", price: 32999, image: "tv.jpg", specs: { size: "43 inch", panel: "Mini LED" }, canCompare: false,
    });
  });

  it("keeps each card spec in its own field for both catalog formats", () => {
    const legacy = phone(1, "Original", {
      battery: { capacity: "7500 mAh" }, display: { refresh_rate: "144 Hz" },
    });
    const current = phone(2, "New", {
      battery: { capacity_typical_mah: 7500, capacity_rated_mah: 7270 },
      display: { refresh_rate: { maximum_hz: 144 } },
    });
    expect(legacy.specs).toEqual({ processor: "", battery: "7500 mAh", refresh: "144 Hz" });
    expect(current.specs).toEqual(legacy.specs);
    expect(phone(3, "Alternate", { battery: { capacity_typical: "6500mAh" } }).specs.battery).toBe("6500mAh");
  });

  it("matches model names, brand, product type and Indian budget formats", () => {
    const base = phone(1, "X 10", { brand_name: "Example", price: 19999 });
    const pro = phone(2, "X 10 Pro", { price: 24999 });
    const tv = catalogProduct({ name: "Example Smart TV", price: 16500 }, "tvs");
    const products = [pro, base, tv];
    expect(searchCatalog(products, "x10")[0]).toBe(base);
    expect(searchCatalog(products, "Example phones")).toEqual([base]);
    expect(searchCatalog(products, "best phones under ₹20,000")).toEqual([base]);
    expect(searchCatalog(products, "TVs under 20k")).toEqual([tv]);
    expect(searchCatalog(products, "absent")).toEqual([]);
    expect(searchCatalog(products, "  ")).toEqual([]);
  });

  it("keeps upcoming, unpriced and over-budget phones out of the ranked price list", () => {
    const base = phone(1, "Base", { price: 16000, spec_score: 72 });
    const pro = phone(2, "Pro", { price: 20000, spec_score: 83.8 });
    const products = [base, phone(3, "Expensive", { price: 20001 }), pro, phone(4, "Pending"),
      phone(5, "Future", { price: 18000, render_type: "upcoming" })];
    expect(phonesInBudget(products, 20000)).toEqual([pro, base]);
    expect(pro.score).toBe(84);
    expect(products[0]).toBe(base);
  });

  it("offers a full collection for a broad search and leaves specific models alone", () => {
    const phones = [phone(1, "Nord 5", { brand_name: "OnePlus" })];
    expect(searchCollection(phones, "OnePlus").path).toBe("/smartphones/brand/oneplus");
    expect(searchCollection(phones, "phones under 20k").path).toBe("/smartphones/filter/under-20000");
    expect(searchCollection(phones, "TVs").path).toBe("/tvs");
    expect(searchCollection(phones, "TVs under 20k")).toBeNull();
    expect(searchCollection(phones, "Nord 5")).toBeNull();
  });

  it("compares displayed prices in either order and omits a gap when a price is missing", () => {
    const left = { price: 33888 };
    const right = { price: 37999 };
    expect(priceDifference(left, right)).toBe("₹4,111 apart");
    expect(priceDifference(right, left)).toBe("₹4,111 apart");
    expect(priceDifference(left, left)).toBe("Same price");
    expect(priceDifference(left, { price: null })).toBeNull();
    expect(priceDifference({ price: 0 }, right)).toBeNull();
  });

  it("only links distinct, comparable pairs that are in the catalog", () => {
    const a = phone(1, "A");
    const b = phone(2, "B");
    const c = phone(3, "C", { allow_compare: false });
    const pair = (left, right) => ({
      product_id: left, product_name: "Left", compared_product_id: right, compared_product_name: "Right",
    });
    const pairs = [pair(1, 2), pair(2, 1), pair(1, 1), pair(1, 3), pair(1, 4)];
    expect(phonePairs(pairs, [a, b, c], () => true)).toEqual([[a, b]]);
    expect(phonePairs(pairs, [a, b, c], () => false)).toEqual([]);
  });
});
