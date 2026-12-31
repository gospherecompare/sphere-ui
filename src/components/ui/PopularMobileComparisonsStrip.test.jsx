import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { comparisonRoutes, compareRoutes } from "../../utils/compareRoutes";
import { readPreloadedApiResponse } from "../../utils/preloadedApi";
import PopularMobileComparisonsStrip from "./PopularMobileComparisonsStrip";

vi.mock("../../utils/preloadedApi", () => ({ readPreloadedApiResponse: vi.fn() }));

const path = "/compare/beta-and-alpha-comparison";
const phones = [
  { product_id: 1, name: "Alpha", price: 15000, battery: { capacity: "5500 mAh" }, display: { refresh_rate: "90 Hz" } },
  { product_id: 2, name: "Beta", price: 19000, battery: { capacity: "6000 mAh" }, display: { refresh_rate: "120 Hz" } },
];
const pair = { product_id: 1, product_name: "Alpha", compared_product_id: 2, compared_product_name: "Beta" };

function renderStrip({ directory = false, published = [path] } = {}) {
  const routes = comparisonRoutes(published);
  vi.spyOn(compareRoutes, "resultPath").mockImplementation(routes.resultPath);
  vi.spyOn(compareRoutes, "isPublished").mockImplementation(routes.isPublished);
  readPreloadedApiResponse.mockImplementation(url => url.endsWith("/smartphones")
    ? { smartphones: phones }
    : { mostCompared: [pair, pair] });
  return renderToStaticMarkup(
    <StaticRouter location={directory ? "/popular-comparisons" : "/smartphones/filter/new"}>
      <PopularMobileComparisonsStrip directory={directory} />
    </StaticRouter>,
  );
}

describe("Popular phone comparisons", () => {
  afterEach(() => vi.restoreAllMocks());

  it("reuses the home cards and links each ranked pair directly to its published URL", () => {
    const html = renderStrip();
    expect(html.match(/class="mxh-pair"/g)).toHaveLength(1);
    expect(html).toContain('href="' + path + '"');
    expect(html).toContain('href="/popular-comparisons"');
    for (const value of ["₹15,000", "₹19,000", "₹4,000 apart", "5500 mAh", "6000 mAh", "90 Hz", "120 Hz", "Compare specs"]) {
      expect(html).toContain(value);
    }
  });

  it("omits the directory self-link", () => {
    const html = renderStrip({ directory: true });
    expect(html).toContain('class="mxh-pair"');
    expect(html).not.toContain("mxh-heading");
    expect(html).not.toContain('href="/popular-comparisons"');
  });

  it("hides the section if no pair has a published page", () => {
    expect(renderStrip({ published: [] })).toBe("");
  });
});
