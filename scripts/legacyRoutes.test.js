import { describe, expect, it } from "vitest";
import { brand5gDestination, legacyHtml, legacyRoutes } from "./legacyRoutes.js";
import { comparisonPhones, comparisonPriceSummary, planComparisonRoutes } from "./prerenderCatalog.js";
import { comparisonAliases, siteComparisonPath } from "../src/utils/publicUrl.js";
import { has5g } from "../src/utils/smartphonePopularFeatures.js";
import { buildCompareSeoDescription, buildCompareSeoTitle } from "../src/utils/seoTitle.js";

const models = ["alpha", "beta", "gamma"].map((name, i) => ({
  name, phone: true, id: i + 1, path: "/smartphones/" + name + "-price-in-india",
}));
const products = new Map(models.map((item) => [item.path, item]));

describe("retaining public comparisons", () => {
  it("only sends former Finder and TV addresses to their published equivalents", () => {
    const tv = "/tvs/sony-bravia-3-ii-55-inch-4k-hdr-smart-led-google-tv";
    const links = legacyRoutes(["/phonefinder", tv], new Map());
    expect(links.get("/tvs/k-55xr35m2")).toBe(tv);
    expect(links.get("/phone-finder")).toBe("/phonefinder");
    const missing = legacyRoutes(["/tvs", "/smartphones"], new Map());
    expect(missing.has("/tvs/k-55xr35m2")).toBe(false);
    expect(missing.has("/phone-finder")).toBe(false);
    expect(missing.has("/smartphones/brand/haier")).toBe(false);
  });
  it("keeps the indexed order when the feed reverses a pair and ignores invalid rows", () => {
    const original = "/compare/alpha-and-beta-comparison";
    const reversed = "/compare/beta-and-alpha-comparison";
    const next = "/compare/alpha-and-gamma-comparison";
    const plan = planComparisonRoutes([original, reversed, original, next,
      "/compare/alpha-and-alpha-comparison", "/compare/alpha-and-missing-comparison"], products);
    expect(plan.paths).toEqual([original, next]);
    const redirects = legacyRoutes(plan.paths, new Map(), plan.aliases);
    expect(redirects.get(reversed)).toBe(original);
    expect(redirects.get("/tech" + reversed)).toBe(original);
    expect(redirects.get("/tech" + next)).toBe(next);
  });
  it("keeps the fallback comparison title and includes each device in the description", () => {
    const names = ["First", "Second", "Third"];
    expect(buildCompareSeoTitle(names)).toBe("First vs Second vs Third: Specs & Price | MobilesX");
    const description = buildCompareSeoDescription(names);
    expect(description).toContain("First, Second and Third");
    expect(buildCompareSeoDescription(names.map((name) => name.repeat(15))).length).toBeLessThanOrEqual(160);
  });

  it("accepts only complete, distinct matches and preserves model order", () => {
    const read = (parts) => comparisonPhones("/compare/" + parts + "-comparison", products);
    expect(read("alpha-and-beta")).toEqual(models.slice(0, 2));
    expect(read("gamma-and-beta-and-alpha")).toEqual([...models].reverse());
    for (const invalid of ["alpha", "alpha-and-alpha", "alpha-and-missing",
      "alpha-and-beta-and-gamma-and-delta", "alpha-and--and-beta"]) {
      expect(read(invalid)).toEqual([]);
    }
  });

  it("uses the same preferred order for the shared feed and site paths", () => {
    for (const [from, to] of comparisonAliases) {
      expect(siteComparisonPath("/tech" + from)).toBe(to);
      expect(siteComparisonPath(from)).toBe(to);
      expect(siteComparisonPath(to)).toBe(to);
    }
  });

  it("does not claim a saving when a price is missing or identical", () => {
    const price = (best_price, i) => ({ best_price, name: models[i].name });
    expect(comparisonPriceSummary([12, 10, 15].map(price))).toContain("₹5 more than beta");
    expect(comparisonPriceSummary([10, 10].map(price))).not.toContain("more than");
    expect(comparisonPriceSummary([null, 10].map(price))).toBe("");
  });
});

describe("old catalog links", () => {
  it("only emits direct links to indexable destinations", () => {
    const brand = "/smartphones/brand/example";
    const targets = [brand, "/smartphones/feature/5g", models[0].path, "/tvs"];
    const links = new Map([[brand, models], ["/smartphones/feature/5g", models]]);
    const result = legacyRoutes(targets, links);
    expect(result.get("/smartphones/brands/example/alpha")).toBe(models[0].path);
    expect(result.get("/tech/tvs")).toBe("/tvs");
    expect(result.get("/brand/example")).toBe(brand);
    expect(result.get("/smartphone/" + models[0].path.split("/").at(-1))).toBe(models[0].path);
    expect(result.has("/smartphone/unknown")).toBe(false);
    expect(result.get("/smartphones/brands/example/features/network/5g-phones")).toBe(brand);
    expect(result.has("/smartphones/brands/example/beta")).toBe(false);
    for (const [from, to] of result) {
      expect(targets).not.toContain(from);
      expect(targets).toContain(to);
    }
    const html = legacyHtml("/tvs", "https://mobilesx.in");
    expect(html).toContain('content="0;url=https://mobilesx.in/tvs"');
    expect(html).toContain('location.replace("/tvs"+location.search+location.hash)');
  });

  it("requires network evidence for 5G across different catalog formats", () => {
    expect(has5g({ name: "K14 5G" })).toBe(false);
    expect(has5g({ network: { bands: { "5g": ["n1"] } } })).toBe(true);
    expect(has5g({ connectivity: { "5g_support": true } })).toBe(true);
    expect(has5g({ network: { technology: "5G/4G" } })).toBe(true);
    expect(has5g({ network: { "5g_support": "not supported", "5g_bands": [] } })).toBe(false);
    expect(has5g({ network: { "5g_bands": [] }, wifi: "5GHz" })).toBe(false);
    expect(has5g({ network: { technology: "4G" } })).toBe(false);
  });

  it("avoids empty and duplicate 5G landing pages", () => {
    const brand = "/smartphones/brand/example";
    expect(brand5gDestination(brand, models, [])).toBe("");
    expect(brand5gDestination(brand, models, models)).toBe(brand);
    expect(brand5gDestination(brand, models, models.slice(1))).toBe(brand + "/feature/5g");
  });
});
