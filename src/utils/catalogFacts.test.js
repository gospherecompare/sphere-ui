import { describe, expect, it } from "vitest";
import { catalogImages, catalogImageUrl, catalogPhotoSize, cheapestVariantIndex, matchesTvVariant, panelHz, tvInches } from "./catalogFacts";
import { describeProduct } from "../../scripts/prerenderCatalog";
import { matchesTvFeature } from "./tvPopularFeatures";

describe("TV listing eligibility", () => {
  it("serves the same C6K photo for TV galleries and prerendered product data", () => {
    const src = "https://aws-obg-image-lb-4.tcl.com/content/dam/brandsite/product/tv/c/c6k/id/1.png?w=800";
    const image = catalogImageUrl(src);
    expect(image).toBe("/asset/products/tcl-c6k.png");
    expect(catalogPhotoSize(image)).toEqual([1600, 1200]);
    expect(describeProduct({ images_json: [src] }, "/tvs/tcl-c6k").image).toBe("https://mobilesx.in" + image);
    const other = src.replace("1.png", "2.png");
    expect(catalogImageUrl(other)).toBe(other);
  });

  it("checks the actual screen, not other numbers in the feed", () => {
    const tv = { specs: { screenSize: "43 inch" }, description: '55 inch, HDMI 120 Hz', price: 15999 };
    expect(matchesTvFeature(tv, "large-screen")).toBe(false);
    expect(matchesTvFeature(tv, "high-refresh-rate")).toBe(false);
    expect(tvInches("138.8 cm (55 inches)")).toBe(55);
    expect(tvInches("109 cm")).toBe(0);
    expect(tvInches('54.5"')).toBe(54.5);
  });

  it("keeps the qualifying variant and price when the default is smaller", () => {
    const variants = [{ screen_size: "43 inch", base_price: 32999 },
      { screen_size: "55 inch", base_price: 44999 }];
    const row = { variants_json: variants, key_specs_json: { screen_size: "43 inch" } };
    expect(matchesTvFeature({ ...row, variants }, "large-screen")).toBe(true);
    const selected = variants.filter(v => matchesTvVariant(row, v, "large-screen"));
    const product = describeProduct({ ...row, variants_json: selected }, "/tvs/example");
    expect(product.price).toBe(44999);
    expect(product.prices).toEqual([{ option: "55 inch", amount: 44999 }]);
  });

  it.each([["60Hz + DLG 120Hz", 60], ["100Hz Native", 100], ["120Hz Native", 120],
    ["144 Hz", 144], ["DLG 120Hz", 0], ["HDMI 2.1 4K 120Hz", 0], ["60Hz & DLG 120Hz", 60]])(
    "uses the listed panel rate in %s", (label, hz) => expect(panelHz(label)).toBe(hz));

  it("resolves per-size refresh rates", () => {
    const row = { key_specs_json: { refresh_rate: { "43 inch": "60Hz", "55 inch": "144Hz" } } };
    expect(matchesTvVariant(row, { screen_size: "43 inch" }, "high-refresh-rate")).toBe(false);
    expect(matchesTvVariant(row, { screen_size: "55 inch" }, "high-refresh-rate")).toBe(true);
  });
});

describe("product preview and starting price", () => {
  it("uses the lowest eligible offer and ignores zero prices", () => {
    const variants = [{ ram: "12GB", base_price: 40999 }, { ram: "8GB", base_price: 37999 },
      { ram: "4GB", base_price: 0 }];
    expect(cheapestVariantIndex(variants, v => v.base_price)).toBe(1);
    const product = describeProduct({ best_price: 40999, variants }, "/smartphones/example");
    expect(product.price).toBe(37999);
    variants[0].store_prices = [{ price: 35999 }];
    expect(describeProduct({ variants }, product.path).price).toBe(35999);
  });

  it("keeps actual galleries and does not substitute an unrelated model", () => {
    const row = { basic_info_json: { model_number: "K-55XR50" } };
    expect(catalogImages([], row)).toEqual(["/asset/products/sony-k-55xr50.jpg"]);
    expect(catalogImages(["photo"], row)).toEqual(["photo"]);
    expect(catalogImages([], { name: "Lava Virat V1 5G Pro" })).toEqual([]);
    expect(describeProduct(row, "/tvs/sony").image).toBe("https://mobilesx.in/asset/products/sony-k-55xr50.jpg");
  });
});
