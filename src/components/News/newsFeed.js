const titleAndCategory = (story) =>
  [story.category, story.title, story.label].filter(Boolean).join(" ");

const isLaunch = (story) =>
  story.category === "launches" ||
  /\b(launch(?:es|ed|ing)?|debut(?:s|ed)?|unveil(?:s|ed)?|goes on sale)\b/i.test(story.title);

const isReview = (story) =>
  /\b(reviews?|hands[- ]on|first impressions?)\b/i.test(titleAndCategory(story));

const isGuide = (story) =>
  /\b(guides?|how to|tips|versus|vs|compared|comparison)\b/i.test(titleAndCategory(story));

const topics = [
  {
    label: "Smartphones",
    matches: (story) => story.productType === "smartphone" ||
      /smartphone|mobile|iphone|galaxy|redmi|oneplus|pixel|vivo|oppo|motorola|realme/i.test(titleAndCategory(story)),
  },
  { label: "Launches", matches: isLaunch },
  { label: "Reviews", matches: isReview },
  { label: "Guides", matches: isGuide },
  {
    label: "AI",
    matches: (story) => /\b(ai|artificial intelligence|openai|chatgpt|claude|gemini)\b/i.test(titleAndCategory(story)),
  },
  {
    label: "Apps & software",
    matches: (story) => ["apps", "software", "cybersecurity"].includes(story.category) ||
      /\b(outlook|whatsapp|android|ios|windows|apps?)\b/i.test(story.title),
  },
  { label: "Deals", matches: (story) => /\b(deals?|sale|offers?|discounts?|price cut)\b/i.test(story.title) },
];

const timestamp = (story) =>
  Date.parse(story.publishedIso || story.publishedAt || story.updatedIso) || 0;

function recentStories(stories) {
  const sorted = stories
    .filter((story) => story?.slug && story.title)
    .sort((a, b) => timestamp(b) - timestamp(a));
  const seen = new Set();
  return sorted.filter(({ slug }) => {
    if (seen.has(slug)) return false;
    seen.add(slug);
    return true;
  });
}

export function articleHeadlines(stories, currentSlug) {
  const others = recentStories(stories).filter(({ slug }) => slug !== currentSlug);
  const latest = others.slice(0, 3);
  const remaining = others.slice(3);
  // Keep the feed's newest-first order among stories with the same editorial flag.
  const trendingStories = [...remaining]
    .sort((a, b) => Number(Boolean(b.trending)) - Number(Boolean(a.trending)))
    .slice(0, 5);
  const moreStories = remaining.filter((item) => !trendingStories.includes(item)).slice(0, 4);
  return { latest, trendingStories, moreStories };
}

export function prepareNews(stories) {
  const recent = recentStories(stories);
  return {
    recent,
    topics: topics.filter((topic) => recent.some(topic.matches)),
  };
}

export function selectNews(recent, topic, query) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = recent.filter((story) => {
    if (topic && !topic.matches(story)) return false;
    if (!words.length) return true;
    const text = [titleAndCategory(story), story.brandName, story.productName, story.summary, ...(story.tags || [])]
      .filter(Boolean).join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  });

  // Keep short feeds and search results together in one list.
  if (topic || words.length || filtered.length < 4) {
    return { lead: null, feed: filtered, launches: [], reviews: [], guides: [] };
  }
  // A pin can promote a front-page story, but never displace the whole current edition.
  const lead = filtered.slice(0, 4).find((story) => story.pinned) || filtered[0];
  const feed = filtered.filter((story) => story !== lead);
  return {
    lead,
    feed,
    launches: feed.filter(isLaunch).slice(0, 5),
    reviews: feed.filter(isReview).slice(0, 3),
    guides: feed.filter(isGuide).slice(0, 3),
  };
}
