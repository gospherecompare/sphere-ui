import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { comparisonInsights, productInsights, storageOptions } from "./buyerInsights.js";
import { archiveLinks, assignComparisons, buildCatalogGuides, mentionedPhones, productBrowseLinks } from "./catalogGuides.js";
import { phoneSpecs } from "./prerenderCatalog.js";
import { assertPublishedRoutes } from "./sitemaps.js";
import { guidePlugin } from "./guidePlugin.js";
import { guideBucket } from "../src/utils/guideBucket.js";
import BuyingGuide from "../src/components/BuyingGuide.jsx";

function device(name, price, specs = []) {
  return { path: "/smartphones/" + name.toLowerCase().replaceAll(" ", "-") + "-price-in-india",
    phone: true, name, price, specs, prices: [] };
}

describe("catalog evidence", () => {
  it("links filtered copies by path and picks the narrowest matching budget", () => {
    const phone = { ...device("Alpha", 12500), brand: "Example" };
    const tv = { phone: false, path: "/tvs/panel" };
    const collections = new Map([
      ["/smartphones/filter/under-30000", [{ ...phone }]],
      ["/smartphones/filter/under-15000", [{ ...phone }]],
      ["/smartphones/brand/example/feature/5g", [{ ...phone }]],
      ["/tvs/features/large-screen", [{ ...tv, price: 60000 }]],
    ]);
    const browse = productBrowseLinks([phone, tv], collections, () => "Large TVs");
    expect(browse.get(phone.path).map(item => item.path)).toEqual([
      "/smartphones/filter/under-15000", "/smartphones/brand/example/feature/5g",
    ]);
    expect(browse.get(tv.path)).toEqual([{ path: "/tvs/features/large-screen", name: "Large TVs" }]);
  });

  it("keeps the oldest and newest stories linked without self links or empty headlines", () => {
    const articles = [1, 3, 2].map(day => ["/news/" + day, {
      title: "Story " + day, category: "Phones", publishedAt: "2026-01-0" + day,
    }]);
    const archive = archiveLinks([...articles, ["/news/draft", {title: ""}]]);
    expect(archive.get("/news/1").map(i => i.path)).toEqual(["/news/2"]);
    expect(archive.get("/news/2").map(i => i.path)).toEqual(["/news/3", "/news/1"]);
    expect(archive.get("/news/3").map(i => i.path)).toEqual(["/news/2"]);
    expect(archive.has("/news/draft")).toBe(false);
    articles[2][1].category = "Messaging";
    const single = archiveLinks(articles);
    expect(single.get("/news/1").map(i => i.path)).toContain("/news/2");
    expect(single.get("/news/3").map(i => i.path)).toContain("/news/2");
  });
  it("maps alternate phone fields without confusing capacity, power or touch sampling", () => {
    const data = Object.fromEntries(phoneSpecs({
      performance: { processor: "Chip A" },
      display: { size_inches: 6.5, panel_type: "OLED", touch_sampling_rate_hz: 240 },
      battery: { capacity_rated_mah: 4800, capacity_typical_mah: 5000,
        charging_power: { wired: "45 W", wireless: "15 W" } },
      camera: { rear_camera: { main_camera: { resolution: "50 MP" } } },
    }));
    expect(data).toEqual({ Processor: "Chip A", "Screen size": "6.5 inches", Display: "OLED",
      Battery: "5000 mAh", Charging: "45 W", "Main camera": "50 MP" });
    expect(phoneSpecs({ battery: { capacity_rated_mah: 4800, charging_power: { wireless: "10 W" } } })).toEqual([]);
  });

  it("avoids declaring a winner for partial or tied specifications", () => {
    const a = device("Model A", 10000, [["Battery","5000 mAh"], ["Refresh rate","120 Hz"]]);
    const b = device("Model B", 12000, [["Battery","6000 mAh"], ["Refresh rate","120Hz"]]);
    const c = device("Model C", null);
    expect(comparisonInsights([a,b,c])).toEqual([]);
    expect(comparisonInsights([a,b]).map(p => p.label)).toEqual(["Starting prices","Battery capacity"]);
    expect(comparisonInsights([a,b])[0].text).toContain("₹2,000");
    expect(comparisonInsights([b,a])[1].text).toContain("Model B");
  });

  it("compares the same RAM and storage even when the cheapest models differ", () => {
    const a = device("First", 12499);
    const b = device("Second", 13803);
    a.prices = [{option:"4 GB / 64GB", amount:12499}, {option:"6 GB / 128 GB",amount:15499}];
    b.prices = [{option:"6GB / 128GB", amount:13999}, {option:"6GB / 128GB",amount:13803}];
    const [entry, equivalent] = comparisonInsights([a,b]);
    expect(entry.text).toContain("₹1,304");
    expect(equivalent.text).toContain("Second at ₹13,803");
    expect(equivalent.text).toContain("₹1,696");
    expect(comparisonInsights([a,b,device("Third", 11000)]).some(p => p.label === equivalent.label)).toBe(false);
  });

  it("uses comparable units, including terabytes, and requires a real price difference", () => {
    const a = device("Model A", 23000, [["Storage options","1TB, 256 GB, 512GB"]]);
    expect(storageOptions(a).map(item => item.label)).toEqual(["256 GB","512 GB","1 TB"]);
    a.prices = [{option:"128 GB", amount:23000}, {option:"128GB",amount:23500},
      {option:"256 GB",amount:25000}];
    expect(productInsights(a)[0].text).toContain("₹2,000");
    expect(productInsights(a)[0].text).not.toContain("₹500 ");
  });

  it("only estimates TV dimensions for known 16:9 resolutions", () => {
    const tv = { ...device("TV", 49999), phone:false,
      specs:[["Screen size","55 inch"], ["Resolution","3840 x 2160"]] };
    expect(productInsights(tv)[0].text).toContain("122 cm");
    tv.specs.pop();
    expect(productInsights(tv)).toEqual([]);
  });
});

describe("discovery and deployment", () => {
  it("keeps smartphone links without buying advice and leaves TV and comparison guides intact", () => {
    const first = { ...device("Alpha", 15000), id: 1 };
    const second = { ...device("Beta", 16000), id: 2 };
    const tv = { ...device("TV", 20000, [["Screen size", "55 inch"], ["Resolution", "3840 x 2160"]]),
      id: 3, phone: false, path: "/tvs/example" };
    const pair = "/compare/alpha-and-beta-comparison";
    const products = new Map([first, second, tv].map(item => [item.path, item]));
    const guides = buildCatalogGuides({
      paths: [...products.keys(), pair], products, collections: new Map(), comparisons: new Map([[pair, {}]]),
    });
    const render = path => renderToStaticMarkup(<BuyingGuide guide={guides.get(path)} />);
    const html = render(first.path);
    expect(html).toContain('<details class="mx-phone-links">');
    expect(html).toContain('href="' + pair + '"');
    expect(html).toContain('href="' + second.path + '"');
    expect(html).not.toMatch(/Buying the|data-buying-guide|mx-guide-facts|mx-guide-source/);
    expect(guides.get(first.path).points).toEqual([]);
    expect(render(tv.path)).toContain("Buying the TV");
    expect(render(pair)).toContain("How to choose between these phones");
  });

  it("links every comparison from each participating phone in the original order", () => {
    const phones = [device("Alpha",1), device("Beta",2), device("Gamma",3)];
    const entries = Array.from({length:21}, (_,i) => ({path:"/compare/"+i,devices:phones}));
    const groups = assignComparisons(entries);
    for (const phone of phones) expect(groups.get(phone.path)).toEqual(entries);
  });

  it("matches named models without incorrectly linking parent or variant products", () => {
    const items = ["Apple iPhone 17", "Apple iPhone 17 Pro", "Apple iPhone 17 Pro Max", "Phone 2"].map(name => device(name));
    expect(mentionedPhones("Apple iPhone 17 Pro Max price",items)).toEqual([items[2]]);
    expect(mentionedPhones("iPhone 17 Pro and iPhone 17 Pro Max",items)).toEqual(items.slice(1,3));
    expect(mentionedPhones("Phone 20 and iPhone 17 series",items)).toEqual([]);
  });

  it("rejects a dropped URL even when the total stays constant", () => {
    const origin = "https://mobilesx.in";
    const before = [{urls:[origin+"/about",origin+"/tvs"]}];
    expect(() => assertPublishedRoutes(before,["/about","/news"],origin)).toThrow("/tvs");
    expect(() => assertPublishedRoutes(before,["/about","/tvs","/news"],origin)).not.toThrow();
  });

  it("escapes catalog text and serves the same public content in the client chunk", () => {
    const path = "/smartphones/example-price-in-india";
    const guide = {heading:"A & B",points:[{label:"Test",text:"<b>quoted</b>"}],
      groups:[{heading:"Browse", items:[{name:"TVs",path:"/tvs"}]}]};
    const html = renderToStaticMarkup(<BuyingGuide guide={guide} />);
    expect(html).toContain("&lt;b&gt;quoted&lt;/b&gt;");
    expect(html).toContain('href="/tvs"');
    const plugin = guidePlugin(new Map([[path,guide]]));
    const key = plugin.resolveId("virtual:buying-guides");
    const count = plugin.load(key).match(/import\(/g).length;
    const content = plugin.load(key + "/" + guideBucket(path, count));
    expect(JSON.parse(content.slice("export default ".length))[path]).toEqual(guide);
  });
});
