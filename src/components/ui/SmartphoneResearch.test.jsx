import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import CompetitorCards from "./CompetitorCards";
import SmartphoneSpecifications, { PhoneJumpMenu } from "./SmartphoneSpecifications";
import { RelatedSmartphones, SmartphoneBrowsing } from "./SmartphoneDiscovery";
import { RecentlyViewedPhones, TrendingPhones, MostSearchedPhones } from "./SmartphoneRows";
import { indexPhones } from "../../utils/smartphoneDiscovery";
import DetailPageNavigator from "./DetailPageNavigator";
import { competitorRows, competitorSpecs, competitorHighlights, competitorGroups, toggleComparison, comparisonLimit } from "../../utils/competitorSpecs";

const alternatives = [
  { id: 1, name: "OPPO K14 5G", brand: "OPPO", price: 17999 },
  { id: 2, name: "vivo Y31 5G", brand: "vivo", price: 16999 },
  { id: 3, name: "OPPO F33 Pro 5G", brand: "OPPO", price: 37999 },
];

function rivals(props = {}) {
  return renderToStaticMarkup(
    <StaticRouter location="/smartphones/oppo-k14-5g-price-in-india">
      <CompetitorCards
        productId={1} currentDevice={alternatives[0]} productName="OPPO K14 5G"
        currentPrice={17999} currentBrand="OPPO" fallbackCompetitors={alternatives}
        catalog={[{ product_id: 2, performance: { processor: "Snapdragon 4 Gen 2" },
          battery: { capacity: "5500 mAh", wired_charging: "44W" }, display: { refresh_rate: "120Hz" } }]}
        {...props}
      />
    </StaticRouter>,
  );
}

describe("Smartphone detail research", () => {
  it("uses the same text-only headings for budget, history and ranked rows", () => {
    const page = renderToStaticMarkup(
      <StaticRouter location="/smartphones/oppo-k14-5g-price-in-india">
        <SmartphoneBrowsing phones={new Map()} brands={[]} recentlyViewed={[]} />
      </StaticRouter>,
    );
    const headings = page.match(/<h2\b[^>]*>.*?<\/h2>/g);
    expect(headings.map(h => h.replace(/<[^>]+>/g, ""))).toEqual([
      "Phones by budget", "Recently viewed smartphones", "Trending smartphones", "Most searched smartphones",
    ]);
    expect(page.match(/class="mx-phone-section-head"/g)).toHaveLength(headings.length);
    expect(headings.join("")).not.toContain("<svg");
    expect(page).toContain('href="/trending/smartphones"');
    expect(page).toContain("Your recently viewed phones will appear here.");
  });

  it("uses catalog prices and available specs for a short, deduplicated viewing history", () => {
    const phones = indexPhones([
      { ...alternatives[0], spec_score: 88, battery: { capacity: "7000 mAh" }, display: { refresh_rate: "120 Hz" } },
      { ...alternatives[1], spec_score: 87, allow_spec_score: false },
    ], phone => phone.price);
    const page = renderToStaticMarkup(
      <StaticRouter location="/phonefinder">
        <RecentlyViewedPhones phones={phones} recentlyViewed={[{ id: 1, price: 100 }, { id: 2 }, { id: 1 }]} />
      </StaticRouter>,
    );
    expect(page).toContain('class="mx-shelf-track is-short"');
    expect(page.match(/class="mx-shelf-phone"/g)).toHaveLength(2);
    expect(page).toContain('href="/smartphones/oppo-k14-5g-price-in-india"');
    expect(page).toContain("₹17,999");
    expect(page).toContain("7,000 mAh");
    expect(page).toContain("120 Hz");
    expect(page).toContain("View specs");
    expect(page.match(/aria-label="MobilesX score [^"]+"/g)).toEqual(['aria-label="MobilesX score 88 out of 100"']);
  });

  it.each([TrendingPhones, MostSearchedPhones])("keeps feed order and links when prerendering %s", Row => {
    const page = renderToStaticMarkup(
      <StaticRouter location="/phonefinder">
        {createElement(Row, { phones: new Map(), initialItems: [alternatives[2], alternatives[0], { id: 2, name: "vivo Y31 5G" }] })}
      </StaticRouter>,
    );
    expect(page.match(/href="\/smartphones\/[^"]+"/g)).toEqual([
      'href="/smartphones/oppo-f33-pro-5g-price-in-india"',
      'href="/smartphones/oppo-k14-5g-price-in-india"',
      'href="/smartphones/vivo-y31-5g-price-in-india"',
    ]);
    expect(page).toContain("Price pending");
  });

  it("links related phones and compares their starting prices with the selected variant", () => {
    const phones = indexPhones([
      alternatives[0],
      { ...alternatives[1], spec_score: 88.7, battery: { capacity: "5500 mAh", wired_charging: "44W" } },
      { ...alternatives[2], spec_score: 86, allow_spec_score: false, allow_compare: false },
      { id: 4, name: "OnePlus N6x", brand: "OnePlus", price: 19999 },
    ], phone => phone.price);
    const device = { ...alternatives[0], battery: { capacity: "7000 mAh", wired_charging: "45W" } };
    const render = (selectedPrice, compareLimit = 4) => renderToStaticMarkup(
      <StaticRouter location="/smartphones/oppo-k14-5g-price-in-india">
        <RelatedSmartphones phones={phones} device={device} productName="OPPO K14 5G"
          price={19999} selectedPrice={selectedPrice} compareLimit={compareLimit} variantIndex={1} />
      </StaticRouter>,
    );
    const page = render(19999);
    expect(page.match(/class="mx-related-product"/g)).toHaveLength(3);
    const links = page.match(/href="\/compare(?:\/|\?models=)[^"]+-comparison[^"]*"/g);
    expect(links).toHaveLength(2);
    for (const link of links) expect(link).toMatch(/#[^"]*variants=1,0"/);
    expect(page).not.toContain("Compare OPPO K14 5G with OPPO F33 Pro 5G");
    expect(page).toContain("View specs");
    expect(page).toContain("7,000 mAh");
    expect(page).toContain("5,500 mAh");
    expect(page).toContain("Not listed");
    expect(page).toContain('value="charging"');
    expect(page).toContain('aria-label="Compare specifications, Battery"');
    expect(page).toContain('aria-pressed="true"');
    expect(page).not.toContain("<select");
    expect(page).toContain('href="/smartphones/vivo-y31-5g-price-in-india"');
    expect(page).toContain('href="/smartphones/oppo-f33-pro-5g-price-in-india"');
    expect(page).toContain("₹3,000 less");
    expect(page).toContain("₹18,000 more");
    expect(page).toContain("Same price");
    expect(page.match(/aria-label="MobilesX score [^"]+"/g)).toEqual(['aria-label="MobilesX score 89 out of 100"']);
    expect(render(0, 0)).not.toMatch(/href="\/compare\/|mx-related-diff/);
  });

  it("keeps product and comparison links and displays only real rivals", () => {
    const page = rivals();
    expect(page.match(/<article/g)).toHaveLength(2);
    expect(page).toContain('href="/smartphones/vivo-y31-5g-price-in-india"');
    expect(page).toMatch(/href="\/compare\/[^"]+-comparison"/);
    expect(page).toContain("Snapdragon 4 Gen 2");
    expect(page).toContain("5,500 mAh");
    expect(page).toContain("44 W");
    expect(page).toContain("120 Hz");
    expect(page).toContain("Budget");
    expect(page).toContain("Same brand");
    expect(page).not.toContain("% match");
  });

  it("uses the selected price for changes and omits unavailable or disabled actions", () => {
    const base = rivals();
    expect(base).toContain("₹1,000 less");
    expect(base).toContain("₹20,000 more");
    expect(rivals({ currentPrice: 21999 })).toContain("₹5,000 less");
    expect(rivals({ currentPrice: 16999 })).toContain("Same price");
    const unknown = rivals({ currentPrice: null, compareDisabled: true });
    expect(unknown).not.toContain("mx-price-change");
    expect(unknown).not.toContain("Budget");
    expect(unknown).not.toMatch(/href="\/compare(?:\/|\?models=)/);
  });

  it("shows both phones and the current configuration in each detailed comparison", () => {
    const page = rivals({
      currentVariant: { ram: "8 GB", storage: "256GB" },
      currentVariantIndex: 2,
      currentDevice: { ...alternatives[0], battery: { capacity: "7000 mAh" } },
      catalog: [{
        product_id: 2,
        variants: [
          { price: 23999, ram: "8 GB", storage: "256 GB" },
          { store_prices: [{ price: "₹16,999" }], ram: "4GB", storage: "128GB" },
        ],
        battery: { capacity: "5500 mAh", wired_charging: "44 W" },
        display: { panel: "LCD", refresh_rate: "120 Hz", size: "6.68 inches" },
        performance: { chipset: "Qualcomm Snapdragon 4 Gen 2" },
        camera: { front_camera: { resolution: "8MP" } },
      }],
    });
    expect(page).toContain("8 GB / 256 GB");
    expect(page).toContain("4 GB RAM · 128 GB storage");
    expect(page).toContain('aria-label="vivo Y31 5G compared with OPPO K14 5G"');
    expect(page).toMatch(/Smaller battery.*?5,500 mAh.*?vs 7,000 mAh/);
    expect(page).toContain('aria-label="Trade-offs"');
    expect(page).toContain("Add to Compare");
    expect(page).toContain("Compare OPPO K14 5G with vivo Y31 5G");
    expect(page).toContain("variants=2,1");
  });

  it("does not claim an unknown or ambiguous memory variant at a listed price", () => {
    const device = { variants: [
      { price: 19999, ram: "8GB", storage: "256 GB" },
      { price: 19999, ram: "6GB", storage: "256 GB" },
    ] };
    expect(competitorSpecs(device, 19999)).toMatchObject({ ram: "", storage: "256 GB" });
    expect(competitorSpecs(device, 18999).storage).toBeFalsy();
    expect(competitorSpecs(device, null).ram).toBeFalsy();
  });

  it("puts differences before shared values and avoids ranking processor names or missing data", () => {
    const rows = competitorRows(
      { processor: "Snapdragon", battery: 7000, refresh: 144, front: 16 },
      { processor: "Dimensity", battery: 7000, refresh: 120 },
    );
    expect(rows.map(row => row.key)).toEqual(["processor", "refresh", "battery", "front"]);
    expect(rows.map(row => row.direction)).toEqual([0, 1, 0, 0]);
    expect(rows[3]).toMatchObject({ different: false, base: "" });
  });

  it("separates measurements from unranked changes and handles memory units and weight", () => {
    const result = competitorHighlights(competitorRows(
      { processor: "Chip B", storage: "1 TB", weight: 180, battery: 5500, ram: "4 GB", front: 16 },
      { processor: "Chip A", storage: "512 GB", weight: 190, battery: 7000, ram: "6 GB" },
    ));
    expect(result.up.map(r => r.label)).toEqual(["More storage", "Lighter"]);
    expect(result.down.map(r => r.label)).toEqual(["Smaller battery", "Less RAM"]);
    expect(result.neutral.map(r => r.key)).toEqual(["processor"]);
  });

  it("finds cheaper and same-brand phones beyond the ranked results and excludes self and duplicates", () => {
    const options = {
      ranked: [alternatives[2], alternatives[1]], productId: 1, productName: "OPPO K14 5G",
      price: 17999, brand: "oppo", limit: 3,
      phones: [...alternatives, { id: "4", name: "OPPO K14 Lite", brand: "Oppo", price: 15000 },
        { id: 6, name: "OPPO K14 5G", price: 16000 }],
    };
    const result = competitorGroups(options);
    expect(result.map(g => g.items.map(p => p.name))).toEqual([
      ["vivo Y31 5G", "OPPO F33 Pro 5G"], ["vivo Y31 5G", "OPPO K14 Lite"],
      ["OPPO K14 Lite", "OPPO F33 Pro 5G"],
    ]);
    expect(competitorGroups({ ...options, price: 14999 }).map(g => g.name)).not.toContain("Budget");
    expect(competitorGroups({ ...options, price: 37999 })[1].items.map(p => p.name)).not.toContain("OPPO F33 Pro 5G");
  });

  it("keeps a removable selection, honors device limits and supports up to four phones", () => {
    const devices = [1, 2, 3, 4, 5].map(id => ({ id, limit: comparisonLimit({}) }));
    const selected = devices.reduce(toggleComparison, []);
    expect(selected).toHaveLength(4);
    expect(toggleComparison(selected, devices[0])).toEqual(devices.slice(1, 4));
    const restricted = { id: 10, limit: comparisonLimit({ compare_limit: 2 }) };
    const pair = toggleComparison([devices[0]], restricted);
    expect(toggleComparison(pair, devices[1])).toBe(pair);
    expect(toggleComparison(devices.slice(0, 3), restricted)).toHaveLength(3);
    expect(comparisonLimit({allow_compare: false})).toBe(0);
    expect(comparisonLimit({allow_compare: true, compare_limit: 4}, {allow_compare: false})).toBe(4);
    expect(comparisonLimit({allow_compare: false}, {allow_compare: true})).toBe(0);
    expect(comparisonLimit({}, {allow_compare: false})).toBe(0);
  });

  it("renders expandable sets with real links and no controls for restricted models", () => {
    const page = rivals({ fallbackCompetitors: [...alternatives, { id: 7, name: "Phone Seven", price: 17000 },
      { id: 8, name: "Phone Eight", price: 19000 }], catalog: [{ id: 7, allow_compare: false }] });
    expect(page).toContain("Show more");
    expect(page).toContain('aria-expanded="false"');
    expect(page).toContain("View Phone Seven details");
    expect(page).not.toContain("Add Phone Seven to comparison");
    expect(page).not.toContain("Compare OPPO K14 5G with Phone Seven");
    expect(rivals({compareDisabled:true})).not.toContain("Add to Compare");
  });

  it("provides paging only for multiple alternatives and shares the same actions across layouts", () => {
    const page = rivals();
    expect(page).toContain('aria-label="Browse alternatives"');
    expect(page).toContain("1 of 2");
    expect(page.match(/href="\/compare\//g)).toHaveLength(2);
    expect(page.match(/aria-label="Add [^"]+ to comparison"/g)).toHaveLength(2);
    expect(page).toContain("Shortlist");
    expect(page).toContain("Compare now");
    expect(rivals({ maxCards: 1 })).not.toContain("Browse alternatives");
    expect(rivals({ compareDisabled: true })).not.toContain("Shortlist");
  });

  it("renders all available rows, including nested data, band lists and explicit negatives", () => {
    const page = renderToStaticMarkup(<SmartphoneSpecifications groups={[
      { id: "network", title: "Network", rows: [
        ["supported_5g_bands", ["n1", "n3", "n78"]], ["wifi", { supported: false }],
        ["volte", true], ["sim_type", "Dual SIM"], ["esim", false], ["nfc", false],
        ["extra", { values: [{ name: "Example", score: 92 }] }], ["missing", "N/A"],
      ] },
      { id: "empty", title: "Empty", rows: [] },
    ]} />);
    expect(page).toContain('id="spec-network"');
    expect(page).not.toContain('aria-label="Specification categories"');
    expect(page).toContain("Supported 5G bands");
    expect(page).toContain("n1, n3, n78");
    expect(page).toContain("Supported: No");
    expect(page).toContain("VoLTE");
    expect(page).toContain("Name: Example");
    expect(page).toContain("<dt>NFC</dt><dd><span>No</span>");
    expect(page).not.toMatch(/object Object|Score:|spec-empty|Missing/);
  });

  it("allows phone-only jump controls without changing other device navigation", () => {
    const sections = [{ id: "spec-specifications", label: "Specs" }];
    const phone = renderToStaticMarkup(<DetailPageNavigator sections={sections}
      activeId="spec-specifications">
      <PhoneJumpMenu sections={sections} activeId="spec-specifications" groups={[
        { id: "battery", title: "Battery & charging", rows: [["capacity", "7000 mAh"]] },
        { id: "empty", title: "Unavailable", rows: [] },
      ]} />
    </DetailPageNavigator>);
    expect(phone).toContain('aria-current="location"');
    expect(phone).toContain('aria-label="Jump to a section"');
    expect(phone).toContain('aria-haspopup="dialog"');
    expect(phone).toContain('value="spec-specifications" aria-current="location"');
    expect(phone).toContain('value="battery"');
    expect(phone).toContain("Detailed specifications");
    expect(phone).not.toMatch(/<select|Unavailable/);
    expect(renderToStaticMarkup(<DetailPageNavigator sections={sections} />)).not.toContain("<dialog");
  });

  it("counts only readable spec rows and links each category to its table", () => {
    const page = renderToStaticMarkup(<SmartphoneSpecifications groups={[
      { id: "empty", title: "Empty", rows: [["unknown", null]] },
      { id: "body", title: "Design & build", rows: [["weight", "175 g"], ["weight", "175 g"]] },
      { id: "display", title: "Display", rows: [["panel", "OLED"], ["refresh_rate", "120 Hz"]] },
    ]} />);
    const menu = page.match(/<nav[\s\S]*?<\/nav>/)?.[0];
    expect(menu).toContain("3 specs");
    const buttons = menu.match(/<button[\s\S]*?<\/button>/g);
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).toContain('aria-controls="spec-body"');
    expect(buttons[0]).toContain('aria-current="location"');
    expect(buttons[0].replace(/<[^>]+>/g, "")).toContain("1 specification");
    expect(buttons[1]).toContain('aria-controls="spec-display"');
    expect(buttons[1]).not.toContain('aria-current');
    expect(buttons[1].replace(/<[^>]+>/g, "")).toContain("2 specifications");
    expect(menu).not.toContain("spec-empty");
  });

  it("combines equivalent battery fields while keeping the separate rated capacity", () => {
    const page = renderToStaticMarkup(<SmartphoneSpecifications groups={[{
      id: "battery", title: "Battery", rows: [
        ["capacity", "7000 mAh"], ["battery_capacity_mah", 7000], ["rated_capacity", "6,800 mAh"],
      ],
    }]} />);
    expect(page.match(/7,000 mAh/g)).toHaveLength(1);
    expect(page).toContain("6,800 mAh");
  });
});
