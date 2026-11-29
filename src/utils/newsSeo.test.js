import { describe, expect, it } from "vitest";
import {
  normalizeLegacySiteUrls,
} from "./publicUrl";
import {
  NEWS_LISTING_SEO,
  buildNewsArticleCanonicalPath,
  sanitizeNewsArticleHtml,
} from "./newsSeo";

describe("news canonical routes", () => {
  it("uses the existing news prefix for the listing and article pages", () => {
    expect(NEWS_LISTING_SEO.canonicalPath).toBe("/news");
    expect(NEWS_LISTING_SEO.title).toBe(
      "Latest Tech News, Launches & Reviews | MobilesX",
    );
    expect(buildNewsArticleCanonicalPath("sample-story")).toBe(
      "/news/sample-story",
    );
  });
});

describe("normalizeLegacySiteUrls", () => {
  it("rewrites legacy site hosts while retaining paths", () => {
    const legacyOrigin = ["https://", "tryhook.shop"].join("");
    expect(normalizeLegacySiteUrls(`${legacyOrigin}/smartphones/example`)).toBe(
      "https://mobilesx.in/smartphones/example",
    );
    expect(
      normalizeLegacySiteUrls(`//www.${legacyOrigin.slice("https://".length)}/news`),
    ).toBe("https://mobilesx.in/news");
  });
});

describe("sanitizeNewsArticleHtml", () => {
  it("rewrites legacy site links in article content", () => {
    const legacyOrigin = ["https://", "tryhook.shop"].join("");
    expect(
      sanitizeNewsArticleHtml(
        `<p><a href="${legacyOrigin}/smartphones/example">Phone</a></p>`,
      ),
    ).toBe(
      '<p><a href="https://mobilesx.in/smartphones/example">Phone</a></p>',
    );
  });
});
