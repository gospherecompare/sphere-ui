import { matchesTvVariant } from "./src/utils/catalogFacts.js";
import { defineConfig, loadEnv } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { finderModels, finderListJson, FINDER_PAGE_SIZE } from "./src/components/Product/finderModels.js";
import { buildCrumbs } from "./src/utils/breadcrumbs.js";
import BuyingGuide from "./src/components/BuyingGuide.jsx";
import { TRENDING_PHONES_ENDPOINT, MOST_SEARCHED_PHONES_ENDPOINT } from "./src/utils/smartphoneDiscovery.js";
import PhoneFinderBrowse from "./src/components/Product/PhoneFinderBrowse.jsx";
import ComparisonDirectory from "./src/components/ui/ComparisonDirectory.jsx";
import { buildCatalogGuides } from "./scripts/catalogGuides.js";
import { guidePlugin } from "./scripts/guidePlugin.js";
import { assertPublishedRoutes } from "./scripts/sitemaps.js";
import { retainedComparisons } from "./scripts/retainedComparisons.js";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs";
import process from "node:process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildSitemaps, escapeSitemapXml, readSitemaps, sitemapSection, writeSitemaps,
} from "./scripts/sitemaps.js";
import { createEncryptedFetch } from "./src/utils/apiResponseEncryption.js";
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
  SMARTPHONE_FEATURE_ROUTE_META,
  buildSmartphoneBrandPath,
  buildSmartphoneFeaturePath,
  parseSmartphoneListingPath,
} from "./src/utils/smartphoneListingRoutes.js";
import { listingSeo, readListing } from "./src/utils/smartphoneListingState.js";
import {
  buildLaptopListingSeoMeta,
  parseLaptopListingPath,
} from "./src/utils/laptopListingRoutes.js";
import { siteComparisonPath, toCanonicalPageUrl } from "./src/utils/publicUrl.js";
import { mobileXContactChannels } from "./src/utils/mobileXContactChannels.js";
import {
  buildCompareHeading,
  buildCompareSeoTitle,
  buildCompareSeoDescription,
  getComparisonMetadata,
} from "./src/utils/seoTitle.js";
import { LEGACY_PHONE_FINDER_PATH, PHONE_FINDER_PATH, PHONE_FINDER_SEO } from "./src/utils/phoneFinderSeo.js";
import { has5g, SMARTPHONE_FEATURE_CATALOG } from "./src/utils/smartphonePopularFeatures.js";
import { brand5gDestination, cloudflareRedirects, legacyHtml, legacyRoutes } from "./scripts/legacyRoutes.js";
import {
  comparisonPhones, planComparisonRoutes, comparisonPriceSummary, describeProduct, deviceSchemas, renderLinks, renderProductDetails, sizeSpecificTv,
} from "./scripts/prerenderCatalog.js";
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
const DEFAULT_REMOTE_API_BASE_URL = "https://api.mobilesx.in/api";
const DEFAULT_LOCAL_API_BASE_URL = "http://localhost:5000/api";
const trimTrailingSlash = (value = "") =>
  String(value || "").replace(/\/+$/g, "");
const resolvePrerenderApiBaseUrl = () => {
  // Vite loads env files after this config has already selected its API.
  const devEnv = process.env.NODE_ENV === "development"
    ? loadEnv("development", __dirname, ["HOOKS_PRERENDER_API_BASE_URL", "VITE_API_BASE_URL"])
    : {};
  const configured =
    process.env.HOOKS_PRERENDER_API_BASE_URL ||
    process.env.VITE_API_BASE_URL ||
    devEnv.HOOKS_PRERENDER_API_BASE_URL ||
    devEnv.VITE_API_BASE_URL ||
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
const fetchEncryptedApi = createEncryptedFetch(fetch, [API_BASE_URL]);
const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return new URL(DEFAULT_REMOTE_API_BASE_URL).origin;
  }
})();
const MAX_DETAIL_ROUTES_PER_CATEGORY = 1000;
// The server defaults to 100 and allows up to 300 ranked rows per request.
// Retained, verified URLs are independent of that feed limit.
const COMPARE_FEED_LIMIT = 300;
let feedComparisonAliases = new Map();
const KNOWN_DISCOVERED_COMPARE_ROUTES = [
  "/compare/redmi-15-5g-and-redmi-15c-5g-comparison",
  "/compare/oppo-find-x9-and-realme-16-pro-and-oppo-f33-pro-5g-comparison",
  "/compare/iqoo-13-and-oneplus-15r-and-oneplus-nord-5-comparison",
  "/compare/oneplus-15r-and-realme-p4-5g-and-realme-gt-7-comparison",
  "/compare/vivo-y31-5g-and-vivo-s2-fe-and-vivo-v50-comparison",
  // Previously crawled matches that have rotated out of the ranked feed.
  // planComparisonRoutes still requires every model to be published.
  "/compare/iqoo-15-and-realme-gt-7-and-vivo-y31-pro-5g-comparison",
  "/compare/iqoo-15-and-vivo-y31-pro-5g-and-oppo-find-x9-comparison",
  "/compare/oneplus-13-and-realme-gt-7-and-vivo-y31-pro-5g-comparison",
  "/compare/oneplus-15r-and-oneplus-13-and-iqoo-15-comparison",
  "/compare/oneplus-15r-and-realme-narzo-90x-and-iqoo-15-comparison",
  "/compare/oneplus-n6x-and-vivo-x300-ultra-comparison",
  "/compare/pixel-10-and-oneplus-15-and-vivo-t4-pro-5g-comparison",
  "/compare/pixel-10-and-vivo-y19s-5g-and-oppo-f33-5g-comparison",
  "/compare/poco-x7-pro-5g-and-iqoo-15-and-vivo-y31-pro-5g-comparison",
  "/compare/realme-narzo-90x-and-oneplus-13-and-iqoo-13-comparison",
  "/compare/realme-narzo-90x-and-oneplus-nord-5-and-iqoo-13-comparison",
  "/compare/realme-narzo-90x-and-poco-x7-pro-5g-and-iqoo-15-comparison",
  "/compare/realme-narzo-90x-and-poco-x7-pro-5g-and-realme-gt-7-comparison",
  "/compare/realme-narzo-90x-and-poco-x7-pro-5g-and-vivo-y31-pro-5g-comparison",
  "/compare/realme-p4-5g-and-oneplus-nord-5-and-realme-narzo-90x-comparison",
  "/compare/realme-p4x-5g-and-realme-p4-5g-and-oneplus-nord-5-comparison",
  "/compare/vivo-y31-pro-5g-and-oppo-find-x9-and-realme-gt-8-pro-comparison",
];
const MAX_NEWS_ROUTES = 1000;
const POPULAR_COMPARISON_PRELOAD_ROWS = 12;
const SMARTPHONE_SEO_SUFFIX = "-price-in-india";
const SMARTPHONE_LIST_SLUGS = new Set(["upcoming"]);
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
  Object.keys(SMARTPHONE_FILTER_SEO).map(
    (slug) => `/smartphones/filter/${slug}`,
  ),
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
const PRELOAD_CANONICAL_PATHS = new Set([
  "/",
  "/news",
  "/popular-comparisons",
  "/smartphones",
  "/smartphones/upcoming",
  ...SMARTPHONE_FILTER_ROUTE_PATHS,
  "/tvs",
  "/tvs/latest",
  "/networking",
  "/compare",
  "/trending/smartphones",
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
  API_BASE_URL + TRENDING_PHONES_ENDPOINT,
  API_BASE_URL + MOST_SEARCHED_PHONES_ENDPOINT,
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
const NEWS_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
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
const DEFAULT_SEO_KEYWORDS = `hook, best gadget comparison site, mobile price comparison india, compare laptops smartphones tvs, compare smartphone tv laptops, compare specs, latest smartphones in india ${CURRENT_YEAR}, best smartphones in ${CURRENT_YEAR}, new launch phones, trending phone in india, most popular mobiles, top selling gadgets india, 5g phones in india, ai phones in india, ${BUDGET_PHONE_KEYWORDS}, latest laptops in india ${CURRENT_YEAR}, laptop prices list ${CURRENT_YEAR}, gaming laptops india, student laptops india, laptop comparison india, vacuum cooler laptop and phone, latest smart tvs in india ${CURRENT_YEAR}, tv prices list ${CURRENT_YEAR}, best 4k tv india, best 8k tv india, oled tv india, android tv price india, led tv under 30000, smart tv comparison india`;
const DEFAULT_INDEX_ROBOTS = "index, follow, max-image-preview:large";
let publishedCompareRouteMeta = new Map();
let publishedNewsRouteMeta = new Map();
const STATIC_PRERENDER_ROUTES = [
  PHONE_FINDER_PATH,
  "/",
  "/news",
  "/smartphones",
  "/smartphones/upcoming",
  ...SMARTPHONE_FILTER_ROUTE_PATHS,
  "/tvs",
  "/tvs/latest",
  "/networking",
  "/compare",
  "/popular-comparisons",
  "/trending/smartphones",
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

const getSmartphoneCanonicalRouteSlug = (row = {}) => {
  for (const value of [
    row?.name,
    row?.product_name,
    row?.productName,
    row?.basic_info?.product_name,
    row?.model,
    row?.model_number,
    row?.basic_info?.model,
    row?.basic_info?.model_number,
  ]) {
    const slug = toSmartphoneSeoSlug(toSlug(value));
    if (slug) return slug;
  }
  return "";
};

const getSingleSegmentRouteTail = (canonicalPath = "", basePath = "") => {
  if (!canonicalPath.startsWith(basePath + "/")) return "";
  const tail = canonicalPath.slice(basePath.length + 1);
  return tail.includes("/") ? "" : tail;
};

const ensureSmartphoneSeoDetailPath = (path = "") => {
  if (!path.startsWith("/smartphones/")) return path;
  const tail = path.slice("/smartphones/".length);
  if (!tail || tail.includes("/")) return path;
  if (SMARTPHONE_LIST_SLUGS.has(tail.toLowerCase())) return path;
  const seoSlug = toSmartphoneSeoSlug(tail);
  return seoSlug ? `/smartphones/${seoSlug}` : path;
};

const canonicalizeSmartphonePath = (path = "") => {
  const listingRoute = parseSmartphoneListingPath(path);
  if (listingRoute) return listingRoute.canonicalPath;
  return ensureSmartphoneSeoDetailPath(path);
};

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
    /^\/compare\/([^/]+)-vs-([^/]+)$/i,
  );
  if (legacyMatch) {
    return [
      toReadableTitleFromSlug(legacyMatch[1]),
      toReadableTitleFromSlug(legacyMatch[2]),
    ].filter(Boolean);
  }

  const modernMatch = String(path || "").match(
    /^\/compare\/([^/]+?)-comparison$/i,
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

const buildCompareResolveEndpoint = (slug = "") =>
  `${API_BASE_URL}/public/compare-pages/resolve?slug=${encodeURIComponent(
    String(slug || "").trim(),
  )}`;

const createCompareRouteMetaFromPage = (page = {}, fallback = {}) => ({
  ...getComparisonMetadata(
    page.items.map((item) => item.product_name || item.name),
    { ...fallback, ...page },
  ),
  updatedAt:
    page?.updated_at ||
    page?.updatedAt ||
    fallback?.updatedAt ||
    null,
});

const addCompareRouteMeta = (routePath, meta = {}) => {
  const normalizedRoute = normalizePath(toCanonicalPath(routePath));
  if (
    !normalizedRoute ||
    normalizedRoute === "/compare" ||
    !normalizedRoute.startsWith("/compare/")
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

const resolveCompareRouteFromApi = async (
  routePath = "",
  fallbackMeta = {},
  published = true,
) => {
  const slug = getSingleSegmentRouteTail(routePath, "/compare");
  if (!slug) return "";

  const endpoint = buildCompareResolveEndpoint(slug);
  // The ranked feed omits valid pairs that the detail API still resolves.
  // Use that page's existing metadata just as the browser does.
  const matches = published ? [] : comparisonPhones(routePath, products);
  const resolveDetail = published || matches.length === 2;
  const body = resolveDetail ? await fetchApiBody(endpoint) : null;
  if (resolveDetail && !body) {
    throw new Error("[prerender] Comparison API unavailable for " + routePath);
  }
  let page = body?.page;
  if (!page && matches.length) {
    const names = matches.map((item) => item.name);
    page = {
      route_path: routePath,
      title: buildCompareSeoTitle(names),
      meta_description: buildCompareSeoDescription(names),
      items: matches.map((device) => ({
        product_id: device.id, product_name: device.name, product_type: "smartphone",
        brand_name: device.brand, image_url: device.image, best_price: device.price,
      })),
    };
    apiBodyCache.set(endpoint, Promise.resolve({ page }));
  }
  const items = Array.isArray(page?.items) ? page.items : [];
  if (!page || items.length < 2 || items.length > 3) return "";

  const resolvedRoute = addCompareRouteMeta(
    siteComparisonPath(page.route_path || routePath),
    createCompareRouteMetaFromPage(page, fallbackMeta),
  );
  return resolvedRoute;
};

const toCanonicalPath = (rawPath) => {
  const pathName = normalizePath(rawPath);
  if (pathName.startsWith("/compare/") && !pathName.includes("-vs-")) return siteComparisonPath(pathName);
  const legacyCompareNames = extractCompareRouteNames(pathName);
  if (
    /^\/compare\/[^/]+-vs-[^/]+$/i.test(pathName) &&
    legacyCompareNames.length >= 2
  ) {
    const compareParts = legacyCompareNames
      .map((name) => toSlug(name))
      .filter(Boolean)
      .slice(0, 3);
    if (compareParts.length >= 2) {
      return `/compare/${compareParts.join("-and-")}-comparison`;
    }
  }
  if (pathName === "/career") return "/careers";
  if (pathName === "/blog" || pathName === "/blogs") return "/";
  if (pathName.startsWith("/blog/") || pathName.startsWith("/blogs/")) {
    return "/";
  }
  if (pathName === "/trending") return "/trending/smartphones";
  if (pathName === "/trending/smartphone") return "/trending/smartphones";
  if (pathName === "/trending/tv") return "/trending/tvs";
  if (pathName === "/products" || pathName === "/products/mobiles")
    return "/smartphones";
  if (pathName === "/devices") return "/smartphones";
  if (pathName === "/mobiles") return "/smartphones";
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

// Build-only indexes shared by the visible HTML and structured data.
const products = new Map();
const productsById = new Map();
const catalogRows = new Map();
const catalogLinks = new Map();
let smartphoneBrands = [];
const routesFromSitemap = (sitemaps) => {
  return sitemaps
    .flatMap(({ urls }) => urls)
    .map(normalizePath)
    .filter((routePath) => {
      if (!routePath.startsWith("/smartphones/")) return true;
      return (
        routePath === "/smartphones/upcoming" ||
        routePath.startsWith("/smartphones/filter/") ||
        routePath.startsWith("/smartphones/brand/") ||
        routePath.startsWith("/smartphones/feature/")
      );
    })
    .map(toCanonicalPath);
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
  const name = extractDetailSlugName(
    canonicalPath,
    "/smartphones/",
    stripSmartphoneSeoSuffix,
  );
  const tail = canonicalPath.startsWith("/smartphones/")
    ? canonicalPath.slice("/smartphones/".length)
    : "";
  if (SMARTPHONE_LIST_SLUGS.has(String(tail || "").toLowerCase())) return "";
  return name;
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
        url: `${basePath}/${detailSlug}`.replace(/\/+/g, "/"),
        image,
      };
    })
    .filter(Boolean);
};

const fetchApiRows = async (endpoint, preferredKeys = []) => {
  if (typeof fetch !== "function") return [];
  try {
    const response = await fetchEncryptedApi(endpoint);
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

const fetchApiBody = async (endpoint) => {
  if (typeof fetch !== "function") return null;
  if (apiBodyCache.has(endpoint)) return apiBodyCache.get(endpoint);

  const request = (async () => {
    try {
      const response = await fetchEncryptedApi(endpoint);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.warn(
        `[prerender] Failed to fetch preloaded payload from ${endpoint}: ${error?.message || error}`,
      );
      return null;
    }
  })();

  apiBodyCache.set(endpoint, request);
  return request;
};

const shouldStripPreloadKey = (key = "") =>
  PRELOAD_STRIP_KEY_PATTERNS.some((pattern) => pattern.test(String(key)));

const sanitizePreloadValue = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizePreloadValue(item));
  }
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
  sharedPreloadedApiPayload,
) => {
  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  const compareSlug = getSingleSegmentRouteTail(canonicalPath, "/compare");
  if (compareSlug) {
    return fetchPayloadForEndpoints([buildCompareResolveEndpoint(compareSlug)]);
  }

  if (products.has(canonicalPath)) return null;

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
  const sources = [
    {
      endpoint: `${API_BASE_URL}/smartphones`,
      preferredKeys: ["smartphones"],
      basePath: "/smartphones",
      getDetailSlugs: (item) => {
        const slug = getSmartphoneCanonicalRouteSlug(item);
        return slug ? [slug] : [];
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
    if (!rows.length && source.basePath !== "/networking") {
      throw new Error("[prerender] Missing catalog for " + source.basePath + ". Keeping the previous build.");
    }
    let addedCount = 0;

    for (const row of rows) {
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
        const route = source.basePath + "/" + detailSlug;
        routes.push(route);
        if (source.basePath !== "/networking") {
          const product = describeProduct(row, route);
          if (!products.has(route)) {
            products.set(route, product);
            catalogRows.set(route, row);
          }
          productsById.set(String(product.id), products.get(route));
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
    `${API_BASE_URL}/public/compare-pages/routes?limit=${COMPARE_FEED_LIMIT}`,
  );
  if (!Array.isArray(body?.routes)) throw new Error("[prerender] Published comparison feed unavailable");
  const feed = new Map();
  for (const row of body.routes) {
    const path = siteComparisonPath(row?.route_path || (row?.slug ? "/compare/" + row.slug : ""));
    if (!feed.has(path)) feed.set(path, row);
  }
  const plan = planComparisonRoutes([
    ...existingRoutes.filter((path) => path.startsWith("/compare/")).map(toCanonicalPath),
    ...KNOWN_DISCOVERED_COMPARE_ROUTES,
    ...retainedComparisons,
    ...feed.keys(),
  ], products);
  feedComparisonAliases = plan.aliases;
  const routes = [];
  for (const path of plan.paths) {
    const row = feed.get(path);
    const resolved = await resolveCompareRouteFromApi(path, {
      title: row?.title,
      description: row?.meta_description || row?.description,
      updatedAt: row?.updated_at,
      compareCount: row?.compare_count,
    }, Boolean(row));
    if (resolved && !routes.includes(resolved)) routes.push(resolved);
  }

  // Only publish resolved comparisons from live links or the published feed.
  return [...new Set(routes)];
};

const getNewsSlugFromPath = (canonicalPath = "") => {
  const match = String(canonicalPath || "").match(/^\/news\/([^/]+)\/?$/i);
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
        routePath = normalizePath(new URL(loc, SITE_ORIGIN).pathname || "");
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
  const routes = [];

  for (const row of rows) {
    if (routes.length >= MAX_NEWS_ROUTES) break;
    const slug = String(row?.slug || "")
      .trim()
      .toLowerCase();
    if (!slug) continue;
    const routePath = normalizePath(`/news/${slug}`);
    const publishedAt = row?.published_at || null;
    const updatedAt = resolveNewsDateModified(
      publishedAt,
      row?.updated_at || publishedAt,
    );
    publishedNewsRouteMeta.set(routePath, {
      title: String(row?.title || row?.meta_title || "").trim(),
      category: row.category,
      publishedAt,
      updatedAt,
    });
    routes.push(routePath);
  }

  for (const entry of sitemapEntries) {
    if (routes.length >= MAX_NEWS_ROUTES) break;
    if (!publishedNewsRouteMeta.has(entry.routePath)) {
      publishedNewsRouteMeta.set(entry.routePath, {
        title: "",
        publishedAt: null,
        updatedAt: entry.lastmod,
      });
    }
    routes.push(entry.routePath);
  }

  return [...new Set(routes)];
};

const brand5gRoutes = new Map();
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
    if (!brandName || routePath === "/smartphones" || seen.has(routePath)) {
      continue;
    }

    seen.add(routePath);
    routes.push(routePath);
    const phones = [...products.values()].filter((item) =>
      item.phone && buildSmartphoneBrandPath(item.brand) === routePath);
    const eligible = phones.filter((item) => has5g(catalogRows.get(item.path)));
    const featurePath = brand5gDestination(routePath, phones, eligible);
    if (featurePath && featurePath !== routePath) {
      routes.push(featurePath);
      brand5gRoutes.set(featurePath, eligible);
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

const matchesTvFeatureRoute = (row, featureSlug) => {
  if (featureSlug === "large-screen" || featureSlug === "high-refresh-rate") {
    const variants = row.variants_json?.length ? row.variants_json : [null];
    return variants.some(variant => matchesTvVariant(row, variant, featureSlug));
  }
  const text = JSON.stringify(row || {}).toLowerCase();
  switch (featureSlug) {
    case "ultra-hd-4k":
      return /4k|uhd|2160/.test(text);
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
      if (/^\/smartphones\/brand\/[^/]+\/feature\/5g$/.test(routePath)) {
        return brand5gRoutes.has(routePath) ? routePath : null;
      }
      if (routePath.startsWith("/compare/")) {
        return publishedCompareRouteMeta.has(routePath) ? routePath : null;
      }

      return routePath;
    }),
  );

  return filteredRoutes.filter(Boolean);
};

const getPrerenderRoutes = async (sitemaps) => {
  const sitemapRoutes = routesFromSitemap(sitemaps);
  const detailRoutes = await fetchDetailRoutesFromApi();
  for (const route of sitemapRoutes) {
    if (!getTvDetailName(route) || products.has(route)) continue;
    const slug = route.slice("/tvs/".length);
    const base = slug.replace(/-\d{2,3}-inch-/, "-");
    const row = catalogRows.get("/tvs/" + base);
    const sized = row && sizeSpecificTv(row, base, slug);
    if (sized) products.set(route, describeProduct(sized, route));
  }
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
  if (!normalized) return false;
  return !NOINDEX_SITEMAP_PATHS.has(normalized);
};

const syncPublicSitemap = (routes, previous) => {
  const canonicalRoutes = [
    ...new Set(
      routes
        .map((routePath) => toCanonicalPath(routePath))
        .map((routePath) => normalizePath(routePath))
        .filter((routePath) => shouldIncludeInSitemap(routePath)),
    ),
  ];

  assertPublishedRoutes(previous, canonicalRoutes, SITE_ORIGIN);
  canonicalRoutes.sort((a, b) => {
    if (a === "/") return -1;
    if (b === "/") return 1;
    return a.localeCompare(b);
  });

  const files = buildSitemaps(canonicalRoutes.map((routePath) => ({
    loc: toCanonicalPageUrl(routePath, SITE_ORIGIN),
    lastmod: getRouteSitemapLastmod(routePath),
    section: sitemapSection(routePath, products.has(routePath)),
  })), SITE_ORIGIN);
  // Vite copies the entire public directory to the build output.
  writeSitemaps(path.join(__dirname, "public"), files, previous);
  console.log(`[sitemap] Generated ${files.size - 1} child sitemaps for ${canonicalRoutes.length} URLs.`);
};

const buildNewsSitemapXml = () => {
  const now = Date.now();
  const twoDaysMs = 2 * 24 * 60 * 60 * 1000;
  const entries = [...publishedNewsRouteMeta.entries()]
    .map(([routePath, meta]) => {
      const publishedTime = new Date(
        meta?.publishedAt || "",
      );
      if (Number.isNaN(publishedTime.getTime())) return null;
      if (publishedTime > now || now - publishedTime.getTime() > twoDaysMs) return null;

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

const writeNewsSitemapFile = (outputPath) => {
  const xml = buildNewsSitemapXml();
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, xml, "utf8");
  return outputPath;
};

const syncPublicNewsSitemap = () =>
  writeNewsSitemapFile(path.join(__dirname, "public", "news-sitemap.xml"));

const createNewsSitemapPlugin = () => ({
  name: "hook-generate-news-sitemap",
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
  name: "hook-generate-route-html",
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
    // Keep unmatched client routes separate from the prerendered homepage.
    // A hosting provider can serve the 404 document with an actual 404 status.
    const shell = buildClientShell(baseHtml);
    fs.writeFileSync(path.join(outputDir, "app.html"), shell, "utf8");
    const notFound = shell
      .replace(/<title>.*?<\/title>/i, "<title>Page not found | MobilesX</title>")
      .replace('<div id="root"></div>', '<div id="root"><main><h1>Page not found</h1><a href="/">Return to MobilesX</a></main></div>');
    fs.writeFileSync(path.join(outputDir, "404.html"), notFound, "utf8");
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
        routePath.replace(/^\/+/, ""),
        "index.html",
      );
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, html, "utf8");
      generatedCount += 1;
    }

    const redirects = legacyRoutes(uniqueRoutes.filter(shouldIncludeInSitemap), catalogLinks, feedComparisonAliases);
    fs.writeFileSync(path.join(outputDir, "_redirects"), cloudflareRedirects(redirects, uniqueRoutes));
    for (const [from, to] of redirects) {
      const directory = path.join(outputDir, from);
      fs.mkdirSync(directory, { recursive: true });
      const output = path.join(directory, "index.html");
      if (to === PHONE_FINDER_PATH || to === "/compare" || to.startsWith("/compare/")) {
        fs.copyFileSync(path.join(outputDir, to, "index.html"), output);
      } else {
        fs.writeFileSync(output, legacyHtml(to, SITE_ORIGIN), "utf8");
      }
    }
    console.log(`[route-html] Generated ${generatedCount} route HTML files and ${redirects.size} legacy redirects.`);
  },
});

const resolveSeo = (routePath) => {
  if (routePath === PHONE_FINDER_PATH) {
    return { ...PHONE_FINDER_SEO, robots: DEFAULT_INDEX_ROBOTS, keywords: "" };
  }
  const canonicalPath = toCanonicalPath(routePath);
  const listing = readListing(canonicalPath);
  if (listing) {
    const meta = listingSeo(listing, smartphoneBrands, new Date(), catalogLinks.get(canonicalPath)?.length);
    return {
      ...meta, canonicalPath, robots: DEFAULT_INDEX_ROBOTS,
      keywords: meta.heading + ", mobile price comparison india, compare smartphone specs",
    };
  }
  const smartphoneDetailName = (() => {
    const name = extractDetailSlugName(
      canonicalPath,
      "/smartphones/",
      stripSmartphoneSeoSuffix,
    );
    const tail = canonicalPath.startsWith("/smartphones/")
      ? canonicalPath.slice("/smartphones/".length)
      : "";
    if (SMARTPHONE_LIST_SLUGS.has(tail.toLowerCase())) return "";
    return name;
  })();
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
      title: "MobilesX: Compare Smartphones, TVs & Gadgets in India",
      description:
        "MobilesX is an AI-powered platform to discover and compare smartphones, TVs, laptops and gadgets in India with latest prices, detailed specs, reviews, comparisons, tech news and AI summaries.",
      keywords: `hook, best gadget comparison site, mobile price comparison india, compare laptops smartphones tvs, latest smartphones in india ${CURRENT_YEAR}, best smartphones in ${CURRENT_YEAR}, latest laptops in india ${CURRENT_YEAR}, latest smart tvs in india ${CURRENT_YEAR}, new launch and trending gadgets, top selling gadgets india, compare specs`,
    },
    {
      test: () => Boolean(smartphoneDetailName),
      title: `${smartphoneDetailName} Price in India, Specs & Features (${CURRENT_MONTH_SHORT_YEAR}) | MobilesX`,
      description: `Discover the ${smartphoneDetailName} price in India, detailed specs, features, variants, reviews, comparisons and AI summary insights. Find its key strengths and compare it with similar smartphones on MobilesX.`,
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
        "Browse newly launched smart TVs in India with updated prices, display specifications, screen sizes, and store availability on MobilesX.",
      keywords: `latest smart tvs in india ${CURRENT_YEAR}, new tv launches india, latest tv prices, compare smart tv specs`,
    },
    {
      test: () => tvListingRoute?.type === "feature",
      title: `Best ${tvListingRoute?.feature?.id === "ultra-hd-4k" ? "4K" : tvListingRoute?.feature?.id === "smart-tv" ? "Smart" : tvListingRoute?.feature?.seoName || ""} TVs in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`,
      description: `Browse the best ${tvListingRoute?.feature?.seoName || ""} TVs in India with updated prices, display specifications, screen sizes, smart features, and store availability on MobilesX.`,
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
      test: () => Boolean(laptopListingRoute),
      title: laptopListingSeo.title,
      description: laptopListingSeo.description,
      keywords: `laptops, latest laptops in india ${CURRENT_YEAR}, laptop prices list ${CURRENT_YEAR}, compare laptops india, laptop comparison site, laptop compare specs, gaming laptops india, student laptops india, productivity laptops, vacuum cooler laptop and phone`,
    },
    {
      test: (p) => p.startsWith("/tvs"),
      title: `Best TVs in India (${CURRENT_MONTH_LONG_YEAR}) | MobilesX`,
      description:
        "Browse the best TVs in India ranked using buyer interest, trend momentum, and freshness signals. Compare screen sizes, specifications, variant pricing, and store availability on MobilesX.",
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
      test: (p) => p === "/popular-comparisons",
      title: "Popular Smartphone Comparisons in India | MobilesX",
      description:
        "Explore popular smartphone comparisons and compare specifications, features, and important differences side by side.",
      keywords:
        "popular smartphone comparisons, compare smartphones india, smartphone specifications comparison, compare phone features",
    },
    {
      test: (p) => p.startsWith("/compare"),
      title: publishedCompareRouteMeta.get(canonicalPath)?.title || buildCompareSeoTitle(compareNames),
      description: publishedCompareRouteMeta.get(canonicalPath)?.description || buildCompareSeoDescription(compareNames),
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
        "Apply for frontend, backend, content developer, and fullstack opportunities at MobilesX through a simple step-by-step application form.",
      keywords:
        "careers at hook, frontend jobs, backend jobs, fullstack jobs, content developer jobs, tech careers",
    },
    {
      test: (p) => p.startsWith("/about"),
      title: "About MobilesX | Technology Research and Comparisons",
      description:
        "Learn about MobilesX, our mission, and how we help users compare technology products with structured and transparent information.",
      keywords:
        "about hook, product comparison platform, technology discovery, gadget research platform",
    },
    {
      test: (p) => p.startsWith("/contact"),
      title: "Contact MobilesX | Support, Corrections and Partnerships",
      description:
        "Contact MobilesX for product support, partnerships, and press queries. Reach the team through verified contact channels.",
      keywords:
        "contact hook, support hook, partnerships, press inquiries, hook contact details",
    },
    {
      test: (p) => p.startsWith("/privacy-policy"),
      title: "Privacy Policy | MobilesX",
      description:
        "Read the MobilesX Privacy Policy to understand how we collect, use and protect your information and how you can control your privacy.",
      keywords:
        "privacy policy, data privacy, hook policy, personal data rights",
    },
    {
      test: (p) => p.startsWith("/terms"),
      title: "Terms and Conditions | MobilesX",
      description:
        "Read the MobilesX terms of use covering platform usage, content accuracy, and service limitations.",
      keywords: "terms of use, hook terms, website terms, usage policy",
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
      keywords: "hook account, user account, login, signup, wishlist",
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

const toSitemapLastmod = (value, fallback) => {
  if (!value) return fallback;
  const date = parseNewsDate(value);
  if (!date || date.getTime() > Date.now()) return fallback;
  return date.toISOString().slice(0, 10);
};

const getRouteSitemapLastmod = (routePath = "/", fallbackDate = "") => {
  const normalizedRoute = normalizePath(routePath);

  if (normalizedRoute.startsWith("/news/")) {
    const meta = publishedNewsRouteMeta.get(normalizedRoute);
    return toSitemapLastmod(meta?.updatedAt || meta?.publishedAt, fallbackDate);
  }

  if (normalizedRoute.startsWith("/compare/")) {
    const meta = publishedCompareRouteMeta.get(normalizedRoute);
    return toSitemapLastmod(meta?.updatedAt, fallbackDate);
  }

  return toSitemapLastmod(catalogRows.get(normalizedRoute)?.updated_at, fallbackDate);
};

const getComparePageFromPayload = (canonicalPath = "", preloadedApiPayload) => {
  const slug = getSingleSegmentRouteTail(canonicalPath, "/compare");
  if (!slug) return null;

  const page =
    preloadedApiPayload?.byUrl?.[buildCompareResolveEndpoint(slug)]?.page ||
    null;
  const items = Array.isArray(page?.items) ? page.items.filter(Boolean) : [];
  if (!page || items.length < 2 || items.length > 3) return null;

  const resolvedPath = siteComparisonPath(page.route_path || `/compare/${slug}`);
  if (resolvedPath !== normalizePath(canonicalPath)) return null;

  return {
    ...page,
    items: items.map((item) => ({
      ...item,
      detail_path: productsById.get(String(item.product_id))?.path || "/smartphones",
    })),
  };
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

const collectionPaths = new Set();
function prepareCatalogLinks(routes, shared) {
  smartphoneBrands = getPreloadedRows(shared, API_BASE_URL + "/brand", ["brands"]);
  const mappedFeed = (endpoint, keys) => {
    const rows = getPreloadedRows(shared, API_BASE_URL + endpoint, keys);
    return [...new Set(rows.map((row) => productsById.get(String(resolveProductId(row)))).filter(Boolean))];
  };
  for (const route of routes) {
    if (products.has(route)) continue;
    const phone = route.startsWith("/smartphones") || route === "/trending/smartphones";
    if (!phone && !route.startsWith("/tvs") && route !== "/trending/tvs") continue;
    const group = phone ? "smartphones" : "tvs";
    let items = [...catalogRows.keys()].filter((path) => path.startsWith("/" + group + "/"))
      .map((path) => products.get(path));
    const slug = route.split("/").at(-1);
    if (route.startsWith("/trending/")) {
      items = mappedFeed("/public/trending/" + group + "?limit=120", [group, "trending"]);
    } else if (route === "/smartphones/filter/new" || route === "/tvs/latest") {
      items = mappedFeed("/public/new/" + group, ["new", group]);
    } else if (route === "/smartphones/upcoming") {
      items = mappedFeed("/public/upcoming/smartphones", ["upcoming", group]);
    } else if (brand5gRoutes.has(route)) {
      items = brand5gRoutes.get(route);
    } else if (route.startsWith("/smartphones/brand/")) {
      items = items.filter(({brand}) => buildSmartphoneBrandPath(brand) === route);
    } else if (route.startsWith("/smartphones/feature/")) {
      const feature = SMARTPHONE_FEATURE_CATALOG.find((entry) => entry.id === slug);
      items = items.filter(({path}) => feature?.match(catalogRows.get(path)));
    } else if (route.startsWith("/smartphones/filter/")) {
      const range = readListing(route)?.filters.priceRange;
      if (range) {
        items = items.flatMap(item => {
          const prices = item.prices.length ? item.prices.map(option => option.amount) : [item.price];
          const matching = prices.filter(price => price > 0 && price >= range.min &&
            (slug.startsWith("above-") || price <= range.max));
          return matching.length ? [{ ...item, price: Math.min(...matching) }] : [];
        });
      }
    } else if (route.startsWith("/tvs/features/")) {
      items = items.flatMap(item => {
        const row = catalogRows.get(item.path);
        if (!matchesTvFeatureRoute(row, slug)) return [];
        if (!["large-screen", "high-refresh-rate"].includes(slug) || !row.variants_json?.length) return [item];
        const variants_json = row.variants_json.filter(v => matchesTvVariant(row, v, slug));
        const match = describeProduct({ ...row, variants_json, best_price: null, price: null }, item.path);
        return [{ ...item, price: match.price, prices: match.prices }];
      });
    } else if (route === "/tvs") {
      items.push(...[...products.values()].filter((item) => !item.phone && !catalogRows.has(item.path)));
    }
    catalogLinks.set(route, items);
    collectionPaths.add(route);
  }
}

const mainNavigation = [
  ["/smartphones", "Smartphones"], [PHONE_FINDER_PATH, "Phone Finder"], ["/compare", "Compare"],
  ["/popular-comparisons", "Popular comparisons"], ["/tvs", "TVs"], ["/news", "News"],
  ["/networking", "Networking"], ["/about", "About MobilesX"], ["/contact", "Contact"],
  ["/careers", "Careers"], ["/privacy-policy", "Privacy policy"], ["/terms", "Terms of use"],
].map(([path, name]) => ({path, name}));

function collectionLabel(path) {
  const slug = path.split("/").at(-1);
  if (path.startsWith("/tvs/features/")) return TV_FEATURE_ROUTE_META[slug]?.name || toReadableTitleFromSlug(slug);
  if (path.startsWith("/smartphones/brand/")) return catalogLinks.get(path)?.[0]?.brand || toReadableTitleFromSlug(slug);
  return SMARTPHONE_FILTER_SEO[slug]?.label || SMARTPHONE_FEATURE_ROUTE_META[slug]?.name
    || TV_FEATURE_ROUTE_META[slug]?.name || toReadableTitleFromSlug(slug);
}

function finderPage(payload) {
  const catalog = catalogLinks.get("/smartphones").map(item => catalogRows.get(item.path) || item);
  const trending = getPreloadedRows(payload, API_BASE_URL + TRENDING_PHONES_ENDPOINT, ["smartphones", "trending", "data"]);
  const models = finderModels(catalog, trending).slice(0, FINDER_PAGE_SIZE);
  return { catalog, trending, models };
}

function renderDiscovery(path, renderedHtml, comparisonDirectory, payload) {
  if (path === PHONE_FINDER_PATH) {
    const { catalog, trending, models } = finderPage(payload);
    const results = renderLinks("Phone results", models, escapeHtml);
    // Keep this list with the results so React replaces it when the catalog changes.
    const list = models.length ? `<script type="application/ld+json">${finderListJson(models)}</script>` : "";
    return results + list + renderToStaticMarkup(createElement(StaticRouter, { location: path },
      createElement(PhoneFinderBrowse, {
        catalog, trending,
        searches: getPreloadedRows(payload, API_BASE_URL + MOST_SEARCHED_PHONES_ENDPOINT, ["smartphones", "trending", "data"]),
        highlights: payload?.byUrl?.[API_BASE_URL + "/public/smartphones/highlights"],
      }),
    ));
  }
  if (path === "/popular-comparisons") {
    return renderToStaticMarkup(createElement(ComparisonDirectory, { entries: comparisonDirectory }));
  }
  const section = (heading, items) => renderLinks(heading, items, escapeHtml);
  const links = (route) => catalogLinks.get(route) || [];
  const directory = (prefix) => [...collectionPaths].filter((route) => route.startsWith(prefix))
    .map((path) => ({ path, name: collectionLabel(path) }));
  const comparisons = [...publishedCompareRouteMeta].map(([path, meta]) => ({
    path, name: meta.title || extractCompareRouteNames(path).join(" vs "),
  }));
  const articles = [...publishedNewsRouteMeta].map(([path, meta]) => ({ path, name: meta.title || toReadableTitleFromSlug(getNewsSlugFromPath(path)) }));
  const sections = [];
  const company = mainNavigation.filter(item => ["/about", "/careers", "/contact", "/privacy-policy", "/terms"].includes(item.path));
  if (company.some(item => item.path === path)) {
    sections.push(section("MobilesX", company.filter(item => item.path !== path)));
  }
  if (path === "/") {
    sections.push(section("Explore MobilesX", mainNavigation),
      section("Trending phones", links("/trending/smartphones").slice(0, 8)),
      section("New launches", links("/smartphones/filter/new").slice(0, 6)),
      section("Popular comparisons", comparisons.slice(0, 6)),
      section("Trending smart TVs", links("/trending/tvs").slice(0, 6)),
      section("Latest tech news", articles.slice(0, 5)));
  }
  if (catalogLinks.has(path)) {
    sections.push(section(path.includes("smartphones") ? "Smartphones and prices" : "TVs and prices", links(path)));
  }
  if (path === "/compare" || (catalogLinks.has(path) && path.includes("smartphones") && path !== "/smartphones/upcoming")) {
    sections.push(section("Find a phone by budget and features", [
      { path: PHONE_FINDER_PATH, name: "Open Phone Finder" },
    ]));
  }
  if (path === "/smartphones") {
    sections.push(section("Trending phones", links("/trending/smartphones").slice(0, 5)),
      section("Latest phones", links("/smartphones/filter/new").slice(0, 5)));
    sections.push(section("Browse phones", [
      { path: "/trending/smartphones", name: "Trending smartphones" },
      { path: "/smartphones/upcoming", name: "Upcoming phones" },
      ...directory("/smartphones/filter/"),
    ]), section("Browse by brand", directory("/smartphones/brand/").filter((link) => !brand5gRoutes.has(link.path))),
    section("Browse by feature", directory("/smartphones/feature/")));
  }
  if (brand5gRoutes.has(path + "/feature/5g")) {
    sections.push(section("Browse by network", [
      { path: path + "/feature/5g", name: collectionLabel(path) + " with 5G" },
    ]));
  }
  if (path === "/tvs") sections.push(section("Browse TVs", [
    { path: "/trending/tvs", name: "Trending TVs" }, { path: "/tvs/latest", name: "Latest TVs" },
    ...directory("/tvs/features/"),
  ]));
  if (path === "/networking") sections.push(section("Browse networking", [
    { path: "/trending/networking", name: "Trending networking devices" },
  ]));
  if (path === "/compare") {
    sections.push(section("Compare phones", comparisons.slice(0, 10)));
  }
  if (["/smartphones/upcoming", "/networking", "/trending/networking"].includes(path) && !links(path).length) {
    sections.push(section("Explore more devices", mainNavigation.filter((item) => item.path !== path).slice(0, 6)));
  }
  if (path === "/news") sections.push(section("More news", articles.filter((article) => !renderedHtml.includes('href="' + escapeHtml(article.path) + '"'))));
  return sections.join("");
}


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

  const product = products.get(canonicalPath);
  if (product) return deviceSchemas(product, seo);
  if (canonicalPath === PHONE_FINDER_PATH) {
    return [
      createBreadcrumbSchema(buildCrumbs(canonicalPath).map(({ label, path }) => ({ label, url: path }))),
      createWebApplicationSchema({
        name: seo.title, description: seo.description, url: canonicalUrl,
        applicationCategory: PHONE_FINDER_SEO.applicationCategory,
      }),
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

  if (canonicalPath.startsWith("/compare")) {
    const comparePage = getComparePageFromPayload(
      canonicalPath,
      preloadedApiPayload,
    );
    const compareLabel = buildCompareHeading(
      comparePage?.items.map((item) => item.product_name || item.name) || extractCompareRouteNames(canonicalPath),
    );
    const schemas = [
      createBreadcrumbSchema([
        { label: "Home", url: toCanonicalPageUrl("/", SITE_ORIGIN) },
        { label: "Compare", url: toCanonicalPageUrl("/compare", SITE_ORIGIN) },
        ...(canonicalPath === "/compare"
          ? []
          : [{ label: compareLabel, url: canonicalUrl }]),
      ]),
      createWebApplicationSchema({
        name: seo.title,
        description: seo.description,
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
          name: seo.title,
          url: canonicalUrl,
          description: seo.description,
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
        contactPoints: mobileXContactChannels,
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

  if (catalogLinks.has(canonicalPath)) {
    const items = catalogLinks.get(canonicalPath).map(({name, path, image}) => ({ name, url: path, image }));
    return [
      createCollectionSchema({ name: seo.title, description: seo.description, url: canonicalUrl }),
      ...(items.length ? [createItemListSchema({ name: seo.title, url: canonicalUrl, items })] : []),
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
      ...(items.length ? [createItemListSchema({ name: seo.title, url: canonicalUrl, items })] : []),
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
            : "/smartphones";
    const items = buildItemListFromRows(rows, {
      basePath,
      toDetailSlug:
        basePath === "/smartphones"
          ? (slug) => toSmartphoneSeoSlug(slug)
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
      ...(items.length ? [createItemListSchema({ name: seo.title, url: canonicalUrl, items })] : []),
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

const replaceMetaTag = (html, regex, tag) =>
  regex.test(html)
    ? html.replace(regex, tag)
    : html.replace("</head>", `${tag}\n</head>`);

const escapeInlineJson = (value) =>
  JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");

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
  const entries = Array.isArray(schemas) ? schemas : [schemas];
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

  const seo = resolveSeo(canonicalPath);
  const names = page.items.map(
    (item) => item.product_name || item.name || "Compared product",
  );
  const heading = buildCompareHeading(names);
  const description = stripMarkupForSeo(seo.description);
  const devices = page.items.map((item) => productsById.get(String(item.product_id)));
  const priceSummary = comparisonPriceSummary(page.items);
  const attributes = [...new Set(devices.flatMap((device) => (device?.specs || []).map(([key]) => key)))];
  const rows = attributes.map((key) => {
    const cells = devices.map((device) => device?.specs.find(([name]) => name === key)?.[1]);
    if (cells.filter(Boolean).length < 2) return "";
    return '<tr><th scope="row">' + escapeHtml(key) + '</th>' +
      cells.map((value) => "<td>" + escapeHtml(value || "Not listed") + "</td>").join("") + "</tr>";
  }).join("");
  const specTable = rows ? '<div class="mt-6 overflow-x-auto" tabindex="0" role="region" aria-label="Key specifications"><table class="w-full text-left"><caption>Key specifications</caption>' +
    '<thead><tr><th scope="col">Specification</th>' +
    names.map((name) => '<th scope="col">' + escapeHtml(name) + "</th>").join("") +
    "</tr></thead><tbody>" + rows + "</tbody></table></div>" : "";
  const productCards = page.items
    .map((item, index) => {
      const name = stripMarkupForSeo(
        item.product_name || item.name || `Product ${index + 1}`,
      );
      const brand = stripMarkupForSeo(item.brand_name || "");
      const productType = stripMarkupForSeo(item.product_type || "device");
      const detailUrl = item.detail_path
        ? toCanonicalPageUrl(item.detail_path, SITE_ORIGIN)
        : toCanonicalPageUrl("/smartphones", SITE_ORIGIN);
      const image = item.image_url
        ? `<img src="${escapeHtml(toAbsoluteAssetUrl(item.image_url))}" alt="${escapeHtml(name)}" loading="${index === 0 ? "eager" : "lazy"}" class="mx-auto h-28 sm:h-40 w-full object-contain" />`
        : "";

      return `<article class="min-w-0 rounded-xl border border-slate-200 bg-white p-2 text-center sm:p-5">
  <a href="${escapeHtml(detailUrl)}" class="block text-slate-950 hover:text-blue-700">
    ${image}
    <h2 class="mt-3 break-words text-sm font-bold sm:text-lg">${escapeHtml(name)}</h2>
    <p class="mt-2 text-sm text-slate-600">${escapeHtml(
      [brand, productType].filter(Boolean).join(" · "),
    )}</p>
    <p class="mt-2 font-bold text-blue-700">${escapeHtml(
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
      <a href="/compare" class="hover:text-blue-700">Compare</a>
      <span aria-hidden="true"> / </span>
      <span aria-current="page">${escapeHtml(names.join(" vs "))}</span>
    </nav>
    <header class="mt-6 max-w-5xl">
      <p class="text-xs font-bold uppercase tracking-wider text-blue-700">Device comparison</p>
      <h1 class="mt-3 text-xl font-bold leading-tight tracking-tight sm:text-3xl">${escapeHtml(heading)}</h1>
      <p class="mt-4 text-lg leading-8 text-slate-600">${escapeHtml(description)}</p>
    </header>
    <section aria-label="Products in this comparison" class="mt-5 grid gap-2 sm:gap-4 ${names.length === 2 ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-3"}">
      ${productCards}
    </section>
    ${priceSummary ? `<section class="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 class="text-2xl font-bold">Price comparison</h2>
      <p class="mt-3 leading-7 text-slate-700">${escapeHtml(priceSummary)}</p>
    </section>` : ""}
    ${specTable}
  </section>
</main>`;
};

const injectCompareRouteContent = (html, routePath, preloadedApiPayload) => {
  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  if (!canonicalPath.startsWith("/compare/")) return html;

  const emptyRootPattern = /<div\s+id=["']root["'][^>]*>\s*<\/div>/i;
  if (!emptyRootPattern.test(html)) return html;

  const markup = buildCompareDetailPrerenderMarkup(
    canonicalPath,
    preloadedApiPayload,
  );
  // Constrain images and table widths before the client styles load.
  const initialStyles = `<style>
    [data-compare-prerendered] { font: 15px/1.5 system-ui,sans-serif; color:#112341; overflow-wrap:anywhere }
    [data-compare-prerendered] > section { max-width:1280px; margin:auto; padding:20px 12px }
    [data-compare-prerendered] h1 { font-size:clamp(20px,3vw,30px); line-height:1.25 }
    [data-compare-prerendered] section[aria-label] { display:grid; grid-auto-flow:column; grid-auto-columns:minmax(0,1fr); gap:8px; margin-top:16px }
    [data-compare-prerendered] article { text-align:center; padding:12px 4px; border:1px solid #dbe5f5; border-radius:12px; background:white }
    [data-compare-prerendered] article a { text-decoration:none; color:inherit }
    [data-compare-prerendered] article h2 { font-size:clamp(14px,2vw,18px) }
    [data-compare-prerendered] article img { width:100%; height:clamp(104px,19vw,160px); object-fit:contain }
    [data-compare-prerendered] article p:last-child { font-weight:700; color:#104ad9 }
    [data-compare-prerendered] [role=region] { overflow-x:auto }
    [data-compare-prerendered] table { border-collapse:collapse; width:100%; text-align:left }
    [data-compare-prerendered] :is(th,td) { min-width:95px; padding:8px; border:1px solid #dbe5f5 }
  </style>`;
  return html.replace("</head>", initialStyles + "</head>")
    .replace(emptyRootPattern, () => `<div id="root">${markup}</div>`);
};

const formatNewsPrerenderDate = (value = "") => {
  const date = parseNewsDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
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
  );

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
    .filter((item) => item?.slug && item.slug !== blog.slug)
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
        <img src="${escapeNewsHtml(toAbsoluteAssetUrl(blog.hero_image))}" alt="${escapeNewsHtml(blog.hero_image_alt || articleSeo.headline)}" fetchpriority="high" width="1200" height="675" class="h-auto aspect-[16/9] w-full rounded-xl object-cover" />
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
      <a href="/news" class="hover:text-blue-700">News</a>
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

const getListingPrerenderRows = (canonicalPath, payload) => {
  const candidates = [];
  if (canonicalPath.startsWith("/trending/")) {
    const category = canonicalPath.split("/")[2] || "smartphones";
    candidates.push(`${API_BASE_URL}/public/trending/${category}?limit=120`);
  } else if (canonicalPath.startsWith("/smartphones")) {
    const listingRoute = parseSmartphoneListingPath(canonicalPath);
    if (listingRoute?.upcoming || canonicalPath.includes("/upcoming")) {
      candidates.push(`${API_BASE_URL}/public/upcoming/smartphones`);
    } else if (
      listingRoute?.filter === "new" ||
      canonicalPath.includes("/filter/new")
    ) {
      candidates.push(`${API_BASE_URL}/public/new/smartphones`);
    }
    candidates.push(
      `${API_BASE_URL}/smartphones?page=1&limit=20`,
      `${API_BASE_URL}/smartphones`,
    );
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
  const rows = catalogLinks.has(canonicalPath) ? [] : getListingPrerenderRows(canonicalPath, payload);
  const isSmartphoneRoute =
    canonicalPath.startsWith("/smartphones") ||
    canonicalPath === "/trending/smartphones";
  const isNetworkingRoute = canonicalPath === "/trending/networking";
  const basePath = isSmartphoneRoute
    ? "/smartphones"
    : isNetworkingRoute
      ? "/networking"
      : canonicalPath === "/networking" || isNetworkingRoute
        ? "/networking"
        : "/tvs";
  const links = buildItemListFromRows(rows, {
    basePath,
    toDetailSlug: isSmartphoneRoute
      ? (slug) => toSmartphoneSeoSlug(slug)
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
  const productLinks = catalogLinks.has(canonicalPath) ? "" : links
    .map(
      (item) =>
        `<li><a href="${escapeHtml(item.url)}" class="font-semibold text-slate-800 hover:text-blue-700">${escapeHtml(item.name)}</a></li>`,
    )
    .join("\n");

  return `<main data-listing-prerendered="true" class="min-h-screen bg-white text-slate-950">
  <section class="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-5 text-sm text-slate-500">
      <a href="/" class="hover:text-blue-700">Home</a>
      <span aria-hidden="true"> / </span>
      <span aria-current="page">${escapeHtml(seo.heading || seo.title.replace(/\s*\|\s*MobilesX$/, ""))}</span>
    </nav>
    <header class="max-w-4xl">
      <h1 class="text-4xl font-black tracking-tight text-slate-950">${escapeHtml(seo.heading || seo.title.replace(/\s*\([^)]*\)\s*\|\s*MobilesX$/, ""))}</h1>
      <p class="mt-4 text-lg leading-8 text-slate-600">${escapeHtml(seo.intro || seo.description)}</p>
    </header>
    ${productLinks ? `<section aria-label="Featured products" class="mt-8"><h2 class="text-2xl font-bold text-slate-950">Explore ${isSmartphoneRoute ? "smartphones" : isNetworkingRoute ? "networking devices" : "TVs"}</h2><ul class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${productLinks}</ul></section>` : ""}
  </section>
</main>`;
};

const injectListingRouteContent = (html, routePath, payload) => {
  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  const isPopularComparisonsRoute = canonicalPath === "/popular-comparisons";
  const isListingRoute =
    canonicalPath.startsWith("/smartphones") ||
    canonicalPath.startsWith("/tvs") ||
    canonicalPath === "/networking" ||
    canonicalPath === "/trending/smartphones" ||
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

const buildProductPrerenderMarkup = (canonicalPath) => {
  const product = products.get(canonicalPath);
  const isSmartphone = canonicalPath.startsWith("/smartphones/");
  const productName = product?.name || (isSmartphone
    ? getSmartphoneDetailName(canonicalPath)
    : getTvDetailName(canonicalPath));
  const seo = resolveSeo(canonicalPath);
  const categoryPath = isSmartphone ? "/smartphones" : "/tvs";
  const categoryLabel = isSmartphone ? "Smartphones" : "TVs";

  // A direct visit can request this model without waiting for the full catalogue.
  const id = Number(product?.id);
  const productId = isSmartphone && Number.isSafeInteger(id) && id > 0 ? ` data-product-id="${id}"` : "";
  return `<main data-product-prerendered="true"${productId} class="mx-product-preview">
  <article>
    <nav aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span>
      <a href="${categoryPath}">${categoryLabel}</a><span aria-hidden="true">/</span>
      <span aria-current="page">${escapeHtml(productName)}</span>
    </nav>
    ${product ? renderProductDetails(product, escapeHtml)
      : `<h1>${escapeHtml(productName)}</h1><p>${escapeHtml(seo.description)}</p>`}
    <nav aria-label="Related product navigation">
      <a href="${categoryPath}">Browse all ${categoryLabel.toLowerCase()}</a>
      <a href="/popular-comparisons">Compare popular devices</a>
    </nav>
  </article>
</main>`;
};

const injectProductRouteContent = (html, routePath) => {
  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  const smartphoneSlug = getSingleSegmentRouteTail(
    canonicalPath,
    "/smartphones",
  );
  const tvSlug = getSingleSegmentRouteTail(canonicalPath, "/tvs");
  const isSmartphoneDetail =
    Boolean(smartphoneSlug) && !SMARTPHONE_LIST_SLUGS.has(smartphoneSlug);
  const isTvDetail = Boolean(tvSlug) && !getTvListingRouteMeta(canonicalPath);
  if (!isSmartphoneDetail && !isTvDetail) return html;

  const emptyRootPattern = /<div\s+id=["']root["'][^>]*>\s*<\/div>/i;
  if (!emptyRootPattern.test(html)) return html;
  return html.replace(
    emptyRootPattern,
    `<div id="root">${buildProductPrerenderMarkup(canonicalPath)}</div>`,
  );
};

const PUBLIC_STATIC_PRERENDER_CONTENT = {
  [PHONE_FINDER_PATH]: { heading: "Phone Finder", description: PHONE_FINDER_SEO.description },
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
  "/compare": {
    heading: buildCompareHeading(),
    description: buildCompareSeoDescription(),
  },
};

const injectPublicStaticRouteContent = (html, routePath) => {
  const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
  const content = PUBLIC_STATIC_PRERENDER_CONTENT[canonicalPath];
  if (!content) return html;

  const emptyRootPattern = /<div\s+id=["']root["'][^>]*>\s*<\/div>/i;
  if (!emptyRootPattern.test(html)) return html;
  if (canonicalPath === PHONE_FINDER_PATH) {
    return html.replace(emptyRootPattern, () => `<div id="root"><main class="hooks-smartphone-finder-page bg-white" data-static-prerendered="true"><div class="pf pf-wrap">
      <h1>${escapeHtml(content.heading)}</h1><p>${escapeHtml(content.description)}</p></div>
    </main></div>`);
  }
  return html.replace(
    emptyRootPattern,
    `<div id="root"><main data-static-prerendered="true" class="min-h-screen bg-white text-slate-950"><section class="mx-auto max-w-[1120px] px-4 py-8 sm:px-6 lg:px-8"><nav aria-label="Breadcrumb" class="mb-5 text-sm text-slate-500"><a href="/" class="hover:text-blue-700">Home</a><span aria-hidden="true"> / </span><span aria-current="page">${escapeHtml(content.heading)}</span></nav><header class="max-w-4xl"><h1 class="text-4xl font-black tracking-tight text-slate-950">${escapeHtml(content.heading)}</h1><p class="mt-4 text-lg leading-8 text-slate-600">${escapeHtml(content.description)}</p></header></section></main></div>`,
  );
};

const applySeoToHtml = (html, routePath) => {
  const seo = resolveSeo(routePath);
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
    `<meta name="description" content="${escapeHtml(seo.description)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']keywords["'][^>]*>/i,
    `<meta name="keywords" content="${escapeHtml(seo.keywords)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:title["'][^>]*>/i,
    `<meta property="og:title" content="${escapeHtml(seo.title)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:description["'][^>]*>/i,
    `<meta property="og:description" content="${escapeHtml(seo.description)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+property=["']og:url["'][^>]*>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']twitter:title["'][^>]*>/i,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}">`,
  );
  next = replaceMetaTag(
    next,
    /<meta\s+name=["']twitter:description["'][^>]*>/i,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}">`,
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
    `<meta name="description" content="${escapeHtml(articleSeo.description)}">`,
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

// Helmet must own the initial tags in both the multiline client template
// and the generated pages so navigation replaces them instead of appending.
const markHelmetTags = (html) => html.replace(
  /<(?:link\s+rel="canonical"|meta\s+(?:name="(?:robots|description|keywords|viewport|twitter:[^"]+)"|property="(?:og|article):[^"]+"))[^>]*>/gi,
  (tag) => /\sdata-rh=/i.test(tag) ? tag : tag.replace(/\s*\/?\s*>$/, ' data-rh="true">'),
);

const buildClientShell = (html) => markHelmetTags(
  html.replace("</head>", '<meta name="robots" content="noindex, follow"></head>'),
);

const processRouteHtml = (html, routePath, preloadedApiPayload, guides, directory) => {
  const normalizedRoute = normalizePath(routePath || "/");
  let nextHtml = applySeoToHtml(html, normalizedRoute);
  if (normalizedRoute === "/") {
    nextHtml = nextHtml.replace("</head>",
      '<link rel="preload" as="image" href="/home/pixel-10.png" fetchpriority="high" /></head>');
  }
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

  // Use API data to render public content, never serialize the raw API map
  // into the static page. The client obtains its own encrypted responses.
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

  nextHtml = injectProductRouteContent(nextHtml, normalizedRoute);

  nextHtml = injectPublicStaticRouteContent(nextHtml, normalizedRoute);
  const discovery = renderDiscovery(normalizedRoute, nextHtml, directory, preloadedApiPayload);
  if (discovery) nextHtml = nextHtml.replace("</main>", () => discovery + "</main>");
  const guide = guides.get(normalizedRoute);
  if (guide) {
    const markup = renderToStaticMarkup(createElement(BuyingGuide, { guide }));
    nextHtml = nextHtml.replace("</main>", () => guide.phoneLinks ? markup + "</main>" : "</main>" + markup);
  }
  const image = normalizedRoute === PHONE_FINDER_PATH
    ? PHONE_FINDER_SEO.image.url : products.get(normalizedRoute)?.image;
  const preview = image || (/property="og:image"\s+content="[^"]+"/i.test(nextHtml)
    ? null : SITE_ORIGIN + "/asset/mobilesx-share.png");
  if (preview) {
    for (const [attribute, key] of [["property", "og:image"], ["name", "twitter:image"]]) {
      nextHtml = replaceMetaTag(nextHtml, new RegExp('<meta ' + attribute + '="' + key + '"[^>]*>', "i"),
        '<meta ' + attribute + '="' + key + '" content="' + escapeHtml(preview) + '">');
    }
  }
  if (normalizedRoute === PHONE_FINDER_PATH) {
    const { width, height, alt } = PHONE_FINDER_SEO.image;
    nextHtml = nextHtml.replace("</head>", () =>
      `<meta property="og:image:width" content="${width}"><meta property="og:image:height" content="${height}">` +
      `<meta property="og:image:alt" content="${escapeHtml(alt)}"><meta name="twitter:image:alt" content="${escapeHtml(alt)}"></head>`);
  }
  return markHelmetTags(nextHtml);
};

const usesSharedPreloadedPayload = (canonicalPath = "/") =>
  PRELOAD_CANONICAL_PATHS.has(canonicalPath) ||
  SMARTPHONE_FILTER_ROUTE_PATHS.has(canonicalPath) ||
  canonicalPath.startsWith("/tvs/features/") ||
  Boolean(
    parseSmartphoneListingPath(canonicalPath)?.canonicalPath &&
    canonicalPath !== "/smartphones",
  ) ||
  canonicalPath === "/compare";

export default defineConfig(async ({ command }) => {
  const directory = path.join(__dirname, "public");
  // Fail on a missing child rather than silently dropping published routes.
  const previous = fs.existsSync(path.join(directory, "sitemap.xml"))
    ? readSitemaps(directory, SITE_ORIGIN, { allowLegacy: true })
    : [];
  const prerenderRoutes = await getPrerenderRoutes(previous);
  const sharedPreloadedApiPayload = await fetchPreloadedApiPayload();
  prepareCatalogLinks(prerenderRoutes, sharedPreloadedApiPayload);
  const comparisonDirectory = prerenderRoutes
    .filter((path) => publishedCompareRouteMeta.has(path) && shouldIncludeInSitemap(path))
    .map((path) => {
      const phones = comparisonPhones(path, products);
      return {
        path, names: phones.map((phone) => phone.name),
        brands: phones.map((phone) => phone.brand || phone.name.split(" ")[0]),
      };
    })
    .sort((a, b) => a.names.join(" ").localeCompare(b.names.join(" "), "en-IN", { numeric: true }));
  if (command === "build") {
    syncPublicSitemap(prerenderRoutes, previous);
    syncPublicNewsSitemap();
  }

  const routePayloadCache = new Map();
  const getPreloadedPayloadForRoute = async (routePath) => {
    const canonicalPath = toCanonicalPath(normalizePath(routePath || "/"));
    if (routePayloadCache.has(canonicalPath)) {
      return routePayloadCache.get(canonicalPath);
    }

    const sharedPayload = (canonicalPath === PHONE_FINDER_PATH || usesSharedPreloadedPayload(canonicalPath))
      ? sharedPreloadedApiPayload
      : null;
    const routeSpecificPayload = await fetchRouteSpecificPreloadedPayload(
      canonicalPath,
      sharedPreloadedApiPayload,
    );
    const mergedPayload = mergePreloadedPayloads(
      sharedPayload,
      routeSpecificPayload,
    );

    if (
      canonicalPath.startsWith("/compare/") &&
      !getComparePageFromPayload(canonicalPath, mergedPayload)
    ) {
      throw new Error(
        `[compare-prerender] Refusing to emit ${canonicalPath} because its canonical comparison payload is unavailable.`,
      );
    }

    routePayloadCache.set(canonicalPath, mergedPayload);
    return mergedPayload;
  };
  // The first news feed is capped at 50. Reuse cached detail payloads for
  // archive headlines without altering sitemap dates or article metadata.
  const articles = new Map(publishedNewsRouteMeta);
  const missing = [...articles].filter(([, meta]) => !meta.title);
  for (let i = 0; i < missing.length; i += 4) {
    await Promise.all(missing.slice(i, i + 4).map(async ([path]) => {
      const payload = await getPreloadedPayloadForRoute(path);
      const seo = getNewsArticleSeo(path, payload);
      if (seo) articles.set(path, { title: seo.headline, publishedAt: seo.datePublished, category: seo.blog.category });
    }));
  }
  const guides = buildCatalogGuides({
    paths: prerenderRoutes.filter(shouldIncludeInSitemap),
    products, comparisons: publishedCompareRouteMeta, collections: catalogLinks,
    brandPath: buildSmartphoneBrandPath, articles,
    featureLabel(path) {
      const label = collectionLabel(path);
      if (path.startsWith("/smartphones/")) {
        const slug = path.split("/").at(-1);
        const feature = SMARTPHONE_FEATURE_ROUTE_META[slug];
        if (["high-camera", "long-battery", "fast-charging", "high-ram", "fingerprint"].includes(slug)) {
          return "Phones with " + feature.description;
        }
        return label + " phones";
      }
      if (label === "Smart TV") return "Smart TVs";
      if (label === "Google TV") return "Google TVs";
      if (label === '55"+ Screen') return "TVs 55 inches and larger";
      return "TVs with " + label;
    },
  });
  const processHtml = (html, routePath, payload) =>
    processRouteHtml(html, routePath, payload, guides, comparisonDirectory);

  return {
    // Use the same public URLs for comparison navigation and prerendering.
    define: {
      "import.meta.env.MX_COMPARE_PATHS": JSON.stringify(
        prerenderRoutes.filter((route) => route.startsWith("/compare/") && shouldIncludeInSitemap(route)).join(","),
      ),
      "import.meta.env.MX_TV_BRANDS": JSON.stringify([...new Set(
        [...products.values()].filter(item => item.category === "/tvs" && item.brand)
          .map(item => item.brand),
      )]),
      "import.meta.env.MX_PHONE_COUNTS": JSON.stringify(Object.fromEntries(
        [...catalogLinks].filter(([route]) => route.startsWith("/smartphones") || route === "/trending/smartphones")
          .flatMap(([route, items]) => {
            const entries = [[route, items.length]];
            if (/^\/smartphones\/brand\/[^/]+$/.test(route)) {
              const budget = items.filter(({price}) => price > 0 && price <= 20000);
              if (budget.length && budget.length < items.length) {
                entries.push([route + "?maxPrice=20000", budget.length]);
              }
            }
            return entries;
          }),
      )),
    },
    plugins: [
      react(),
      {
        name: "mobilesx-comparison-directory",
        resolveId(id) {
          if (id === "virtual:comparison-directory") return "\0" + id;
        },
        load(id) {
          if (id === "\0virtual:comparison-directory") return "export default " + JSON.stringify(comparisonDirectory);
        },
      },
      guidePlugin(guides),
      tailwindcss(),
      {
        name: "hooks-route-seo-dev",
        apply: "serve",
        async transformIndexHtml(html, ctx) {
          const rawPath = String(ctx?.originalUrl || ctx?.url || ctx?.path || "/")
            .split("?")[0]
            .split("#")[0];
          let currentPath = normalizePath(rawPath.replace(/\/index\.html$/, "/"));
          if (currentPath === LEGACY_PHONE_FINDER_PATH) currentPath = PHONE_FINDER_PATH;
          if (/^\/(?:tech\/)?compare(?:\/|$)/.test(currentPath)) {
            const path = siteComparisonPath(currentPath);
            currentPath = feedComparisonAliases.get(path) || path;
          }
          if (!prerenderRoutes.includes(currentPath)) return buildClientShell(html);
          const payload = await getPreloadedPayloadForRoute(currentPath);
          const slug = getNewsSlugFromPath(currentPath);
          if (slug && !getNewsArticleSeo(currentPath, payload)) {
            // Dev only. A partial response can contain related stories but no
            // article. Let React retry now and the prerenderer retry on reload.
            apiBodyCache.delete(buildNewsStoryEndpoint(slug));
            routePayloadCache.delete(toCanonicalPath(currentPath));
            return buildClientShell(html);
          }
          return processHtml(html, currentPath, payload);
        },
      },
      createStaticRouteHtmlPlugin({
        routes: prerenderRoutes,
        getPreloadedPayloadForRoute,
        processHtml,
      }),
      createNewsSitemapPlugin(),
    ],
    server: {
      port: 3000,
      host: true,
    },
    base: "/",
  };
});
