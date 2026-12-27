import React, { useMemo, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import {
  FiBookOpen, FiCalendar, FiChevronDown, FiClock,
  FiGrid, FiList, FiSearch, FiStar, FiX, FiZap,
} from "react-icons/fi";
import { prepareNews, selectNews } from "../News/newsFeed";
import SEO from "../SEO";
import NewsStoryArticlePage from "./NewsStoryArticlePage";
import {
  createBreadcrumbSchema,
  createCollectionSchema,
  createItemListSchema,
  createWebPageSchema,
} from "../../utils/schemaGenerators";
import { useDevice } from "../../hooks/useDevice";
import {
  createNewsStoryPath,
  usePublicNewsFeed,
  useStoryListSchemaItems,
} from "../../hooks/usePublicNews";
import GooglePreferredSourceButton from "../News/GooglePreferredSourceButton";
import { NEWS_LISTING_SEO } from "../../utils/newsSeo";
import NewsPhoneBrowse from "../News/NewsPhoneBrowse";
import StoryImage from "../News/StoryImage";
import "./news-listing.css";

const NEWS_GRID_LIMIT = 50;

const NEWS_TAXONOMY = [
  {
    slug: "technology",
    label: "Technology",
    title: "Technology News",
    eyebrow: "MobilesX Technology Desk",
    description:
      "AI, smartphones, chips, laptops, cybersecurity, software, robotics, and the product shifts shaping what people buy next.",
    accent: "from-[#0f172a] via-[#1d4ed8] to-[#06b6d4]",
    keywords: [
      "technology",
      "tech",
      "ai",
      "artificial intelligence",
      "smartphone",
      "laptop",
      "chip",
      "semiconductor",
      "software",
      "cybersecurity",
      "robotics",
      "ev",
    ],
    categories: [
      "technology",
      "ai",
      "smartphones",
      "mobiles",
      "chips",
      "laptops",
      "software",
      "cybersecurity",
      "ev-tech",
      "robotics",
      "launches",
    ],
    topics: [
      {
        slug: "ai",
        label: "AI",
        title: "AI News",
        description:
          "AI announcements, AI tools, Android AI features, search changes, and practical AI updates.",
        categories: ["ai", "technology", "software"],
        keywords: [
          "ai",
          "artificial intelligence",
          "machine learning",
          "openai",
          "gemini",
          "copilot",
          "android ai",
        ],
      },
      {
        slug: "smartphones",
        label: "Smartphones",
        title: "Smartphone News",
        description:
          "Smartphone launches, software rollouts, pricing updates, leaks, and mobile feature coverage.",
        categories: ["smartphones", "mobiles", "launches"],
        keywords: [
          "smartphone",
          "mobile",
          "phone",
          "android",
          "iphone",
          "galaxy",
          "pixel",
          "oneplus",
          "redmi",
          "realme",
        ],
      },
      {
        slug: "chips",
        label: "Chips",
        title: "Chip & Semiconductor News",
        description:
          "Qualcomm, MediaTek, Apple silicon, GPUs, processors, and semiconductor updates that affect devices.",
        categories: ["chips", "technology"],
        keywords: [
          "chip",
          "processor",
          "semiconductor",
          "snapdragon",
          "mediatek",
          "dimensity",
          "gpu",
          "apple silicon",
        ],
      },
      {
        slug: "laptops",
        label: "Laptops",
        title: "Laptop News",
        description:
          "Laptop launches, CPUs, GPUs, AI PCs, operating system updates, and computing hardware coverage.",
        categories: ["laptops", "technology"],
        keywords: [
          "laptop",
          "pc",
          "notebook",
          "processor",
          "gpu",
          "intel",
          "amd",
          "windows",
          "macbook",
        ],
      },
      {
        slug: "software",
        label: "Software",
        title: "Software News",
        description:
          "Operating systems, app platforms, productivity tools, security updates, and feature rollouts.",
        categories: ["software", "technology", "apps"],
        keywords: [
          "software",
          "android",
          "ios",
          "windows",
          "app",
          "feature",
          "update",
          "rollout",
        ],
      },
    ],
  },
  {
    slug: "consumer-tech",
    label: "Consumer Tech",
    title: "Consumer Tech & Internet",
    eyebrow: "Apps, Internet & Services",
    description:
      "WhatsApp, Google, YouTube, Instagram, broadband, cloud services, internet tools, and everyday technology updates.",
    accent: "from-[#0f172a] via-[#047857] to-[#34d399]",
    categories: [
      "consumer-tech",
      "apps",
      "internet",
      "software",
      "cloud-services",
      "gadgets",
    ],
    keywords: [
      "consumer tech",
      "whatsapp",
      "google",
      "youtube",
      "instagram",
      "internet",
      "broadband",
      "cloud",
      "app",
    ],
    topics: [
      {
        slug: "apps",
        label: "Apps",
        title: "App Feature News",
        description:
          "WhatsApp, YouTube, Instagram, Google apps, and feature updates people use every day.",
        categories: ["apps", "consumer-tech", "software"],
        keywords: [
          "app",
          "whatsapp",
          "youtube",
          "instagram",
          "google",
          "feature",
          "update",
        ],
      },
      {
        slug: "internet",
        label: "Internet",
        title: "Internet News",
        description:
          "Search, broadband, networking, online services, cloud tools, and internet platform changes.",
        categories: ["internet", "consumer-tech", "cloud-services"],
        keywords: [
          "internet",
          "search",
          "broadband",
          "networking",
          "wifi",
          "cloud",
          "service",
        ],
      },
    ],
  },
  {
    slug: "science",
    label: "Science",
    title: "Science & Space News",
    eyebrow: "Science With A Tech Lens",
    description:
      "Space missions, ISRO, NASA, quantum computing, health technology, renewable energy, and discoveries with technology impact.",
    accent: "from-[#020617] via-[#4338ca] to-[#38bdf8]",
    categories: [
      "science",
      "space",
      "health-tech",
      "renewable-energy",
      "quantum-computing",
    ],
    keywords: [
      "science",
      "space",
      "nasa",
      "isro",
      "quantum",
      "health technology",
      "renewable energy",
      "satellite",
    ],
    topics: [
      {
        slug: "space",
        label: "Space",
        title: "Space News",
        description:
          "NASA, ISRO, satellites, space missions, astronomy discoveries, and space technology.",
        categories: ["space", "science"],
        keywords: [
          "space",
          "nasa",
          "isro",
          "satellite",
          "rocket",
          "mission",
          "exoplanet",
          "moon",
          "mars",
        ],
      },
      {
        slug: "renewable-energy",
        label: "Renewable Energy",
        title: "Renewable Energy News",
        description:
          "Solar, batteries, clean energy, grid technology, and renewable energy breakthroughs.",
        categories: ["renewable-energy", "science"],
        keywords: [
          "renewable energy",
          "solar",
          "battery",
          "clean energy",
          "grid",
          "wind",
          "hydrogen",
        ],
      },
      {
        slug: "health-technology",
        label: "Health Technology",
        title: "Health Technology News",
        description:
          "Medical technology, AI in healthcare, lab-grown organs, diagnostics, and health innovation.",
        categories: ["health-tech", "science"],
        keywords: [
          "health technology",
          "medical technology",
          "healthcare",
          "diagnostics",
          "lab-grown",
          "medicine",
        ],
      },
    ],
  },
  {
    slug: "sports-technology",
    label: "Sports Technology",
    title: "Sports Technology News",
    eyebrow: "Tech Behind Modern Sport",
    description:
      "AI officiating, VAR, smart balls, athlete wearables, performance analytics, and sports science.",
    accent: "from-[#0f172a] via-[#15803d] to-[#bef264]",
    categories: ["sports-technology", "wearables", "sports-science"],
    keywords: [
      "sports technology",
      "var",
      "smart ball",
      "wearable",
      "sports science",
      "performance analytics",
      "athlete",
    ],
    topics: [
      {
        slug: "wearables",
        label: "Wearables",
        title: "Sports Wearables News",
        description:
          "Smart wearables, athlete sensors, recovery tech, and performance-tracking devices.",
        categories: ["wearables", "sports-technology"],
        keywords: [
          "wearable",
          "sensor",
          "athlete",
          "smartwatch",
          "fitness tracker",
          "performance",
        ],
      },
      {
        slug: "sports-science",
        label: "Sports Science",
        title: "Sports Science News",
        description:
          "Performance analytics, training technology, recovery science, and AI-assisted sports decisions.",
        categories: ["sports-science", "sports-technology"],
        keywords: [
          "sports science",
          "analytics",
          "training",
          "recovery",
          "ai in sports",
          "officiating",
        ],
      },
    ],
  },
];

const normalizeNewsRouteSlug = (value = "") =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const NEWS_TAXONOMY_BY_SLUG = new Map(
  NEWS_TAXONOMY.map((pillar) => [pillar.slug, pillar]),
);

const resolveNewsTaxonomyRoute = (pillarSlug = "", topicSlug = "") => {
  const pillar = NEWS_TAXONOMY_BY_SLUG.get(normalizeNewsRouteSlug(pillarSlug));
  if (!pillar) return null;

  const normalizedTopic = normalizeNewsRouteSlug(topicSlug);
  const topic = normalizedTopic
    ? (pillar.topics || []).find((item) => item.slug === normalizedTopic)
    : null;

  if (normalizedTopic && !topic) return null;

  return {
    pillar,
    topic,
    slug: topic?.slug || pillar.slug,
    label: topic?.label || pillar.label,
    title: topic?.title || pillar.title,
    eyebrow: topic ? pillar.label : pillar.eyebrow,
    description: topic?.description || pillar.description,
    categories: topic?.categories || pillar.categories || [],
    matchCategories: [topic?.categories?.[0] || topic?.slug || pillar.slug].map(
      normalizeNewsRouteSlug,
    ),
    keywords: topic?.keywords || pillar.keywords || [],
    accent: pillar.accent,
    path: "/news",
  };
};

const storyMatchesTaxonomyRoute = (story, route) => {
  if (!route) return true;
  const storyCategory = normalizeNewsRouteSlug(story?.category);
  const routeCategories = (route.matchCategories || []).map(
    normalizeNewsRouteSlug,
  );
  return Boolean(
    storyCategory &&
    routeCategories.some((category) => category === storyCategory),
  );
};

const filterStoriesForTaxonomyRoute = (stories = [], route = null) =>
  route
    ? stories.filter((story) => storyMatchesTaxonomyRoute(story, route))
    : stories;

const getNewsPageTitle = (route = null) =>
  route ? `${route.title} - MobilesX News` : NEWS_LISTING_SEO.title;

const getNewsPageDescription = (route = null) =>
  route ? route.description : NEWS_LISTING_SEO.description;

const PAGE_SIZE = 12;
const SECONDARY_COUNT = 3;
const EDITION_COUNT = SECONDARY_COUNT + 4;

function StoryMeta({ story }) {
  return (
    <div className="mxn-meta">
      <span>{story.label || "News"}</span>
      <time dateTime={story.publishedIso}>{story.publishedAt}</time>
    </div>
  );
}

function Byline({ story }) {
  return (
    <div className="mxn-byline">
      {story.author && <span className="mxn-author">{story.author}</span>}
      {story.readTime && <span className="mxn-duration"><FiClock aria-hidden="true" />{story.readTime}</span>}
    </div>
  );
}

function LayoutSwitch({ grid, setGrid }) {
  return (
    <div className="mxn-switch" role="group" aria-label="Story layout">
      <button type="button" aria-label="Grid view" title="Grid view" aria-pressed={grid} onClick={() => setGrid(true)}>
        <FiGrid aria-hidden="true" /><span>Grid</span>
      </button>
      <button type="button" aria-label="List view" title="List view" aria-pressed={!grid} onClick={() => setGrid(false)}>
        <FiList aria-hidden="true" /><span>List</span>
      </button>
    </div>
  );
}

function LeadStory({ story }) {
  return (
    <Link className="mxn-lead" id="top-news" to={createNewsStoryPath(story.slug)}>
      <StoryImage story={story} lead />
      <div className="mxn-lead-copy">
        <div className="mxn-kicker"><FiZap aria-hidden="true" />Top story</div>
        <StoryMeta story={story} />
        <h2>{story.title}</h2>
        <Byline story={story} />
      </div>
    </Link>
  );
}

function StoryCard({ story, grid, featured, number }) {
  const Heading = number ? "h3" : "h2";
  return (
    <Link className="mxn-story" id={featured ? "top-news" : undefined} to={createNewsStoryPath(story.slug)}>
      {number ? (
        <span className="mxn-number" aria-hidden="true">{String(number).padStart(2, "0")}</span>
      ) : (
        <StoryImage story={story} lead={featured} />
      )}
      <div className="mxn-story-body">
        {!number && <StoryMeta story={story} />}
        <Heading title={story.title}>{story.title}</Heading>
        {!grid && story.summary && <p>{story.summary}</p>}
        {!grid && <Byline story={story} />}
      </div>
    </Link>
  );
}

function StoryFeed({ lead, stories, topic, query, reset, grid }) {
  // Keep reading order and the number of loaded articles stable across layouts.
  const edition = lead && stories.length >= EDITION_COUNT;
  const [count, setCount] = useState(edition ? EDITION_COUNT + PAGE_SIZE / 2 : PAGE_SIZE);
  const showEdition = grid && edition;
  return (
    <section className="mxn-feed" id="latest" aria-label={topic || "Latest stories"}>
      {query && (
        <p className="mxn-results" role="status">
          {stories.length} {stories.length === 1 ? "result" : "results"} for “{query}”{topic && ` in ${topic}`}
        </p>
      )}
      {stories.length || lead ? (
        <>
          {showEdition && (
            <div className="mxn-edition">
              <LeadStory story={lead} />
              <div className="mxn-secondary">
                {stories.slice(0, SECONDARY_COUNT).map((story) => (
                  <StoryCard key={story.slug} story={story} grid />
                ))}
              </div>
              <section className="mxn-brief" aria-label="In brief">
                <h2>In brief</h2>
                {stories.slice(SECONDARY_COUNT, EDITION_COUNT).map((story, index) => (
                  <StoryCard key={story.slug} story={story} grid number={index + 1} />
                ))}
              </section>
            </div>
          )}
          {showEdition && stories.length > EDITION_COUNT && <h2 className="mxn-section-title">More stories</h2>}
          <div className={`mxn-stories ${grid ? "is-grid" : "is-list"}`}>
            {lead && !showEdition && <StoryCard story={lead} grid={grid} featured />}
            {stories.slice(showEdition ? EDITION_COUNT : 0, count).map((story) => (
              <StoryCard key={story.slug} story={story} grid={grid} />
            ))}
          </div>
        </>
      ) : (
        <div className="mxn-empty">
          <p>Try another keyword or browse all news.</p>
          <button type="button" onClick={reset}>Show all news</button>
        </div>
      )}
      {stories.length > count && (
        <button type="button" className="mxn-more" onClick={() => setCount((value) => value + PAGE_SIZE)}>
          Load more stories <FiChevronDown aria-hidden="true" />
        </button>
      )}
    </section>
  );
}

function StoryIndex({ id, title, stories, icon }) {
  if (!stories.length) return null;
  return (
    <section id={id} className="mxn-index">
      <h2>{icon}{title}</h2>
      {stories.map((story) => (
        <Link key={story.slug} to={createNewsStoryPath(story.slug)}>
          <time dateTime={story.publishedIso}>{story.publishedAt}</time>
          <h3>{story.title}</h3>
        </Link>
      ))}
    </section>
  );
}

function NewsFront({ stories, loading, error, route }) {
  const { state } = useLocation();
  const [topic, setTopic] = useState(null);
  const [search, setSearch] = useState(() =>
    typeof state?.newsSearch === "string" ? state.newsSearch : "",
  );
  const [grid, setGrid] = useState(true);
  const query = search.trim();
  const { recent, topics } = useMemo(() => prepareNews(stories), [stories]);
  const { lead, feed, launches, guides, reviews } = useMemo(
    () => selectNews(recent, topic, query),
    [recent, topic, query],
  );
  const hasIndex = launches.length || guides.length || reviews.length;
  const reset = () => {
    setTopic(null);
    setSearch("");
  };

  return (
    <div className="mxn-shell">
      <div className="mxn-masthead">
        <h1>{route?.title || "Tech News"}</h1>
        <GooglePreferredSourceButton variant="news" className="mxn-google" />
        <LayoutSwitch grid={grid} setGrid={setGrid} />
        <div className="mxn-tools">
          <div className="mxn-topics" role="group" aria-label="Filter news by topic">
            <button type="button" aria-pressed={!topic && !query} onClick={reset}>All news</button>
            {topics.map((item) => (
              <button key={item.label} type="button" aria-pressed={topic === item} onClick={() => setTopic(item)}>
                {item.label}
              </button>
            ))}
          </div>
          <div className="mxn-search">
            <FiSearch aria-hidden="true" />
            <input
              type="search"
              aria-label="Search news"
              placeholder={topic ? `Search ${topic.label}` : "Search news"}
              value={search}
              maxLength={100}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search && (
              <button type="button" aria-label="Clear news search" onClick={() => setSearch("")}>
                <FiX aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
      {route && <p className="mxn-description">{route.description}</p>}
      {loading && !recent.length ? (
        <div className="mxn-loading" role="status" aria-label="Loading news"><div /><div /></div>
      ) : !recent.length ? (
        <div className="mxn-empty" role="status">
          <p>{error ? "We couldn’t load the news. Please try again." : "No stories have been published here yet."}</p>
          {error ? (
            <button type="button" onClick={() => window.location.reload()}>Try again</button>
          ) : route && <Link to="/news">Browse all news</Link>}
        </div>
      ) : (
        <>
          <StoryFeed
            key={`${topic?.label || ""}:${query}`}
            lead={lead}
            stories={feed}
            topic={topic?.label}
            query={query}
            reset={reset}
            grid={grid}
          />
          {hasIndex ? (
            <aside className="mxn-aside" aria-label="More news">
              <StoryIndex id="launches" title="Launch tracker" icon={<FiCalendar aria-hidden="true" />} stories={launches} />
              <StoryIndex id="reviews" title="Reviews" icon={<FiStar aria-hidden="true" />} stories={reviews} />
              <StoryIndex id="guides" title="Guides" icon={<FiBookOpen aria-hidden="true" />} stories={guides} />
            </aside>
          ) : null}
        </>
      )}
    </div>
  );
}

const NewsArticlesPage = () => {
  const { slug = "", "*": newsRouteTail = "" } = useParams();
  const newsRouteTailSegments = useMemo(
    () =>
      String(newsRouteTail || "")
        .split("/")
        .map(normalizeNewsRouteSlug)
        .filter(Boolean),
    [newsRouteTail],
  );
  const topicSlug = newsRouteTailSegments[0] || "";
  const hasExtraNewsRouteSegments = newsRouteTailSegments.length > 1;
  const routePillarSlug = slug;
  const taxonomyRoute = useMemo(
    () =>
      routePillarSlug
        ? resolveNewsTaxonomyRoute(routePillarSlug, topicSlug)
        : null,
    [routePillarSlug, topicSlug],
  );
  const hasNewsRouteTail = Boolean(routePillarSlug);
  const shouldRenderArticle = hasNewsRouteTail && !taxonomyRoute && !topicSlug;
  const shouldRedirectUnknownRoute =
    hasNewsRouteTail &&
    !shouldRenderArticle &&
    (!taxonomyRoute || hasExtraNewsRouteSegments);
  const canonicalPath = taxonomyRoute?.path || "/news";
  const canonical = taxonomyRoute
    ? `https://mobilesx.in${canonicalPath}`
    : NEWS_LISTING_SEO.canonicalUrl;
  const { stories, loading, error } = usePublicNewsFeed({
    limit: NEWS_GRID_LIMIT,
  });
  const routedStories = useMemo(
    () => filterStoriesForTaxonomyRoute(stories, taxonomyRoute),
    [stories, taxonomyRoute],
  );
  const deviceContext = useDevice({ resources: ["brands"] });
  const storySchemaItems = useStoryListSchemaItems(routedStories);
  const featuredBrands = deviceContext?.brands || [];
  const pageTitle = getNewsPageTitle(taxonomyRoute);
  const pageDescription = getNewsPageDescription(taxonomyRoute);

  if (shouldRenderArticle) {
    return <NewsStoryArticlePage brands={featuredBrands} />;
  }

  if (shouldRedirectUnknownRoute) {
    return <Navigate to="/news" replace />;
  }

  const pageSchema = [
    createBreadcrumbSchema([
      { label: "Home", url: "https://mobilesx.in/" },
      { label: "News", url: NEWS_LISTING_SEO.canonicalUrl },
      ...(taxonomyRoute
        ? [{ label: taxonomyRoute.title, url: canonical }]
        : []),
    ]),
    createCollectionSchema({
      name: taxonomyRoute?.title || "MobilesX News",
      description: pageDescription,
      url: canonical,
      image: "https://mobilesx.in/mobilex-favicon.svg",
    }),
    createWebPageSchema({
      name: taxonomyRoute?.title || "MobilesX News",
      description: pageDescription,
      url: canonical,
    }),
    createItemListSchema({
      name: taxonomyRoute ? `${taxonomyRoute.title} Stories` : "Latest News",
      url: canonical,
      items: storySchemaItems,
    }),
  ];

  return (
    <>
      <SEO
        title={pageTitle}
        description={pageDescription}
        url={canonical}
        robots="index, follow, max-image-preview:large"
        ogType="website"
        image="https://mobilesx.in/mobilex-favicon.svg"
        schema={pageSchema}
      />

      <main className="mxn-page">
        <NewsFront
          key={taxonomyRoute?.slug || "all"}
          stories={routedStories}
          loading={loading}
          error={error}
          route={taxonomyRoute}
        />
        <NewsPhoneBrowse compact brands={featuredBrands} className="pb-8" />
      </main>
    </>
  );
};

export default NewsArticlesPage;
