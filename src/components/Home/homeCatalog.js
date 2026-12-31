import { useEffect, useMemo, useState } from "react";
import { buildApiUrl } from "../../utils/apiUrl";
import { readPreloadedApiResponse } from "../../utils/preloadedApi";
import { fetchPublicJson } from "../../utils/publicJsonRequest";
import { parseSearchIntent } from "../../utils/searchQuery";
import { buildCanonicalComparePathFromDevices, compareRoutes } from "../../utils/compareRoutes";
import { buildPublicSmartphoneBrandPath, buildPublicSmartphoneFilterPath } from "../../utils/smartphoneListingRoutes";
import { resolveSmartphoneBadgeScore } from "../../utils/smartphoneBadgeScore";
import { selectPhoneBrands } from "../../utils/smartphoneDiscovery";
import {
  formatPrice, normalizeHomeProduct, normalizeComparison, productRowsFromPayload, safeText, uniqueProducts,
} from "./homeData";

export function useCatalogFeed(path) {
  const url = buildApiUrl(path);
  const [data, setData] = useState(() => readPreloadedApiResponse(url));
  const [loading, setLoading] = useState(!data);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (data) return;
    const controller = new AbortController();
    setLoading(true);
    fetchPublicJson(url, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => {
        // Other product feeds can still populate the page when one is offline.
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [url, data, attempt]);

  return { data, loading, retry: () => setAttempt((count) => count + 1) };
}

export function catalogProduct(row, type = "smartphones") {
  const product = normalizeHomeProduct(row, type);
  if (!product) return null;
  const variants = row.variants || row.variants_json || [];
  const first = Array.isArray(variants) ? variants[0] : null;
  const tv = product.type === "tvs";
  const score = row.allow_spec_score === false ? null : resolveSmartphoneBadgeScore(row);
  const display = row.display || row.display_json;
  const battery = row.battery;
  const capacity = battery?.capacity_typical_mah || battery?.capacity_rated_mah;
  const refresh = display?.refresh_rate;
  const specs = {
    refresh: refresh?.maximum_hz ? refresh.maximum_hz + " Hz" : safeText(refresh),
    ...(tv ? {
      size: safeText(first?.screen_size),
      panel: safeText(display?.panel_type),
    } : {
      processor: safeText(row.performance?.processor, row.performance?.chipset),
      battery: capacity ? capacity + " mAh" : safeText(
        battery?.capacity_typical, battery?.capacity?.typical, battery?.capacity, battery?.capacity_rated,
      ),
    }),
  };
  return {
    ...product,
    image: product.image || safeText(first?.images?.[0]),
    logo: safeText(row.brand_logo_url, row.brand_logo),
    score: score == null ? null : Math.round(score),
    specs,
    canCompare: !tv && row.allow_compare !== false && row.allowCompare !== false,
  };
}

const rows = (data, type) =>
  uniqueProducts(productRowsFromPayload(data).map((item) => catalogProduct(item, type)).filter(Boolean));

export function mostSearchedPicks(data) {
  // Keep the server's ranking, including its most-recent-search tie breaker.
  return rows(data, "smartphones").slice(0, 3);
}

const searchKey = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

export const phoneBudgets = [15000, 20000, 25000, 30000, 40000, 50000];

// A broad search should offer the full collection before individual matches.
export function searchCollection(phones, input) {
  const { query, productType, maxPrice } = parseSearchIntent(input);
  if (!query && !maxPrice && productType === "tv") return { name: "All smart TVs", path: "/tvs" };
  if (productType && productType !== "smartphone") return null;
  if (!query && (phoneBudgets.includes(maxPrice) || maxPrice === 10000)) {
    return { name: "Phones under " + formatPrice(maxPrice), path: buildPublicSmartphoneFilterPath("under-" + maxPrice) };
  }
  if (maxPrice) return null;
  if (!query && productType === "smartphone") return { name: "All smartphones", path: "/smartphones" };
  const brand = query && phones.find((item) => item.brand && searchKey(item.brand) === searchKey(query))?.brand;
  return brand ? { name: "All " + brand + " phones", path: buildPublicSmartphoneBrandPath(brand) } : null;
}

export function searchCatalog(products, input) {
  const { query, productType, maxPrice } = parseSearchIntent(input);
  const terms = query.split(/\s+/).map(searchKey).filter(Boolean);
  if (!terms.length && !productType && !maxPrice) return [];
  return products.filter((item) => {
    if (productType && item.type !== productType + "s") return false;
    if (maxPrice && (!item.price || item.price > maxPrice)) return false;
    const name = searchKey(item.brand + " " + item.name);
    return terms.every((term) => name.includes(term));
  }).sort((left, right) => {
    const relevance = (p) => Number(searchKey(p.name) === searchKey(query)) * 2 +
      Number(searchKey(p.name).startsWith(searchKey(query)));
    return relevance(right) - relevance(left);
  });
}

export function phonesInBudget(phones, ceiling) {
  return phones.filter((phone) =>
    phone.price > 0 && phone.price <= ceiling && phone.raw.render_type !== "upcoming",
  ).sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.price - b.price);
}

export function priceDifference(left, right) {
  const prices = [left.price, right.price];
  if (!prices.every((price) => Number.isFinite(price) && price > 0)) return null;
  const difference = Math.abs(Math.round(left.price) - Math.round(right.price));
  return difference === 0 ? "Same price" : formatPrice(difference) + " apart";
}

export function phonePairs(comparisons, phones, isPublished = compareRoutes.isPublished) {
  const byId = new Map(phones.filter((phone) => phone.canCompare).map((phone) => [phone.id, phone]));
  const pairs = [];
  const used = new Set();
  for (const row of comparisons) {
    const pair = normalizeComparison(row);
    if (!pair || (row.product_type && !["smartphone", "smartphones"].includes(row.product_type))) continue;
    const left = byId.get(pair.leftId);
    const right = byId.get(pair.rightId);
    if (!left || !right || left.id === right.id) continue;
    const key = [left.id, right.id].sort().join("-");
    if (used.has(key) || !isPublished(buildCanonicalComparePathFromDevices({ devices: [left, right] }))) continue;
    used.add(key);
    pairs.push([left, right]);
  }
  return pairs.slice(0, 3);
}

// Use the complete inventory for both sides, even on a filtered or latest-only listing.
export function usePopularPhonePairs() {
  const inventory = useCatalogFeed("/smartphones");
  const popular = useCatalogFeed("/public/trending/most-compared");
  return useMemo(
    () => phonePairs(popular.data?.mostCompared || [], rows(inventory.data, "smartphones")),
    [inventory.data, popular.data],
  );
}

export function useHomeCatalog() {
  const inventory = useCatalogFeed("/smartphones");
  const trending = useCatalogFeed("/public/trending/smartphones?limit=40");
  const searches = useCatalogFeed("/public/most-searched/smartphones?limit=12&days=30");
  const televisions = useCatalogFeed("/public/trending/tvs?limit=120");
  const popular = useCatalogFeed("/public/trending/most-compared");
  const phones = useMemo(() => {
    const products = rows(inventory.data, "smartphones");
    const byId = new Map(products.map((item) => [item.id, item]));
    const ranked = rows(trending.data, "smartphones");
    return uniqueProducts([...ranked.map((phone) => byId.get(phone.id) || phone), ...products]);
  }, [inventory.data, trending.data]);
  const mostSearched = useMemo(() => mostSearchedPicks(searches.data), [searches.data]);
  const tvs = useMemo(() => rows(televisions.data, "tvs"), [televisions.data]);
  const brands = useMemo(() => selectPhoneBrands(phones, []), [phones]);
  const pairs = useMemo(() => phonePairs(popular.data?.mostCompared || [], phones), [phones, popular.data]);
  const latest = useMemo(() => phones
    .filter((item) => item.launchDate && item.launchDate <= new Date() &&
      (item.raw.launch_date || item.raw.launchDate || item.raw.release_date || item.raw.releaseDate) &&
      item.raw.render_type !== "upcoming")
    .sort((a, b) => b.launchDate - a.launchDate), [phones]);
  return {
    phones, tvs, brands, latest, pairs, mostSearched,
    ranked: Boolean(trending.data?.trending?.length),
    loading: inventory.loading || trending.loading,
    tvLoading: televisions.loading,
    retry: () => { inventory.retry(); trending.retry(); searches.retry(); televisions.retry(); popular.retry(); },
  };
}
