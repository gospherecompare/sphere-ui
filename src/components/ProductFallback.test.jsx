import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import device, { fetchBrands, fetchHomeAppliances, fetchSmartphones } from "../store/deviceSlice";

const route = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("react-router-dom", () => ({ useLocation: () => route }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it.each(["/smartphones/example-price-in-india", "/tvs/example-tv"])(
  "keeps only the current product's prerender during loading and retry for %s",
  async (path) => {
    const snapshot = { cloneNode: vi.fn() };
    const canonical = { href: "https://mobilesx.in" + path };
    vi.stubGlobal("document", {
      querySelector: (selector) => selector.includes("canonical") ? canonical : snapshot,
    });
    const { default: ProductFallback } = await import("./ProductFallback");
    route.pathname = path + "/";
    expect(renderToStaticMarkup(<ProductFallback routePending />)).toBe("<div></div>");
    const retry = renderToStaticMarkup(<ProductFallback retry={vi.fn()} />);
    expect(retry).toContain("last available product details");
    expect(retry).toContain("Try again");
    route.pathname = path + "-other";
    expect(renderToStaticMarkup(<ProductFallback routePending />)).toBe("");
    expect(renderToStaticMarkup(<ProductFallback />)).toContain("Loading product details");
    expect(renderToStaticMarkup(<ProductFallback retry={vi.fn()} />)).not.toContain("last available");
  },
);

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
