import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import { listingSeo, listingUrl, readListing } from "../../utils/smartphoneListingState";
import Smartphones from "./Smartphones";
import { VariantChoices } from "./SmartphoneResults";

const fixture = vi.hoisted(() => ({ location: {}, endpoint: "", rows: [] }));
vi.mock("react-router-dom", () => ({
  useLocation: () => fixture.location,
  useNavigate: () => vi.fn(),
}));
vi.mock("../../hooks/useDevice", () => ({ useDevice: () => ({ brands: [] }) }));
vi.mock("../../hooks/useStoreLogos", () => ({ default: () => ({ getLogo: () => null }) }));
vi.mock("../../utils/preloadedApi", () => ({
  readPreloadedApiResponse: url => {
    fixture.endpoint = new URL(url).pathname;
    const key = fixture.endpoint.split("/").at(-2);
    return { [key === "api" ? "smartphones" : key]: fixture.rows };
  },
}));
vi.mock("../SEO", () => ({
  default: ({title, description, robots, url}) =>
    <div data-title={title} data-description={description} data-robots={robots} data-url={url} />,
}));
vi.mock("../Breadcrumbs", () => ({ default: () => null }));
vi.mock("../ui/ProductDiscoverySections", () => ({ default: () => null }));
vi.mock("../ui/MobilePhoneHighlights", () => ({ default: () => null }));
vi.mock("../ui/PopularMobileComparisonsStrip", () => ({ default: () => null }));
vi.mock("../ui/LatestNewsRouteSection", () => ({ default: () => null }));

const paths = ["brands", "categories"].flatMap(section => {
  const xml = readFileSync("public/sitemap-" + section + ".xml", "utf8");
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
}).filter(path => /\/smartphones(?:\/|$)/.test(path));
const directory = Object.fromEntries(paths.map(path => [path, 1]));
const render = (path, rows = []) => {
  fixture.location = new URL(path, "https://mobilesx.in");
  fixture.rows = rows;
  return renderToStaticMarkup(<Smartphones />);
};

describe("direct smartphone landings", () => {
  it("introduces recent releases using Indian dates and prices for the active selection", () => {
    const phone = (id, price, launch_date, ram = "8GB") => ({
      product_id: id, name: "Sample " + id, brand_name: "Sample", render_type: "released", launch_date,
      variants: [{variant_id: id, ram, storage: "128GB", base_price: price}],
    });
    const rows = [
      phone(1, 22999, "2024-01-02"), phone(2, 15999, "2024-03-19T18:30:00.000Z"),
      phone(3, 9999, "2024-04-16", "4GB"), phone(4, 17499, "2099-01-01"),
    ];
    const html = render("/smartphones/filter/new?ram=8&sort=price-high", rows);
    const intro = html.match(/<header class="mxp-intro">([\s\S]*?)<\/header>/)?.[1];
    expect(intro).toContain("Listed prices range from ₹15,999 to ₹22,999");
    expect(intro).toContain('href="/smartphones/sample-2-price-in-india"');
    expect(intro).toContain("20 Mar 2024");
    expect(intro).not.toContain("Sample 3");
    expect(intro).not.toContain("Sample 4");
    expect(intro.indexOf("Sample 2")).toBeLessThan(intro.indexOf("Sample 1"));
    expect(html).toContain("Launched 20 Mar 2024");
    expect(render("/smartphones/upcoming", rows)).not.toContain("Recent launches in these results");
    expect(render("/smartphones?ram=4", rows)).not.toContain("Listed prices range");
  });

  it("gives a short, evidence-based phone description and excludes filtered-out upgrades", () => {
    const phone = {
      name: "Sample 5G", product_id: 111, brand_name: "Sample", render_type: "released",
      camera: {rear_camera: {telephoto_camera: {optical_zoom: "3.5x", digital_zoom: "100x"}}},
      display: {size_inches: 6.59, display_type: "Flexible AMOLED", refresh_rate: {maximum_hz:144}},
      performance: {processor: "Octa-core", chipset: "Dimensity 9600M"},
      variants: [
        {variant_id: 1, ram: "8GB", storage: "128GB", base_price: 17000},
        {variant_id: 2, ram: "8GB", storage: "256GB", base_price: 20000},
      ],
    };
    const html = render("/smartphones", [phone]);
    expect(html).toContain("3.5× optical zoom");
    expect(html).not.toContain("100× optical zoom");
    expect(html).toContain("256 GB version costs ₹3,000 more");
    expect(html).toContain("6.59″ · Flexible AMOLED · 144 Hz");
    expect(html).toContain("Dimensity 9600M");
    expect(render("/smartphones?storage=128", [phone])).not.toContain("256 GB version");
    expect(render("/smartphones/upcoming", [phone])).not.toContain("256 GB version");
    const metric = render("/smartphones", [{
      ...phone, display: {size: "17.32 cm", panel: "AMOLED"},
      camera: {rear_camera: {telephoto: {resolution: "200MP", ois: true, digital_zoom: "100x"}}},
    }]);
    expect(metric).toContain("6.82″ · AMOLED");
    expect(metric).toContain("200 MP telephoto camera uses optical stabilisation");
    expect(metric).not.toContain("optical zoom");
  });

  it("checks every eligible configuration for storage prices, including unselected ones", () => {
    const rows = [
      { name: "Sample A", product_id: 1, render_type: "released", variants: [
        {variant_id: 1, ram: "6GB", storage: "128GB", base_price: 17999},
        {variant_id: 2, ram: "6GB", storage: "256GB", base_price: 19999},
        {variant_id: 3, ram: "8GB", storage: "512GB", base_price: 25999},
      ] },
      { name: "Sample B", product_id: 2, render_type: "released", variants: [
        {variant_id: 4, ram: "8GB", storage: "256GB", base_price: 23999},
      ] },
    ];
    const html = render("/smartphones", rows);
    expect(html).toContain("Listed prices range from ₹17,999 to ₹25,999");
    expect(html).toContain("lowest 256 GB price in these results is ₹19,999");
    expect(render("/smartphones?ram=8", rows)).not.toContain("₹19,999");
    expect(render("/smartphones?maxPrice=24000", rows)).toContain("Listed prices range from ₹17,999 to ₹23,999");
  });

  it("uses one filter panel and expands only the relevant group on arrival", () => {
    for (const [path, group] of [
      ["/smartphones", "Price"],
      ["/smartphones/filter/under-20000", "Price"],
      ["/smartphones/feature/5g", "Features"],
      ["/smartphones?brands=vivo", "Brand"],
    ]) {
      const html = render(path);
      expect(html.match(/aria-label="Search phones or brands"/g), path).toHaveLength(1);
      expect(html.match(/class="mxp-options"/g), path).toHaveLength(1);
      const expanded = [...html.matchAll(/aria-expanded="true" aria-controls="[^"]+"><strong>([^<]+)/g)];
      expect(expanded.map(match => match[1]), path).toEqual([group]);
    }
  });

  it("uses only matching variants for the budget note and photo controls for distinct images", () => {
    const phone = {
      name: "Sample phone", product_id: 99, brand_name: "Sample", render_type: "released",
      images: ["front.webp", "back.webp", "front.webp"],
      variants: [
        {variant_id: 21, ram: "4GB", storage: "128GB", base_price: 14000},
        {variant_id: 22, ram: "8GB", storage: "128GB", base_price: 17999},
        {variant_id: 23, ram: "8GB", storage: "256GB", base_price: 20000},
        {variant_id: 24, ram: "8GB", storage: "512GB", base_price: 24999},
      ],
    };
    const html = render("/smartphones/filter/under-20000?ram=8", [phone]);
    expect(html).toContain("₹2,001 below limit");
    expect(html).toContain("8 GB / 128 GB, 2 options");
    expect(html).toContain("Next photo of Sample phone");
    expect(html).toContain("1 / 2");
    expect(render("/smartphones/filter/under-20000?storage=256", [phone])).toContain("At price limit");
    const unfiltered = render("/smartphones", [{ ...phone, images: ["front.webp"] }]);
    expect(unfiltered).not.toContain("mxp-remaining");
    expect(unfiltered).not.toContain("Next photo");
  });

  it("compares variant prices against the selected option and skips missing prices", () => {
    const options = [17999, 20000, 22999, 20000, 0].map((numericPrice, variantId) =>
      ({variantId, numericPrice, label: "Option " + variantId}));
    const choices = currentId => renderToStaticMarkup(<VariantChoices options={options} currentId={currentId} />);
    const priced = choices(1);
    expect(priced).toContain("₹2,001 less");
    expect(priced).toContain("₹2,999 more");
    expect(priced).toContain("Same price");
    expect(priced).toContain("Price pending");
    expect(choices(4)).not.toMatch(/Same price| more| less/);
  });

  it("opens with full specs and store offers for the matching variant, with a grid option", () => {
    const phone = {
      name: "Sample 5G", product_id: 71, brand_name: "Sample", render_type: "released",
      display_status: "Available now",
      images: ["https://res.cloudinary.com/sample/image/upload/v12345/phone.png"],
      performance: {ram_type: "LPDDR5X", storage_type: "UFS 3.1", processor: "MediaTek Dimensity 6300"},
      battery: {capacity: "7000 mAh", charging_power: "45 W", charger_in_box: true},
      launch_date: "2025-03-05", display: {size: "6.5 inch", panel: "AMOLED", refresh_rate: "120 Hz"},
      camera: {rear_camera: {main: {resolution: "50 MP"}, wide: {resolution: "8 MP"}}},
      variants: [
        {variant_id: 1, ram: "6GB", storage: "128GB", store_prices: [
          {store_name: "Other variant", price: 14000, url: "https://example.org/other"},
        ]},
        {variant_id: 2, ram: "8GB", storage: "256GB", store_prices: [
          {store_name: "Shop B", price: 19000, url: "https://example.org/b"},
          {store_name: "Shop A", price: 17999, url: "https://example.org/a"},
        ]},
      ],
    };
    const html = render("/smartphones?ram=8", [phone]);
    expect(html).toContain('aria-label="Grid view"');
    expect(html).toMatch(/aria-label="List view"[^>]*aria-pressed="true"/);
    const article = html.match(/<article class="mxp-phone"[\s\S]*?<\/article>/)?.[0] || "";
    expect(article).toContain("50 + 8 MP rear");
    expect(article).toContain("Available now");
    expect(article).toContain("6.5″ · AMOLED · 120 Hz");
    expect(article).toContain("7,000 mAh · 45 W charging · Charger included");
    expect(article).toContain("8 GB RAM (LPDDR5X) · 256 GB storage (UFS 3.1)");
    expect(article).toContain("MediaTek Dimensity 6300");
    expect(article).toContain('media="(max-width: 700px)"');
    expect(article).toContain("/e_trim/");
    expect(article).toContain('src="https://res.cloudinary.com/sample/image/upload/v12345/phone.png"');
    expect(article).toContain("AMOLED");
    expect(article).toContain("Launched");
    expect(article).toContain("₹17,999");
    expect(article).toContain("8 GB RAM");
    expect(article).toContain("https://example.org/a");
    expect(article.indexOf("Shop A")).toBeLessThan(article.indexOf("Shop B"));
    expect(article).toContain('aria-label="View all 2 store offers"');
    expect(article).toContain('data-current="true"');
    expect(article).toContain("2 stores");
    expect(article).not.toContain("Other variant");
    expect(article).toContain("View full specs");
  });

  it("keeps a phone with no listed offers free of store links and made-up prices", () => {
    const html = render("/smartphones", [
      {name: "Sample phone", brand_name: "Sample", product_id: 111, render_type: "released"},
    ]);
    const article = html.match(/<article class="mxp-phone"[\s\S]*?<\/article>/)?.[0] || "";
    expect(article).toContain("Price pending");
    expect(article).not.toContain("mxp-listed-offers");
    expect(article).not.toContain("₹0");
    expect(article).not.toContain("Launched");
    expect(article).not.toContain("Available now");
    expect(article).not.toContain("Charger included");
  });

  it("matches wired charging independently of capacity across checkboxes and feature URLs", () => {
    const phone = (id, capacity, power_w) => ({
      name: "Charging test " + id, product_id: id, brand_name: "Vivo", render_type: "released",
      variants: [{variant_id: id, base_price: 18000, ram: "8 GB", storage: "1 TB"}],
      battery: {capacity, wired_charging: {power_w}},
    });
    const rows = [phone(1, "7000 mAh", 18), phone(2, "7000 mAh", 65), phone(3, "5000 mAh", 90)];
    for (const path of ["/smartphones/feature/fast-charging", "/smartphones?battery=fast-charge-65w-plus"]) {
      const html = render(path, rows);
      expect(html).toContain("Showing 1-2 of 2 options");
      expect(html).not.toContain("Charging test 1");
      expect(html).toContain("Charging test 2");
      expect(html).toContain("Charging test 3");
    }
    const combined = render("/smartphones?battery=fast-charge-65w-plus,7000mah-plus&storage=1TB", rows);
    expect(combined).toContain("Showing 1-1 of 1 options");
    expect(combined).toContain("Charging test 2");
  });

  it("restores every published listing and preserves its criteria through an extra filter and refresh", () => {
    expect(paths).toContain("/smartphones/filter/under-20000");
    for (const path of paths) {
      const state = readListing(path);
      expect(state, path).toBeTruthy();
      expect(listingUrl(state, "", directory), path).toBe(path);
      const html = render(path);
      expect(html, path).toContain('data-url="https://mobilesx.in' + path + '"');
      expect(html, path).toContain('data-robots="index, follow');
      expect(html, path).toContain(">" + listingSeo(state).heading + "</h1>");
      if (state.feed) expect(fixture.endpoint).toBe("/api/public/" + state.feed + "/smartphones");
      if (/\/filter\/(under|above)-/.test(path)) {
        expect(html, path).toMatch(/<input[^>]*type="radio"[^>]*checked=""/);
      }
      state.filters.ram.push("8 GB");
      const refined = new URL(listingUrl(state, "", directory), "https://mobilesx.in");
      expect(refined.pathname, path).toBe(path);
      const restored = readListing(refined.pathname, refined.search);
      expect(restored.filters, path).toEqual(state.filters);
      expect(restored.feed, path).toBe(state.feed);
      expect(restored.refined, path).toBe(true);
      restored.filters.ram = [];
      expect(listingUrl(restored, refined.search, directory), path).toBe(path);
    }
  });

  it("filters the full catalogue by brand and displays only matching offers", () => {
    const phone = (brand, id, price) => ({
      name: brand + " Test " + id, brand_name: brand, product_id: id, render_type: "released",
      variants: [{ variant_id: id, ram: "8 GB", storage: "128 GB", base_price: price }],
    });
    const rows = [
      ...Array.from({length: 21}, (_, i) => phone("Oppo", i + 1, 14000)),
      phone("Vivo", 22, 15500), phone("Samsung", 23, 16900), phone("Vivo", 24, 27000),
    ];
    const html = render("/smartphones/filter/under-20000?brands=vivo,samsung&ram=8", rows);
    expect(html).toContain("Vivo Test 22");
    expect(html).toContain("Samsung Test 23");
    expect(html).not.toContain("Vivo Test 24");
    expect(html).not.toContain("Oppo Test 1");
    expect(html).toContain('data-robots="noindex, follow');
  });

  it("counts a phone once even when model numbers differ for the same published name", () => {
    const variants = [{ variant_id: 40, ram: "8 GB", storage: "256 GB", base_price: 15999 }];
    const rows = ["AAA", "BBB"].map((model, index) => ({
      name: "Vivo Test 5G", model, brand_name: "Vivo", product_id: index + 1,
      render_type: "released", variants, network: { "5g_support": true },
    }));
    const html = render("/smartphones/feature/5g?brands=vivo&ram=8", rows);
    expect(html).toContain("Showing 1-1 of 1 options");
    expect(html).toContain("Vivo 5G Smartphones with 8 GB RAM in India");
    expect(html).toMatch(/<input[^>]*type="checkbox"[^>]*checked=""/);
  });
});
