import { describe, expect, it } from "vitest";
import { articleHeadlines, prepareNews, selectNews } from "./newsFeed";

const article = (day, fields = {}) => ({
  title: `News item ${day}`,
  slug: `news-${day}`,
  publishedIso: `2026-12-0${day}T13:30:00Z`,
  ...fields,
});

describe("article headlines", () => {
  it("separates latest, trending and more stories without repeating the current article or links", () => {
    const items = Array.from({ length: 15 }, (_, i) => article(1, {
      slug: String(i), publishedIso: new Date(2026, 11, 15 - i).toISOString(), trending: i === 12,
    }));
    const { latest, trendingStories, moreStories } = articleHeadlines([...items, items[2], null], "0");
    expect(latest).toEqual(items.slice(1, 4));
    expect(trendingStories).toEqual([items[12], ...items.slice(4, 8)]);
    expect(moreStories).toEqual(items.slice(8, 12));
  });

  it("handles a feed too small for a sidebar", () => {
    expect(articleHeadlines([article(1), article(2)], "news-1")).toEqual({
      latest: [article(2)], trendingStories: [], moreStories: [],
    });
  });
});

describe("news listing", () => {
  it("preserves the source array and keeps the newest copy of each link", () => {
    const source = [article(1), article(2), article(3, { slug: "news-1" }), null, { slug: "missing" }];
    const { recent } = prepareNews(source);
    expect(recent).toEqual([source[2], source[1]]);
    expect(source[0]).toEqual(article(1));
  });

  it("keeps stale pins out of the lead and puts every story in the main reading order once", () => {
    const { recent } = prepareNews([article(1, { pinned: true }), ...[2, 3, 4, 5, 6].map((day) => article(day))]);
    const { lead, feed } = selectNews(recent, null, "");
    expect(lead.slug).toBe("news-6");
    expect([lead, ...feed]).toEqual(recent);
  });

  it("supports a recent pin and keeps small feeds in a single list", () => {
    const recent = [article(4), article(3, { pinned: true }), article(2), article(1)];
    expect(selectNews(recent, null, "").lead).toBe(recent[1]);
    expect(selectNews(recent.slice(0, 3), null, "").feed).toEqual(recent.slice(0, 3));
  });

  it("combines topics and multiword search without matching AI inside other words", () => {
    const { recent, topics } = prepareNews([
      article(1, { title: "Mail software", brandName: "Example" }),
      article(2, { title: "New AI tools", summary: "Image editing", brandName: "Example" }),
    ]);
    const ai = topics.find(({ label }) => label === "AI");
    expect(ai).toBeDefined();
    expect(selectNews(recent, ai, " eXaMple ").feed).toEqual([recent[0]]);
    expect(selectNews(recent, ai, "editing    tools").feed).toEqual([recent[0]]);
    expect(selectNews(recent, ai, "mail").feed).toEqual([]);
    expect(topics.some(({ label }) => label === "Reviews")).toBe(false);
  });

  it("does not classify unrelated IPO coverage as a guide", () => {
    const story = article(1, { title: "Company files for IPO under new ticker" });
    const { topics } = prepareNews([story]);
    expect(topics.some(({ label }) => label === "Guides")).toBe(false);
  });

  it("finds an article by a topic even when it only appears in its tags", () => {
    const tagged = article(2, { tags: ["Microsoft", "Cloud services"] });
    const { recent } = prepareNews([tagged, article(1)]);
    expect(selectNews(recent, null, "Microsoft").feed).toEqual([tagged]);
    expect(selectNews(recent, null, "cloud services").feed).toEqual([tagged]);
  });
});
