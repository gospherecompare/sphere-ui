import { describe, expect, it } from "vitest";
import {
  NEWS_LISTING_SEO,
  buildNewsArticleCanonicalPath,
  sanitizeNewsArticleHtml,
} from "./newsSeo";

describe("news canonical routes", () => {
  it("uses the existing news prefix for the listing and article pages", () => {
    expect(NEWS_LISTING_SEO.canonicalPath).toBe("/news");
    expect(NEWS_LISTING_SEO.title).toBe(
      "Tech News, Gadget Launches, Reviews & Buying Guides | MobilesX",
    );
    expect(buildNewsArticleCanonicalPath("sample-story")).toBe(
      "/news/sample-story",
    );
  });
});

describe("sanitizeNewsArticleHtml", () => {
  it("preserves publisher links without rewriting their host", () => {
    const html = '<p><a href="https://publisher.example/story">Source</a></p>';
    expect(sanitizeNewsArticleHtml(html)).toBe(
      html,
    );
  });

  it("removes links to the retired TryHook host and keeps their text", () => {
    const sourceHost = ["https://", "tryhook.shop"].join("");
    const html = `<p><a href="${sourceHost}/smartphones/example">Phone</a></p>`;
    expect(sanitizeNewsArticleHtml(html)).toBe("<p><a>Phone</a></p>");
  });

  it("removes protocol-relative and www TryHook links", () => {
    const html =
      '<p><a href="//www.tryhook.shop/story">Source</a> <a href="http://tryhook.shop/story">Article</a></p>';
    expect(sanitizeNewsArticleHtml(html)).toBe(
      "<p><a>Source</a> <a>Article</a></p>",
    );
  });
});
