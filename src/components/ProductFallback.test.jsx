import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import device, { fetchBrands, fetchHomeAppliances, fetchSmartphone, fetchSmartphones } from "../store/deviceSlice";
import { renderProductDetails } from "../../scripts/prerenderCatalog";

const route = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("react-router-dom", () => ({ useLocation: () => route }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it.each(["/smartphones/example-price-in-india", "/tvs/example-tv"])(
  "keeps only the current product's prerender during loading and retry for %s",
  async (path) => {
    const snapshot = { cloneNode: vi.fn(), dataset: path.startsWith("/smartphones") ? { productId: "204" } : {} };
    const canonical = { href: "https://mobilesx.in" + path };
    vi.stubGlobal("document", {
      querySelector: (selector) => selector.includes("canonical") ? canonical : snapshot,
    });
    const { default: ProductFallback } = await import("./ProductFallback");
    route.pathname = path + "/";
    const { snapshotProductId } = await import("../utils/productSnapshot");
    expect(snapshotProductId(route.pathname)).toBe(path.startsWith("/smartphones") ? 204 : null);
    expect(renderToStaticMarkup(<ProductFallback routePending />)).toContain("Checking current prices");
    const retry = renderToStaticMarkup(<ProductFallback retry={vi.fn()} />);
    expect(retry).toContain("Showing saved details");
    expect(retry).toContain("Try again");
    route.pathname = path + "-other";
    expect(snapshotProductId(route.pathname)).toBeNull();
    expect(renderToStaticMarkup(<ProductFallback routePending />)).toBe("");
    expect(renderToStaticMarkup(<ProductFallback />)).toContain("Loading product details");
    const failed = renderToStaticMarkup(<ProductFallback retry={vi.fn()} />);
    expect(failed).not.toContain("Showing saved details");
    expect(failed).toContain(path.startsWith("/smartphones") ? 'href="/smartphones"' : 'href="/tvs"');
  },
);

it("loads the correct model independently of a failed catalogue and discards stale responses", () => {
  let state = device(undefined, fetchSmartphones.pending("catalog"));
  state = device(state, fetchSmartphone.pending("first", 100));
  state = device(state, fetchSmartphone.pending("second", 204));
  expect(state.loading).toBe(true);
  state = device(state, fetchSmartphones.rejected(new Error("offline"), "catalog"));
  expect(state.smartphoneDetailRequest).toBe("second");
  state = device(state, fetchSmartphone.fulfilled({ product_id: 204, name: "OPPO K14 5G" }, "second", 204));
  state = device(state, fetchSmartphone.fulfilled({ product_id: 100, name: "Other" }, "first", 100));
  expect(state.selectedDevice.name).toBe("OPPO K14 5G");
  expect(state.smartphoneDetailRequest).toBeNull();
  expect(state.smartphoneCatalogFailed).toBe(true);
});

it("keeps the name, price and variants before the full list of saved specs", () => {
  const html = renderProductDetails({
    name: "OPPO K14 5G", price: 17999, image: "/phone.webp", specs: [["Display", "LCD"]],
    prices: [{ option: "128 GB", amount: 17999 }, { option: "256 GB", amount: 19999 }],
  }, String);
  expect(html).toContain("<h1>OPPO K14 5G</h1>");
  expect(html).toContain("₹17,999");
  expect(html).toContain("256 GB");
  expect(html.indexOf("Variants and prices")).toBeLessThan(html.indexOf("Key specifications"));
  expect(html).toContain("<dt>Display</dt><dd>LCD</dd>");
});

it("keeps catalog failures separate from unrelated API requests and clears them on retry", () => {
  let state = device(undefined, fetchSmartphones.rejected(new Error("offline"), "phones"));
  state = device(state, fetchBrands.pending("brands"));
  expect(state.smartphoneCatalogFailed).toBe(true);
  expect(state.tvCatalogFailed).toBe(false);
  state = device(state, fetchHomeAppliances.rejected(new Error("offline"), "tvs"));
  state = device(state, fetchSmartphones.pending("retry"));
  expect(state.smartphoneCatalogFailed).toBe(false);
  expect(state.tvCatalogFailed).toBe(true);
  state = device(state, fetchHomeAppliances.fulfilled([], "retry"));
  expect(state.tvCatalogFailed).toBe(false);
});
