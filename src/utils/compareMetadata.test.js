import { describe, expect, it } from "vitest";
import { getComparisonMetadata } from "./seoTitle";
import { comparisonDevice, comparisonDisplay, comparisonPrice, matchComparisonDevices, priceGap, selectionPath } from "./compareDevices";

describe("device selection", () => {
  it("lines up display attributes without dropping distinct panel specifications", () => {
    expect(comparisonDisplay({ size: "6.68 inch", panel: "LCD" })).toEqual({ display_size: "6.68 inch", display_type: "LCD" });
    expect(comparisonDisplay({ size_inches: 6.8, screen_resolution: "HD+" })).toEqual({ display_size: "6.8″", resolution: "HD+" });
    const both = { display_type: "AMOLED", panel: "LTPO" };
    expect(comparisonDisplay(both)).toEqual(both);
  });
  it("ranks partial model names above specification matches and handles spacing", () => {
    const a = { base: { name: "vivo Y31", camera: "50 MP" } };
    const b = { base: { name: "vivo V50" }, variant: { storage: "128 GB" } };
    expect(matchComparisonDevices([a, b], "50 vivo")).toEqual([b, a]);
    expect(matchComparisonDevices([a, b], "vivoV50 128GB")).toEqual([b]);
    expect(matchComparisonDevices([a, b], "  ")).toEqual([a, b]);
    expect(matchComparisonDevices([a, b], "xxyy")).toEqual([]);
  });
  it("uses the lowest valid offer for the selected variant only", () => {
    const device = { price: 9000, variants: [{}, {}] };
    expect(comparisonPrice(device, { base_price: 14000, store_prices: [{price: 0}, {price: 13500}, {price: "12999"}] })).toBe(12999);
    expect(comparisonPrice(device, { base_price: 14000 })).toBe(14000);
    expect(comparisonPrice(device, {})).toBeNull();
  });
  it("shows the full price gap only when all models have known prices", () => {
    expect(priceGap([{amount: 12500}, {amount: 18000}, {amount: 12000}])).toBe(6000);
    expect(priceGap([{amount: 12500}, {amount: null}])).toBeNull();
    expect(priceGap([{amount: 12500}])).toBeNull();
  });
  it("uses a TV retail name before the model code and preserves screen sizes", () => {
    const variant = { screen_size: "55 inch", images: ["tv.jpg"] };
    const tv = comparisonDevice({
      deviceType: "homeAppliance", product_name: "Vision 9", model: "EPIC3",
      variants_json: [variant],
    });
    expect(tv).toMatchObject({ name: "Vision 9", productType: "tv", variants: [variant], images: ["tv.jpg"] });
  });
  it("uses a real name when the primary field is a placeholder", () => {
    const item = comparisonDevice({ name: "Unknown Device", product_name: "ThinkPad", product_type: "Laptops" });
    expect(item).toMatchObject({ name: "ThinkPad", productType: "laptop" });
  });
  it("retains device order and selected variants in shared links", () => {
    expect(selectionPath([{ baseId: 93, variantIndex: 2 }, { baseId: 16 }])).toBe("/compare?devices=93:2,16:0");
    expect(selectionPath([])).toBe("/compare");
  });
});

describe("comparison headings and page titles", () => {
  it("uses the same landing copy for empty and placeholder data", () => {
    const empty = getComparisonMetadata();
    expect(empty.heading).toBe("Compare phones, TVs and more");
    expect(empty.title).toBe("Compare Mobile Phones, TVs & More | MobilesX");
    expect(getComparisonMetadata([" ", null, "Device", "Unknown Device", "undefined"])).toEqual(empty);
  });
  it("identifies a single model without an orphan vs", () => {
    expect(getComparisonMetadata(["  Pixel   10 ", ""]).heading).toBe("Compare Pixel 10");
  });
  it.each([2, 3, 4])("keeps all %i models in selection order", (length) => {
    const models = ["A1", "B2", "C3", "D4"].slice(0, length);
    const { heading, title, description } = getComparisonMetadata(models);
    expect(heading).toBe(models.join(" vs "));
    expect(title).toBe(heading + ": Specs & Price | MobilesX");
    for (const model of models) expect(description).toContain(model);
    expect(description.match(/ and [A-D]\d/g)).toHaveLength(1);
  });
  it("shortens the copy before cutting off a model name", () => {
    const names = ["Samsung Galaxy S25 Ultra", "Motorola Signature 27", "Apple iPhone 17 Pro Max", "OnePlus Nord 5"];
    const { description } = getComparisonMetadata(names);
    expect(description.length).toBeLessThanOrEqual(160);
    for (const name of names) expect(description).toContain(name);
    expect(description).toMatch(/in India\.$/);
  });
  it("preserves relevant editorial copy and discards stale or partial matches", () => {
    const models = ["Pixel 10", "Galaxy S26+"];
    const page = {
      title: "Compare Pixel 10 and Galaxy S26+ in India",
      meta_description: "How do Pixel 10 and Galaxy S26+ compare?",
    };
    expect(getComparisonMetadata(models, page)).toEqual({
      heading: "Pixel 10 vs Galaxy S26+", title: page.title, description: page.meta_description,
    });
    const verbose = { ...page, meta_description: page.meta_description.repeat(6) };
    expect(getComparisonMetadata(models, verbose)).toEqual({
      ...getComparisonMetadata(models), title: page.title,
    });
    for (const next of [["Pixel 1", "Galaxy S26+"], [...models, "OnePlus 13"], ["Other"]]) {
      expect(getComparisonMetadata(next, page)).toEqual(getComparisonMetadata(next));
    }
  });
});
