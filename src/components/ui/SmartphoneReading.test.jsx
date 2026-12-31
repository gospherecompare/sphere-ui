import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { usePublicNewsFeed } from "../../hooks/usePublicNews";
import SmartphoneFaqSection from "./SmartphoneFaqSection";
import SmartphoneNews, { SmartphoneListingNews } from "./SmartphoneNews";

vi.mock("../../hooks/usePublicNews", async importOriginal => ({
  ...await importOriginal(),
  usePublicNewsFeed: vi.fn(),
}));

function renderNews(related, latest, state = {}) {
  usePublicNewsFeed.mockImplementation(({ productId }) =>
    productId ? { stories: related } : { stories: latest, ...state },
  );
  return renderToStaticMarkup(
    <StaticRouter location="/smartphones/example-price-in-india">
      <SmartphoneNews productId="7" productName="Example" phones={new Map([["7", { image: "/example.webp" }]])} />
    </StaticRouter>,
  );
}

describe("Smartphone news", () => {
  it("uses four shared story cards on listings without fetching product coverage", () => {
    const stories = [1, 2, 3, 4, 5].map(i => ({ slug: "story-" + i, title: "Story " + i, productId: i }));
    usePublicNewsFeed.mockClear().mockReturnValue({ stories });
    const html = renderToStaticMarkup(
      <StaticRouter location="/smartphones/filter/new">
        <SmartphoneListingNews devices={[
          { source: { product_id: 1 }, image: "/one.webp" },
          { source: {}, productId: 2, image: "/unrelated.webp" },
        ]} />
      </StaticRouter>,
    );
    expect(usePublicNewsFeed).toHaveBeenCalledTimes(1);
    expect(usePublicNewsFeed).toHaveBeenCalledWith({ limit: 4 });
    expect(html.match(/class="mx-phone-story"/g)).toHaveLength(4);
    expect(html).toContain('href="/news"');
    expect(html).toContain('href="/news/story-4"');
    expect(html).toContain('src="/one.webp"');
    expect(html).not.toMatch(/story-5|unrelated.webp|detail-news/);
  });

  it("separates matching coverage, preserves article URLs and fills four other stories", () => {
    const match = { slug: "launch", title: "Example price and launch date in India", productLinked: true, productIds: [7], productId: 7 };
    const unrelated = { ...match, slug: "another", title: "Another phone", productIds: [23] };
    const news = [1, 2, 3, 4, 5].map(i => ({ title: "Story " + i, slug: "story-" + i }));
    const html = renderNews([match, unrelated], [match, ...news]);
    expect(html).toContain('id="detail-news"');
    expect(html.match(/href="\/news\/launch"/g)).toHaveLength(1);
    expect(html).toContain(match.title);
    expect(html).toContain('src="/example.webp"');
    expect(html).not.toContain(unrelated.title);
    expect(html).toContain('href="/news/story-4"');
    expect(html).not.toContain("Story 5");
  });

  it("keeps a news navigation target and link during loading or an outage", () => {
    expect(renderNews([], [], { loading: true })).toContain('aria-busy="true"');
    const html = renderNews([], [], { error: "Request failed" });
    expect(html).toContain('href="/news"');
    expect(html).toContain("temporarily unavailable");
    expect(html).not.toContain("Request failed");
  });
});

describe("Smartphone questions", () => {
  it("renders each answer once, groups buying topics and keeps unique controls even with duplicate API IDs", () => {
    const items = ["Purchase", "buying", "battery"].map((category, i) => ({
      id: "faq", question: "Question " + i, answer: "Answer " + i, category,
    }));
    const html = renderToStaticMarkup(<SmartphoneFaqSection items={items} initialLimit={2} />);
    expect(html).toContain('id="detail-faqs"');
    expect(html).toContain("Buying<span>2</span>");
    expect(html).toContain("Battery<span>1</span>");
    expect(html).toContain("View all 3 questions");
    expect(html).toContain("Expand all");
    expect(html.match(/class="mx-faq-column"/g)).toHaveLength(2);
    expect(html.match(/data-extra="true"/g)).toHaveLength(1);
    const controls = Array.from(html.matchAll(/aria-controls="([^"]+-answer-\d+)"/g), match => match[1]);
    expect(new Set(controls).size).toBe(items.length);
    for (const id of controls) expect(html).toContain('id="' + id + '"');
    expect(html.match(/Answer 0/g)).toHaveLength(1);
  });

  it("omits empty questions and hides filters when there is only one topic", () => {
    expect(renderToStaticMarkup(<SmartphoneFaqSection items={[null, { question: "No answer" }]} />)).toBe("");
    const html = renderToStaticMarkup(<SmartphoneFaqSection items={[{ question: "Price?", answer: "See offers" }]} />);
    expect(html).toContain("See offers");
    expect(html).not.toContain("mx-faq-topics");
  });
});
