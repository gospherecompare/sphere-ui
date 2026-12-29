import { describe, expect, it } from "vitest";
import { comparisonRoutes, comparisonPreferences, restoreComparisonOptions, selectedComparisonSlug } from "./compareResultUrl";
import { buildCanonicalComparePathFromDevices } from "./compareRoutes";
import { toCanonicalPageUrl } from "./publicUrl";

const published = "/compare/vivo-y31-5g-and-vivo-y19s-5g-comparison";
const routes = comparisonRoutes([published]);
const a = { name: "vivo Y31 5G", id: 115 };
const b = { name: "vivo Y19s 5G", id: 114 };
const c = { name: "Motorola Signature 27", id: 706 };
const d = { name: "Apple iPhone 17", id: 675 };

describe("comparison results", () => {
  it("keeps an incomplete comparison on the builder", () => {
    expect(routes.resultPath([])).toBe("/compare");
    expect(routes.resultPath([a])).toBe("/compare");
  });
  it("preserves the published path and device order for reverse selections", () => {
    const path = routes.resultPath([{...b, selectedVariantIndex: 1}, a]);
    expect(path).toBe(published + "#order=1,0&variants=1,0");
    expect(toCanonicalPageUrl(path)).toBe("https://mobilesx.in" + published);
    const {search, hash} = new URL(path, "https://mobilesx.in");
    expect(search).toBe("");
    expect(restoreComparisonOptions([{baseId: a.id}, {baseId: b.id}], search, hash)).toEqual([
      {baseId: b.id, variantIndex: 1}, {baseId: a.id, variantIndex: 0},
    ]);
    expect(comparisonPreferences("?order=1,0&variants=1,0&utm_source=test")).toBe(hash);
    expect(routes.resultPath([a,b])).toBe(published);
    expect(routes.isPublished(published)).toBe(true);
  });
  it.each([2, 3, 4])("generates a complete %i-model URL without making it indexable", (count) => {
    const devices = [a, c, d, b].slice(0, count);
    const path = routes.resultPath(devices);
    expect(path.split("#")[0]).toBe(buildCanonicalComparePathFromDevices({devices}));
    expect(routes.resultPath([...devices].reverse()).split("#")[0]).toBe(path.split("#")[0]);
    expect(path.split("-and-")).toHaveLength(count);
    const url = new URL(path, "https://mobilesx.in");
    expect(url.pathname).toBe("/compare");
    expect(selectedComparisonSlug(undefined, url.search)).toBe(
      devices.map(device => device.name.toLowerCase().replaceAll(" ", "-")).sort().join("-and-") + "-comparison",
    );
    expect(routes.isPublished(path)).toBe(false);
  });
  it("does not lose a device when product names collapse to one slug", () => {
    const plus = {name: "Test Pro+", id: 9, selectedVariantIndex: 1};
    const pro = {name: "Test Pro", id: 8};
    expect(routes.resultPath([plus, a], [plus, pro, a])).toBe("/compare?models=test-pro-id-9-and-vivo-y31-5g-comparison#variants=1,0");
    expect(routes.resultPath([pro, plus])).toBe("/compare?models=test-pro-id-8-and-test-pro-id-9-comparison#variants=0,1");
  });
  it("gives real pages and old ID links priority over query selections", () => {
    const search = "?models=alpha-and-beta-comparison";
    expect(selectedComparisonSlug("published", search)).toBe("published");
    expect(selectedComparisonSlug("", search + "&devices=1,2")).toBe("");
    expect(selectedComparisonSlug("", "?models=a-and-a-comparison")).toBe("");
    expect(selectedComparisonSlug("", "?models=../foo")).toBe("");
  });
  it("builds direct product links with variants and without transient device IDs", () => {
    const path = buildCanonicalComparePathFromDevices({devices: [{...a, selectedVariantIndex: 1}, b]});
    expect(path).toBe(published + "#variants=1,0");
    expect(buildCanonicalComparePathFromDevices({devices: [{name: b.name}, {name:a.name}]})).toBe(published);
  });
  it("ignores invalid order and storage parameters", () => {
    const items = [{baseId: 115,variantIndex: 0}, {baseId: 114,variantIndex: 0}];
    for (const search of ["?order=1,1&variants=1", "?order=1,5&variants=-1,0", "?order=0&variants=0,x"]) {
      expect(restoreComparisonOptions(items, search)).toEqual(items);
    }
  });
});
