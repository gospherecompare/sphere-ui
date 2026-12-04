import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createAboutPageSchema,
  createBreadcrumbSchema,
  createCollectionSchema,
  createContactPageSchema,
  createItemListSchema,
  createNewsArticleSchema,
  createProductSchema,
  createWebApplicationSchema,
  createWebPageSchema,
} from "./src/utils/schemaGenerators.js";
import {
  SMARTPHONE_CANONICAL_LISTING_PATHS,
  SMARTPHONE_FEATURE_ROUTE_META,
  SMARTPHONE_PRICE_FILTERS,
  buildSmartphoneBrandPath,
  buildSmartphoneDetailPath,
  buildSmartphoneFilterPath,
  buildSmartphoneFeaturePath,
  parseSmartphoneDetailPath,
  parseSmartphoneListingPath,
  getSmartphoneFeatureRouteMeta,
  toReadableListingLabel,
} from "./src/utils/smartphoneListingRoutes.js";
import {
  LAPTOP_DISCOVERY_PRICE_BUCKETS,
  LAPTOP_FEATURE_ROUTE_META,
  buildLaptopListingPath,
  buildLaptopListingSeoMeta,
  parseLaptopListingPath,
} from "./src/utils/laptopListingRoutes.js";
import {
  normalizeLegacySiteUrls,
  toCanonicalPageUrl,
} from "./src/utils/publicUrl.js";
import { normalizeMetaDescription } from "./src/utils/metaDescription.js";
import { buildCompareSeoMetadata } from "./src/utils/compareSeo.js";
import {
  NEWS_LISTING_SEO,
  buildNewsArticleSeo,
  escapeNewsHtml,
  sanitizeNewsArticleHtml,
  stripNewsMarkup,
} from "./src/utils/newsSeo.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SITE_ORIGIN = "https://mobilesx.in";
const DEFAULT_REMOTE_API_BASE_URL = "https://api.apisphere.in/api";
const DEFAULT_LOCAL_API_BASE_URL = "http://localhost:5000/api";
const trimTrailingSlash = (value = "") =>
  String(value || "").replace(/\/+$/g, "");
const resolvePrerenderApiBaseUrl = () => {
  const configured =
    process.env.HOOKS_PRERENDER_API_BASE_URL ||
    process.env.VITE_API_BASE_URL ||
    "";
  if (String(configured || "").trim()) return trimTrailingSlash(configured);

  const lifecycle = String(process.env.npm_lifecycle_event || "").toLowerCase();
  const nodeEnv = String(process.env.NODE_ENV || "").toLowerCase();
  const isDevServer =
    nodeEnv === "development" ||
    lifecycle === "dev" ||
    lifecycle === "start" ||
    lifecycle === "serve";

  return isDevServer ? DEFAULT_LOCAL_API_BASE_URL : DEFAULT_REMOTE_API_BASE_URL;
};
const API_BASE_URL = resolvePrerenderApiBaseUrl();
const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return new URL(DEFAULT_REMOTE_API_BASE_URL).origin;
  }
})();
const MAX_DETAIL_ROUTES_PER_CATEGORY = 1000;
const MAX_COMPARE_ROUTES = 380;
const MAX_COMPARE_EXPANSION_PRODUCTS = 24;
const MAX_COMPARE_EXPANDED_ROUTES = 240;
const MAX_COMPARE_EXPANDED_CANDIDATES = 360;
const KNOWN_DISCOVERED_COMPARE_ROUTES = [
  "/tech/compare/oneplus-15r-and-realme-p4-5g-and-realme-gt-7-comparison",
];
const MAX_NEWS_ROUTES = 1000;
const POPULAR_COMPARISON_PRELOAD_ROWS = 12;
const MAX_CLIENT_PRELOAD_BYTES = 512 * 1024;
const SMARTPHONE_SEO_SUFFIX = "-price-in-india";
const SMARTPHONE_FILTER_SEO = {
  "under-10000": { label: "Under ₹10,000" },
  "under-15000": { label: "Under ₹15,000" },
  "under-20000": { label: "Under ₹20,000" },
  "under-25000": { label: "Under ₹25,000" },
  "under-30000": { label: "Under ₹30,000" },
  "under-40000": { label: "Under ₹40,000" },
  "under-50000": { label: "Under ₹50,000" },
  "above-50000": { label: "Above ₹50,000" },
  new: { label: "Latest" },
};
const SMARTPHONE_FILTER_ROUTE_PATHS = new Set(
  [
    SMARTPHONE_CANONICAL_LISTING_PATHS.latest,
    SMARTPHONE_CANONICAL_LISTING_PATHS.trending,
    SMARTPHONE_CANONICAL_LISTING_PATHS.upcoming,
    ...SMARTPHONE_PRICE_FILTERS.map((slug) => buildSmartphoneFilterPath(slug)),
  ],
);
const TV_FEATURE_ROUTE_META = {
  "large-screen": { name: '55"+ Screen', seoName: "55 Inch and Above" },
  "ultra-hd-4k": { name: "4K Ultra HD", seoName: "4K Ultra HD" },
  "high-refresh-rate": { name: "120Hz+", seoName: "120Hz" },
  "oled-qled": { name: "OLED/QLED", seoName: "OLED and QLED" },
  "smart-tv": { name: "Smart TV", seoName: "Smart" },
  hdr: { name: "HDR", seoName: "HDR" },
  "dolby-audio": { name: "Dolby Audio", seoName: "Dolby Audio" },
  gaming: { name: "Gaming Ready", seoName: "Gaming" },
  wifi: { name: "Wi-Fi", seoName: "Wi-Fi" },
  "voice-assistant": { name: "Voice Assistant", seoName: "Voice Assistant" },
  bluetooth: { name: "Bluetooth", seoName: "Bluetooth" },
  "hdmi-2-1": { name: "HDMI 2.1", seoName: "HDMI 2.1" },
  earc: { name: "eARC", seoName: "eARC" },
  "dolby-vision": { name: "Dolby Vision", seoName: "Dolby Vision" },
  "ai-features": { name: "AI Features", seoName: "AI Smart" },
  "av-input": { name: "AV Input", seoName: "AV Input" },
  usb: { name: "USB", seoName: "USB" },
  "wifi-6": { name: "Wi-Fi 6", seoName: "Wi-Fi 6" },
  "wifi-7": { name: "Wi-Fi 7", seoName: "Wi-Fi 7" },
  "dolby-atmos": { name: "Dolby Atmos", seoName: "Dolby Atmos" },
  "hdr10-plus": { name: "HDR10+", seoName: "HDR10+" },
  vrr: { name: "VRR", seoName: "VRR" },
  allm: { name: "ALLM", seoName: "ALLM" },
  memc: { name: "MEMC", seoName: "MEMC" },
  "filmmaker-mode": { name: "Filmmaker Mode", seoName: "Filmmaker Mode" },
  "screen-mirroring": { name: "Screen Mirroring", seoName: "Screen Mirroring" },
  airplay: { name: "AirPlay", seoName: "AirPlay" },
  chromecast: { name: "Chromecast", seoName: "Chromecast" },
  "google-tv": { name: "Google TV", seoName: "Google TV" },
  ethernet: { name: "Ethernet / LAN", seoName: "Ethernet LAN" },
  "optical-audio": { name: "Optical Audio", seoName: "Optical Audio" },
  "headphone-jack": { name: "Headphone Jack", seoName: "Headphone Jack" },
  "rf-input": { name: "RF Input", seoName: "RF Input" },
};
const TV_FEATURE_ROUTE_PATHS = new Set(
  Object.keys(TV_FEATURE_ROUTE_META).map((slug) => `/tvs/features/${slug}`),
);
const LAPTOP_BUDGET_ROUTE_PATHS = new Set(
  LAPTOP_DISCOVERY_PRICE_BUCKETS.map((budget) =>
    buildLaptopListingPath({ budget }),
  ),
);
const PRELOAD_CANONICAL_PATHS = new Set([
  "/",
  "/news",
  "/tech/phonefinder",
  "/popular-comparisons",
  SMARTPHONE_CANONICAL_LISTING_PATHS.all,
  SMARTPHONE_CANONICAL_LISTING_PATHS.latest,
  SMARTPHONE_CANONICAL_LISTING_PATHS.trending,
  SMARTPHONE_CANONICAL_LISTING_PATHS.upcoming,
  ...SMARTPHONE_FILTER_ROUTE_PATHS,
  "/tvs",
  "/tvs/latest",
  "/networking",
  "/tech/compare",
  "/trending/tvs",
  "/trending/networking",
]);
const PRELOAD_API_ENDPOINTS = [
  `${API_BASE_URL}/smartphones?page=1&limit=20`,
  `${API_BASE_URL}/networking`,
  `${API_BASE_URL}/tvs`,
  `${API_BASE_URL}/brand`,
  `${API_BASE_URL}/category`,
  `${API_BASE_URL}/public/trending/smartphones`,
  `${API_BASE_URL}/public/new/smartphones`,
  `${API_BASE_URL}/public/upcoming/smartphones`,
  `${API_BASE_URL}/public/trending/networking`,
  `${API_BASE_URL}/public/new/networking`,
  `${API_BASE_URL}/public/trending/tvs`,
  `${API_BASE_URL}/public/new/tvs`,
  `${API_BASE_URL}/public/smartphones/highlights`,
  `${API_BASE_URL}/public/device-field-profiles`,
  // Home route payloads
  `${API_BASE_URL}/public/search-popularity?productType=smartphone&limit=5`,
  `${API_BASE_URL}/public/blogs?limit=4`,
  `${API_BASE_URL}/public/blogs?limit=4&productType=smartphone`,
  `${API_BASE_URL}/public/blogs?limit=4&productType=tv`,
  `${API_BASE_URL}/public/blogs?limit=18`,
  `${API_BASE_URL}/public/blogs?limit=50`,
  `${API_BASE_URL}/public/trending/smartphones?limit=40`,
  `${API_BASE_URL}/public/trending/smartphones?limit=120`,
  `${API_BASE_URL}/public/trending/tvs?limit=120`,
  `${API_BASE_URL}/public/trending/networking?limit=120`,
  `${API_BASE_URL}/public/trending/all`,
  `${API_BASE_URL}/public/trending/most-compared`,
  `${API_BASE_URL}/public/popular-features?deviceType=smartphone&days=7&limit=16`,
  `${API_BASE_URL}/public/popular-features?deviceType=tv&days=7&limit=16`,
  `${API_BASE_URL}/public/popular-features?deviceType=television&days=7&limit=16`,
  `${API_BASE_URL}/public/popular-features?deviceType=home-appliance&days=7&limit=16`,
  `${API_BASE_URL}/public/online-stores`,
];
const PRELOAD_STRIP_KEY_PATTERNS = [
  /_source$/i,
  /_raw$/i,
  /^field_profile$/i,
  /^hook_rank_score$/i,
  /^spec_score_price$/i,
  /^spec_score_price_band$/i,
  /^spec_score_feature_coverage$/i,
];
const CURRENT_YEAR = new Date().getFullYear();
const CURRENT_FULL_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "long",
  year: "numeric",
}).format(new Date());
const CURRENT_MONTH_LONG_YEAR = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
}).format(new Date());
const CURRENT_MONTH_SHORT_YEAR = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
}).format(new Date());
const SMARTPHONE_FEATURE_TITLE_MAP = {
  "high-mp-camera": "Best Camera Phones",
  "long-battery": "Best Battery Phones",
  gaming: "Best Gaming Phones",
  amoled: "Best AMOLED Display Phones",
  "5g": "Best 5G Smartphones",
  nfc: "Best Smartphones with NFC",
};
const getSmartphoneFeatureTitle = (slug, fallback = "") =>
  SMARTPHONE_FEATURE_TITLE_MAP[slug] || `Best ${fallback} Smartphones`;
const getOrdinalSuffix = (day) => {
  const value = Number(day);
  if (!Number.isFinite(value)) return "";
  if (value % 10 === 1 && value !== 11) return "st";
  if (value % 10 === 2 && value !== 12) return "nd";
  if (value % 10 === 3 && value !== 13) return "rd";
  return "th";
};
// Prefers a real per-product update timestamp (once the API exposes one);
// falls back to today's date, matching meta.js's resolveFreshnessDate.
const resolveFreshnessDate = (rawUpdatedAt) => {
  const parsed = rawUpdatedAt ? new Date(rawUpdatedAt) : null;
  const date = parsed && !Number.isNaN(parsed.getTime()) ? parsed : new Date();
  const day = date.getDate();
  const month = new Intl.DateTimeFormat("en-US", { month: "long" }).format(
    date,
  );
  const year = date.getFullYear();
  return `${day}${getOrdinalSuffix(day)} ${month}, ${year}`;
};
const NEWS_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const parseNewsDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};
const formatNewsDateLabel = (value) => {
  const date = parseNewsDate(value);
  return date ? NEWS_DATE_FORMATTER.format(date) : "";
};
const resolveNewsDateModified = (publishedValue, updatedValue) => {
  const published = publishedValue || updatedValue || undefined;
  const updated = updatedValue || publishedValue || undefined;
  const updatedDate = parseNewsDate(updated);
  if (!updatedDate) return published;

  const publishedDate = parseNewsDate(published);
  if (!publishedDate) return updated;
  if (updatedDate.getTime() <= publishedDate.getTime()) return published;
  if (formatNewsDateLabel(updatedDate) === formatNewsDateLabel(publishedDate)) {
    return published;
  }

  return updated;
};
const BUDGET_PHONE_KEYWORDS =
  "budget phones under 10000, budget phones under 15000, budget phones under 20000, budget phones under 30000, budget phones under 50000";
const DEFAULT_SEO_KEYWORDS = `MobilesX, best gadget comparison site, mobile price comparison india, compare laptops smartphones tvs, compare smartphone tv laptops, compare specs, latest smartphones in india ${CURRENT_YEAR}, best smartphones in ${CURRENT_YEAR}, new launch phones, trending phone in india, most popular mobiles, top selling gadgets india, 5g phones in india, ai phones in india, ${BUDGET_PHONE_KEYWORDS}, latest laptops in india ${CURRENT_YEAR}, laptop prices list ${CURRENT_YEAR}, gaming laptops india, student laptops india, laptop comparison india, vacuum cooler laptop and phone, latest smart tvs in india ${CURRENT_YEAR}, tv prices list ${CURRENT_YEAR}, best 4k tv india, best 8k tv india, oled tv india, android tv price india, led tv under 30000, smart tv comparison india`;
const DEFAULT_INDEX_ROBOTS = "index, follow, max-image-preview:large";
let publishedCompareRouteMeta = new Map();
let publishedNewsRouteMeta = new Map();
let publishedProductRouteMeta = new Map();
let publishedCategoryRouteMeta = new Map();
let publishedSmartphoneCatalogRows = [];
const STATIC_PRERENDER_ROUTES = [
  "/",
  "/news",
  "/tech/phonefinder",
  SMARTPHONE_CANONICAL_LISTING_PATHS.all,
  SMARTPHONE_CANONICAL_LISTING_PATHS.latest,
  SMARTPHONE_CANONICAL_LISTING_PATHS.trending,
  SMARTPHONE_CANONICAL_LISTING_PATHS.upcoming,
  ...Object.values(SMARTPHONE_CANONICAL_LISTING_PATHS),
  ...SMARTPHONE_PRICE_FILTERS.map((slug) => buildSmartphoneFilterPath(slug)),
  ...SMARTPHONE_FILTER_ROUTE_PATHS,
  "/tvs",
  "/tvs/latest",
  "/networking",
  "/speed-test",
  "/tech/compare",
  "/popular-comparisons",
  "/trending/tvs",
  "/trending/networking",
  "/about",
  "/careers",
  "/contact",
  "/privacy-policy",
  "/terms",
  "/login",
  "/signup",
  "/account",
  "/wishlist",
];

const normalizePath = (routePath = "/") => {
  const rawPath = String(routePath || "").trim();
  if (!rawPath) return "/";

  let pathName = rawPath;
  try {
    pathName = /^https?:\/\//i.test(rawPath)
      ? new URL(rawPath).pathname || "/"
      : new URL(rawPath, SITE_ORIGIN).pathname || rawPath;
  } catch {
    pathName = rawPath.split(/[?#]/, 1)[0] || "/";
  }

  if (!pathName.startsWith("/")) {
    pathName = `/${pathName}`;
  }

  if (pathName.length > 1) {
    return pathName.replace(/\/+$/g, "");
  }

  return pathName || "/";
};

const isRemovedLaptopRoute = (routePath = "") => {
  const normalized = normalizePath(routePath).toLowerCase();
  return (
    normalized === "/laptop" ||
    normalized === "/laptops" ||
    normalized === "/trending/laptop" ||
    normalized === "/trending/laptops" ||
    normalized.startsWith("/laptop/") ||
    normalized.startsWith("/laptops/") ||
    normalized.startsWith("/devices/laptop") ||
    normalized.startsWith("/devices/laptops") ||
    normalized.startsWith("/products/laptop") ||
    normalized.startsWith("/products/laptops")
  );
};

const stripSmartphoneSeoSuffix = (slug = "") => {
  const value = String(slug || "")
    .toLowerCase()
    .trim();
  if (!value) return "";
  if (value.endsWith(SMARTPHONE_SEO_SUFFIX)) {
    return value.slice(0, -SMARTPHONE_SEO_SUFFIX.length).replace(/-+$/g, "");
  }
  return value;
};

const toSmartphoneSeoSlug = (slug = "") => {
  const base = stripSmartphoneSeoSuffix(slug);
  return base ? `${base}${SMARTPHONE_SEO_SUFFIX}` : "";
};

const getSmartphoneCanonicalRoutePath = (row = {}) => {
  const name =
    row?.name || row?.product_name || row?.productName || row?.model || "";
  const brand =
    row?.brand || row?.brand_name || row?.brandName || row?.basic_info?.brand || row?.basic_info?.brand_name || "";
  return String(name).trim() ? buildSmartphoneDetailPath(name, brand) : "";
};

const ensureSmartphoneSeoDetailPath = (path = "") => {
  const detailRoute = parseSmartphoneDetailPath(path);
  return detailRoute?.canonicalPath || path;
};

const canonicalizeSmartphonePath = (path = "") => {
  const listingRoute = parseSmartphoneListingPath(path);
  if (listingRoute) return listingRoute.canonicalPath;
  return ensureSmartphoneSeoDetailPath(path);
};

const toSeoTextWithoutCommas = (value = "") =>
  String(value || "").replace(/,/g, "");

const toReadableTitleFromSlug = (slug = "") => {
  const normalized = (() => {
    try {
      return decodeURIComponent(String(slug || ""));
    } catch {
      return String(slug || "");
    }
  })()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) return "";
  return normalized
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

const extractDetailSlugName = (path, prefix, normalizeTail) => {
  if (!path.startsWith(prefix)) return "";
  const tail = path.slice(prefix.length);
  if (!tail || tail.includes("/")) return "";
  const normalizedTail =
    typeof normalizeTail === "function" ? normalizeTail(tail) : tail;
  if (!normalizedTail) return "";
  return toReadableTitleFromSlug(normalizedTail);
};

const getTvListingRouteMeta = (path = "") => {
  if (path === "/tvs/latest") return { type: "latest" };
  const match = String(path || "").match(/^\/tvs\/features\/([^/]+)$/i);
  if (!match) return null;
  const feature = TV_FEATURE_ROUTE_META[String(match[1] || "").toLowerCase()];
  return feature ? { type: "feature", feature } : null;
};

const getTvDetailName = (canonicalPath = "") =>
  getTvListingRouteMeta(canonicalPath)
    ? ""
    : extractDetailSlugName(canonicalPath, "/tvs/");

const extractCompareRouteNames = (path) => {
  const legacyMatch = String(path || "").match(
    /^\/tech\/compare\/([^/]+)-vs-([^/]+)$/i,
  );
  if (legacyMatch) {
    return [
      toReadableTitleFromSlug(legacyMatch[1]),
      toReadableTitleFromSlug(legacyMatch[2]),
    ].filter(Boolean);
  }

  const modernMatch = String(path || "").match(
    /^\/tech\/compare\/([^/]+?)-comparison$/i,
  );
  if (!modernMatch) return [];

  return String(modernMatch[1] || "")
    .split("-and-")
    .map((part) => toReadableTitleFromSlug(part))
    .filter(Boolean);
};

const toSlug = (value = "") =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

const extractCompareRouteSlugParts = (routePath = "") => {
  const match = String(routePath || "").match(/^\/tech\/compare\/(.+)-comparison$/i);
  if (!match) return [];
  return String(match[1] || "")
    .split("-and-")
    .map((part) => toSlug(part))
    .filter(Boolean)
    .slice(0, 3);
};

const buildCompareRoutePathFromSlugParts = (parts = []) => {
  const cleanParts = (Array.isArray(parts) ? parts : [])
    .map((part) => toSlug(part))
    .filter(Boolean)
    .slice(0, 3);
  if (cleanParts.length < 2) return "";
  return `/tech/compare/${cleanParts.join("-and-")}-comparison`;
};

const buildCompareResolveEndpoint = (slug = "") =>
  `${API_BASE_URL}/public/compare-pages/resolve?slug=${encodeURIComponent(
    String(slug || "").trim(),
  )}`;

const createCompareRouteMetaFromPage = (page = {}, fallback = {}) => ({
  title: String(page?.title || fallback?.title || "").trim(),
  description: String(
    page?.meta_description ||
      page?.metaDescription ||
      fallback?.description ||
      "",
  ).trim(),
  updatedAt:
    page?.updated_at ||
    page?.updatedAt ||
    page?.last_compared_at ||
    page?.lastComparedAt ||
    fallback?.updatedAt ||
    null,
});

const addCompareRouteMeta = (routePath, meta = {}) => {
  const normalizedRoute = normalizePath(toCanonicalPath(routePath));
  if (
    !normalizedRoute ||
    normalizedRoute === "/tech/compare" ||
    !normalizedRoute.startsWith("/tech/compare/")
  ) {
    return "";
  }

  publishedCompareRouteMeta.set(normalizedRoute, {
    title: String(meta?.title || "").trim(),
    description: String(
      meta?.description || meta?.meta_description || "",
    ).trim(),
    updatedAt: meta?.updatedAt || meta?.updated_at || null,
    compareCount: Number(meta?.compareCount ?? meta?.compare_count) || 0,
  });

  return normalizedRoute;
};

const buildExpandedCompareRouteCandidates = (
  routes = [],
  routeMeta = new Map(),
) => {
  const pairRoutes = [];
  const productStats = new Map();

  const rememberProduct = (slug, index, score = 1) => {
    if (!slug) return;
    const existing = productStats.get(slug) || {
      slug,
      firstIndex: index,
      routeCount: 0,
      score: 0,
    };
    existing.firstIndex = Math.min(existing.firstIndex, index);
    existing.routeCount += 1;
    existing.score += Math.max(1, Number(score) || 1);
    productStats.set(slug, existing);
  };

  routes.forEach((routePath, index) => {
    const parts = extractCompareRouteSlugParts(routePath);
    if (parts.length !== 2) return;
    const meta = routeMeta.get(routePath) || {};
    const score = Number(meta.compareCount ?? meta.compare_count) || 1;
    pairRoutes.push({ routePath, parts, index, score });
    parts.forEach((part) => rememberProduct(part, index, score));
  });

  const candidates = new Map();
  const addCandidate = (parts, score = 1, priority = 1) => {
    const uniqueParts = [];
    const seen = new Set();
    for (const part of Array.isArray(parts) ? parts : []) {
      const slug = toSlug(part);
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      uniqueParts.push(slug);
      if (uniqueParts.length === 3) break;
    }
    if (uniqueParts.length !== 3) return;

    const routePath = buildCompareRoutePathFromSlugParts(uniqueParts);
    if (!routePath || routeMeta.has(routePath)) return;
    const existing = candidates.get(routePath);
    const nextScore = Math.max(1, Number(score) || 1);
    const nextPriority = Math.max(1, Number(priority) || 1);
    if (
      !existing ||
      nextPriority > existing.priority ||
      (nextPriority === existing.priority && nextScore > existing.score)
    ) {
      candidates.set(routePath, {
        routePath,
        parts: uniqueParts,
        priority: nextPriority,
        score: nextScore,
      });
    }
  };

  for (let leftIndex = 0; leftIndex < pairRoutes.length; leftIndex += 1) {
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < pairRoutes.length;
      rightIndex += 1
    ) {
      const left = pairRoutes[leftIndex];
      const right = pairRoutes[rightIndex];
      const union = [...new Set([...left.parts, ...right.parts])];
      if (union.length !== 3) continue;
      const orderedUnion = union.sort((a, b) => {
        const aStats = productStats.get(a);
        const bStats = productStats.get(b);
        return (aStats?.firstIndex ?? 9999) - (bStats?.firstIndex ?? 9999);
      });
      addCandidate(orderedUnion, left.score + right.score, 3);
    }
  }

  const topProducts = Array.from(productStats.values())
    .sort((left, right) => {
      const scoreDiff = right.score - left.score;
      if (scoreDiff !== 0) return scoreDiff;
      const countDiff = right.routeCount - left.routeCount;
      if (countDiff !== 0) return countDiff;
      return left.firstIndex - right.firstIndex;
    })
    .slice(0, MAX_COMPARE_EXPANSION_PRODUCTS);

  for (let a = 0; a < topProducts.length; a += 1) {
    for (let b = a + 1; b < topProducts.length; b += 1) {
      for (let c = b + 1; c < topProducts.length; c += 1) {
        const rankSpan = c - a;
        if (rankSpan > 8) break;
        const parts = [
          topProducts[a].slug,
          topProducts[b].slug,
          topProducts[c].slug,
        ];
        const combinedScore =
          topProducts[a].score + topProducts[b].score + topProducts[c].score;
        addCandidate(parts, 100000 - rankSpan * 1000 + combinedScore, 2);
      }
    }
  }

  const fallbackTopProducts = topProducts.slice(0, 18);
  for (let a = 0; a < fallbackTopProducts.length; a += 1) {
    for (let b = a + 1; b < fallbackTopProducts.length; b += 1) {
      for (let c = b + 1; c < fallbackTopProducts.length; c += 1) {
        const parts = [
          fallbackTopProducts[a].slug,
          fallbackTopProducts[b].slug,
          fallbackTopProducts[c].slug,
        ];
        const score =
          fallbackTopProducts[a].score +
          fallbackTopProducts[b].score +
          fallbackTopProducts[c].score;
        addCandidate(parts, score, 1);
      }
    }
  }

  return Array.from(candidates.values())
    .sort((left, right) => {
      const scoreDiff = right.score - left.score;
      if (scoreDiff !== 0) return scoreDiff;
      return right.priority - left.priority;
    })
    .slice(0, MAX_COMPARE_EXPANDED_CANDIDATES);
};

const resolveCompareRouteFromApi = async (
  routePath = "",
  fallbackMeta = {},
) => {
  const slug = getSingleSegmentRouteTail(routePath, "/tech/compare");
  if (!slug) return "";

  const endpoint = buildCompareResolveEndpoint(slug);
  const body = await fetchApiBody(endpoint);
  const page = body?.page || null;
  const items = Array.isArray(page?.items) ? page.items : [];
  if (!page || items.length < 2 || items.length > 3) return "";

  const resolvedRoute = addCompareRouteMeta(
    page.route_path || routePath,
    createCompareRouteMetaFromPage(page, fallbackMeta),
  );
  return resolvedRoute;
};

const toCanonicalPath = (rawPath) => {
  const pathName = normalizePath(rawPath)
    .replace(/^\/compare(?=\/|$)/i, "/tech/compare")
    .replace(/^\/technews(?=\/|$)/i, "/news")
    .replace(/^\/phone-finder(?=\/|$)/i, "/tech/phonefinder");
  const legacyCompareNames = extractCompareRouteNames(pathName);
  if (
    /^\/tech\/compare\/[^/]+-vs-[^/]+$/i.test(pathName) &&
    legacyCompareNames.length >= 2
  ) {
    const compareParts = legacyCompareNames
      .map((name) => toSlug(name))
      .filter(Boolean)
      .slice(0, 3);
    if (compareParts.length >= 2) {
      return `/tech/compare/${compareParts.join("-and-")}-comparison`;
    }
  }
  if (pathName === "/career") return "/careers";
  if (pathName === "/blog" || pathName === "/blogs") return "/";
  if (pathName.startsWith("/blog/") || pathName.startsWith("/blogs/")) {
    return "/";
  }
  if (pathName === "/trending") return SMARTPHONE_CANONICAL_LISTING_PATHS.trending;
  if (pathName === "/trending/smartphone") return SMARTPHONE_CANONICAL_LISTING_PATHS.trending;
  if (pathName === "/trending/tv") return "/trending/tvs";
  if (pathName === "/products" || pathName === "/products/mobiles")
    return SMARTPHONE_CANONICAL_LISTING_PATHS.all;
  if (pathName === "/devices") return SMARTPHONE_CANONICAL_LISTING_PATHS.all;
  if (pathName === "/mobiles") return SMARTPHONE_CANONICAL_LISTING_PATHS.all;
  const directSmartphoneListing = parseSmartphoneListingPath(pathName);
  if (directSmartphoneListing) {
    return directSmartphoneListing.canonicalPath;
  }
  if (pathName.startsWith("/products/mobiles")) {
    return canonicalizeSmartphonePath(
      pathName.replace("/products/mobiles", "/smartphones"),
    );
  }
  if (pathName.startsWith("/devices/mobiles")) {
    return canonicalizeSmartphonePath(
      pathName.replace("/devices/mobiles", "/smartphones"),
    );
  }
  if (pathName.startsWith("/products/smartphones")) {
    return canonicalizeSmartphonePath(
      pathName.replace("/products/smartphones", "/smartphones"),
    );
  }
  if (pathName.startsWith("/devices/smartphones")) {
    return canonicalizeSmartphonePath(
      pathName.replace("/devices/smartphones", "/smartphones"),
    );
  }
  if (pathName === "/appliances") return "/tvs";
  if (pathName.startsWith("/appliances/")) {
    return pathName.replace("/appliances/", "/tvs/");
  }
  if (pathName.startsWith("/products/tvs")) {
    return pathName.replace("/products/tvs", "/tvs");
  }
  if (pathName.startsWith("/products/appliances")) {
    return pathName.replace("/products/appliances", "/tvs");
  }
  if (pathName.startsWith("/devices/tvs")) {
    return pathName.replace("/devices/tvs", "/tvs");
  }
  if (pathName.startsWith("/devices/appliances")) {
    return pathName.replace("/devices/appliances", "/tvs");
  }
  if (pathName.startsWith("/products/networking")) {
    return pathName.replace("/products/networking", "/networking");
  }
  if (pathName.startsWith("/devices/networking")) {
    return pathName.replace("/devices/networking", "/networking");
  }
  return canonicalizeSmartphonePath(pathName);
};

const routesFromSitemap = () => {
  try {
    const sitemapPath = path.join(__dirname, "public", "sitemap.xml");
    const xml = fs.readFileSync(sitemapPath, "utf8");
    const locMatches = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)];
    const parsed = locMatches
      .map((m) => m?.[1]?.trim())
      .filter(Boolean)
      .map((loc) => {
        if (loc.startsWith("/")) return normalizePath(loc);
        try {
          const parsedUrl = new URL(loc);
          return normalizePath(parsedUrl.pathname || "/");
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .filter((routePath) => !routePath.startsWith("/news/"))
      .filter(
        (routePath) =>
          routePath.startsWith("/smartphones/") ||
          (!routePath.startsWith("/smartphone/") &&
            routePath !== "/smartphones"),
      )
      .map((routePath) => canonicalizeSmartphonePath(routePath))
      .map((routePath) => toCanonicalPath(routePath));

    return parsed;
  } catch (err) {
    console.warn(
      "[prerender] Failed to read sitemap routes, using static route list only.",
    );
    return [];
  }
};

const parseApiRows = (body, preferredKeys = []) => {
  if (Array.isArray(body)) return body;
  for (const key of preferredKeys) {
    if (Array.isArray(body?.[key])) return body[key];
    if (Array.isArray(body?.data?.[key])) return body.data[key];
  }
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.results)) return body.results;
  if (Array.isArray(body?.items)) return body.items;
  if (Array.isArray(body?.payload)) return body.payload;
  if (Array.isArray(body?.rows)) return body.rows;
  if (Array.isArray(body?.data?.rows)) return body.data.rows;
  return [];
};

const getPreloadedRows = (payload, endpoint, preferredKeys = []) =>
  parseApiRows(payload?.byUrl?.[endpoint], preferredKeys);

const getSmartphoneDetailName = (canonicalPath) => {
  const detailRoute = parseSmartphoneDetailPath(canonicalPath);
  if (!detailRoute) return "";
  return toReadableTitleFromSlug(
    `${detailRoute.brandSlug}-${detailRoute.modelSlug}`,
  );
};

const buildItemListFromRows = (rows = [], options = {}) => {
  const {
    basePath = "",
    toDetailSlug = (slug) => slug,
    getName = (item) => item?.name || item?.model || item?.product_name,
    getImage = (item) =>
      (Array.isArray(item?.images) ? item.images.find(Boolean) : null) ||
      item?.image ||
      item?.photo ||
      item?.thumbnail ||
      null,
  } = options;

  return rows
    .slice(0, 20)
    .map((row) => {
      const name = String(getName(row) || "").trim();
      if (!name) return null;
      const baseSlug = toSlug(name);
      if (!baseSlug) return null;
      const detailSlug = toDetailSlug(baseSlug, row);
      if (!detailSlug) return null;
      const image = getImage(row) || undefined;
      return {
        name,
        url: detailSlug.startsWith("/")
          ? detailSlug
          : `${basePath}/${detailSlug}`.replace(/\/+/g, "/"),
        image,
      };
    })
    .filter(Boolean);
};

const fetchApiRows = async (endpoint, preferredKeys = []) => {
  if (typeof fetch !== "function") return [];
  try {
    const response = await fetch(endpoint);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const body = await response.json();
    return parseApiRows(body, preferredKeys);
  } catch (error) {
    console.warn(
      `[prerender] Failed to fetch detail routes from ${endpoint}: ${error?.message || error}`,
    );
    return [];
  }
};

const apiBodyCache = new Map();

const fetchApiBody = async (endpoint, { quiet = false } = {}) => {
  if (typeof fetch !== "function") return null;
  if (apiBodyCache.has(endpoint)) return apiBodyCache.get(endpoint);

  const request = (async () => {
    try {
      const response = await fetch(endpoint);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      if (!quiet) {
        console.warn(
          `[prerender] Failed to fetch preloaded payload from ${endpoint}: ${error?.message || error}`,
        );
      }
      return null;
    }
  })();

  apiBodyCache.set(endpoint, request);
  return request;
};

const doesApiEndpointExist = async (endpoint) => {
  if (typeof fetch !== "function") return false;
  try {
    const response = await fetch(endpoint);
    return response.ok;
  } catch {
    return false;
  }
};

const shouldStripPreloadKey = (key = "") =>
  PRELOAD_STRIP_KEY_PATTERNS.some((pattern) => pattern.test(String(key)));

const sanitizePreloadValue = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizePreloadValue(item));
  }
  if (typeof value === "string") return normalizeLegacySiteUrls(value);
  if (!value || typeof value !== "object") return value;

  const next = {};
  for (const [key, child] of Object.entries(value)) {
    if (shouldStripPreloadKey(key)) continue;
    const sanitizedChild = sanitizePreloadValue(child);
    if (
      (key === "detail_path" || key === "detailPath") &&
      typeof sanitizedChild === "string"
    ) {
      const rawRoute = sanitizedChild.trim();
      next[key] = rawRoute
        ? toCanonicalPath(normalizePath(rawRoute))
        : rawRoute;
      continue;
    }
    next[key] = sanitizedChild;
  }
  return next;
};

const fetchPreloadedApiPayload = async () => {
  const byUrl = {};
  for (const endpoint of PRELOAD_API_ENDPOINTS) {
    const body = await fetchApiBody(endpoint);
    if (body != null) byUrl[endpoint] = sanitizePreloadValue(body);
  }
  if (Object.keys(byUrl).length === 0) return null;
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    apiOrigin: API_ORIGIN,
    byUrl,
  };
};

const fetchPayloadForEndpoints = async (endpoints = []) => {
  const uniqueEndpoints = [...new Set(endpoints.filter(Boolean))];
  if (!uniqueEndpoints.length) return null;

  const byUrl = {};
  await Promise.all(
    uniqueEndpoints.map(async (endpoint) => {
      const body = await fetchApiBody(endpoint);
      if (body != null) {
        byUrl[endpoint] = sanitizePreloadValue(body);
      }
    }),
  );

  if (!Object.keys(byUrl).length) return null;

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    apiOrigin: API_ORIGIN,
    byUrl,
  };
};

const toPositiveInteger = (value) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const resolveProductId = (row) => {
  if (!row || typeof row !== "object") return null;
  return (
    toPositiveInteger(row.product_id) ||
    toPositiveInteger(row.productId) ||
    toPositiveInteger(row.id) ||
    toPositiveInteger(row?.basic_info?.id)
  );
};

const buildDetailWidgetContextMap = (preloadedApiPayload) => {
  const map = new Map();
  const smartphoneRows = getPreloadedRows(
    preloadedApiPayload,
    `${API_BASE_URL}/smartphones`,
    ["smartphones"],
  );

  for (const row of smartphoneRows) {
    const productId = resolveProductId(row);
    const canonicalPath = getSmartphoneCanonicalRoutePath(row);
    if (!productId || !canonicalPath) continue;
    map.set(canonicalPath, { productId, entityType: "smartphones" });
  }

  return map;
};

const getSingleSegmentRouteTail = (canonicalPath = "", basePath = "") => {
  if (!canonicalPath.startsWith(`${basePath}/`)) return "";
  const tail = canonicalPath.slice(basePath.length + 1);
  if (!tail || tail.includes("/")) return "";
  return tail;
};

const getFirstMostComparedSmartphoneId = (preloadedApiPayload) => {
  const rows = getPreloadedRows(
    preloadedApiPayload,
    `${API_BASE_URL}/public/trending/most-compared`,
    ["mostCompared"],
  );

  for (const row of rows) {
    const leftType = String(row?.product_type || "")
      .trim()
      .toLowerCase();
    const rightType = String(row?.compared_product_type || "")
      .trim()
      .toLowerCase();
    const leftId = resolveProductId(row);
    const rightId = toPositiveInteger(
      row?.compared_product_id ?? row?.right_product_id,
    );

    if (leftId && leftType.includes("smartphone")) return leftId;
    if (rightId && rightType.includes("smartphone")) return rightId;
  }

  return null;
};

const getPopularComparisonsPreloadProductIds = (preloadedApiPayload) => {
  const rows = getPreloadedRows(
    preloadedApiPayload,
    `${API_BASE_URL}/public/trending/most-compared`,
    ["mostCompared"],
  );
  const ids = new Set();

  rows.slice(0, POPULAR_COMPARISON_PRELOAD_ROWS).forEach((row) => {
    const leftType = String(row?.product_type || "")
      .trim()
      .toLowerCase();
    const rightType = String(row?.compared_product_type || "")
      .trim()
      .toLowerCase();
    const leftId = resolveProductId(row);
    const rightId = toPositiveInteger(
      row?.compared_product_id ?? row?.right_product_id,
    );

    if (leftId && !leftType.includes("smartphone")) {
      ids.add(leftId);
    }

    if (rightId && !rightType.includes("smartphone")) {
      ids.add(rightId);
    }
  });

  return Array.from(ids);
};

const mergePreloadedPayloads = (...payloads) => {
  const validPayloads = payloads.filter(
    (payload) =>
      payload &&
      payload.byUrl &&
      typeof payload.byUrl === "object" &&
      Object.keys(payload.byUrl).length > 0,
  );

  if (!validPayloads.length) return null;

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    apiOrigin: API_ORIGIN,
    byUrl: Object.assign({}, ...validPayloads.map((payload) => payload.byUrl)),
  };
};

const fetchRouteSpecificPreloadedPayload = async (
  routePath,
  detailWidgetContextMap,
  sharedPreloadedApiPayload,
) => {
  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  const compareSlug = getSingleSegmentRouteTail(canonicalPath, "/tech/compare");
  if (compareSlug) {
    return fetchPayloadForEndpoints([buildCompareResolveEndpoint(compareSlug)]);
  }

  const smartphoneContext = detailWidgetContextMap.get(canonicalPath);
  const smartphoneDetailRoute = parseSmartphoneDetailPath(canonicalPath);
  if (smartphoneDetailRoute) {
    const brandDetailEndpoint = `${API_BASE_URL}/public/smartphones/by-brand-and-slug/${encodeURIComponent(smartphoneDetailRoute.brandSlug)}/${encodeURIComponent(smartphoneDetailRoute.modelSlug)}`;
    const legacyDetailEndpoint = `${API_BASE_URL}/public/smartphones/by-slug/${encodeURIComponent(`${smartphoneDetailRoute.brandSlug}-${smartphoneDetailRoute.modelSlug}`)}`;
    let detailPayload = await fetchApiBody(brandDetailEndpoint, { quiet: true });
    if (!detailPayload) {
      detailPayload = await fetchApiBody(legacyDetailEndpoint, { quiet: true });
    }
    const productId =
      resolveProductId(detailPayload) ||
      (smartphoneContext?.entityType === "smartphones"
        ? toPositiveInteger(smartphoneContext.productId)
        : null);
    if (!detailPayload && productId) {
      detailPayload = await fetchApiBody(
        `${API_BASE_URL}/public/product/${encodeURIComponent(productId)}`,
        { quiet: true },
      );
    }
    if (!detailPayload) {
      detailPayload = publishedProductRouteMeta.get(canonicalPath)?.fallbackProduct;
    }
    if (!detailPayload) return null;

    const detailProduct = getProductFromResponse(detailPayload);
    if (!detailProduct || typeof detailProduct !== "object") return null;

    const catalogUpdatedAt = publishedProductRouteMeta.get(canonicalPath)
      ?.updatedAt;
    const detailWithCatalogTimestamp =
      detailProduct &&
      typeof detailProduct === "object" &&
      !Array.isArray(detailProduct) &&
      catalogUpdatedAt &&
      !detailProduct.updated_at &&
      !detailProduct.updatedAt
        ? { ...detailProduct, updated_at: catalogUpdatedAt }
        : detailProduct;
    const sanitizedDetail = sanitizePreloadValue(detailWithCatalogTimestamp);
    const byUrl = { [brandDetailEndpoint]: sanitizedDetail };
    if (productId) {
      byUrl[`${API_BASE_URL}/public/product/${encodeURIComponent(productId)}`] =
        sanitizedDetail;
    }

    return {
      version: 1,
      generatedAt: new Date().toISOString(),
      apiOrigin: API_ORIGIN,
      byUrl,
    };
  }

  const tvRouteSlug = getSingleSegmentRouteTail(canonicalPath, "/tvs");
  if (tvRouteSlug && getTvDetailName(canonicalPath)) {
    const detailEndpoint = `${API_BASE_URL}/public/tvs/by-slug/${encodeURIComponent(
      tvRouteSlug,
    )}`;
    const detailPayload = await fetchApiBody(detailEndpoint, { quiet: true });
    let product = getProductFromResponse(detailPayload);
    const isMatchedDetail =
      product?.product_type === "tv" &&
      toSlug(getPrerenderProductName(product)) === toSlug(tvRouteSlug);

    if (!isMatchedDetail) {
      // Older API deployments may not have the by-slug route yet. Resolve only
      // published catalog rows and keep a single product in this route payload.
      const catalogPayload = await fetchApiBody(`${API_BASE_URL}/tvs`);
      const catalogRows = parseApiRows(catalogPayload, ["tvs"]);
      const publishedRow = catalogRows.find(
        (row) =>
          row?.publish === true &&
          toSlug(getPrerenderProductName(row)) === toSlug(tvRouteSlug),
      );
      if (!publishedRow) return null;
      product = {
        ...publishedRow,
        name: getPrerenderProductName(publishedRow),
        brand: getPrerenderProductBrand(publishedRow),
        variants: Array.isArray(publishedRow.variants)
          ? publishedRow.variants
          : Array.isArray(publishedRow.variants_json)
            ? publishedRow.variants_json
            : [],
        images: Array.isArray(publishedRow.images)
          ? publishedRow.images
          : Array.isArray(publishedRow.images_json)
            ? publishedRow.images_json
            : [],
      };
    }
    return {
      version: 1,
      generatedAt: new Date().toISOString(),
      apiOrigin: API_ORIGIN,
      byUrl: { [detailEndpoint]: sanitizePreloadValue(product) },
    };
  }

  if (smartphoneContext?.entityType === "smartphones") {
    const encodedId = encodeURIComponent(smartphoneContext.productId);
    return fetchPayloadForEndpoints([
      `${API_BASE_URL}/public/product/${encodedId}`,
    ]);
  }

  const smartphoneListingEndpoint = getSmartphoneListingApiEndpoint(
    canonicalPath,
  );
  if (smartphoneListingEndpoint) {
    const endpointPayload = await fetchPayloadForEndpoints([
      smartphoneListingEndpoint,
    ]);
    if (endpointPayload) return endpointPayload;

    const catalogRows = getSmartphoneListingCatalogFallbackRows(canonicalPath);
    if (!catalogRows.length) return null;
    return {
      version: 1,
      generatedAt: new Date().toISOString(),
      apiOrigin: API_ORIGIN,
      byUrl: {
        [smartphoneListingEndpoint]: {
          smartphones: sanitizePreloadValue(catalogRows),
          page: 1,
          limit: 20,
          total: catalogRows.length,
          hasNext: false,
        },
      },
    };
  }

  const tvListingRoute = getTvListingRouteMeta(canonicalPath);
  if (tvListingRoute?.type === "latest") {
    return fetchPayloadForEndpoints([`${API_BASE_URL}/public/new/tvs`]);
  }
  if (tvListingRoute?.type === "feature") {
    return fetchPayloadForEndpoints([`${API_BASE_URL}/tvs`]);
  }

  if (getSingleSegmentRouteTail(canonicalPath, "/tvs")) {
    return fetchPayloadForEndpoints([`${API_BASE_URL}/tvs`]);
  }

  const networkingSlug = getSingleSegmentRouteTail(
    canonicalPath,
    "/networking",
  );
  if (networkingSlug) {
    const endpoints = [`${API_BASE_URL}/networking`];
    const networkingRows = getPreloadedRows(
      sharedPreloadedApiPayload,
      `${API_BASE_URL}/networking`,
      ["networking"],
    );
    const matchedRow = networkingRows.find((row) => {
      const label =
        row?.product_name ||
        row?.name ||
        row?.model_number ||
        row?.model ||
        row?.basic_info?.product_name ||
        row?.basic_info?.title ||
        row?.basic_info?.model_number ||
        row?.basic_info?.model ||
        "";
      return toSlug(label) === networkingSlug;
    });
    const productId = resolveProductId(matchedRow);

    if (productId) {
      endpoints.push(
        `${API_BASE_URL}/public/products/${encodeURIComponent(
          productId,
        )}/ratings`,
      );
    }

    return fetchPayloadForEndpoints(endpoints);
  }

  if (canonicalPath.startsWith("/news/")) {
    const newsSlug = getNewsSlugFromPath(canonicalPath);
    if (!newsSlug) return null;

    return fetchPayloadForEndpoints([
      buildNewsStoryEndpoint(newsSlug),
      `${API_BASE_URL}/public/blogs?limit=18`,
    ]);
  }

  if (canonicalPath === "/popular-comparisons") {
    const endpoints = [];
    const smartphoneId = getFirstMostComparedSmartphoneId(
      sharedPreloadedApiPayload,
    );
    if (smartphoneId) {
      endpoints.push(
        `${API_BASE_URL}/public/product/${encodeURIComponent(
          smartphoneId,
        )}/discovery?entity_type=smartphones`,
      );
    }

    getPopularComparisonsPreloadProductIds(sharedPreloadedApiPayload).forEach(
      (productId) => {
        endpoints.push(
          `${API_BASE_URL}/public/product/${encodeURIComponent(productId)}`,
        );
      },
    );

    return fetchPayloadForEndpoints(endpoints);
  }

  return null;
};

const fetchDetailRoutesFromApi = async () => {
  publishedProductRouteMeta = new Map();
  publishedCategoryRouteMeta = new Map();
  publishedSmartphoneCatalogRows = [];
  const sources = [
    {
      endpoint: `${API_BASE_URL}/smartphones`,
      preferredKeys: ["smartphones"],
      basePath: "/smartphones",
      getDetailSlugs: (item) => {
        const routePath = getSmartphoneCanonicalRoutePath(item);
        return routePath ? [routePath] : [];
      },
      getName: (item) => item?.name || item?.model || item?.product_name,
      toDetailSlug: (slug) => toSmartphoneSeoSlug(slug),
    },
    {
      endpoint: `${API_BASE_URL}/tvs`,
      preferredKeys: ["tvs"],
      basePath: "/tvs",
      getName: (item) =>
        item?.product_name ||
        item?.name ||
        item?.model_number ||
        item?.model ||
        item?.basic_info?.product_name ||
        item?.basic_info?.title ||
        item?.basic_info?.model_number ||
        item?.basic_info?.model,
    },
    {
      endpoint: `${API_BASE_URL}/networking`,
      preferredKeys: ["networking"],
      basePath: "/networking",
      getName: (item) =>
        item?.product_name ||
        item?.name ||
        item?.model_number ||
        item?.model ||
        item?.basic_info?.product_name ||
        item?.basic_info?.title ||
        item?.basic_info?.model_number ||
        item?.basic_info?.model,
    },
  ];

  const routes = [];

  for (const source of sources) {
    const rows = await fetchApiRows(source.endpoint, source.preferredKeys);
    if (source.basePath === "/smartphones") {
      publishedSmartphoneCatalogRows = rows;
    }
    const categoryUpdatedAt = rows
      .map((row) =>
        normalizeSourceTimestamp(row?.updated_at ?? row?.updatedAt ?? null),
      )
      .filter(Boolean)
      .sort((left, right) => new Date(right).getTime() - new Date(left).getTime())[0] || null;
    if (categoryUpdatedAt) {
      publishedCategoryRouteMeta.set(source.basePath, categoryUpdatedAt);
    }
    let addedCount = 0;

    for (const row of rows) {
      if (source.basePath === "/tvs" && row?.publish !== true) continue;
      const detailSlugs = source.getDetailSlugs
        ? source.getDetailSlugs(row)
        : (() => {
            const baseSlug = toSlug(source.getName(row));
            if (!baseSlug) return [];
            const detailSlug = source.toDetailSlug
              ? source.toDetailSlug(baseSlug, row)
              : baseSlug;
            return detailSlug ? [detailSlug] : [];
          })();

      for (const detailSlug of detailSlugs) {
        const routePath = normalizePath(
          detailSlug.startsWith("/")
            ? detailSlug
            : `${source.basePath}/${detailSlug}`,
        );
        routes.push(routePath);
        const updatedAt = normalizeSourceTimestamp(
          row?.updated_at ?? row?.updatedAt ?? null,
        );
        const existingMeta = publishedProductRouteMeta.get(routePath);
        if (
          !existingMeta?.updatedAt ||
          (updatedAt && new Date(updatedAt).getTime() > new Date(existingMeta.updatedAt).getTime())
        ) {
          publishedProductRouteMeta.set(routePath, {
            updatedAt,
            ...(source.basePath === "/smartphones"
              ? {
                  legacyPath: `/smartphones/${toSmartphoneSeoSlug(
                    toSlug(source.getName(row)),
                  )}`,
                fallbackProduct: row,
                }
              : {}),
          });
        }
        addedCount += 1;
        if (addedCount >= MAX_DETAIL_ROUTES_PER_CATEGORY) break;
      }
      if (addedCount >= MAX_DETAIL_ROUTES_PER_CATEGORY) break;
    }
  }

  // Only prerender canonical detail routes. Alias routes should resolve through
  // the SPA router when requested, but should not exist as standalone static
  // HTML files because that creates duplicate crawlable URLs.
  return [...new Set(routes)];
};

const fetchCompareRoutesFromApi = async (existingRoutes = []) => {
  publishedCompareRouteMeta = new Map();
  const body = await fetchApiBody(
    `${API_BASE_URL}/public/compare-pages/routes`,
  );
  const rows = Array.isArray(body?.routes) ? body.routes : [];
  const routes = [];

  // Published comparison URLs are intentionally sticky. Popularity rankings
  // can change between builds, but a valid URL already exposed in the sitemap
  // must not disappear just because a different expansion candidate ranks
  // higher today. Re-resolve each prior URL and retain it when its products are
  // still available; invalid/self-comparison routes are omitted.
  const retainedRoutes = [
    ...KNOWN_DISCOVERED_COMPARE_ROUTES,
    ...existingRoutes,
  ];
  for (const existingRoute of retainedRoutes) {
    if (routes.length >= MAX_COMPARE_ROUTES) break;
    const routePath = toCanonicalPath(normalizePath(existingRoute));
    if (
      !routePath ||
      routePath === "/tech/compare" ||
      !routePath.startsWith("/tech/compare/") ||
      routes.includes(routePath)
    ) {
      continue;
    }

    const resolvedRoute = await resolveCompareRouteFromApi(routePath);
    if (resolvedRoute && !routes.includes(resolvedRoute)) {
      routes.push(resolvedRoute);
    }
  }

  for (const row of rows) {
    if (routes.length >= MAX_COMPARE_ROUTES) break;
    const routePath = toCanonicalPath(normalizePath(
      row?.route_path || (row?.slug ? `/tech/compare/${row.slug}` : ""),
    ));
    if (
      !routePath ||
      routePath === "/tech/compare" ||
      !routePath.startsWith("/tech/compare/")
    ) {
      continue;
    }

    if (routes.includes(routePath)) continue;

    const resolvedRoute = await resolveCompareRouteFromApi(routePath, {
      title: String(row?.title || "").trim(),
      description: String(
        row?.meta_description || row?.description || "",
      ).trim(),
      updatedAt: row?.updated_at || null,
      compareCount: row?.compare_count || 0,
    });
    if (resolvedRoute && !routes.includes(resolvedRoute)) {
      routes.push(resolvedRoute);
    }
  }

  const expandedCandidates = buildExpandedCompareRouteCandidates(
    routes,
    publishedCompareRouteMeta,
  );
  let expandedRouteCount = 0;
  for (const candidate of expandedCandidates) {
    if (routes.length >= MAX_COMPARE_ROUTES) break;
    if (expandedRouteCount >= MAX_COMPARE_EXPANDED_ROUTES) break;
    if (publishedCompareRouteMeta.has(candidate.routePath)) continue;
    const resolvedRoute = await resolveCompareRouteFromApi(
      candidate.routePath,
      {
        updatedAt: body?.generated_at || null,
      },
    );
    if (resolvedRoute) {
      routes.push(resolvedRoute);
      expandedRouteCount += 1;
    }
  }

  return [...new Set(routes)];
};

const getNewsSlugFromPath = (canonicalPath = "") => {
  const match = toCanonicalPath(canonicalPath).match(
    /^\/news\/([^/]+)\/?$/i,
  );
  if (!match) return "";

  try {
    return decodeURIComponent(match[1]).trim().toLowerCase();
  } catch {
    return String(match[1] || "")
      .trim()
      .toLowerCase();
  }
};

const buildNewsStoryEndpoint = (slug = "") =>
  `${API_BASE_URL}/public/blogs/${encodeURIComponent(String(slug || "").trim())}`;

const fetchNewsArticleBodyForValidation = async (routePath) => {
  const slug = getNewsSlugFromPath(routePath);
  const endpoint = buildNewsStoryEndpoint(slug);
  if (!slug) return null;
  if (apiBodyCache.has(endpoint)) return apiBodyCache.get(endpoint);

  const request = (async () => {
    const response = await fetch(endpoint);
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return response.json();
  })();

  apiBodyCache.set(endpoint, request);
  try {
    return await request;
  } catch (error) {
    apiBodyCache.delete(endpoint);
    throw new Error(
      `[news-prerender] Unable to validate ${routePath} from ${endpoint}: ${error?.message || error}`,
    );
  }
};

const getNewsRouteMetadata = (routePath, body) => {
  const endpoint = buildNewsStoryEndpoint(getNewsSlugFromPath(routePath));
  const payload = body ? { byUrl: { [endpoint]: body } } : null;
  const articleSeo = getNewsArticleSeo(routePath, payload);
  if (!articleSeo?.blog || !articleSeo.headline) return null;

  const articleHtml = sanitizeNewsArticleHtml(
    articleSeo.blog.content_rendered || "",
  );
  if (!stripNewsMarkup(articleHtml)) return null;

  return {
    title: articleSeo.headline,
    publishedAt:
      articleSeo.blog.published_at || articleSeo.blog.updated_at || null,
    updatedAt:
      articleSeo.blog.updated_at || articleSeo.blog.published_at || null,
  };
};

const fetchNewsRoutesFromSitemap = async () => {
  const endpoint = `${API_BASE_URL}/sitemap.xml`;
  let response;

  try {
    response = await fetch(endpoint);
  } catch (error) {
    throw new Error(
      `[news-prerender] Unable to fetch ${endpoint}: ${error?.message || error}`,
    );
  }

  if (!response.ok) {
    throw new Error(
      `[news-prerender] Unable to fetch ${endpoint}: HTTP ${response.status}`,
    );
  }

  const xml = await response.text();
  const entries = [...xml.matchAll(/<url>\s*([\s\S]*?)\s*<\/url>/gi)]
    .map((match) => {
      const block = match?.[1] || "";
      const loc = block.match(/<loc>\s*([^<]+?)\s*<\/loc>/i)?.[1]?.trim();
      const lastmod = block
        .match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/i)?.[1]
        ?.trim();
      if (!loc) return null;

      let routePath;
      try {
        routePath = toCanonicalPath(
          normalizePath(new URL(loc, SITE_ORIGIN).pathname || ""),
        );
      } catch {
        return null;
      }

      return getNewsSlugFromPath(routePath)
        ? { routePath, lastmod: lastmod || null }
        : null;
    })
    .filter(Boolean);

  if (!entries.length) {
    throw new Error(
      `[news-prerender] ${endpoint} did not contain any published article routes.`,
    );
  }

  return entries.slice(0, MAX_NEWS_ROUTES);
};

const fetchNewsRoutesFromApi = async () => {
  publishedNewsRouteMeta = new Map();
  const body = await fetchApiBody(`${API_BASE_URL}/public/blogs?limit=50`);
  if (!body) {
    throw new Error(
      "[news-prerender] The published news feed is unavailable; refusing to emit generic article shells.",
    );
  }

  const rows = parseApiRows(body, ["blogs"]);
  if (!rows.length) {
    throw new Error(
      "[news-prerender] The published news feed is empty; refusing to emit an empty news listing.",
    );
  }

  const sitemapEntries = await fetchNewsRoutesFromSitemap();
  const routeMetadata = new Map();
  const routes = [];

  for (const row of rows) {
    if (routes.length >= MAX_NEWS_ROUTES) break;
    const slug = String(row?.slug || "")
      .trim()
      .toLowerCase();
    if (!slug) continue;
    const routePath = normalizePath(`/news/${slug}`);
    const publishedAt = row?.published_at || row?.updated_at || null;
    const updatedAt = resolveNewsDateModified(
      publishedAt,
      row?.updated_at || publishedAt,
    );
    routeMetadata.set(routePath, {
      title: String(row?.title || row?.meta_title || "").trim(),
      publishedAt,
      updatedAt,
    });
    routes.push(routePath);
  }

  for (const entry of sitemapEntries) {
    if (routes.length >= MAX_NEWS_ROUTES) break;
    if (!routeMetadata.has(entry.routePath)) {
      routeMetadata.set(entry.routePath, {
        title: "",
        publishedAt: null,
        updatedAt: entry.lastmod,
      });
    }
    routes.push(entry.routePath);
  }

  const candidates = [...new Set(routes)].slice(0, MAX_NEWS_ROUTES);
  const validRoutes = [];
  const validationBatchSize = 12;

  for (
    let offset = 0;
    offset < candidates.length;
    offset += validationBatchSize
  ) {
    const batch = candidates.slice(offset, offset + validationBatchSize);
    const results = await Promise.all(
      batch.map(async (routePath) => {
        const body = await fetchNewsArticleBodyForValidation(routePath);
        return {
          routePath,
          metadata: getNewsRouteMetadata(routePath, body),
        };
      }),
    );

    for (const { routePath, metadata } of results) {
      if (!metadata) {
        console.warn(
          `[news-prerender] Skipping ${routePath}: the article is missing or has no indexable content.`,
        );
        continue;
      }

      publishedNewsRouteMeta.set(routePath, {
        ...routeMetadata.get(routePath),
        ...metadata,
      });
      validRoutes.push(routePath);
    }
  }

  return validRoutes;
};

const fetchSmartphoneListingRoutesFromApi = async () => {
  const routes = Object.keys(SMARTPHONE_FEATURE_ROUTE_META).map((featureId) =>
    buildSmartphoneFeaturePath(featureId),
  );
  const seen = new Set(routes);
  const rows = await fetchApiRows(`${API_BASE_URL}/smartphones`, [
    "smartphones",
  ]);
  let addedBrandCount = 0;

  for (const row of rows) {
    const brandName =
      row?.brand ||
      row?.brand_name ||
      row?.basic_info?.brand ||
      row?.basic_info?.brand_name ||
      "";
    const routePath = buildSmartphoneBrandPath(brandName);
    if (
      !brandName ||
      routePath === SMARTPHONE_CANONICAL_LISTING_PATHS.all ||
      seen.has(routePath)
    ) {
      continue;
    }

    seen.add(routePath);
    routes.push(routePath);
    const fiveGFeature = SMARTPHONE_FEATURE_ROUTE_META["5g"];
    if (fiveGFeature) {
      const brandSlug = routePath.match(
        /^\/smartphones\/brands\/([^/]+)\/models$/i,
      )?.[1];
      if (brandSlug) {
        const brandFiveGPath = `/smartphones/brands/${brandSlug}/features/${fiveGFeature.category}/${fiveGFeature.urlSlug}`;
        if (!seen.has(brandFiveGPath)) {
          seen.add(brandFiveGPath);
          routes.push(brandFiveGPath);
        }
      }
    }
    addedBrandCount += 1;

    if (addedBrandCount >= 160) break;
  }

  return routes;
};

const getLaptopBrandName = (row = {}) =>
  row?.brand ||
  row?.brand_name ||
  row?.basic_info?.brand ||
  row?.basic_info?.brand_name ||
  "";

const getLaptopListingPrice = (row = {}) => {
  const prices = [];
  const visit = (value, key = "") => {
    if (value == null) return;
    if (Array.isArray(value)) {
      value.forEach((item) => visit(item, key));
      return;
    }
    if (typeof value === "object") {
      Object.entries(value).forEach(([childKey, childValue]) =>
        visit(childValue, childKey),
      );
      return;
    }
    if (!/price/i.test(key)) return;
    const numeric = Number(String(value).replace(/[^\d.]/g, ""));
    if (Number.isFinite(numeric) && numeric > 0) prices.push(numeric);
  };
  visit(row);
  return prices.length ? Math.min(...prices) : 0;
};

const matchesLaptopFeatureRoute = (row, featureSlug) => {
  const text = JSON.stringify(row || {}).toLowerCase();
  switch (featureSlug) {
    case "gaming":
      return /gaming|rtx|gtx|geforce|radeon\s*rx/.test(text);
    case "high-ram":
      return /(?:16|24|32|48|64)\s*gb.{0,30}(?:ram|ddr)|(?:ram|ddr).{0,30}(?:16|24|32|48|64)\s*gb/.test(
        text,
      );
    case "high-storage":
      return /(?:512\s*gb|[1-9]\s*tb).{0,30}(?:ssd|storage)|(?:ssd|storage).{0,30}(?:512\s*gb|[1-9]\s*tb)/.test(
        text,
      );
    case "lightweight":
      return /(?:weight|net_weight).{0,20}(?:0\.\d+|1\.[0-5])\s*kg/.test(text);
    case "long-battery":
      return /(?:60|6[1-9]|[7-9]\d|1\d{2})\s*wh/.test(text);
    case "high-refresh-rate":
      return /(?:120|144|165|240)\s*hz/.test(text);
    case "oled-display":
      return /\boled\b/.test(text);
    case "touchscreen":
      return /touch\s*screen|touchscreen/.test(text);
    case "intel":
      return /\bintel\b/.test(text);
    case "amd":
      return /\bamd\b|\bryzen\b/.test(text);
    default:
      return false;
  }
};

const matchesLaptopListingRoute = (row, routeMeta = {}) => {
  const brandSlug = toSlug(getLaptopBrandName(row));
  if (routeMeta.brandSlug && brandSlug !== routeMeta.brandSlug) return false;
  if (
    routeMeta.featureSlugs?.some(
      (featureSlug) => !matchesLaptopFeatureRoute(row, featureSlug),
    )
  ) {
    return false;
  }
  if (routeMeta.budget) {
    const price = getLaptopListingPrice(row);
    if (!price || price > routeMeta.budget) return false;
  }
  return true;
};

const fetchLaptopListingRoutesFromApi = async () => {
  const rows = await fetchApiRows(`${API_BASE_URL}/laptops`, ["laptops"]);
  const routes = new Set(["/laptops/latest", ...LAPTOP_BUDGET_ROUTE_PATHS]);
  const featureIds = Object.keys(LAPTOP_FEATURE_ROUTE_META).filter(
    (featureId) =>
      rows.some((row) => matchesLaptopFeatureRoute(row, featureId)),
  );
  const brands = new Map();

  rows.forEach((row) => {
    const brandName = getLaptopBrandName(row);
    const brandSlug = toSlug(brandName);
    if (!brandSlug) return;
    if (!brands.has(brandSlug)) brands.set(brandSlug, []);
    brands.get(brandSlug).push(row);
  });

  featureIds.forEach((featureId) => {
    routes.add(buildLaptopListingPath({ feature: featureId }));
    LAPTOP_DISCOVERY_PRICE_BUCKETS.forEach((budget) => {
      if (
        rows.some(
          (row) =>
            matchesLaptopFeatureRoute(row, featureId) &&
            getLaptopListingPrice(row) > 0 &&
            getLaptopListingPrice(row) <= budget,
        )
      ) {
        routes.add(buildLaptopListingPath({ feature: featureId, budget }));
      }
    });
  });

  featureIds.forEach((firstFeature, index) => {
    featureIds.slice(index + 1).forEach((secondFeature) => {
      if (
        rows.some(
          (row) =>
            matchesLaptopFeatureRoute(row, firstFeature) &&
            matchesLaptopFeatureRoute(row, secondFeature),
        )
      ) {
        routes.add(
          buildLaptopListingPath({
            features: [firstFeature, secondFeature],
          }),
        );
      }
    });
  });

  brands.forEach((brandRows, brandSlug) => {
    routes.add(buildLaptopListingPath({ brand: brandSlug }));
    LAPTOP_DISCOVERY_PRICE_BUCKETS.forEach((budget) => {
      if (
        brandRows.some((row) => {
          const price = getLaptopListingPrice(row);
          return price > 0 && price <= budget;
        })
      ) {
        routes.add(buildLaptopListingPath({ brand: brandSlug, budget }));
      }
    });
    featureIds.forEach((featureId) => {
      if (brandRows.some((row) => matchesLaptopFeatureRoute(row, featureId))) {
        routes.add(
          buildLaptopListingPath({ brand: brandSlug, feature: featureId }),
        );
      }
    });
  });

  return [...routes];
};

const matchesTvFeatureRoute = (row, featureSlug) => {
  const text = JSON.stringify(row || {}).toLowerCase();
  switch (featureSlug) {
    case "large-screen":
      return /(?:55|5[6-9]|[6-9]\d|1\d{2})\s*(?:inch|inches|")/.test(text);
    case "ultra-hd-4k":
      return /4k|uhd|2160/.test(text);
    case "high-refresh-rate":
      return /(?:120|144|165|240)\s*hz/.test(text);
    case "oled-qled":
      return /oled|qled|mini\s*led|qd-?oled/.test(text);
    case "smart-tv":
      return /smart\s*tv|google\s*tv|android\s*tv|tizen|webos|fire\s*tv/.test(
        text,
      );
    case "hdr":
      return /\bhdr|dolby\s*vision|hlg/.test(text);
    case "dolby-audio":
      return /dolby/.test(text);
    case "gaming":
      return /gaming|\bvrr\b|\ballm\b|freesync|g-?sync|hdmi\s*2(?:\.|\s*)1/.test(
        text,
      );
    case "wifi":
      return /wi-?fi|802\.11/.test(text);
    case "voice-assistant":
      return /alexa|google\s*assistant|voice\s*(assistant|control)/.test(text);
    case "bluetooth":
      return /\bbluetooth\b|\bbt\s*\d/.test(text);
    case "hdmi-2-1":
      return /hdmi\s*2(?:\.|\s*)1/.test(text);
    case "earc":
      return /\bearc\b|enhanced\s+audio\s+return/.test(text);
    case "dolby-vision":
      return /dolby\s*vision/.test(text);
    case "ai-features":
      return /\bai\b|artificial\s+intelligence|ai[-\s]?(picture|sound|upscal|processor|enhance)/.test(
        text,
      );
    case "av-input":
      return /\bav\s*(input|in)\b|composite|rca/.test(text);
    case "usb":
      return /\busb\b/.test(text);
    case "wifi-6":
      return /wi-?fi\s*6|802\.11ax/.test(text);
    case "wifi-7":
      return /wi-?fi\s*7|802\.11be/.test(text);
    case "dolby-atmos":
      return /dolby\s*atmos/.test(text);
    case "hdr10-plus":
      return /hdr\s*10\s*\+|hdr10plus/.test(text);
    case "vrr":
      return /\bvrr\b|variable\s+refresh\s+rate/.test(text);
    case "allm":
      return /\ballm\b|auto(?:matic)?\s+low\s+latency/.test(text);
    case "memc":
      return /\bmemc\b|motion\s+estimation/.test(text);
    case "filmmaker-mode":
      return /filmmaker\s+mode/.test(text);
    case "screen-mirroring":
      return /screen\s+mirror|miracast|screen\s+cast|cast\s+screen/.test(text);
    case "airplay":
      return /airplay/.test(text);
    case "chromecast":
      return /chromecast|google\s+cast/.test(text);
    case "google-tv":
      return /google\s+tv/.test(text);
    case "ethernet":
      return /\bethernet\b|\blan\b|rj-?45/.test(text);
    case "optical-audio":
      return /optical|s\/?pdif|toslink/.test(text);
    case "headphone-jack":
      return /headphone|3\.5\s*mm|audio\s+jack/.test(text);
    case "rf-input":
      return /\brf\s*(input|in)\b|antenna\s*(input|in)/.test(text);
    default:
      return false;
  }
};

const fetchTvListingRoutesFromApi = async () => {
  const rows = await fetchApiRows(`${API_BASE_URL}/tvs`, ["tvs"]);
  return [...TV_FEATURE_ROUTE_PATHS].filter((routePath) => {
    const featureSlug = routePath.slice("/tvs/features/".length);
    return rows.some((row) => matchesTvFeatureRoute(row, featureSlug));
  });
};

const filterValidPrerenderRoutes = async (routes = []) => {
  const uniqueRoutes = [
    ...new Set(
      routes
        .map((route) => toCanonicalPath(normalizePath(route)))
        .filter((route) => route && !isRemovedLaptopRoute(route)),
    ),
  ];
  const filteredRoutes = await Promise.all(
    uniqueRoutes.map(async (routePath) => {
      if (routePath.startsWith("/tech/compare/")) {
        return publishedCompareRouteMeta.has(routePath) ? routePath : null;
      }
      if (getTvDetailName(routePath)) {
        return publishedProductRouteMeta.has(routePath) ? routePath : null;
      }

      return routePath;
    }),
  );

  return filteredRoutes.filter(Boolean);
};

const getPrerenderRoutes = async () => {
  const sitemapRoutes = routesFromSitemap();
  const detailRoutes = await fetchDetailRoutesFromApi();
  const compareRoutes = await fetchCompareRoutesFromApi(sitemapRoutes);
  const newsRoutes = await fetchNewsRoutesFromApi();
  const smartphoneListingRoutes = await fetchSmartphoneListingRoutesFromApi();
  const tvListingRoutes = await fetchTvListingRoutesFromApi();
  return filterValidPrerenderRoutes([
    ...new Set([
      "/",
      ...STATIC_PRERENDER_ROUTES,
      ...sitemapRoutes,
      ...detailRoutes,
      ...compareRoutes,
      ...newsRoutes,
      ...smartphoneListingRoutes,
      ...tvListingRoutes,
    ]),
  ]);
};

const NOINDEX_SITEMAP_PATHS = new Set([
  "/login",
  "/signup",
  "/account",
  "/wishlist",
]);

const shouldIncludeInSitemap = (routePath = "/") => {
  const normalized = normalizePath(routePath);
  if (
    !normalized ||
    /(?:^|\/)(?:undefined|null)(?:\/|$)/i.test(normalized)
  ) {
    return false;
  }
  return !NOINDEX_SITEMAP_PATHS.has(normalized);
};

const escapeSitemapXml = (value = "") =>
  String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const buildSitemapXml = (routes = []) => {
  const canonicalRoutes = [
    ...new Set(
      routes
        .filter((routePath) => typeof routePath === "string" && routePath.trim())
        .map((routePath) => toCanonicalPath(routePath))
        .map((routePath) => normalizePath(routePath))
        .filter((routePath) => shouldIncludeInSitemap(routePath)),
    ),
  ];

  canonicalRoutes.sort((a, b) => {
    if (a === "/") return -1;
    if (b === "/") return 1;
    return a.localeCompare(b);
  });

  const urls = canonicalRoutes
    .map((routePath) => {
      const loc = toCanonicalPageUrl(routePath, SITE_ORIGIN);
      const lastmod = getRouteSitemapLastmod(routePath);
      const lastmodElement = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "";
      return `  <url>\n    <loc>${loc}</loc>${lastmodElement}\n  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
};

const buildNewsSitemapXml = () => {
  const now = Date.now();
  const twoDaysMs = 2 * 24 * 60 * 60 * 1000;
  const entries = [...publishedNewsRouteMeta.entries()]
    .map(([routePath, meta]) => {
      const publishedTime = new Date(
        meta?.publishedAt || meta?.updatedAt || "",
      );
      if (Number.isNaN(publishedTime.getTime())) return null;
      if (now - publishedTime.getTime() > twoDaysMs) return null;

      const title = String(meta?.title || "").trim();
      if (!title) return null;

      return {
        loc: toCanonicalPageUrl(routePath, SITE_ORIGIN),
        title,
        publishedAt: publishedTime.toISOString(),
      };
    })
    .filter(Boolean)
    .slice(0, 1000);

  const urls = entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeSitemapXml(entry.loc)}</loc>\n    <news:news>\n      <news:publication>\n        <news:name>MobilesX</news:name>\n        <news:language>en</news:language>\n      </news:publication>\n      <news:publication_date>${escapeSitemapXml(entry.publishedAt)}</news:publication_date>\n      <news:title>${escapeSitemapXml(entry.title)}</news:title>\n    </news:news>\n  </url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${urls}\n</urlset>\n`;
};

const writeSitemapFile = (outputPath, routes = []) => {
  const xml = buildSitemapXml(routes);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, xml, "utf8");
  return outputPath;
};

const syncPublicSitemap = (routes = []) =>
  writeSitemapFile(path.join(__dirname, "public", "sitemap.xml"), routes);

const writeNewsSitemapFile = (outputPath) => {
  const xml = buildNewsSitemapXml();
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, xml, "utf8");
  return outputPath;
};

const LEGACY_SMARTPHONE_REDIRECTS = new Map([
  ["/smartphones", SMARTPHONE_CANONICAL_LISTING_PATHS.all],
  ["/smartphone", SMARTPHONE_CANONICAL_LISTING_PATHS.all],
  ["/mobiles", SMARTPHONE_CANONICAL_LISTING_PATHS.all],
  ["/smartphones/latest", SMARTPHONE_CANONICAL_LISTING_PATHS.latest],
  ["/smartphones/filter/new", SMARTPHONE_CANONICAL_LISTING_PATHS.latest],
  ["/smartphones/filter/latest", SMARTPHONE_CANONICAL_LISTING_PATHS.latest],
  ["/smartphones/upcoming", SMARTPHONE_CANONICAL_LISTING_PATHS.upcoming],
  ["/smartphones/filter/upcoming", SMARTPHONE_CANONICAL_LISTING_PATHS.upcoming],
  ["/smartphones/top", SMARTPHONE_CANONICAL_LISTING_PATHS.trending],
  ["/trending/smartphones", SMARTPHONE_CANONICAL_LISTING_PATHS.trending],
  [
    "/india/smartphones/discover/trending/weekly",
    SMARTPHONE_CANONICAL_LISTING_PATHS.trending,
  ],
  ["/smartphones/filter/trending", SMARTPHONE_CANONICAL_LISTING_PATHS.trending],
  ...SMARTPHONE_PRICE_FILTERS.map((slug) => [
    `/smartphones/filter/${slug}`,
    buildSmartphoneFilterPath(slug),
  ]),
  ...Object.entries(SMARTPHONE_FEATURE_ROUTE_META).map(([featureId]) => [
    `/smartphones/feature/${featureId}`,
    buildSmartphoneFeaturePath(featureId),
  ]),
]);

const escapeHtmlAttribute = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const writeLegacyAliasPage = (outputDir, source, destination) => {
  const sourcePath = new URL(source, SITE_ORIGIN).pathname;
  const sourceSegments = sourcePath
    .split("/")
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));
  const outputRoot = path.resolve(outputDir);
  const aliasFileName = `${sourceSegments.pop()}.html`;
  const outputPath = path.resolve(outputRoot, ...sourceSegments, aliasFileName);
  if (!outputPath.toLowerCase().startsWith(`${outputRoot}${path.sep}`.toLowerCase())) {
    throw new Error(`Refusing to emit a redirect outside dist: ${source}`);
  }

  const targetPath = toCanonicalPath(destination);
  const canonicalUrl = toCanonicalPageUrl(targetPath, SITE_ORIGIN);
  const escapedTarget = escapeHtmlAttribute(targetPath);
  const scriptTarget = JSON.stringify(targetPath).replace(/</g, "\\u003c");
  const html = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="robots" content="noindex,follow">\n<link rel="canonical" href="${escapeHtmlAttribute(canonicalUrl)}">\n<meta http-equiv="refresh" content="0;url=${escapedTarget}">\n<title>Page moved | MobilesX</title>\n<script>window.location.replace(${scriptTarget}+window.location.search+window.location.hash);</script>\n</head>\n<body><p>This page moved. <a href="${escapedTarget}">Continue to the new page</a>.</p></body>\n</html>\n`;

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, html, "utf8");
};

const createLegacyAliasPagesPlugin = (routes = []) => ({
  name: "MobilesX-generate-legacy-alias-pages",
  apply: "build",
  closeBundle() {
    const outputDir = path.join(__dirname, "dist");
    const redirects = new Map(LEGACY_SMARTPHONE_REDIRECTS);

    for (const routePath of routes) {
      if (routePath.startsWith("/smartphones/")) {
        redirects.set(`/india${routePath}`, routePath);
      } else if (routePath === SMARTPHONE_CANONICAL_LISTING_PATHS.trending) {
        redirects.set("/trending/smartphones", routePath);
        redirects.set("/india/smartphones/discover/trending/weekly", routePath);
      }

      const brandListing = String(routePath || "").match(
        /^\/smartphones\/brands\/([^/]+)\/models$/i,
      );
      if (brandListing) {
        redirects.set(`/smartphones/brand/${brandListing[1]}`, routePath);
      }

      const brandFeatureListing = String(routePath || "").match(
        /^\/smartphones\/brands\/([^/]+)\/features\/([^/]+)\/([^/]+)$/i,
      );
      if (brandFeatureListing) {
        const [, brandSlug, featureCategory, featureUrlSlug] = brandFeatureListing;
        const featureMeta = Object.entries(SMARTPHONE_FEATURE_ROUTE_META).find(
          ([, meta]) =>
            meta.category === featureCategory && meta.urlSlug === featureUrlSlug,
        );
        if (featureMeta) {
          const [featureId] = featureMeta;
          redirects.set(
            `/smartphones/brand/${brandSlug}/feature/${featureId}`,
            routePath,
          );
          redirects.set(
            `/smartphones/feature/${featureId}/brand/${brandSlug}`,
            routePath,
          );
        }
      }
    }
    for (const [canonicalPath, metadata] of publishedProductRouteMeta.entries()) {
      if (metadata?.legacyPath && canonicalPath.startsWith("/smartphones/brands/")) {
        redirects.set(metadata.legacyPath, canonicalPath);
        const legacySuffix = metadata.legacyPath.replace(/^\/smartphones\//i, "");
        redirects.set(`/smartphone/${legacySuffix}`, canonicalPath);
        redirects.set(`/devices/smartphones/${legacySuffix}`, canonicalPath);
        redirects.set(
          `${metadata.legacyPath}/price-history`,
          `${canonicalPath}/price-history`,
        );
        redirects.set(
          `/smartphone/${legacySuffix}/price-history`,
          `${canonicalPath}/price-history`,
        );
      }
    }

    for (const [source, destination] of redirects.entries()) {
      if (source !== destination) {
        writeLegacyAliasPage(outputDir, source, destination);
      }
    }
    console.log(
      `[legacy-aliases] Generated ${redirects.size} static legacy URL pages for Amplify Hosting.`,
    );
  },
});

const syncPublicNewsSitemap = () =>
  writeNewsSitemapFile(path.join(__dirname, "public", "news-sitemap.xml"));

const createSitemapPlugin = (routes = []) => ({
  name: "MobilesX-generate-sitemap",
  apply: "build",
  closeBundle() {
    const outputDir = path.join(__dirname, "dist");
    const outputPath = path.join(outputDir, "sitemap.xml");
    writeSitemapFile(outputPath, routes);
    console.log(`[sitemap] Generated ${outputPath}`);
  },
});

const createNewsSitemapPlugin = () => ({
  name: "MobilesX-generate-news-sitemap",
  apply: "build",
  closeBundle() {
    const outputDir = path.join(__dirname, "dist");
    const outputPath = path.join(outputDir, "news-sitemap.xml");
    writeNewsSitemapFile(outputPath);
    console.log(`[news-sitemap] Generated ${outputPath}`);
  },
});

const createStaticRouteHtmlPlugin = ({
  routes = [],
  getPreloadedPayloadForRoute,
  processHtml,
}) => ({
  name: "MobilesX-generate-route-html",
  apply: "build",
  async closeBundle() {
    const outputDir = path.join(__dirname, "dist");
    const rootHtmlPath = path.join(outputDir, "index.html");

    if (!fs.existsSync(rootHtmlPath)) {
      console.warn(
        `[route-html] Skipped route HTML generation because ${rootHtmlPath} was not found.`,
      );
      return;
    }

    const baseHtml = fs.readFileSync(rootHtmlPath, "utf8");
    const uniqueRoutes = [
      ...new Set(
        routes.map((routePath) => normalizePath(routePath)).filter(Boolean),
      ),
    ];
    let generatedCount = 0;

    for (const routePath of uniqueRoutes) {
      const payload = await getPreloadedPayloadForRoute(routePath);
      const html = processHtml(baseHtml, routePath, payload);

      if (routePath === "/") {
        fs.writeFileSync(rootHtmlPath, html, "utf8");
        generatedCount += 1;
        continue;
      }

      const outputPath = path.join(
        outputDir,
        `${routePath.replace(/^\/+/, "")}.html`,
      );
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, html, "utf8");
      generatedCount += 1;
    }

    console.log(`[route-html] Generated ${generatedCount} route HTML files.`);
  },
});

const resolveSeo = (routePath) => {
  const canonicalPath = toCanonicalPath(routePath);
  const smartphoneDetailName = getSmartphoneDetailName(canonicalPath);
  const laptopListingRoute = parseLaptopListingPath(canonicalPath);
  const laptopListingSeo = buildLaptopListingSeoMeta(laptopListingRoute || {}, {
    monthYear: CURRENT_MONTH_LONG_YEAR,
    fullDate: CURRENT_FULL_DATE,
  });
  const laptopDetailName = laptopListingRoute
    ? ""
    : extractDetailSlugName(canonicalPath, "/laptops/");
  const tvListingRoute = getTvListingRouteMeta(canonicalPath);
  const tvDetailName = getTvDetailName(canonicalPath);
  const compareNames = extractCompareRouteNames(canonicalPath);
  const compareSeo = buildCompareSeoMetadata(compareNames);
  const smartphoneFilterSlug =
    parseSmartphoneListingPath(canonicalPath)?.filterSlug || "";
  const smartphoneFilterMeta =
    smartphoneFilterSlug && SMARTPHONE_FILTER_SEO[smartphoneFilterSlug]
      ? SMARTPHONE_FILTER_SEO[smartphoneFilterSlug]
      : null;
  const smartphoneFilterSeoLabel = smartphoneFilterMeta
    ? toSeoTextWithoutCommas(smartphoneFilterMeta.label)
    : "";
  const smartphoneListingRoute = parseSmartphoneListingPath(canonicalPath);
  const smartphoneBrandLabel = smartphoneListingRoute?.brandSlug
    ? toReadableListingLabel(smartphoneListingRoute.brandSlug)
    : "";
  const smartphoneFeatureMeta = smartphoneListingRoute?.featureSlug
    ? getSmartphoneFeatureRouteMeta(smartphoneListingRoute.featureSlug)
    : null;
  const trendingCategory = canonicalPath.split("/")[2] || "smartphones";
  const trendingLabels = {
    smartphones: "Smartphones",
    tvs: "TVs",
    networking: "Networking Devices",
  };
  const trendingKeywordSets = {
    smartphones: `trending smartphones india, trending phone in india, most popular mobiles, latest smartphones in india ${CURRENT_YEAR}`,
    tvs: "trending tvs india, trending smart tvs, popular tvs in india, latest tv deals",
    networking:
      "trending networking devices india, popular wifi routers, latest networking products",
  };
  const rules = [
    {
      test: (p) => p === "/",
      title: "Mobile Phones & TVs | AI-Powered Comparisons & Insights | MobilesX",
      description:
        "Explore smartphones, laptops and TVs on MobilesX. Compare prices, specifications and features, then read the latest technology news and buying guides.",
      keywords: `MobilesX, best gadget comparison site, mobile price comparison india, compare laptops smartphones tvs, latest smartphones in india ${CURRENT_YEAR}, best smartphones in ${CURRENT_YEAR}, latest laptops in india ${CURRENT_YEAR}, latest smart tvs in india ${CURRENT_YEAR}, new launch and trending gadgets, top selling gadgets india, compare specs`,
    },
    {
      test: () => Boolean(smartphoneDetailName),
      title: `${smartphoneDetailName} | Price, Specs & Features | MobilesX`,
      description: `Explore ${smartphoneDetailName} price in India, specifications and variants. Compare its key features, prices and offers on MobilesX.`,
      keywords: `${smartphoneDetailName.toLowerCase()}, ${smartphoneDetailName.toLowerCase()} price in india, ${smartphoneDetailName.toLowerCase()} specifications, ${smartphoneDetailName.toLowerCase()} launch date, compare smartphones, mobile price comparison india`,
    },
    {
      test: () => Boolean(laptopDetailName),
      title: `${laptopDetailName} Price in India, Specs & Features (${CURRENT_MONTH_SHORT_YEAR}) | MobilesX`,
      description: `Compare ${laptopDetailName} laptop price in India, full specifications, variants, and best store offers on MobilesX.`,
      keywords: `${laptopDetailName.toLowerCase()}, ${laptopDetailName.toLowerCase()} price in india, ${laptopDetailName.toLowerCase()} specs, compare laptops india, laptop prices list ${CURRENT_YEAR}`,
    },
    {
      test: () => tvListingRoute?.type === "latest",
      title: `Latest TVs in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`,
      description:
        "See the latest TV launches in India with screen sizes, display specifications and current prices on MobilesX.",
      keywords: `latest smart tvs in india ${CURRENT_YEAR}, new tv launches india, latest tv prices, compare smart tv specs`,
    },
    {
      test: () => tvListingRoute?.type === "feature",
      title: `Best ${tvListingRoute?.feature?.id === "ultra-hd-4k" ? "4K" : tvListingRoute?.feature?.id === "smart-tv" ? "Smart" : tvListingRoute?.feature?.seoName || ""} TVs in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`,
      description: `Find ${tvListingRoute?.feature?.seoName || ""} TVs in India. Compare screen sizes, display specifications, smart features and prices on MobilesX.`,
      keywords: `best ${String(
        tvListingRoute?.feature?.seoName || "",
      ).toLowerCase()} tvs in india, ${String(
        tvListingRoute?.feature?.seoName || "",
      ).toLowerCase()} tv prices, compare tv specs`,
    },
    {
      test: () => Boolean(tvDetailName),
      title: `${tvDetailName} Price in India, Specs & Features (${CURRENT_MONTH_SHORT_YEAR}) | MobilesX`,
      description: `Compare ${tvDetailName} TV price in India, size variants, display specs, smart features, and store offers on MobilesX.`,
      keywords: `${tvDetailName.toLowerCase()}, ${tvDetailName.toLowerCase()} tv price in india, ${tvDetailName.toLowerCase()} specifications, smart tv comparison india, tv prices list ${CURRENT_YEAR}`,
    },
    {
      test: () =>
        Boolean(smartphoneBrandLabel) && Boolean(smartphoneFeatureMeta?.name),
      title: `${getSmartphoneFeatureTitle(smartphoneListingRoute?.featureSlug, smartphoneFeatureMeta?.name || "")} in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`,
      description: `Find ${smartphoneBrandLabel} smartphones with ${String(
        smartphoneFeatureMeta?.name || "",
      ).toLowerCase()} in India. Compare key specifications and prices on MobilesX.`,
      keywords: `${smartphoneBrandLabel.toLowerCase()} ${String(
        smartphoneFeatureMeta?.name || "",
      ).toLowerCase()} smartphones, ${smartphoneBrandLabel.toLowerCase()} phones in india, ${String(
        smartphoneFeatureMeta?.name || "",
      ).toLowerCase()} phones, mobile price comparison india, compare smartphone specs`,
    },
    {
      test: () => Boolean(smartphoneFeatureMeta?.name),
      title:
        smartphoneListingRoute?.featureSlug === "5g"
          ? `5G Mobile Phones in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`
          : smartphoneListingRoute?.featureSlug === "high-camera"
            ? `Best Camera Mobile Phones in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`
            : smartphoneListingRoute?.featureSlug === "long-battery"
              ? `Best Battery Backup Smartphones in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`
              : smartphoneListingRoute?.featureSlug === "amoled"
                ? `Mobile Phones with AMOLED Display in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`
                : smartphoneListingRoute?.featureSlug === "gaming"
                  ? "Gaming Mobile Phones in India | MobilesX"
                  : `${getSmartphoneFeatureTitle(smartphoneListingRoute?.featureSlug, smartphoneFeatureMeta?.name || "")} in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`,
      description: `Find smartphones with ${String(
        smartphoneFeatureMeta?.name || "",
      ).toLowerCase()} in India. Compare key specifications, features and prices on MobilesX.`,
      keywords: `${String(
        smartphoneFeatureMeta?.name || "",
      ).toLowerCase()} smartphones, best ${String(
        smartphoneFeatureMeta?.name || "",
      ).toLowerCase()} phones, mobile price comparison india, compare smartphone specs, ${BUDGET_PHONE_KEYWORDS}`,
    },
    {
      test: () => Boolean(smartphoneBrandLabel),
      title: `${smartphoneBrandLabel} Mobile Phones in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`,
      description: `Explore ${smartphoneBrandLabel} smartphones in India. Compare models by specifications, features, variants and prices on MobilesX.`,
      keywords: `${smartphoneBrandLabel.toLowerCase()} smartphones, ${smartphoneBrandLabel.toLowerCase()} phones in india, ${smartphoneBrandLabel.toLowerCase()} mobile price, compare smartphone specs, mobile price comparison india`,
    },
    {
      test: () => Boolean(smartphoneFilterMeta),
      title:
        smartphoneFilterSlug === "new"
          ? `Latest Smartphones in India ${CURRENT_YEAR} | MobilesX`
          : smartphoneFilterMeta?.label?.startsWith("Under")
            ? `Best Mobile Phones Under ${smartphoneFilterMeta.label.replace(/^Under\s+/, "").replace(/\u20B9\s+/g, "\u20B9")} in India \u2013 ${CURRENT_MONTH_LONG_YEAR} | MobilesX`
            : `Best Phones ${smartphoneFilterMeta?.label || ""} in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`,
      description:
        smartphoneFilterSlug === "new"
          ? "See the latest smartphone launches in India. Compare launch details, specifications, variants and prices on MobilesX."
          : `Compare smartphones ${String(
              smartphoneFilterSeoLabel || "",
            ).toLowerCase()} in India by specifications, features and prices to find the right phone on MobilesX.`,
      keywords:
        smartphoneFilterSlug === "new"
          ? `latest smartphones ${CURRENT_YEAR}, new launch mobiles, smartphone releases`
          : `smartphones ${String(
              smartphoneFilterMeta?.label || "",
            ).toLowerCase()}, best smartphones ${String(
              smartphoneFilterMeta?.label || "",
            ).toLowerCase()}, mobile price comparison india, compare smartphone specs, ${BUDGET_PHONE_KEYWORDS}`,
    },
    {
      test: () => smartphoneFilterSlug === "trending",
      title: `Trending Smartphones in India This Week (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`,
      description:
        "Explore trending smartphones in India. Compare popular models by key specifications, features and prices on MobilesX.",
      keywords: `trending smartphones india, trending phones ${CURRENT_YEAR}, popular mobiles, compare smartphone prices and specifications`,
    },
    {
      test: () => smartphoneFilterSlug === "upcoming",
      title: `Upcoming Mobile Phones in India \u2013 ${CURRENT_MONTH_LONG_YEAR} | MobilesX`,
      description:
        "Track upcoming smartphones in India. Check expected launch dates, preview specifications and reported prices on MobilesX.",
      keywords: `upcoming smartphones ${CURRENT_YEAR}, upcoming mobiles, expected phone prices, smartphone launch dates, mobile price comparison india`,
    },
    {
      test: () => Boolean(smartphoneListingRoute),
      title: `Explore Mobile Phones in India (${CURRENT_YEAR}) | Prices & Specifications | MobilesX`,
      description:
        "Browse smartphones in India by brand, budget and features. Compare specifications, variants and prices to find the right phone on MobilesX.",
      keywords: `smartphones, latest smartphones in india ${CURRENT_YEAR}, best smartphones in ${CURRENT_YEAR}, new launch mobiles, trending phone in india, most popular mobiles, mobile price comparison india, compare smartphone specs, compare smartphone prices, 5g phones in india, ai phone, ai budget phone, ${BUDGET_PHONE_KEYWORDS}`,
    },
    {
      test: () => Boolean(laptopListingRoute),
      title: laptopListingSeo.title,
      description: laptopListingSeo.description,
      keywords: `laptops, latest laptops in india ${CURRENT_YEAR}, laptop prices list ${CURRENT_YEAR}, compare laptops india, laptop comparison site, laptop compare specs, gaming laptops india, student laptops india, productivity laptops, vacuum cooler laptop and phone`,
    },
    {
      test: (p) => p.startsWith("/tvs"),
      title: `Best TVs in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`,
      description:
        "Compare TVs in India by screen size, picture quality and smart features. Review specifications and prices to find the right TV on MobilesX.",
      keywords: `best tvs in india ${CURRENT_YEAR}, smart tv prices list ${CURRENT_YEAR}, smart tv comparison india, compare tv prices india, compare tv specs, 43 inch tv, 55 inch tv, 65 inch tv, 75 inch tv, best 4k tv india, best 8k tv india, oled tv india, android tv price india, led tv under 30000`,
    },
    {
      test: (p) => p.startsWith("/networking"),
      title: `Best Networking Devices in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`,
      description:
        "Compare routers and networking products with speed, band, and connectivity specs to choose the right setup for your needs.",
      keywords:
        "networking devices, routers, wifi routers, dual band router, compare routers, modem router specs",
    },
    {
      test: (p) => p === "/speed-test",
      title: "Internet Speed Test | Download, Upload and Ping | MobilesX",
      description:
        "Measure your internet download and upload speeds, ping, jitter, probe loss, and latency under load with the free MobilesX speed test.",
      keywords:
        "internet speed test, broadband speed test, download speed, upload speed, ping test, jitter test, MobilesX",
    },
    {
      test: (p) => p === "/tech/phonefinder",
      title: "Phone Finder: Find Your Best-Fit Smartphone | MobilesX",
      description:
        "Find the right smartphone for your needs. Choose your budget and must-have features to get personalized phone recommendations from MobilesX.",
      keywords:
        "phone finder, smartphone finder, find a phone, smartphone recommendations, compare phones",
    },
    {
      test: (p) => p === "/popular-comparisons",
      title: "Popular Smartphone Comparisons in India | MobilesX",
      description:
        "Explore popular smartphone comparisons and compare specifications, features, and important differences side by side.",
      keywords:
        "popular smartphone comparisons, compare smartphones india, smartphone specifications comparison, compare phone features",
    },
    {
      test: (p) => p.startsWith("/tech/compare"),
      ...compareSeo,
      keywords:
        compareNames.length >= 2
          ? `${compareNames.map((name) => name.toLowerCase()).join(", ")}, compare ${compareNames.map((name) => name.toLowerCase()).join(" and ")}, compare devices india, smartphone comparison india`
          : "device comparison, compare smartphones laptops tvs, compare smartphone tv laptops, compare spec online, compare prices india, side by side comparison, best gadget comparison site",
    },
    {
      test: (p) => p.startsWith("/trending"),
      title: `Trending ${trendingLabels[trendingCategory] || trendingLabels.smartphones} in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`,
      description: `Track trending ${String(
        trendingLabels[trendingCategory] || trendingLabels.smartphones,
      ).toLowerCase()} based on momentum and user interest to spot what is popular right now.`,
      keywords:
        trendingKeywordSets[trendingCategory] ||
        trendingKeywordSets.smartphones,
    },
    {
      test: (p) => p === "/news",
      title: NEWS_LISTING_SEO.title,
      description: NEWS_LISTING_SEO.description,
      keywords: NEWS_LISTING_SEO.keywords,
    },
    {
      test: (p) => p.startsWith("/careers"),
      title: "Careers at MobilesX | Join Our Team",
      description:
        "Apply for the current MERN Stack Developer role at MobilesX. Review the requirements and share your experience, skills and relevant work links.",
      keywords:
        "careers at MobilesX, MERN Stack Developer jobs, software engineering careers",
    },
    {
      test: (p) => p.startsWith("/about"),
      title: "About MobilesX | Technology Research and Comparisons",
      description:
        "Learn about MobilesX, our mission, and how we help users compare technology products with structured and transparent information.",
      keywords:
        "about MobilesX, product comparison platform, technology discovery, gadget research platform",
    },
    {
      test: (p) => p.startsWith("/contact"),
      title: "Contact MobilesX | Support, Corrections and Partnerships",
      description:
        "Contact MobilesX for product support, partnerships, and press queries. Reach the team through verified contact channels.",
      keywords:
        "contact MobilesX, support MobilesX, partnerships, press inquiries, MobilesX contact details",
    },
    {
      test: (p) => p.startsWith("/privacy-policy"),
      title: "Privacy Policy | MobilesX",
      description:
        "Read the MobilesX Privacy Policy to understand how we collect, use and protect your information and how you can control your privacy.",
      keywords:
        "privacy policy, data privacy, MobilesX policy, personal data rights",
    },
    {
      test: (p) => p.startsWith("/terms"),
      title: "Terms and Conditions | MobilesX",
      description:
        "Read the MobilesX terms of use covering platform usage, content accuracy, and service limitations.",
      keywords: "terms of use, MobilesX terms, website terms, usage policy",
    },
    {
      test: (p) =>
        p.startsWith("/account") ||
        p.startsWith("/wishlist") ||
        p.startsWith("/login") ||
        p.startsWith("/signup"),
      title: "MobilesX Account",
      description:
        "Secure account pages for your MobilesX profile and saved data.",
      keywords: "MobilesX account, user account, login, signup, wishlist",
      robots: "noindex, nofollow",
    },
  ];

  const matched = rules.find((rule) => rule.test(canonicalPath));
  return {
    canonicalPath,
    title:
      matched?.title || "Compare Smartphones, TVs & More in India | MobilesX",
    description:
      matched?.description ||
      "Compare smartphones, laptops, TVs, and networking devices with specs, variants, pricing insights, and trend signals on MobilesX.",
    ogTitle:
      matched?.ogTitle ||
      matched?.title ||
      "Compare Smartphones, TVs & More in India | MobilesX",
    ogDescription:
      matched?.ogDescription ||
      matched?.description ||
      "Compare smartphones, laptops, TVs, and networking devices with specs, variants, pricing insights, and trend signals on MobilesX.",
    keywords: matched?.keywords || DEFAULT_SEO_KEYWORDS,
    robots: matched?.robots || DEFAULT_INDEX_ROBOTS,
  };
};

const stripMarkupForSeo = (value = "") =>
  String(value || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const toAbsoluteAssetUrl = (
  value = "",
  fallbackPath = "/mobilex-favicon.svg",
) => {
  const raw = String(value || "").trim();
  const fallback = `${SITE_ORIGIN}${fallbackPath}`;
  if (!raw) return fallback;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("/")) return `${SITE_ORIGIN}${raw}`;
  return `${SITE_ORIGIN}/${raw}`;
};

const inferImageType = (url = "") => {
  const raw = String(url || "")
    .toLowerCase()
    .split(/[?#]/, 1)[0];
  if (raw.endsWith(".png")) return "image/png";
  if (raw.endsWith(".webp")) return "image/webp";
  if (raw.endsWith(".avif")) return "image/avif";
  if (raw.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
};

const normalizeSourceTimestamp = (value) => {
  if (value == null || value === "" || value === 0 || String(value).trim() === "0") {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.getUTCFullYear() < 2000) return null;
  return date.toISOString();
};

const toSitemapLastmod = (value) => {
  const normalized = normalizeSourceTimestamp(value);
  if (!normalized) return null;
  const date = new Date(normalized);
  return date.toISOString().slice(0, 10);
};

const getRouteSitemapLastmod = (routePath = "/") => {
  const normalizedRoute = normalizePath(routePath);

  if (normalizedRoute.startsWith("/news/")) {
    const meta = publishedNewsRouteMeta.get(normalizedRoute);
    return toSitemapLastmod(meta?.updatedAt || meta?.publishedAt);
  }

  if (normalizedRoute.startsWith("/tech/compare/")) {
    const meta = publishedCompareRouteMeta.get(normalizedRoute);
    return toSitemapLastmod(meta?.updatedAt);
  }

  const productMeta = publishedProductRouteMeta.get(normalizedRoute);
  if (productMeta) return toSitemapLastmod(productMeta.updatedAt);

  if (parseSmartphoneDetailPath(normalizedRoute)) {
    return null;
  }
  const tvTail = getSingleSegmentRouteTail(normalizedRoute, "/tvs");
  if (tvTail && !getTvListingRouteMeta(normalizedRoute)) return null;
  const networkingTail = getSingleSegmentRouteTail(
    normalizedRoute,
    "/networking",
  );
  if (networkingTail) return null;

  if (
    [SMARTPHONE_CANONICAL_LISTING_PATHS.all, "/tvs", "/networking"].includes(
      normalizedRoute,
    )
  ) {
    const categoryPath = normalizedRoute === SMARTPHONE_CANONICAL_LISTING_PATHS.all
      ? "/smartphones"
      : normalizedRoute;
    return toSitemapLastmod(publishedCategoryRouteMeta.get(categoryPath));
  }
  return null;
};

const getComparePageFromPayload = (canonicalPath = "", preloadedApiPayload) => {
  const slug = getSingleSegmentRouteTail(canonicalPath, "/tech/compare");
  if (!slug) return null;

  const page =
    preloadedApiPayload?.byUrl?.[buildCompareResolveEndpoint(slug)]?.page ||
    null;
  const items = Array.isArray(page?.items) ? page.items.filter(Boolean) : [];
  if (!page || items.length < 2 || items.length > 3) return null;

  const resolvedPath = toCanonicalPath(
    normalizePath(page.route_path || `/tech/compare/${slug}`),
  );
  if (resolvedPath !== normalizePath(canonicalPath)) return null;

  return { ...page, items };
};

const getNewsArticleFromPayload = (canonicalPath = "", preloadedApiPayload) => {
  const slug = getNewsSlugFromPath(canonicalPath);
  if (!slug) return null;
  return (
    preloadedApiPayload?.byUrl?.[buildNewsStoryEndpoint(slug)]?.blog || null
  );
};

const getNewsArticleSeo = (canonicalPath = "", preloadedApiPayload) => {
  const blog = getNewsArticleFromPayload(canonicalPath, preloadedApiPayload);
  if (!blog) return null;

  const sharedSeo = buildNewsArticleSeo(blog);
  if (!sharedSeo.headline) return null;

  const tags = Array.isArray(blog.tags)
    ? blog.tags
    : String(blog.tags || "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

  const datePublished = blog.published_at || blog.updated_at || undefined;
  const dateModified = resolveNewsDateModified(
    datePublished,
    blog.updated_at || datePublished,
  );
  const image = toAbsoluteAssetUrl(blog.hero_image || "/mobilex-favicon.svg");
  const imageAlt = stripMarkupForSeo(blog.hero_image_alt || sharedSeo.headline);

  return {
    blog,
    title: sharedSeo.title,
    headline: sharedSeo.headline,
    description: sharedSeo.description,
    canonicalPath: sharedSeo.canonicalPath,
    canonicalUrl: sharedSeo.canonicalUrl,
    image,
    imageAlt,
    imageWidth: 1200,
    imageHeight: 630,
    imageType: inferImageType(image),
    authorName: stripMarkupForSeo(blog.author_name || "MobilesX News"),
    articleSection: stripMarkupForSeo(blog.category || "News"),
    keywords: [
      blog.category,
      blog.product_name,
      blog.brand_name,
      ...(tags || []),
    ].filter(Boolean),
    datePublished,
    dateModified,
  };
};

const getFirstProductValue = (...values) => {
  for (const value of values) {
    if (value == null || value === "") continue;
    if (typeof value === "string" && !value.trim()) continue;
    if (typeof value === "object" && !Array.isArray(value)) continue;
    return value;
  }
  return null;
};

const toProductText = (value) => {
  if (value == null) return "";
  if (Array.isArray(value)) {
    return value.map(toProductText).filter(Boolean).join(", ");
  }
  if (typeof value === "object") {
    return String(value.name || value.value || value.label || "").trim();
  }
  return String(value).replace(/\s+/g, " ").trim();
};

const toProductObject = (value) => {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value;
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};
    } catch {
      return {};
    }
  }
  return {};
};

const getProductObject = (...values) => {
  for (const value of values) {
    const parsed = toProductObject(value);
    if (Object.keys(parsed).length) return parsed;
  }
  return {};
};

const getProductFromResponse = (response) => {
  if (
    response?.product &&
    typeof response.product === "object" &&
    !Array.isArray(response.product)
  ) {
    return response.product;
  }
  if (
    response?.data?.product &&
    typeof response.data.product === "object" &&
    !Array.isArray(response.data.product)
  ) {
    return response.data.product;
  }
  if (response?.name && response?.product_type) return response;
  if (
    response?.data &&
    typeof response.data === "object" &&
    !Array.isArray(response.data)
  ) {
    return response.data;
  }
  if (
    response?.smartphone &&
    typeof response.smartphone === "object" &&
    !Array.isArray(response.smartphone)
  ) {
    return response.smartphone;
  }
  return response && typeof response === "object" ? response : null;
};

const getSmartphoneProductFromPayload = (canonicalPath, payload) => {
  const detailRoute = parseSmartphoneDetailPath(canonicalPath);
  if (!detailRoute) return null;
  const endpoint = `${API_BASE_URL}/public/smartphones/by-brand-and-slug/${encodeURIComponent(
    detailRoute.brandSlug,
  )}/${encodeURIComponent(detailRoute.modelSlug)}`;
  return getProductFromResponse(payload?.byUrl?.[endpoint]);
};

const getTvProductFromPayload = (canonicalPath, payload) => {
  const routeSlug = getSingleSegmentRouteTail(canonicalPath, "/tvs");
  if (!routeSlug || !getTvDetailName(canonicalPath)) return null;
  const endpoint = `${API_BASE_URL}/public/tvs/by-slug/${encodeURIComponent(
    routeSlug,
  )}`;
  const product = getProductFromResponse(payload?.byUrl?.[endpoint]);
  return product?.product_type === "tv" ? product : null;
};

const getPrerenderProductName = (product = {}) => {
  const record = product && typeof product === "object" ? product : {};
  return toProductText(
    getFirstProductValue(
      record.product_name,
      record.name,
      record.model_number,
      record.model,
      record.basic_info?.product_name,
      record.basic_info?.title,
      record.basic_info?.model_number,
      record.basic_info?.model,
    ),
  );
};

const getPrerenderProductBrand = (product = {}) => {
  const brand = getFirstProductValue(
    product.brand_name,
    product.brandName,
    product.brand,
    product.basic_info?.brand_name,
    product.basic_info?.brand,
  );
  return toProductText(brand?.name || brand);
};

const toPositiveRetailPrice = (value) => {
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 ? value : null;
  }
  const parsed = Number(String(value ?? "").replace(/[^\d.]/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const getVariantRetailPrice = (variant = {}) => {
  const directPrice = toPositiveRetailPrice(
    getFirstProductValue(
      variant.base_price,
      variant.basePrice,
      variant.price,
      variant.starting_price,
    ),
  );
  if (directPrice) return directPrice;
  const storePrices = Array.isArray(variant.store_prices)
    ? variant.store_prices
    : [];
  const prices = storePrices
    .map((store) => toPositiveRetailPrice(store?.price ?? store?.base_price))
    .filter(Boolean);
  return prices.length ? Math.min(...prices) : null;
};

const getPrerenderStartingPrice = (product = {}) => {
  const directPrice = toPositiveRetailPrice(
    getFirstProductValue(
      product.starting_price,
      product.startingPrice,
      product.best_price,
      product.bestPrice,
      product.price,
      product.base_price,
      product.basePrice,
    ),
  );
  if (directPrice) return directPrice;
  const prices = (Array.isArray(product.variants) ? product.variants : [])
    .map((variant) => getVariantRetailPrice(variant))
    .filter(Boolean);
  return prices.length ? Math.min(...prices) : null;
};

const formatIndianRetailPrice = (value) => {
  const price = toPositiveRetailPrice(value);
  return price == null
    ? ""
    : `₹${new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: Number.isInteger(price) ? 0 : 2,
      }).format(price)}`;
};

const appendProductUnit = (value, unit, matcher) => {
  const text = toProductText(value);
  if (!text) return "";
  return matcher.test(text) ? text : `${text} ${unit}`;
};

const getSmartphoneSpecificationRows = (product = {}) => {
  const display = getProductObject(product.display, product.display_json);
  const performance = getProductObject(
    product.performance,
    product.performance_json,
  );
  const battery = getProductObject(product.battery, product.battery_json);
  const camera = getProductObject(product.camera, product.camera_json);
  const screenSize = toProductText(
    getFirstProductValue(
      display.size,
      display.screen_size,
      display.display_size,
      product.screen_size,
    ),
  );
  const formattedScreenSize = appendProductUnit(
    screenSize,
    "inch",
    /inch|inches|\"|″/i,
  );
  const panel = toProductText(
    getFirstProductValue(
      display.panel,
      display.type,
      display.panel_type,
      display.technology,
    ),
  );
  const refreshRate = toProductText(
    getFirstProductValue(display.refresh_rate, display.refreshRate),
  );
  const formattedRefreshRate = appendProductUnit(refreshRate, "Hz", /hz/i);
  const displaySummary = [formattedScreenSize, panel, formattedRefreshRate]
    .filter(Boolean)
    .join(", ");

  const processor = toProductText(
    getFirstProductValue(
      performance.processor,
      performance.chipset,
      performance.soc,
      product.processor,
      product.chipset,
    ),
  );
  const rawCapacity = getFirstProductValue(
    battery.capacity_typical,
    battery.capacity_rated,
    battery.battery_capacity_mah,
    battery.battery_capacity,
    battery.capacity_mAh,
    battery.capacity_mah,
    battery.capacity,
    product.battery_capacity_mah,
  );
  const capacity = appendProductUnit(rawCapacity, "mAh", /mah/i);
  const chargingProfile = getProductObject(battery.charging);
  const rawCharging = toProductText(
    getFirstProductValue(
      battery.fast_charging,
      battery.fastCharging,
      battery.fast_charge,
      battery.charging_speed,
      battery.wired_charging,
      chargingProfile.wired,
      chargingProfile.wired_charging,
      chargingProfile.fast_charging,
      chargingProfile.wired_w,
      chargingProfile.wired_wattage,
      chargingProfile.fast_charging_w,
      chargingProfile.max_w,
      chargingProfile.max_wattage,
      chargingProfile.wattage,
    ),
  );
  const charging = appendProductUnit(rawCharging, "W", /w/i);
  const rear = getProductObject(camera.rear, camera.rear_camera, camera.rearCamera);
  const rearMain = getProductObject(rear.main, rear.main_camera);
  const front = getProductObject(
    camera.front,
    camera.front_camera,
    camera.frontCamera,
  );
  const rearCamera = toProductText(
    getFirstProductValue(
      rearMain.megapixels,
      rearMain.resolution,
      rear.megapixels,
      rear.resolution,
      camera.rear_camera?.main?.resolution,
      camera.rear_camera?.main_camera?.resolution,
      camera.rear_camera?.resolution,
      camera.rearCamera?.main?.resolution,
      camera.rearCamera?.resolution,
      camera.main_camera_megapixels,
      camera.mainCameraMegapixels,
    ),
  );
  const frontCamera = toProductText(
    getFirstProductValue(
      front.megapixels,
      front.resolution,
      camera.front_camera?.resolution,
      camera.front_camera?.megapixels,
      camera.frontCamera?.resolution,
      camera.front_camera_megapixels,
      camera.selfie_camera_megapixels,
    ),
  );

  return [
    displaySummary ? { label: "Display", value: displaySummary } : null,
    processor ? { label: "Processor", value: processor } : null,
    capacity ? { label: "Battery", value: capacity } : null,
    charging ? { label: "Charging", value: charging } : null,
    rearCamera
      ? { label: "Rear camera", value: appendProductUnit(rearCamera, "MP", /mp/i) }
      : null,
    frontCamera
      ? { label: "Front camera", value: appendProductUnit(frontCamera, "MP", /mp/i) }
      : null,
  ].filter(Boolean);
};

const getTvSpecificationRows = (product = {}) => {
  const keySpecs = getProductObject(
    product.key_specs_json,
    product.key_specs,
  );
  const basicInfo = getProductObject(
    product.basic_info_json,
    product.basic_info,
  );
  const display = getProductObject(product.display_json, product.display);
  const video = getProductObject(
    product.video_engine_json,
    product.video,
  );
  const smartTv = getProductObject(
    product.smart_tv_json,
    product.smart_tv,
  );
  const audio = getProductObject(product.audio_json, product.audio);
  const fields = [
    {
      label: "Screen size",
      value: getFirstProductValue(
        keySpecs.screen_size,
        display.screen_size,
        display.size,
        basicInfo.screen_size,
      ),
      unit: "inch",
      matcher: /inch|inches|\"|″/i,
    },
    {
      label: "Resolution",
      value: getFirstProductValue(
        keySpecs.resolution,
        display.resolution,
        basicInfo.resolution,
      ),
    },
    {
      label: "Display",
      value: getFirstProductValue(
        keySpecs.panel_type,
        keySpecs.display_type,
        display.panel_type,
        display.panel,
        display.technology,
        video.display_technology,
      ),
    },
    {
      label: "Refresh rate",
      value: getFirstProductValue(
        keySpecs.refresh_rate,
        display.refresh_rate,
      ),
      unit: "Hz",
      matcher: /hz/i,
    },
    {
      label: "Smart platform",
      value: getFirstProductValue(
        keySpecs.operating_system,
        smartTv.operating_system,
        smartTv.os,
        basicInfo.operating_system,
      ),
    },
    {
      label: "Audio output",
      value: getFirstProductValue(
        keySpecs.audio_output,
        audio.output_power,
        audio.audio_output,
        audio.output,
      ),
      unit: "W",
      matcher: /w/i,
    },
  ];
  const seenValues = new Set();
  return fields
    .map(({ label, value, unit, matcher }) => {
      const text = toProductText(value);
      const normalized = text.toLowerCase();
      if (!text || seenValues.has(normalized)) return null;
      seenValues.add(normalized);
      return {
        label,
        value: unit ? appendProductUnit(text, unit, matcher) : text,
      };
    })
    .filter(Boolean);
};

const buildSmartphoneProductDescription = (product = {}, fallback = "") => {
  const name = getPrerenderProductName(product);
  const details = getSmartphoneSpecificationRows(product)
    .slice(0, 3)
    .map((item) => `${item.value} ${item.label.toLowerCase()}`);
  if (!name || !details.length) return fallback;
  return `Explore the ${name} with ${details.join(", ")}.`;
};

const buildTvProductDescription = (product = {}, fallback = "") => {
  const name = getPrerenderProductName(product);
  const details = getTvSpecificationRows(product)
    .slice(0, 3)
    .map((item) => `${item.value} ${item.label.toLowerCase()}`);
  if (!name || !details.length) return fallback;
  return `Explore the ${name} with ${details.join(", ")}.`;
};

const getProductOfferFromProduct = (product = {}) => {
  const offers = (Array.isArray(product.variants) ? product.variants : [])
    .flatMap((variant) =>
      (Array.isArray(variant?.store_prices) ? variant.store_prices : []).map(
        (store) => ({ variant, store }),
      ),
    )
    .map(({ variant, store }) => {
      const price = toPositiveRetailPrice(
        store?.price ?? store?.base_price ?? variant?.base_price,
      );
      const url = toProductText(store?.url || store?.url_link || store?.link);
      if (price == null || !url) return null;
      let parsedUrl;
      try {
        parsedUrl = new URL(url);
      } catch {
        return null;
      }
      if (parsedUrl.protocol !== "https:") return null;
      const status = String(
        store?.availability_status || store?.availabilityStatus || "",
      ).toLowerCase();
      const availability = /out.?of.?stock|unavailable|discontinued/.test(status)
        ? "OutOfStock"
        : /pre.?order|upcoming/.test(status)
          ? "PreOrder"
          : /in.?stock|available|live/.test(status) || store?.is_live === true
            ? "InStock"
            : null;
      return { price, url, availability };
    })
    .filter(Boolean)
    .sort((left, right) => left.price - right.price);
  return offers[0] || null;
};

const getTvStartingPrice = (product = {}) =>
  getProductOfferFromProduct(product)?.price ??
  getPrerenderStartingPrice(product);

const getProductImageUrls = (product = {}) => {
  const record = product && typeof product === "object" ? product : {};
  const images = Array.isArray(record.images)
    ? record.images
    : [record.image_url || record.image];
  return images.map(toProductText).filter(Boolean).slice(0, 4);
};

const buildStructuredDataForRoute = (routePath, preloadedApiPayload) => {
  const seo = resolveSeo(routePath);
  const canonicalPath = seo.canonicalPath;
  const canonicalUrl = toCanonicalPageUrl(canonicalPath, SITE_ORIGIN);

  if (canonicalPath === "/") return [];

  if (canonicalPath === "/news") {
    const rows = getPreloadedRows(
      preloadedApiPayload,
      `${API_BASE_URL}/public/blogs?limit=50`,
      ["blogs"],
    );
    const items = rows
      .map((blog) => {
        const articleSeo = buildNewsArticleSeo(blog);
        if (!articleSeo.slug || !articleSeo.headline) return null;
        return {
          name: articleSeo.headline,
          url: articleSeo.canonicalUrl,
          image: blog.hero_image
            ? toAbsoluteAssetUrl(blog.hero_image)
            : undefined,
        };
      })
      .filter(Boolean);

    return [
      createBreadcrumbSchema([
        { label: "Home", url: toCanonicalPageUrl("/", SITE_ORIGIN) },
        { label: "News", url: canonicalUrl },
      ]),
      createCollectionSchema({
        name: "MobilesX News",
        description: NEWS_LISTING_SEO.description,
        url: canonicalUrl,
        image: `${SITE_ORIGIN}/mobilex-favicon.svg`,
      }),
      createWebPageSchema({
        name: "MobilesX News",
        description: NEWS_LISTING_SEO.description,
        url: canonicalUrl,
      }),
      createItemListSchema({
        name: "Latest News",
        url: canonicalUrl,
        items,
      }),
    ];
  }

  const newsArticleSeo = getNewsArticleSeo(canonicalPath, preloadedApiPayload);
  if (newsArticleSeo) {
    return [
      createBreadcrumbSchema([
        { label: "Home", url: SITE_ORIGIN },
        { label: "News", url: toCanonicalPageUrl("/news", SITE_ORIGIN) },
        { label: newsArticleSeo.headline, url: canonicalUrl },
      ]),
      createNewsArticleSchema({
        headline: newsArticleSeo.headline,
        description: newsArticleSeo.description,
        url: canonicalUrl,
        image: newsArticleSeo.image,
        imageAlt: newsArticleSeo.imageAlt,
        datePublished: newsArticleSeo.datePublished,
        dateModified: newsArticleSeo.dateModified,
        authorName: newsArticleSeo.authorName,
        articleSection: newsArticleSeo.articleSection,
        keywords: newsArticleSeo.keywords,
      }),
    ];
  }

  const smartphoneDetailName = getSmartphoneDetailName(canonicalPath);
  if (smartphoneDetailName) {
    const product = getSmartphoneProductFromPayload(
      canonicalPath,
      preloadedApiPayload,
    );
    if (!product) {
      return [
        createWebPageSchema({
          name: seo.title,
          description: seo.description,
          url: canonicalUrl,
        }),
      ];
    }

    const productName = getPrerenderProductName(product) || smartphoneDetailName;
    const description = buildSmartphoneProductDescription(
      product,
      seo.description,
    );
    const offer = getProductOfferFromProduct(product);
    const brand = getPrerenderProductBrand(product);
    const breadcrumbs = [
      { label: "Home", url: toCanonicalPageUrl("/", SITE_ORIGIN) },
      {
        label: "Smartphones",
        url: toCanonicalPageUrl(
          SMARTPHONE_CANONICAL_LISTING_PATHS.all,
          SITE_ORIGIN,
        ),
      },
      ...(brand
        ? [
            {
              label: brand,
              url: toCanonicalPageUrl(
                buildSmartphoneBrandPath(brand),
                SITE_ORIGIN,
              ),
            },
          ]
        : []),
      { label: productName, url: canonicalUrl },
    ];

    return [
      createWebPageSchema({
        name: seo.title,
        description,
        url: canonicalUrl,
      }),
      createProductSchema({
        name: productName,
        description,
        image: getProductImageUrls(product),
        imageAlt: productName,
        price: offer?.price ?? getPrerenderStartingPrice(product),
        priceCurrency: "INR",
        offerUrl: offer?.url || null,
        availability: offer?.availability || null,
        url: canonicalUrl,
        brand: brand || null,
        sku: product.sku || null,
        mpn: product.model_number || product.model || null,
      }),
      createBreadcrumbSchema(breadcrumbs),
    ];
  }

  const laptopListingRoute = parseLaptopListingPath(canonicalPath);
  const laptopDetailName = laptopListingRoute
    ? ""
    : extractDetailSlugName(canonicalPath, "/laptops/");
  if (laptopDetailName) {
    return [
      createWebPageSchema({
        name: seo.title,
        description: seo.description,
        url: canonicalUrl,
      }),
      createProductSchema({
        name: laptopDetailName,
        description: seo.description,
        url: canonicalUrl,
      }),
    ];
  }

  const tvDetailName = getTvDetailName(canonicalPath);
  if (tvDetailName) {
    const product = getTvProductFromPayload(
      canonicalPath,
      preloadedApiPayload,
    );
    if (!product) {
      return [
        createWebPageSchema({
          name: seo.title,
          description: seo.description,
          url: canonicalUrl,
        }),
      ];
    }

    const productName = getPrerenderProductName(product);
    if (!productName) {
      return [
        createWebPageSchema({
          name: seo.title,
          description: seo.description,
          url: canonicalUrl,
        }),
      ];
    }
    const description = buildTvProductDescription(product, seo.description);
    const offer = getProductOfferFromProduct(product);
    const brand = getPrerenderProductBrand(product);
    return [
      createWebPageSchema({
        name: seo.title,
        description,
        url: canonicalUrl,
      }),
      createProductSchema({
        name: productName,
        description,
        image: getProductImageUrls(product),
        imageAlt: productName,
        price: getTvStartingPrice(product),
        priceCurrency: "INR",
        offerUrl: offer?.url || null,
        availability: offer?.availability || null,
        url: canonicalUrl,
        brand: brand || null,
        sku: product.sku || null,
        mpn:
          product.manufacturer_model ||
          product.model_number ||
          product.model ||
          null,
      }),
      createBreadcrumbSchema([
        { label: "Home", url: toCanonicalPageUrl("/", SITE_ORIGIN) },
        { label: "TVs", url: toCanonicalPageUrl("/tvs", SITE_ORIGIN) },
        { label: productName, url: canonicalUrl },
      ]),
    ];
  }

  const networkingDetailName = extractDetailSlugName(
    canonicalPath,
    "/networking/",
  );
  if (networkingDetailName) {
    return [
      createWebPageSchema({
        name: seo.title,
        description: seo.description,
        url: canonicalUrl,
      }),
      createProductSchema({
        name: networkingDetailName,
        description: seo.description,
        url: canonicalUrl,
      }),
    ];
  }

  if (canonicalPath.startsWith("/tech/compare")) {
    const comparePage = getComparePageFromPayload(
      canonicalPath,
      preloadedApiPayload,
    );
    const compareSeo = buildCompareSeoMetadata(
      comparePage?.items?.map(
        (item) => item.product_name || item.name || "Compared product",
      ) || extractCompareRouteNames(canonicalPath),
    );
    const compareLabel =
      compareSeo.heading || "Compare Devices";
    const schemas = [
      createBreadcrumbSchema([
        { label: "Home", url: toCanonicalPageUrl("/", SITE_ORIGIN) },
        { label: "Compare", url: toCanonicalPageUrl("/tech/compare", SITE_ORIGIN) },
        ...(canonicalPath === "/tech/compare"
          ? []
          : [{ label: compareLabel, url: canonicalUrl }]),
      ]),
      createWebApplicationSchema({
        name: compareSeo.title,
        description: compareSeo.description,
        url: canonicalUrl,
        applicationCategory: "UtilityApplication",
      }),
    ];

    const compareItemsForSchema = comparePage?.items?.length
      ? comparePage.items.map((item) => ({
          name: item.product_name || item.name || "Compared product",
          url: item.detail_path
            ? toCanonicalPageUrl(item.detail_path, SITE_ORIGIN)
            : undefined,
          image: item.image_url || undefined,
        }))
      : extractCompareRouteNames(canonicalPath).map((name) => ({ name }));
    if (compareItemsForSchema.length >= 2) {
      schemas.push(
        createItemListSchema({
          name: compareSeo.title,
          url: canonicalUrl,
          description: compareSeo.description,
          items: compareItemsForSchema,
        }),
      );
    }

    return schemas;
  }

  if (canonicalPath.startsWith("/about")) {
    return [
      createAboutPageSchema({
        name: seo.title,
        description: seo.description,
        url: canonicalUrl,
      }),
    ];
  }

  if (canonicalPath.startsWith("/contact")) {
    return [
      createContactPageSchema({
        name: seo.title,
        description: seo.description,
        url: canonicalUrl,
        contactEmail: "gospherecompare@gmail.com",
      }),
    ];
  }

  if (
    canonicalPath.startsWith("/privacy-policy") ||
    canonicalPath.startsWith("/terms") ||
    canonicalPath.startsWith("/careers")
  ) {
    return [
      createWebPageSchema({
        name: seo.title,
        description: seo.description,
        url: canonicalUrl,
      }),
    ];
  }

  if (parseSmartphoneListingPath(canonicalPath)) {
    const rows = getListingPrerenderRows(canonicalPath, preloadedApiPayload);
    const items = buildItemListFromRows(rows, {
      basePath: SMARTPHONE_CANONICAL_LISTING_PATHS.all,
      toDetailSlug: (slug, row) => buildSmartphoneDetailPath(
        getPrerenderProductName(row) || slug,
        getPrerenderProductBrand(row),
      ),
    });
    return [
      createCollectionSchema({
        name: seo.title,
        description: seo.description,
        url: canonicalUrl,
      }),
      createItemListSchema({
        name: seo.title,
        url: canonicalUrl,
        items,
      }),
    ];
  }

  if (canonicalPath.startsWith("/laptops")) {
    const laptopEndpoint = laptopListingRoute?.latest
      ? `${API_BASE_URL}/public/new/laptops`
      : `${API_BASE_URL}/laptops`;
    const rows = getPreloadedRows(preloadedApiPayload, laptopEndpoint, [
      "laptops",
      "results",
    ]);
    const filteredRows = laptopListingRoute
      ? rows.filter((row) => matchesLaptopListingRoute(row, laptopListingRoute))
      : rows;
    const items = buildItemListFromRows(filteredRows, {
      basePath: "/laptops",
    });
    return [
      createCollectionSchema({
        name: seo.title,
        description: seo.description,
        url: canonicalUrl,
      }),
      createItemListSchema({
        name: seo.title,
        url: canonicalUrl,
        items,
      }),
    ];
  }

  if (canonicalPath.startsWith("/tvs")) {
    const tvListingRoute = getTvListingRouteMeta(canonicalPath);
    const tvEndpoint =
      tvListingRoute?.type === "latest"
        ? `${API_BASE_URL}/public/new/tvs`
        : `${API_BASE_URL}/tvs`;
    const rows = getPreloadedRows(preloadedApiPayload, tvEndpoint, [
      "tvs",
      "results",
    ]);
    const filteredRows =
      tvListingRoute?.type === "feature"
        ? rows.filter((row) =>
            matchesTvFeatureRoute(
              row,
              canonicalPath.slice("/tvs/features/".length),
            ),
          )
        : rows;
    const items = buildItemListFromRows(filteredRows, {
      basePath: "/tvs",
    });
    return [
      createCollectionSchema({
        name: seo.title,
        description: seo.description,
        url: canonicalUrl,
      }),
      items.length
        ? createItemListSchema({
            name: seo.title,
            url: canonicalUrl,
            items,
          })
        : null,
    ].filter(Boolean);
  }

  if (canonicalPath.startsWith("/networking")) {
    const rows = getPreloadedRows(
      preloadedApiPayload,
      `${API_BASE_URL}/networking`,
      ["networking"],
    );
    const items = buildItemListFromRows(rows, {
      basePath: "/networking",
    });
    return [
      createCollectionSchema({
        name: seo.title,
        description: seo.description,
        url: canonicalUrl,
      }),
      createItemListSchema({
        name: seo.title,
        url: canonicalUrl,
        items,
      }),
    ];
  }

  if (canonicalPath.startsWith("/trending")) {
    const category = canonicalPath.split("/")[2] || "smartphones";
    const endpointByCategory = {
      smartphones: `${API_BASE_URL}/public/trending/smartphones?limit=120`,
      tvs: `${API_BASE_URL}/public/trending/tvs?limit=120`,
      networking: `${API_BASE_URL}/public/trending/networking?limit=120`,
    };
    const endpoint =
      endpointByCategory[category] || endpointByCategory.smartphones;
    const rows = getPreloadedRows(preloadedApiPayload, endpoint, ["results"]);
    const basePath =
      category === "laptops"
        ? "/laptops"
        : category === "tvs"
          ? "/tvs"
          : category === "networking"
            ? "/networking"
            : SMARTPHONE_CANONICAL_LISTING_PATHS.all;
    const items = buildItemListFromRows(rows, {
      basePath,
      toDetailSlug:
        category === "smartphones"
          ? (slug, item) =>
              buildSmartphoneDetailPath(
                getPrerenderProductName(item) || slug,
                getPrerenderProductBrand(item),
              )
          : (slug) => slug,
      getName: (item) =>
        item?.product_name || item?.name || item?.model || item?.title || "",
      getImage: (item) =>
        item?.image ||
        (Array.isArray(item?.images) ? item.images.find(Boolean) : null) ||
        null,
    });
    return [
      createCollectionSchema({
        name: seo.title,
        description: seo.description,
        url: canonicalUrl,
      }),
      createItemListSchema({
        name: seo.title,
        url: canonicalUrl,
        items,
      }),
    ];
  }

  return [];
};

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const replaceMetaTag = (html, regex, tag) => {
  const helmetManagedTag = tag.replace(/>$/, ' data-rh="true">');
  return regex.test(html)
    ? html.replace(regex, helmetManagedTag)
    : html.replace("</head>", `${helmetManagedTag}\n</head>`);
};

const escapeInlineJson = (value) =>
  JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");

const injectPreloadedPayload = (html, payload) => {
  if (!payload) return html;
  if (html.includes('id="MobilesX-prerender-data"')) return html;
  const scriptTag = `<script id="hook-prerender-data">window.__HOOKS_PRERENDER_DATA__=${escapeInlineJson(payload)};</script>`;
  return html.replace("</head>", `${scriptTag}\n</head>`);
};

const isPreloadProductRow = (value) =>
  Boolean(
    value &&
      typeof value === "object" &&
      (value.product_id != null ||
        value.productId != null ||
        value.product_name ||
        value.model_number ||
        value.basic_info?.product_name),
  );

const limitPreloadedCollections = (value) => {
  if (Array.isArray(value)) {
    const rows = value.some(isPreloadProductRow) ? value.slice(0, 20) : value;
    return rows.map((item) => limitPreloadedCollections(item));
  }
  if (!value || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [
      key,
      limitPreloadedCollections(child),
    ]),
  );
};

const buildClientPreloadedPayload = (routePath, payload) => {
  if (!payload?.byUrl || typeof payload.byUrl !== "object") return null;

  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  let endpoints = [];
  const smartphoneListingEndpoint = getSmartphoneListingApiEndpoint(
    canonicalPath,
  );

  if (smartphoneListingEndpoint) {
    endpoints = [smartphoneListingEndpoint];
  } else if (canonicalPath.startsWith("/trending/")) {
    const category = canonicalPath.split("/")[2] || "smartphones";
    endpoints = [
      category === "smartphones"
        ? `${API_BASE_URL}/public/trending/smartphones`
        : `${API_BASE_URL}/public/trending/${category}?limit=120`,
    ];
  } else if (
    canonicalPath === "/tvs" ||
    canonicalPath === "/tvs/latest" ||
    getTvListingRouteMeta(canonicalPath)?.type === "feature"
  ) {
    endpoints = [
      canonicalPath === "/tvs/latest"
        ? `${API_BASE_URL}/public/new/tvs`
        : `${API_BASE_URL}/tvs`,
    ];
  } else if (canonicalPath === "/networking") {
    endpoints = [`${API_BASE_URL}/networking`];
  } else if (canonicalPath.startsWith("/tech/compare/")) {
    const compareSlug = getSingleSegmentRouteTail(canonicalPath, "/tech/compare");
    if (compareSlug) endpoints = [buildCompareResolveEndpoint(compareSlug)];
  } else if (parseSmartphoneDetailPath(canonicalPath)) {
    const detailRoute = parseSmartphoneDetailPath(canonicalPath);
    endpoints = [
      `${API_BASE_URL}/public/smartphones/by-brand-and-slug/${encodeURIComponent(detailRoute.brandSlug)}/${encodeURIComponent(detailRoute.modelSlug)}`,
    ];
  } else if (
    canonicalPath.startsWith("/tvs/") &&
    getTvDetailName(canonicalPath)
  ) {
    const routeSlug = getSingleSegmentRouteTail(canonicalPath, "/tvs");
    if (routeSlug) {
      endpoints = [
        `${API_BASE_URL}/public/tvs/by-slug/${encodeURIComponent(routeSlug)}`,
      ];
    }
  }

  const byUrl = {};
  for (const endpoint of endpoints) {
    if (!Object.prototype.hasOwnProperty.call(payload.byUrl, endpoint)) {
      continue;
    }
    byUrl[endpoint] = limitPreloadedCollections(payload.byUrl[endpoint]);
  }

  if (
    smartphoneListingEndpoint &&
    parseSmartphoneListingPath(canonicalPath) &&
    Object.prototype.hasOwnProperty.call(byUrl, smartphoneListingEndpoint)
  ) {
    const routeBody = byUrl[smartphoneListingEndpoint];
    delete byUrl[smartphoneListingEndpoint];
    byUrl[`${API_BASE_URL}/smartphones?page=1&limit=20`] =
      routeBody;
  }

  if (!Object.keys(byUrl).length) return null;
  const clientPayload = {
    version: payload.version || 1,
    generatedAt: payload.generatedAt || new Date().toISOString(),
    apiOrigin: payload.apiOrigin || API_ORIGIN,
    byUrl,
  };
  const inlineJson = escapeInlineJson(clientPayload);
  if (Buffer.byteLength(inlineJson, "utf8") > MAX_CLIENT_PRELOAD_BYTES) {
    console.warn(
      `[prerender] Omitting oversized route preload for ${canonicalPath}.`,
    );
    return null;
  }
  return clientPayload;
};

const injectStructuredData = (html, routePath, preloadedApiPayload) => {
  const existing = [
    ...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>/gi),
  ];
  if (existing.length > 2) return html;

  const schemas = buildStructuredDataForRoute(routePath, preloadedApiPayload);
  if (!schemas || schemas.length === 0) return html;

  const canonicalUrl = toCanonicalPageUrl(
    toCanonicalPath(normalizePath(routePath || "/")),
    SITE_ORIGIN,
  );
  const entries = (Array.isArray(schemas) ? schemas : [schemas]).filter(
    Boolean,
  );
  const scripts = entries
    .map(
      (schema) =>
        `<script type="application/ld+json" data-hooks-prerender-schema="true" data-hooks-prerender-canonical="${escapeHtml(canonicalUrl)}">${escapeInlineJson(schema)}</script>`,
    )
    .join("\n");
  return html.replace("</head>", `${scripts}\n</head>`);
};

const comparePriceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const formatComparePrerenderPrice = (value) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0
    ? comparePriceFormatter.format(numeric)
    : "Price unavailable";
};

const buildCompareDetailPrerenderMarkup = (
  canonicalPath,
  preloadedApiPayload,
) => {
  const page = getComparePageFromPayload(canonicalPath, preloadedApiPayload);
  if (!page) {
    throw new Error(
      `[compare-prerender] Missing a valid 2-3 product payload for ${canonicalPath}.`,
    );
  }

  const names = page.items.map(
    (item) => item.product_name || item.name || "Compared product",
  );
  const compareSeo = buildCompareSeoMetadata(names);
  const heading = stripMarkupForSeo(compareSeo.heading);
  const description = stripMarkupForSeo(compareSeo.description);
  const productCards = page.items
    .map((item, index) => {
      const name = stripMarkupForSeo(
        item.product_name || item.name || `Product ${index + 1}`,
      );
      const brand = stripMarkupForSeo(item.brand_name || "");
      const productType = stripMarkupForSeo(item.product_type || "device");
      const detailUrl = item.detail_path
        ? toCanonicalPageUrl(item.detail_path, SITE_ORIGIN)
        : toCanonicalPageUrl(
            SMARTPHONE_CANONICAL_LISTING_PATHS.all,
            SITE_ORIGIN,
          );
      const image = item.image_url
        ? `<img src="${escapeHtml(toAbsoluteAssetUrl(item.image_url))}" alt="${escapeHtml(name)}" loading="${index === 0 ? "eager" : "lazy"}" class="mx-auto h-44 w-full object-contain" />`
        : "";

      return `<article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
  <a href="${escapeHtml(detailUrl)}" class="block text-slate-950 hover:text-blue-700">
    ${image}
    <h2 class="mt-4 text-xl font-bold">${escapeHtml(name)}</h2>
    <p class="mt-2 text-sm text-slate-600">${escapeHtml(
      [brand, productType].filter(Boolean).join(" · "),
    )}</p>
    <p class="mt-3 font-semibold text-slate-900">${escapeHtml(
      formatComparePrerenderPrice(item.best_price),
    )}</p>
  </a>
</article>`;
    })
    .join("\n");

  return `<main data-compare-prerendered="detail" class="min-h-screen bg-slate-50 text-slate-950">
  <section class="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="text-sm text-slate-500">
      <a href="/" class="hover:text-blue-700">Home</a>
      <span aria-hidden="true"> / </span>
      <a href="/tech/compare/" class="hover:text-blue-700">Compare</a>
      <span aria-hidden="true"> / </span>
      <span aria-current="page">${escapeHtml(names.join(" vs "))}</span>
    </nav>
    <header class="mt-6 max-w-5xl">
      <p class="text-xs font-bold uppercase tracking-wider text-blue-700">Device comparison</p>
      <h1 class="mt-3 text-4xl font-black leading-tight tracking-tight">${escapeHtml(heading)}</h1>
      <p class="mt-4 text-lg leading-8 text-slate-600">${escapeHtml(description)}</p>
    </header>
    <section aria-label="Products in this comparison" class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      ${productCards}
    </section>
    <section class="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 class="text-2xl font-bold">${escapeHtml(names.join(" vs "))}</h2>
      <p class="mt-3 leading-7 text-slate-700">Compare current prices and product details for ${escapeHtml(
        names.join(", "),
      )}. The interactive comparison below adds the complete side-by-side specifications, differences, and available buying information.</p>
    </section>
  </section>
</main>`;
};

const injectCompareRouteContent = (html, routePath, preloadedApiPayload) => {
  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  if (!canonicalPath.startsWith("/tech/compare/")) return html;

  const emptyRootPattern = /<div\s+id=["']root["'][^>]*>\s*<\/div>/i;
  if (!emptyRootPattern.test(html)) return html;

  const markup = buildCompareDetailPrerenderMarkup(
    canonicalPath,
    preloadedApiPayload,
  );
  return html.replace(emptyRootPattern, `<div id="root">${markup}</div>`);
};

const formatNewsPrerenderDate = (value = "") => {
  const date = parseNewsDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

const buildNewsListingPrerenderMarkup = (preloadedApiPayload) => {
  const blogs = getPreloadedRows(
    preloadedApiPayload,
    `${API_BASE_URL}/public/blogs?limit=50`,
    ["blogs"],
  ).filter((blog) => {
    const slug = String(blog?.slug || "")
      .trim()
      .toLowerCase();
    return slug && publishedNewsRouteMeta.has(normalizePath(`/news/${slug}`));
  });

  if (!blogs.length) {
    throw new Error(
      "[news-prerender] Missing published stories for the /news listing.",
    );
  }

  const cards = blogs
    .map((blog) => {
      const articleSeo = buildNewsArticleSeo(blog);
      if (!articleSeo.slug || !articleSeo.headline) return "";
      const image = blog.hero_image
        ? `<img src="${escapeNewsHtml(toAbsoluteAssetUrl(blog.hero_image))}" alt="${escapeNewsHtml(blog.hero_image_alt || articleSeo.headline)}" loading="lazy" class="aspect-[16/9] w-full rounded-xl object-cover" />`
        : "";
      const dateValue = blog.published_at || blog.updated_at || "";
      const dateLabel = formatNewsPrerenderDate(dateValue);

      return `<article class="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
  <a href="${escapeNewsHtml(articleSeo.canonicalPath)}" class="group block">
    ${image}
    <p class="mt-4 text-xs font-bold uppercase tracking-wider text-blue-700">${escapeNewsHtml(blog.category || "News")}</p>
    <h2 class="mt-2 text-xl font-bold leading-tight text-slate-950 group-hover:text-blue-700">${escapeNewsHtml(articleSeo.headline)}</h2>
    <p class="mt-3 text-sm leading-6 text-slate-600">${escapeNewsHtml(articleSeo.description)}</p>
    ${dateLabel ? `<time datetime="${escapeNewsHtml(dateValue)}" class="mt-3 block text-xs text-slate-500">${escapeNewsHtml(dateLabel)}</time>` : ""}
  </a>
</article>`;
    })
    .filter(Boolean)
    .join("\n");

  if (!cards) {
    throw new Error(
      "[news-prerender] Published stories did not produce crawlable listing links.",
    );
  }

  return `<main data-news-prerendered="listing" class="min-h-screen bg-white text-slate-950">
  <section class="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-5 text-sm text-slate-500">
      <a href="/" class="hover:text-blue-700">Home</a>
      <span aria-hidden="true"> / </span>
      <span aria-current="page">News</span>
    </nav>
    <header class="max-w-4xl">
      <h1 class="text-4xl font-black tracking-tight text-slate-950">News &amp; Articles</h1>
      <p class="mt-4 text-lg leading-8 text-slate-600">${escapeNewsHtml(NEWS_LISTING_SEO.description)}</p>
    </header>
    <section aria-label="Latest news articles" class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      ${cards}
    </section>
  </section>
</main>`;
};

const buildNewsArticlePrerenderMarkup = (
  canonicalPath,
  preloadedApiPayload,
) => {
  const articleSeo = getNewsArticleSeo(canonicalPath, preloadedApiPayload);
  if (!articleSeo?.blog || !articleSeo.headline) {
    throw new Error(
      `[news-prerender] Missing article payload for ${canonicalPath}.`,
    );
  }

  const { blog } = articleSeo;
  const articleHtml = sanitizeNewsArticleHtml(blog.content_rendered || "");
  if (!stripNewsMarkup(articleHtml)) {
    throw new Error(
      `[news-prerender] Article ${canonicalPath} does not contain indexable body content.`,
    );
  }

  const relatedBlogs = getPreloadedRows(
    preloadedApiPayload,
    `${API_BASE_URL}/public/blogs?limit=18`,
    ["blogs"],
  )
    .filter((item) => {
      const slug = String(item?.slug || "")
        .trim()
        .toLowerCase();
      return (
        slug &&
        slug !== blog.slug &&
        publishedNewsRouteMeta.has(normalizePath(`/news/${slug}`))
      );
    })
    .slice(0, 6);
  const relatedLinks = relatedBlogs
    .map((item) => {
      const relatedSeo = buildNewsArticleSeo(item);
      return relatedSeo.slug && relatedSeo.headline
        ? `<li><a href="${escapeNewsHtml(relatedSeo.canonicalPath)}" class="font-semibold text-slate-800 hover:text-blue-700">${escapeNewsHtml(relatedSeo.headline)}</a></li>`
        : "";
    })
    .filter(Boolean)
    .join("\n");
  const image = blog.hero_image
    ? `<figure class="mt-8">
        <img src="${escapeNewsHtml(toAbsoluteAssetUrl(blog.hero_image))}" alt="${escapeNewsHtml(blog.hero_image_alt || articleSeo.headline)}" class="aspect-[16/9] w-full rounded-xl object-cover" />
        ${blog.hero_image_caption ? `<figcaption class="mt-2 text-xs text-slate-500">${escapeNewsHtml(blog.hero_image_caption)}</figcaption>` : ""}
      </figure>`
    : "";
  const publishedValue = blog.published_at || blog.updated_at || "";
  const publishedLabel = formatNewsPrerenderDate(publishedValue);
  const author = stripMarkupForSeo(blog.author_name || "MobilesX News");

  return `<main data-news-prerendered="article" class="min-h-screen bg-white text-slate-950">
  <section class="mx-auto max-w-[1120px] px-4 py-8 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="text-sm text-slate-500">
      <a href="/" class="hover:text-blue-700">Home</a>
      <span aria-hidden="true"> / </span>
      <a href="/news/" class="hover:text-blue-700">News</a>
      <span aria-hidden="true"> / </span>
      <span aria-current="page">${escapeNewsHtml(articleSeo.headline)}</span>
    </nav>
    <header class="mt-6 max-w-5xl">
      <p class="text-xs font-bold uppercase tracking-wider text-blue-700">${escapeNewsHtml(blog.category || "News")}</p>
      <h1 class="mt-3 text-4xl font-black leading-tight tracking-tight text-slate-950">${escapeNewsHtml(articleSeo.headline)}</h1>
      <p class="mt-4 text-lg leading-8 text-slate-600">${escapeNewsHtml(articleSeo.description)}</p>
      <p class="mt-4 text-sm text-slate-500">By ${escapeNewsHtml(author)}${publishedLabel ? ` · <time datetime="${escapeNewsHtml(publishedValue)}">${escapeNewsHtml(publishedLabel)}</time>` : ""}</p>
    </header>
    ${image}
    <article class="news-article-prose mt-8 space-y-6 text-lg leading-8 text-slate-800">
      ${articleHtml}
    </article>
    ${
      relatedLinks
        ? `<aside aria-label="Related news" class="mt-10 border-t border-slate-200 pt-6">
      <h2 class="text-2xl font-bold text-slate-950">Related News</h2>
      <ul class="mt-4 space-y-3">${relatedLinks}</ul>
    </aside>`
        : ""
    }
  </section>
</main>`;
};

const injectNewsRouteContent = (html, routePath, preloadedApiPayload) => {
  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  if (canonicalPath !== "/news" && !canonicalPath.startsWith("/news/")) {
    return html;
  }

  const emptyRootPattern = /<div\s+id=["']root["'][^>]*>\s*<\/div>/i;
  if (!emptyRootPattern.test(html)) {
    return html;
  }

  const markup =
    canonicalPath === "/news"
      ? buildNewsListingPrerenderMarkup(preloadedApiPayload)
      : buildNewsArticlePrerenderMarkup(canonicalPath, preloadedApiPayload);

  return html.replace(emptyRootPattern, `<div id="root">${markup}</div>`);
};

const SMARTPHONE_PRICE_FILTER_RANGES = {
  "under-10000": { min: 0, max: 10000 },
  "under-15000": { min: 0, max: 15000 },
  "under-20000": { min: 0, max: 20000 },
  "under-25000": { min: 0, max: 25000 },
  "under-30000": { min: 0, max: 30000 },
  "under-40000": { min: 0, max: 40000 },
  "under-50000": { min: 0, max: 50000 },
  "above-50000": { min: 50000, max: 300000 },
};

const getSmartphoneListingApiEndpoint = (canonicalPath) => {
  const listingRoute = parseSmartphoneListingPath(canonicalPath);
  if (!listingRoute) return null;
  if (listingRoute.filterSlug === "new") {
    return `${API_BASE_URL}/public/new/smartphones`;
  }
  if (listingRoute.filterSlug === "trending") {
    return `${API_BASE_URL}/public/trending/smartphones?limit=120`;
  }
  if (listingRoute.filterSlug === "upcoming") {
    return `${API_BASE_URL}/public/upcoming/smartphones`;
  }

  const priceRange = SMARTPHONE_PRICE_FILTER_RANGES[listingRoute.filterSlug];
  if (priceRange) {
    return `${API_BASE_URL}/smartphones?page=1&limit=20&filters=${encodeURIComponent(
      JSON.stringify({ priceRange }),
    )}`;
  }

  if (!listingRoute.brandSlug && !listingRoute.featureSlug) {
    return `${API_BASE_URL}/smartphones?page=1&limit=20`;
  }

  const filters = {};
  if (listingRoute.brandSlug) {
    filters.brand = [toReadableListingLabel(listingRoute.brandSlug)];
  }
  if (listingRoute.featureSlug) {
    filters.additionalFeatures = [listingRoute.featureSlug];
  }

  return `${API_BASE_URL}/smartphones?page=1&limit=20&filters=${encodeURIComponent(
    JSON.stringify(filters),
  )}`;
};

const getSmartphoneListingCatalogFallbackRows = (canonicalPath) => {
  const listingRoute = parseSmartphoneListingPath(canonicalPath);
  if (!listingRoute || !publishedSmartphoneCatalogRows.length) return [];

  let rows = publishedSmartphoneCatalogRows.filter(
    (row) => row && row.publish !== false,
  );
  if (listingRoute.brandSlug) {
    const requestedBrand = toSlug(
      toReadableListingLabel(listingRoute.brandSlug),
    );
    rows = rows.filter(
      (row) => toSlug(getPrerenderProductBrand(row)) === requestedBrand,
    );
  }

  const priceRange = SMARTPHONE_PRICE_FILTER_RANGES[listingRoute.filterSlug];
  if (priceRange) {
    rows = rows.filter((row) => {
      const price = getPrerenderStartingPrice(row);
      return price != null && price >= priceRange.min && price <= priceRange.max;
    });
    rows.sort(
      (left, right) =>
        getPrerenderStartingPrice(left) - getPrerenderStartingPrice(right),
    );
  }

  return rows.slice(0, 20);
};

const getListingPrerenderRows = (canonicalPath, payload) => {
  const candidates = [];
  if (canonicalPath.startsWith("/trending/")) {
    const category = canonicalPath.split("/")[2] || "smartphones";
    candidates.push(`${API_BASE_URL}/public/trending/${category}?limit=120`);
  } else if (parseSmartphoneListingPath(canonicalPath)) {
    const listingRoute = parseSmartphoneListingPath(canonicalPath);
    if (listingRoute?.filterSlug === "upcoming") {
      candidates.push(`${API_BASE_URL}/public/upcoming/smartphones`);
    } else if (
      listingRoute?.filterSlug === "new"
    ) {
      candidates.push(`${API_BASE_URL}/public/new/smartphones`);
    } else if (listingRoute?.filterSlug === "trending") {
      candidates.push(`${API_BASE_URL}/public/trending/smartphones?limit=120`);
    } else {
      const routeEndpoint = getSmartphoneListingApiEndpoint(canonicalPath);
      if (routeEndpoint) candidates.push(routeEndpoint);
      if (canonicalPath === SMARTPHONE_CANONICAL_LISTING_PATHS.all) {
        candidates.push(`${API_BASE_URL}/smartphones?page=1&limit=20`);
      }
    }
  } else if (canonicalPath.startsWith("/tvs")) {
    const tvListingRoute = getTvListingRouteMeta(canonicalPath);
    candidates.push(
      tvListingRoute?.type === "latest"
        ? `${API_BASE_URL}/public/new/tvs`
        : `${API_BASE_URL}/tvs`,
    );
    candidates.push(`${API_BASE_URL}/tvs`);
  } else if (canonicalPath === "/networking") {
    candidates.push(`${API_BASE_URL}/networking`);
  }

  for (const endpoint of [...new Set(candidates)]) {
    const rows = getPreloadedRows(
      payload,
      endpoint,
      endpoint.includes("smartphones") ? ["smartphones"] : ["tvs", "results"],
    );
    if (rows.length) return rows;
  }
  return [];
};

const buildListingPrerenderMarkup = (canonicalPath, payload) => {
  const seo = resolveSeo(canonicalPath);
  const rows = getListingPrerenderRows(canonicalPath, payload);
  const parsedSmartphoneListing = parseSmartphoneListingPath(canonicalPath);
  const isSmartphoneRoute = Boolean(parsedSmartphoneListing);
  const isNetworkingRoute = canonicalPath === "/trending/networking";
  const basePath = isSmartphoneRoute
    ? SMARTPHONE_CANONICAL_LISTING_PATHS.all
    : isNetworkingRoute
      ? "/networking"
      : canonicalPath === "/networking" || isNetworkingRoute
        ? "/networking"
        : "/tvs";
  const links = buildItemListFromRows(rows, {
    basePath,
    toDetailSlug: isSmartphoneRoute
      ? (slug, item) => buildSmartphoneDetailPath(
          getPrerenderProductName(item) || slug,
          getPrerenderProductBrand(item),
        )
      : (slug) => slug,
    getName: (item) =>
      item?.product_name ||
      item?.name ||
      item?.model_number ||
      item?.model ||
      item?.basic_info?.product_name ||
      item?.basic_info?.title ||
      item?.basic_info?.model_number ||
      item?.basic_info?.model,
  });
  const getListingName = (item) =>
    item?.product_name ||
    item?.name ||
    item?.model_number ||
    item?.model ||
    item?.basic_info?.product_name ||
    item?.basic_info?.title ||
    item?.basic_info?.model_number ||
    item?.basic_info?.model ||
    "";
  const normalizeProductLabel = (value) =>
    String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
  const rowByName = new Map(
    rows.map((row) => [
      normalizeProductLabel(getListingName(row)),
      row,
    ]),
  );
  const productLinks = links
    .map((item) => {
      const row = rowByName.get(normalizeProductLabel(item.name));
      const price = isSmartphoneRoute ? getPrerenderStartingPrice(row) : null;
      const availableSpecs = isSmartphoneRoute
        ? getSmartphoneSpecificationRows(row)
        : [];
      const featureSlug = parseSmartphoneListingPath(canonicalPath)?.featureSlug;
      const prioritySpec = {
        "high-camera": "Rear camera",
        "long-battery": "Battery",
        "fast-charging": "Charging",
        amoled: "Display",
      }[featureSlug];
      const prioritizedSpec = prioritySpec
        ? availableSpecs.find((spec) => spec.label === prioritySpec)
        : null;
      const specs = prioritizedSpec
        ? [
            prioritizedSpec,
            ...availableSpecs.filter((spec) => spec !== prioritizedSpec),
          ].slice(0, 3)
        : availableSpecs.slice(0, 3);
      const priceMarkup = price
        ? `<p class="mt-2 text-sm font-bold text-slate-950"><span>Starting price:</span> ${escapeHtml(formatIndianRetailPrice(price))}</p>`
        : "";
      const specMarkup = specs.length
        ? `<p class="mt-1 text-sm leading-6 text-slate-600">${specs
            .map(
              (spec) =>
                `<span>${escapeHtml(spec.label)}: ${escapeHtml(spec.value)}</span>`,
            )
            .join(" <span aria-hidden=\"true\">·</span> ")}</p>`
        : "";
      return `<li data-prerendered-product="${escapeHtml(item.name)}" class="rounded-xl border border-slate-200 p-4"><a href="${escapeHtml(item.url)}" class="font-semibold text-slate-800 hover:text-blue-700">${escapeHtml(item.name)}</a>${priceMarkup}${specMarkup}</li>`;
    })
    .join("\n");

  return `<main data-listing-prerendered="true" class="min-h-screen bg-white text-slate-950">
  <section class="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-5 text-sm text-slate-500">
      <a href="/" class="hover:text-blue-700">Home</a>
      <span aria-hidden="true"> / </span>
      <span aria-current="page">${escapeHtml(seo.title.replace(/\s*\|\s*MobilesX$/, ""))}</span>
    </nav>
    <header class="max-w-4xl">
      <h1 class="text-4xl font-black tracking-tight text-slate-950">${escapeHtml(seo.title.replace(/\s*\([^)]*\)\s*\|\s*MobilesX$/, ""))}</h1>
      <p class="mt-4 text-lg leading-8 text-slate-600">${escapeHtml(seo.description)}</p>
    </header>
    ${productLinks ? `<section aria-label="Featured products" class="mt-8"><h2 class="text-2xl font-bold text-slate-950">Explore ${isSmartphoneRoute ? "smartphones" : isNetworkingRoute ? "networking devices" : "TVs"}</h2><ul class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${productLinks}</ul></section>` : ""}
  </section>
</main>`;
};

const injectListingRouteContent = (html, routePath, payload) => {
  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  const isPopularComparisonsRoute = canonicalPath === "/popular-comparisons";
  const isListingRoute =
    Boolean(parseSmartphoneListingPath(canonicalPath)) ||
    canonicalPath.startsWith("/tvs") ||
    canonicalPath === "/networking" ||
    canonicalPath === "/trending/tvs" ||
    canonicalPath === "/trending/networking" ||
    isPopularComparisonsRoute;
  if (
    !isListingRoute ||
    getSmartphoneDetailName(canonicalPath) ||
    getTvDetailName(canonicalPath)
  ) {
    return html;
  }

  const emptyRootPattern = /<div\s+id=["']root["'][^>]*>\s*<\/div>/i;
  if (!emptyRootPattern.test(html)) return html;
  if (isPopularComparisonsRoute) {
    return html.replace(
      emptyRootPattern,
      `<div id="root"><main data-popular-comparisons-prerendered="true" class="min-h-screen bg-white text-slate-950"><section class="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8"><nav aria-label="Breadcrumb" class="mb-5 text-sm text-slate-500"><a href="/" class="hover:text-blue-700">Home</a><span aria-hidden="true"> / </span><span aria-current="page">Popular Comparisons</span></nav><header class="max-w-4xl"><h1 class="text-4xl font-black tracking-tight text-slate-950">Popular Smartphone Comparisons in India</h1><p class="mt-4 text-lg leading-8 text-slate-600">Explore popular smartphone comparisons and compare specifications, features, and important differences side by side.</p></header></section></main></div>`,
    );
  }
  return html.replace(
    emptyRootPattern,
    `<div id="root">${buildListingPrerenderMarkup(canonicalPath, payload)}</div>`,
  );
};

const buildProductPrerenderMarkup = (canonicalPath, payload) => {
  const isSmartphone = Boolean(parseSmartphoneDetailPath(canonicalPath));
  const isTv = canonicalPath.startsWith("/tvs/");
  const product = isSmartphone
    ? getSmartphoneProductFromPayload(canonicalPath, payload)
    : isTv
      ? getTvProductFromPayload(canonicalPath, payload)
      : null;
  const productName =
    getPrerenderProductName(product) ||
    (isSmartphone
      ? getSmartphoneDetailName(canonicalPath)
      : getTvDetailName(canonicalPath));
  const seo = resolveSeo(canonicalPath);
  const categoryPath = isSmartphone
    ? SMARTPHONE_CANONICAL_LISTING_PATHS.all
    : "/tvs";
  const categoryLabel = isSmartphone ? "Smartphones" : "TVs";
  const specs = product
    ? isSmartphone
      ? getSmartphoneSpecificationRows(product)
      : getTvSpecificationRows(product)
    : [];
  const price = product
    ? isTv
      ? getTvStartingPrice(product)
      : getPrerenderStartingPrice(product)
    : null;
  const brand = product ? getPrerenderProductBrand(product) : "";
  const description = product
    ? isSmartphone
      ? buildSmartphoneProductDescription(product, seo.description)
      : buildTvProductDescription(product, seo.description)
    : seo.description;
  const priceMarkup = price
    ? `<section aria-labelledby="product-price-heading" class="mt-8"><h2 id="product-price-heading" class="text-2xl font-bold text-slate-950">Price in India</h2><p class="mt-2 text-lg text-slate-700"><span class="font-semibold">Starting price:</span> ${escapeHtml(formatIndianRetailPrice(price))}</p></section>`
    : "";
  const specificationMarkup = specs.length
    ? `<section aria-labelledby="product-specifications-heading" class="mt-8"><h2 id="product-specifications-heading" class="text-2xl font-bold text-slate-950">Key specifications</h2><dl class="mt-3 grid gap-3 sm:grid-cols-2">${specs
        .map(
          (spec) =>
            `<div class="rounded-lg border border-slate-200 p-3"><dt class="text-sm font-semibold text-slate-500">${escapeHtml(spec.label)}</dt><dd class="mt-1 text-base text-slate-900">${escapeHtml(spec.value)}</dd></div>`,
        )
        .join("")}</dl></section>`
    : "";
  const variantRows = (Array.isArray(product?.variants)
    ? product.variants
    : [])
    .slice(0, 12)
    .map((variant) => {
      const memory = [
        variant?.ram ? `${toProductText(variant.ram)} RAM` : "",
        variant?.storage ? toProductText(variant.storage) : "",
        variant?.color_name || variant?.color
          ? toProductText(variant.color_name || variant.color)
          : "",
      ]
        .filter(Boolean)
        .join(" / ");
      const label = memory || toProductText(variant?.variant_key || variant?.name);
      const variantPrice = getVariantRetailPrice(variant);
      if (!label && !variantPrice) return "";
      return `<li class="flex flex-wrap justify-between gap-2 border-b border-slate-100 py-2"><span>${escapeHtml(label || "Variant")}</span>${variantPrice ? `<span class="font-semibold">${escapeHtml(formatIndianRetailPrice(variantPrice))}</span>` : ""}</li>`;
    })
    .filter(Boolean);
  const variantsMarkup = variantRows.length
    ? `<section aria-labelledby="product-variants-heading" class="mt-8"><h2 id="product-variants-heading" class="text-2xl font-bold text-slate-950">Available variants</h2><ul class="mt-3">${variantRows.join("")}</ul></section>`
    : "";
  const imageUrl = getProductImageUrls(product)[0];
  const imageMarkup = imageUrl
    ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(productName)}" class="mt-6 max-h-80 w-auto rounded-xl object-contain" loading="eager">`
    : "";
  const productHeading = product
    ? `${productName} Price and Specifications`
    : productName;
  const brandMarkup = brand
    ? `<p class="mt-2 text-sm font-semibold text-slate-500">Brand: ${escapeHtml(brand)}</p>`
    : "";

  return `<main data-product-prerendered="true" class="min-h-screen bg-white text-slate-950">
  <article class="mx-auto max-w-[1120px] px-4 py-8 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="text-sm text-slate-500">
      <a href="/" class="hover:text-blue-700">Home</a>
      <span aria-hidden="true"> / </span>
      <a href="${categoryPath}" class="hover:text-blue-700">${categoryLabel}</a>
      <span aria-hidden="true"> / </span>
      <span aria-current="page">${escapeHtml(productName)}</span>
    </nav>
    <header class="mt-6 max-w-4xl">
      <h1 class="text-4xl font-black leading-tight tracking-tight text-slate-950">${escapeHtml(productHeading)}</h1>
      ${brandMarkup}
      <p class="mt-4 text-lg leading-8 text-slate-600">${escapeHtml(description)}</p>
    </header>
    ${imageMarkup}
    ${priceMarkup}
    ${specificationMarkup}
    ${variantsMarkup}
    <nav aria-label="Related product navigation" class="mt-8 flex flex-wrap gap-4 text-sm font-semibold">
      <a href="${categoryPath}" class="text-blue-700 hover:text-blue-900">Browse all ${categoryLabel.toLowerCase()}</a>
      <a href="/popular-comparisons" class="text-blue-700 hover:text-blue-900">Compare popular devices</a>
    </nav>
  </article>
</main>`;
};

const injectProductRouteContent = (html, routePath, payload) => {
  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  const smartphoneDetail = parseSmartphoneDetailPath(canonicalPath);
  const tvSlug = getSingleSegmentRouteTail(canonicalPath, "/tvs");
  const isSmartphoneDetail = Boolean(smartphoneDetail);
  const isTvDetail = Boolean(tvSlug) && !getTvListingRouteMeta(canonicalPath);
  if (!isSmartphoneDetail && !isTvDetail) return html;

  const emptyRootPattern = /<div\s+id=["']root["'][^>]*>\s*<\/div>/i;
  if (!emptyRootPattern.test(html)) return html;
  return html.replace(
    emptyRootPattern,
    `<div id="root">${buildProductPrerenderMarkup(canonicalPath, payload)}</div>`,
  );
};

const PUBLIC_STATIC_PRERENDER_CONTENT = {
  "/": {
    heading: "Compare Smartphones, TVs & More in India",
    description:
      "Compare smartphones, laptops, TVs, and networking devices in India with specifications, prices, variants, and trend insights on MobilesX.",
  },
  "/about": {
    heading: "About MobilesX",
    description:
      "Learn about MobilesX and how we help people discover, compare, and understand technology products with structured information.",
  },
  "/speed-test": {
    heading: "Internet Speed Test",
    description:
      "Measure download speed, upload speed, idle ping, jitter, probe loss, and latency while your connection is busy.",
  },
  "/careers": {
    heading: "Careers at MobilesX",
    description:
      "Explore frontend, backend, content, and fullstack opportunities at MobilesX.",
  },
  "/contact": {
    heading: "Contact MobilesX",
    description:
      "Contact MobilesX for product support, corrections, partnerships, and press enquiries.",
  },
  "/privacy-policy": {
    heading: "Privacy Policy",
    description:
      "Read the MobilesX privacy policy to understand how information is collected, used, stored, and protected.",
  },
  "/terms": {
    heading: "Terms and Conditions",
    description:
      "Read the MobilesX terms of use covering platform usage, content accuracy, and service limitations.",
  },
  "/tech/compare": {
    heading: "Compare Smartphones Side by Side",
    description:
      "Select two to four phones and compare price, performance, camera, battery, launch timing, and complete specifications.",
  },
  "/tech/phonefinder": {
    heading: "Find the Right Smartphone for You",
    description:
      "Choose your budget and priorities to get personalized smartphone recommendations.",
  },
};

const injectPublicStaticRouteContent = (html, routePath) => {
  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  const content = PUBLIC_STATIC_PRERENDER_CONTENT[canonicalPath];
  if (!content) return html;

  const emptyRootPattern = /<div\s+id=["']root["'][^>]*>\s*<\/div>/i;
  if (!emptyRootPattern.test(html)) return html;
  return html.replace(
    emptyRootPattern,
    `<div id="root"><main data-static-prerendered="true" class="min-h-screen bg-white text-slate-950"><section class="mx-auto max-w-[1120px] px-4 py-8 sm:px-6 lg:px-8"><nav aria-label="Breadcrumb" class="mb-5 text-sm text-slate-500"><a href="/" class="hover:text-blue-700">Home</a><span aria-hidden="true"> / </span><span aria-current="page">${escapeHtml(content.heading)}</span></nav><header class="max-w-4xl"><h1 class="text-4xl font-black tracking-tight text-slate-950">${escapeHtml(content.heading)}</h1><p class="mt-4 text-lg leading-8 text-slate-600">${escapeHtml(content.description)}</p></header></section></main></div>`,
  );
};

const applySeoToHtml = (html, routePath, preloadedApiPayload) => {
  let seo = resolveSeo(routePath);
  if (seo.canonicalPath.startsWith("/tech/compare/")) {
    const comparePage = getComparePageFromPayload(
      seo.canonicalPath,
      preloadedApiPayload,
    );
    if (comparePage) {
      seo = {
        ...seo,
        ...buildCompareSeoMetadata(
          comparePage.items.map(
            (item) => item.product_name || item.name || "Compared product",
          ),
        ),
      };
    }
  }
  const canonicalUrl = toCanonicalPageUrl(seo.canonicalPath, SITE_ORIGIN);
  const normalizedRoute = normalizePath(routePath || "/");
  const isAliasRoute = normalizedRoute !== seo.canonicalPath;
  let next = html;

  next = next.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(seo.title)}</title>`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']robots["'][^>]*>/i,
    `<meta name="robots" content="${escapeHtml(seo.robots)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']description["'][^>]*>/i,
    `<meta name="description" content="${escapeHtml(normalizeMetaDescription(seo.description))}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']keywords["'][^>]*>/i,
    `<meta name="keywords" content="${escapeHtml(seo.keywords)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:title["'][^>]*>/i,
    `<meta property="og:title" content="${escapeHtml(seo.ogTitle)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:description["'][^>]*>/i,
    `<meta property="og:description" content="${escapeHtml(seo.ogDescription)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:url["'][^>]*>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']twitter:title["'][^>]*>/i,
    `<meta name="twitter:title" content="${escapeHtml(seo.ogTitle)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']twitter:description["'][^>]*>/i,
    `<meta name="twitter:description" content="${escapeHtml(seo.ogDescription)}">`,
  );
  next = replaceMetaTag(
    next,
    /<link\s+rel=["']canonical["'][^>]*>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">`,
  );

  if (isAliasRoute) {
    next = replaceMetaTag(
      next,
      /<meta\s+http-equiv=["']refresh["'][^>]*>/i,
      `<meta http-equiv="refresh" content="0;url=${escapeHtml(canonicalUrl)}">`,
    );
  }

  return next;
};

const applyNewsArticleSeoToHtml = (html, routePath, preloadedApiPayload) => {
  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  const articleSeo = getNewsArticleSeo(canonicalPath, preloadedApiPayload);
  if (!articleSeo) return html;

  const canonicalUrl = toCanonicalPageUrl(canonicalPath, SITE_ORIGIN);
  let next = html;

  next = next.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(articleSeo.title)}</title>`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']description["'][^>]*>/i,
    `<meta name="description" content="${escapeHtml(normalizeMetaDescription(articleSeo.description))}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']keywords["'][^>]*>/i,
    `<meta name="keywords" content="${escapeHtml(articleSeo.keywords.join(", "))}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']robots["'][^>]*>/i,
    `<meta name="robots" content="${DEFAULT_INDEX_ROBOTS}">`,
  );
  next = replaceMetaTag(
    next,
    /<link\s+rel=["']canonical["'][^>]*>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:type["'][^>]*>/i,
    '<meta property="og:type" content="article">',
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:title["'][^>]*>/i,
    `<meta property="og:title" content="${escapeHtml(articleSeo.title)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:description["'][^>]*>/i,
    `<meta property="og:description" content="${escapeHtml(articleSeo.description)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:url["'][^>]*>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:image["'][^>]*>/i,
    `<meta property="og:image" content="${escapeHtml(articleSeo.image)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:image:secure_url["'][^>]*>/i,
    `<meta property="og:image:secure_url" content="${escapeHtml(articleSeo.image)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:image:type["'][^>]*>/i,
    `<meta property="og:image:type" content="${escapeHtml(articleSeo.imageType)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:image:width["'][^>]*>/i,
    `<meta property="og:image:width" content="${articleSeo.imageWidth}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:image:height["'][^>]*>/i,
    `<meta property="og:image:height" content="${articleSeo.imageHeight}">`,
  );
  if (articleSeo.imageAlt) {
    next = replaceMetaTag(
      next,
      /<meta\s+property=["']og:image:alt["'][^>]*>/i,
      `<meta property="og:image:alt" content="${escapeHtml(articleSeo.imageAlt)}">`,
    );
  }
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']twitter:card["'][^>]*>/i,
    '<meta name="twitter:card" content="summary_large_image">',
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']twitter:title["'][^>]*>/i,
    `<meta name="twitter:title" content="${escapeHtml(articleSeo.title)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']twitter:description["'][^>]*>/i,
    `<meta name="twitter:description" content="${escapeHtml(articleSeo.description)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']twitter:image["'][^>]*>/i,
    `<meta name="twitter:image" content="${escapeHtml(articleSeo.image)}">`,
  );
  if (articleSeo.imageAlt) {
    next = replaceMetaTag(
      next,
      /<meta\s+name=["']twitter:image:alt["'][^>]*>/i,
      `<meta name="twitter:image:alt" content="${escapeHtml(articleSeo.imageAlt)}">`,
    );
  }

  if (articleSeo.datePublished) {
    next = replaceMetaTag(
      next,
      /<meta\s+property=["']article:published_time["'][^>]*>/i,
      `<meta property="article:published_time" content="${escapeHtml(articleSeo.datePublished)}">`,
    );
  }
  if (articleSeo.dateModified) {
    next = replaceMetaTag(
      next,
      /<meta\s+property=["']article:modified_time["'][^>]*>/i,
      `<meta property="article:modified_time" content="${escapeHtml(articleSeo.dateModified)}">`,
    );
  }
  if (articleSeo.authorName) {
    next = replaceMetaTag(
      next,
      /<meta\s+property=["']article:author["'][^>]*>/i,
      `<meta property="article:author" content="${escapeHtml(articleSeo.authorName)}">`,
    );
  }
  if (articleSeo.articleSection) {
    next = replaceMetaTag(
      next,
      /<meta\s+property=["']article:section["'][^>]*>/i,
      `<meta property="article:section" content="${escapeHtml(articleSeo.articleSection)}">`,
    );
  }

  return next;
};

const processRouteHtml = (html, routePath, preloadedApiPayload) => {
  const normalizedRoute = normalizePath(routePath || "/");
  let nextHtml = applySeoToHtml(html, normalizedRoute, preloadedApiPayload);
  nextHtml = applyNewsArticleSeoToHtml(
    nextHtml,
    normalizedRoute,
    preloadedApiPayload,
  );
  nextHtml = injectStructuredData(
    nextHtml,
    normalizedRoute,
    preloadedApiPayload,
  );

  const clientPayload = buildClientPreloadedPayload(
    normalizedRoute,
    preloadedApiPayload,
  );
  if (clientPayload) {
    nextHtml = injectPreloadedPayload(nextHtml, clientPayload);
  }

  nextHtml = injectCompareRouteContent(
    nextHtml,
    normalizedRoute,
    preloadedApiPayload,
  );

  nextHtml = injectNewsRouteContent(
    nextHtml,
    normalizedRoute,
    preloadedApiPayload,
  );

  nextHtml = injectListingRouteContent(
    nextHtml,
    normalizedRoute,
    preloadedApiPayload,
  );

  nextHtml = injectProductRouteContent(
    nextHtml,
    normalizedRoute,
    preloadedApiPayload,
  );

  nextHtml = injectPublicStaticRouteContent(nextHtml, normalizedRoute);

  return nextHtml;
};

const resolvePrerenderRoutePath = (renderedRoute) => {
  if (
    renderedRoute &&
    Object.prototype.hasOwnProperty.call(renderedRoute, "originalRoute")
  ) {
    return normalizePath(renderedRoute.originalRoute || "/");
  }

  return normalizePath(renderedRoute?.route || "/");
};

const usesSharedPreloadedPayload = (canonicalPath = "/") =>
  PRELOAD_CANONICAL_PATHS.has(canonicalPath) ||
  SMARTPHONE_FILTER_ROUTE_PATHS.has(canonicalPath) ||
  canonicalPath.startsWith("/tvs/features/") ||
  Boolean(
    parseSmartphoneListingPath(canonicalPath)?.canonicalPath &&
    canonicalPath !== SMARTPHONE_CANONICAL_LISTING_PATHS.all,
  ) ||
  canonicalPath === "/tech/compare";

export default defineConfig(async ({ command }) => {
  const isBuild = command === "build";
  // Route discovery and data snapshots are build-time SEO work. Running these
  // remote API calls when `vite dev` starts delays the first local page load.
  const prerenderRoutes = isBuild ? await getPrerenderRoutes() : [];
  if (isBuild) {
    syncPublicSitemap(prerenderRoutes);
    syncPublicNewsSitemap();
  }
  const sharedPreloadedApiPayload = isBuild
    ? await fetchPreloadedApiPayload()
    : null;
  const detailWidgetContextMap = buildDetailWidgetContextMap(
    sharedPreloadedApiPayload,
  );
  const routePayloadCache = new Map();
  const getPreloadedPayloadForRoute = async (routePath) => {
    const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
    if (routePayloadCache.has(canonicalPath)) {
      return routePayloadCache.get(canonicalPath);
    }

    const sharedPayload = usesSharedPreloadedPayload(canonicalPath)
      ? sharedPreloadedApiPayload
      : null;
    const routeSpecificPayload = isBuild
      ? await fetchRouteSpecificPreloadedPayload(
          canonicalPath,
          detailWidgetContextMap,
          sharedPreloadedApiPayload,
        )
      : null;
    const mergedPayload = mergePreloadedPayloads(
      sharedPayload,
      routeSpecificPayload,
    );

    if (
      isBuild &&
      canonicalPath.startsWith("/tech/compare/") &&
      !getComparePageFromPayload(canonicalPath, mergedPayload)
    ) {
      throw new Error(
        `[compare-prerender] Refusing to emit ${canonicalPath} because its canonical comparison payload is unavailable.`,
      );
    }

    routePayloadCache.set(canonicalPath, mergedPayload);
    return mergedPayload;
  };
  const processHtml = (html, routePath, payload) =>
    processRouteHtml(html, routePath, payload);

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: "hooks-route-seo-dev",
        apply: "serve",
        async transformIndexHtml(html, ctx) {
          const rawPath = String(ctx?.path || ctx?.url || "/")
            .split("?")[0]
            .split("#")[0];
          const payload = await getPreloadedPayloadForRoute(rawPath || "/");
          return processHtml(html, rawPath || "/", payload);
        },
      },
      createStaticRouteHtmlPlugin({
        routes: prerenderRoutes,
        getPreloadedPayloadForRoute,
        processHtml,
      }),
      createSitemapPlugin(prerenderRoutes),
      createNewsSitemapPlugin(),
      createLegacyAliasPagesPlugin(prerenderRoutes),
    ],
    server: {
      port: 3000,
      host: true,
    },
    build: {
      emptyOutDir: true,
    },
    base: "/",
  };
});
