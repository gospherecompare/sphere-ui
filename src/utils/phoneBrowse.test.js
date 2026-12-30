import { describe, expect, it } from "vitest";
import { brandSearchTarget, phoneBrands, phoneBrowsePath, phoneShortcuts, priceBucketLabel } from "./phoneBrowse";

const counts = {
  "/smartphones/brand/vivo": 20,
  "/smartphones/brand/vivo?maxPrice=20000": 4,
  "/smartphones/brand/oppo": 10,
  "/smartphones/brand/oppo/feature/5g": 8,
  "/trending/smartphones": 8,
  "/smartphones/filter/new": 5,
  "/smartphones/feature/ois": 7,
  "/smartphones/feature/high-refresh-rate": 6,
  "/smartphones/feature/fast-charging": 7,
};

describe("smartphone browsing", () => {
  it("uses the count for the linked price range and skips unavailable counts", () => {
    const prices = { "/smartphones": 13, "/smartphones/filter/under-10000": 1 };
    expect(priceBucketLabel("", prices)).toBe("13 phones");
    expect(priceBucketLabel("under-10000", prices)).toBe("1 phone");
    expect(priceBucketLabel("under-20000", prices)).toBe("");
  });
  it("routes search suggestions by published inventory and respects an explicit TV search", () => {
    const tvs = ["Haier", "Vivo"];
    expect(brandSearchTarget("HAIER", "", counts, tvs)).toEqual({ category: "tvs", path: "/tvs?brand=Haier" });
    expect(brandSearchTarget("Vivo", "", counts, tvs).path).toBe("/smartphones/brand/vivo");
    expect(brandSearchTarget("vivo", "tvs", counts, tvs).path).toBe("/tvs?brand=Vivo");
    expect(brandSearchTarget("Unknown", "", counts, tvs)).toBeNull();
  });

  it("ranks only phone brands, combining duplicate names before limiting", () => {
    const brands = ["HP", "Oppo", "Vivo", "VIVO", "Haier"].map(name => ({ name }));
    expect(phoneBrands(brands, 2, counts).map(b => b.path)).toEqual([
      "/smartphones/brand/vivo", "/smartphones/brand/oppo",
    ]);
  });

  it("uses the published Google listing for the Pixel logo", () => {
    const brands = phoneBrands([{ name: "Google Pixel", logo: "pixel.svg" }], 9, {
      "/smartphones/brand/google": 4,
    });
    expect(brands[0]).toMatchObject({ name: "Google", logo: "pixel.svg", path: "/smartphones/brand/google" });
  });

  it("shows five distinct general shortcuts without a featured brand bias", () => {
    const links = phoneShortcuts("", counts);
    expect(new Set(links.map(link => link.path)).size).toBe(5);
    expect(links.some(link => link.path.includes("/brand/"))).toBe(false);
  });

  it("links only to narrower brand selections with matching phones", () => {
    const vivo = phoneShortcuts("Vivo", counts);
    expect(vivo[0].path).toBe("/smartphones/brand/vivo?maxPrice=20000");
    expect(phoneShortcuts("Vivo", counts, vivo[0].path)).not.toContainEqual(vivo[0]);
    expect(vivo.some(item => item.label.includes("5G"))).toBe(false);
    const oppo = phoneShortcuts("Oppo", counts);
    expect(oppo[0].path).toBe("/smartphones/brand/oppo/feature/5g");
    expect(oppo.some(item => item.label.includes("20,000"))).toBe(false);
  });

  it("links directly to the current budget and launch pages", () => {
    expect(phoneBrowsePath("/smartphones/price-range/under-20000/phones"))
      .toBe("/smartphones/filter/under-20000");
    expect(phoneBrowsePath("/smartphones/discover/latest/launches")).toBe("/smartphones/filter/new");
    expect(phoneBrowsePath("/tech/trending/smartphones")).toBe("/trending/smartphones");
    expect(phoneBrowsePath("/smartphones/brand/vivo")).toBe("/smartphones/brand/vivo");
  });
});
