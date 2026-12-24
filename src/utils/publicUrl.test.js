import { describe, expect, it } from "vitest";
import { siteComparisonPath, toCanonicalPagePath, toCanonicalPageUrl, tvSizeVariant } from "./publicUrl";

describe("public SEO URLs", () => {
  it("normalizes the site host and removes tracking only from the canonical", () => {
    const url = "http://www.mobilesx.in/smartphones/apple-iphone-17-price-in-india/?ref=ad#specs";
    expect(toCanonicalPageUrl(url)).toBe("https://mobilesx.in/smartphones/apple-iphone-17-price-in-india");
    expect(toCanonicalPagePath(url)).toBe("/smartphones/apple-iphone-17-price-in-india?ref=ad#specs");
    expect(toCanonicalPageUrl("/")).toBe("https://mobilesx.in/");
    expect(toCanonicalPageUrl("//www.mobilesx.in/news/")).toBe("https://mobilesx.in/news");
    expect(toCanonicalPageUrl("https://example.com/about")).toBe("https://example.com/about");
  });

  it("maps the shared comparison prefix and preserves the Phone Finder URL", () => {
    expect(siteComparisonPath("/tech/compare/one-and-two-comparison/")).toBe("/compare/one-and-two-comparison");
    expect(siteComparisonPath("/compare/one-and-two-comparison")).toBe("/compare/one-and-two-comparison");
    expect(siteComparisonPath("/tech/phonefinder")).toBe("/tech/phonefinder");
  });

  it("resolves a size in an existing TV path only for an exact model and variant", () => {
    const sizes = [{ screen_size: "43 inch" }, { screen_size_value: 55 }];
    expect(tvSizeVariant("tv-55-inch-uhd", "tv-uhd", sizes)).toBe(1);
    expect(tvSizeVariant("tv-42-inch-uhd", "tv-uhd", sizes)).toBe(-1);
    expect(tvSizeVariant("tv-55-inch-uhd", "other-tv-uhd", sizes)).toBe(-1);
    expect(tvSizeVariant(null, "tv-uhd", sizes)).toBe(-1);
  });
});
