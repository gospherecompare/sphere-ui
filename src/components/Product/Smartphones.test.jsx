import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import { listingSeo, listingUrl, readListing } from "../../utils/smartphoneListingState";
import Smartphones from "./Smartphones";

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
