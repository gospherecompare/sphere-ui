import { describe, expect, it } from "vitest";
import { readListing, listingUrl, listingSeo, matchesVariant } from "./smartphoneListingState";
import {
  SMARTPHONE_FEATURE_CATALOG, getBatteryMah, getFastChargeWatt,
  getNetworkGeneration, getRefreshRateHz, hasFingerprint, hasNfc, hasOis,
  getMaxRearCameraMp,
} from "./smartphonePopularFeatures";

const parse = url => {
  const { pathname, search } = new URL(url, "https://mobilesx.in");
  return readListing(pathname, search);
};

describe("smartphone listings", () => {
  it("keeps contradictory query parameters inside the landing page budget", () => {
    const state = parse("/smartphones/filter/under-20000?minPrice=30000&maxPrice=40000");
    expect(state.filters.priceRange).toEqual({ min: 0, max: 20000 });
    expect(matchesVariant({numericPrice: 30500}, state.filters)).toBe(false);
  });

  it("describes the actual results and handles empty upcoming feeds", () => {
    const seo = (url, count) => listingSeo(parse(url), [], new Date(), count);
    expect(seo("/smartphones/filter/new", 1).description).toContain("(1 model)");
    expect(seo("/trending/smartphones", 4).description).toContain("(4 models)");
    expect(seo("/smartphones/upcoming", 0).description).toContain("No upcoming models");
    expect(seo("/smartphones/upcoming?brand=vivo", 0).description).toContain("No matching phones");
  });

  it("uses only documented capabilities for feature filters", () => {
    const matches = id => SMARTPHONE_FEATURE_CATALOG.find(item => item.id === id).match;
    const camera = {rear_camera: {cameras: [{resolution: "50 MP", optical_image_stabilization: "Yes"}]}};
    expect(matches("high-camera")({camera})).toBe(true);
    expect(matches("ois")({camera})).toBe(true);
    expect(matches("esim")({network: {sim: "Dual SIM, eSIM not supported"}})).toBe(false);
    expect(matches("wireless-charging")({battery: {wireless_charging: "Qi2"}})).toBe(true);
    expect(matches("gaming")({performance: {processor: "MediaTek Helio G85"}})).toBe(false);
    const {filters} = parse("/smartphones/feature/high-ram");
    expect(matchesVariant({}, filters)).toBe(false);
    expect(matchesVariant({ram: "8 GB"}, filters)).toBe(false);
    expect(matchesVariant({ram: "12 GB"}, filters)).toBe(true);
  });

  it("reads alternative catalogue formats without using charger or capacity numbers as wattage", () => {
    const battery = {capacity: {rated: "6,890 mAh", typical: "7,050 mAh"},
      charging_power: {wired: "67 W HyperCharge", wireless: "40W"}};
    expect(getBatteryMah({battery})).toBe(7050);
    expect(getBatteryMah({battery: {capacity_typical: "7000mAh"}})).toBe(7000);
    expect(getFastChargeWatt({battery})).toBe(67);
    expect(getFastChargeWatt({battery: {charging: "90W fast charging"}})).toBe(90);
    expect(getFastChargeWatt({battery: {fast_charging: "Use a 100W adapter", capacity: "7000 mAh"}})).toBeNull();
    expect(getFastChargeWatt({battery: {charging: "80W wireless charging"}})).toBeNull();
    expect(getRefreshRateHz({display: {refresh_rate: "90 Hz, touch sampling 240 Hz"}})).toBe(90);
  });

  it("recognizes alternative lens and sensor fields and India-specific exclusions", () => {
    const camera = {rear_cameras: [{resolution: "50 MP", ois: "Optical image stabilisation"}]};
    expect(getMaxRearCameraMp({camera})).toBe(50);
    expect(hasOis({camera})).toBe(true);
    expect(hasFingerprint({sensors: {fingerprint_reader: "Side-mounted"}})).toBe(true);
    expect(hasFingerprint({sensors: {fingerprint_sensor: "Not supported"}})).toBe(false);
    expect(hasNfc({connectivity: {nfc: "Yes (excluding India)"}})).toBe(false);
    expect(getNetworkGeneration({network: {sim: "Dual SIM"}})).toBe("");
    expect(getNetworkGeneration({name: "Example 5G"})).toBe("");
    expect(getNetworkGeneration({name: "Example 5G", network: {"5g": false, network_type: "4G"}})).toBe("4G");
  });

  it("restores every checkbox group, custom range and sorting after a refresh", () => {
    const state = parse("/smartphones?min_price=14000&priceMax=27000&sort=newest&query=plus");
    Object.assign(state.filters, {
      brand: ["vivo", "samsung"], ram: ["6 GB", "8 GB"], storage: ["128 GB", "256 GB"],
      battery: ["5000mah-plus", "fast-charge-33w-plus"], network: ["4G", "5G"],
      processor: ["Qualcomm", "MediaTek"], display: ["AMOLED", "LCD"],
      refreshRate: ["120Hz"], rearCamera: ["50 MP"], frontCamera: ["16 MP"],
      additionalFeatures: ["nfc", "ois"],
    });
    expect(parse(listingUrl(state))).toEqual(state);
  });

  it("clears refinements without losing the feed or campaign parameters", () => {
    const cleared = parse("/smartphones");
    cleared.feed = "trending";
    expect(listingUrl(cleared, "?ram=8&brands=vivo&maxPrice=20000&sort=newest&utm_source=test"))
      .toBe("/trending/smartphones?utm_source=test");
    expect(listingUrl(parse("/smartphones"), "?features=5g&min=0&max=20000")).toBe("/smartphones");
  });

  it("preserves multi-select filters, search, sort and tracking when changing brands", () => {
    const state = parse("/smartphones/brand/vivo?ram=8GB,12&maxPrice=20000&sort=price-low&q=pro");
    state.filters.brand.push("Samsung");
    const url = listingUrl(state, "?brand=vivo&utm_source=test");
    expect(url).toContain("/smartphones/filter/under-20000?");
    expect(url).toContain("utm_source=test");
    const result = parse(url);
    expect(result.filters.brand).toEqual(["vivo", "samsung"]);
    expect(result.filters.ram).toEqual(["8 GB", "12 GB"]);
    expect(result.sortBy).toBe("price-low");
    expect(result.searchQuery).toBe("pro");
    expect(result.filters.priceRange.max).toBe(20000);
    expect(listingSeo(result).heading).toContain("Vivo & Samsung");
  });

  it("uses published 5G combinations and query parameters for other refinements", () => {
    const state = parse("/smartphones/brand/oppo?network=5g");
    const path = "/smartphones/brand/oppo/feature/5g";
    expect(listingUrl(state, "", { [path]: 3 })).toBe(path);
    expect(listingUrl(state)).toBe("/smartphones/brand/oppo?features=5g");
    state.filters.additionalFeatures.push("amoled");
    expect(parse(listingUrl(state)).filters.additionalFeatures).toEqual(["5g", "amoled"]);
    expect(listingSeo(state).heading).toContain("OPPO 5G AMOLED");
  });

  it.each([
    ["/smartphones/filter/new", "Latest"],
    ["/trending/smartphones", "Trending"],
    ["/smartphones/upcoming", "Upcoming"],
  ])("retains the feed and context for %s", (path, prefix) => {
    const state = parse(path + "?brand=Vivo&feature=5g&priceMax=20000");
    expect(listingUrl(state)).toMatch(new RegExp("^" + path + "\\?"));
    expect(parse(listingUrl(state))).toEqual(state);
    const meta = listingSeo(state);
    for (const field of ["title", "heading", "description"]) {
      expect(meta[field]).toContain(prefix + " Vivo 5G Smartphones Under ₹20,000");
    }
  });

  it("does not mix RAM, storage and prices across different variants", () => {
    const { filters } = parse("/smartphones/filter/under-20000?ram=8&storage=256GB");
    const options = [
      {ram: "6GB", storage: "256 GB", numericPrice: 17999},
      {ram: "8GB", storage: "128GB", numericPrice: 19000},
      {ram: "8 GB", storage: "256 GB", numericPrice: 22000},
      {ram: "8GB", storage: "256GB", numericPrice: 0},
    ];
    expect(options.some(option => matchesVariant(option, filters))).toBe(false);
    expect(matchesVariant({...options[2], numericPrice: 20000}, filters)).toBe(true);
    expect(matchesVariant(options[3], parse("/smartphones").filters)).toBe(true);
  });

  it("uses owned descriptions from the API and the store only for the matching brand", () => {
    const state = parse("/smartphones/brand/vivo?utm_medium=test");
    const description = "Vivo makes smartphones for photography and everyday use.";
    const raw = {name: "Vivo", description: "<p>" + description + "</p>"};
    expect(state.refined).toBe(false);
    expect(listingSeo(state, [raw]).description).toBe(description);
    expect(listingSeo(state, [{name:"Vivo", raw}]).description).toBe(description);
    expect(listingSeo(parse("/smartphones/brand/apple"), [raw]).description).not.toContain("Vivo");
    const refined = parse("/smartphones/brand/vivo?maxPrice=25000");
    expect(refined.refined).toBe(true);
    expect(listingSeo(refined, [raw]).description).toContain("Under ₹25,000");
  });

  it("handles budget boundaries and does not treat product detail pages as listings", () => {
    expect(parse("/smartphones/vivo-v50-price-in-india")).toBeNull();
    const state = parse("/smartphones/filter/above-50000");
    expect(listingSeo(state).heading).toContain("Above ₹50,000");
    expect(matchesVariant({numericPrice:50000}, state.filters)).toBe(false);
    expect(matchesVariant({numericPrice:50001}, state.filters)).toBe(true);
    expect(listingUrl(state)).toBe("/smartphones/filter/above-50000");
  });

  it("uses the active Google Pixel record for the published Google brand page", () => {
    const brands = [
      {name: "Google", status: "inactive", description: "Old description"},
      {name: "Google Pixel", status: "active", description: "Google Pixel smartphones."},
    ];
    const state = parse("/smartphones/brand/google");
    expect(listingSeo(state, brands).description).toBe("Google Pixel smartphones.");
  });

  it("recognizes ranges, structured refresh rates and explicit wireless charging exclusions", () => {
    const matches = id => SMARTPHONE_FEATURE_CATALOG.find(item => item.id === id).match;
    for (const rate of ["1-120Hz", {maximum_hz: 120}]) {
      expect(matches("high-refresh-rate")({display:{refresh_rate:rate}})).toBe(true);
    }
    for (const value of [false, "Not supported", "No", 0]) {
      expect(matches("wireless-charging")({battery:{wireless_charging:value}})).toBe(false);
    }
    expect(matches("wireless-charging")({battery:{wireless_charging:"15W"}})).toBe(true);
  });
});
