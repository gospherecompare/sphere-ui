import { describe, expect, it } from "vitest";
import { finderCatalog, finderDefaults, filterPhones } from "./finderCatalog.js";
import { finderListJson, finderModels } from "./finderModels.js";

const rows = [
  { id: 1, name: "Model A", brand: "One", price: 20000, variants: [{ ram: "8 GB" }],
    performance: { processor: "Snapdragon 8" }, network: { "5g_support": true },
    battery: { capacity_typical_mah: 6000 }, display: { refresh_rate: "1-120 Hz" } },
  { id: 2, name: "Model B", brand: "Two", price: 12000, network: { "5g_support": false } },
  { id: 3, name: "Model C", brand: "One" },
  { id: 4, name: "Model D", render_type: "upcoming" },
  { id: 5, name: "Model B", brand: "Two", price: 18000 },
];
const phones = finderCatalog({ smartphones: rows }, { trending: [{ product_id: 2 }] });
const ids = (patch = {}, sort) =>
  filterPhones(phones, { ...finderDefaults, ...patch }, sort).map(item => item.id);

describe("Finder catalog", () => {
  it("keeps the prerendered and interactive model order, links and prices in sync", () => {
    const initial = finderModels(rows, [{ product_id: 2 }]);
    expect(initial.map(({ path, price }) => [path, price])).toEqual(phones.map(({ path, price }) => [path, price]));
    expect(finderListJson(initial)).toBe(finderListJson(phones));
    const filtered = filterPhones(phones, { ...finderDefaults, brands: ["One"] }, "low");
    const list = JSON.parse(finderListJson(filtered));
    expect(list.url).toBe("https://mobilesx.in/phonefinder");
    expect(list.itemListElement.map(item => [item.position, item.url])).toEqual(
      filtered.map((phone, i) => [i + 1, "https://mobilesx.in" + phone.path]));
    expect(finderListJson([])).toBeNull();
    expect(finderListJson([{ ...phones[0], name: "</script>" }])).not.toContain("<");
  });
  it("uses view rank, excludes upcoming models and keeps unrated phones", () => {
    expect(ids()).toEqual(["2", "1", "3"]);
  });
  it("includes both price boundaries and excludes unknown prices when filtering", () => {
    expect(ids({ min: "12000", max: "20000" })).toEqual(["2", "1"]);
    expect(ids({ min: "21000", max: "20000" })).toEqual([]);
    expect(ids({ max: "12000" })).toEqual(["2"]);
  });
  it("requires every feature and combines model search with RAM and brand choices", () => {
    expect(ids({ brands: ["One", "Two"], query: "a SNAPdragon", ram: 8,
      features: ["fiveG", "smooth", "battery"] })).toEqual(["1"]);
    expect(ids({ brands: ["Two"], features: ["fiveG"] })).toEqual([]);
    expect(ids({ ram: 12 })).toEqual([]);
  });
  it("sorts unknown prices last in both directions and preserves the original order", () => {
    expect(ids({}, "high")).toEqual(["1", "2", "3"]);
    expect(ids({}, "low")).toEqual(["2", "1", "3"]);
    expect(ids()).toEqual(["2", "1", "3"]);
  });
});
