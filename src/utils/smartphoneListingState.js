import {
  normalizeSmartphoneListingSlug as slug,
  parseSmartphoneListingPath,
  getSmartphoneFeatureRouteMeta,
  toReadableListingLabel,
  SMARTPHONE_CANONICAL_LISTING_PATHS as paths,
} from "./smartphoneListingRoutes.js";

export const MAX_PRICE = 300000;
const budgets = [10000, 15000, 20000, 25000, 30000, 40000, 50000];
const feeds = { new: paths.latest, upcoming: paths.upcoming, trending: paths.trending };
const groups = [
  "brand", "ram", "storage", "color", "battery", "processor", "network",
  "refreshRate", "display", "rearCamera", "frontCamera", "additionalFeatures",
];
const mins = ["minPrice", "priceMin", "min", "min_price"];
const maxes = ["maxPrice", "priceMax", "max", "max_price"];
const searches = ["q", "search", "query"];
const keys = [...groups, ...mins, ...maxes, ...searches, "sort", "brands", "feature", "features"];
const firstValue = (params, names) => names.map(key => params.get(key)).find(Boolean);
const values = (params, ...names) => names.flatMap(name => params.getAll(name))
  .flatMap(value => value.split(",")).map(value => value.trim()).filter(Boolean);
const unique = items => [...new Set(items.filter(Boolean))];

export function normalizeMemoryFilterLabel(value, unit = "GB") {
  const match = String(value ?? "").match(/(\d+(?:\.\d+)?)\s*(TB|GB|MB)?/i);
  return match ? Number(match[1]) + " " + (match[2] || unit).toUpperCase() : "";
}

export function extractMemoryFilterLabels(value, unit = "GB") {
  return String(value ?? "").split(/[/,|]+/).map(item => normalizeMemoryFilterLabel(item, unit)).filter(Boolean);
}

function amount(raw, fallback) {
  const text = String(raw ?? "").replace(/[₹,\s]/g, "");
  return /^\d+$/.test(text) ? Math.min(MAX_PRICE, Number(text)) : fallback;
}

export function readListing(pathname, search = "") {
  const route = parseSmartphoneListingPath(pathname);
  const feed = Object.keys(feeds).find(key => feeds[key] === pathname) || "";
  const budget = pathname.match(/^\/smartphones\/filter\/(under|above)-(\d+)$/);
  if (!route && !feed && !budget) return null;
  const params = new URLSearchParams(search);
  const filters = Object.fromEntries(groups.map(key => [key, unique(values(params, key))]));
  filters.brand = unique([route?.brandSlug, ...values(params, "brand", "brands")].map(value => slug(value || "")));
  filters.additionalFeatures = unique([
    route?.featureSlug, ...values(params, "feature", "features", "additionalFeatures"),
  ].map(value => slug(value || "")));
  for (const key of ["ram", "storage"]) {
    filters[key] = unique(filters[key].flatMap(value => extractMemoryFilterLabels(value)));
  }
  filters.network = unique(filters.network.map(value => value.toUpperCase()));
  if (filters.network.length === 1 && filters.network[0] === "5G") {
    filters.network = [];
    filters.additionalFeatures = unique([...filters.additionalFeatures, "5g"]);
  }
  filters.refreshRate = unique(filters.refreshRate.map(value => value.replace(/^(\d+)\s*(hz)?$/i, "$1Hz")));
  // A query may narrow an indexed price page, but cannot expand its budget.
  const floor = budget?.[1] === "above" ? Number(budget[2]) + 1 : 0;
  const ceiling = budget?.[1] === "under" ? Number(budget[2]) : MAX_PRICE;
  const min = Math.max(floor, amount(firstValue(params, mins), floor));
  const max = Math.min(ceiling, amount(firstValue(params, maxes), ceiling));
  filters.priceRange = min > max ? { min: floor, max: ceiling } : { min, max };
  const sort = params.get("sort");
  return {
    feed, filters,
    sortBy: ["price-low", "price-high", "rating", "newest"].includes(sort) ? sort : "featured",
    searchQuery: firstValue(params, searches) || "",
    refined: keys.some(key => params.has(key)),
  };
}

export function listingUrl({ feed, filters, sortBy, searchQuery }, search = "", counts = {}) {
  const params = new URLSearchParams(search);
  keys.forEach(key => params.delete(key));
  const brands = unique(filters.brand.map(slug));
  const network5g = filters.network.length === 1 && filters.network[0] === "5G";
  const features = network5g ? unique([...filters.additionalFeatures, "5g"]) : filters.additionalFeatures;
  const { min, max } = filters.priceRange;
  let path = feeds[feed] || paths.all;
  if (!feed && brands.length === 1) path += "/brand/" + brands[0];
  else if (brands.length) params.set("brands", brands.join(","));
  const featurePath = path + "/feature/" + features[0];
  if (features.length === 1 && !feed && (path === paths.all || counts[featurePath] > 0)) {
    path = featurePath;
  } else if (features.length) params.set("features", features.join(","));
  if (path === paths.all && !min && budgets.includes(max)) path += "/filter/under-" + max;
  else if (path === paths.all && min === 50001 && max === MAX_PRICE) path += "/filter/above-50000";
  else {
    if (min) params.set("minPrice", min);
    if (max !== MAX_PRICE) params.set("maxPrice", max);
  }
  for (const key of groups) {
    if (key === "network" && network5g) continue;
    if (key !== "brand" && key !== "additionalFeatures" && filters[key].length)
      params.set(key, filters[key].join(","));
  }
  if (searchQuery) params.set("q", searchQuery);
  if (sortBy && sortBy !== "featured") params.set("sort", sortBy);
  return path + (params.size ? "?" + params : "");
}

export function matchesVariant(option, filters, range = filters.priceRange) {
  const price = option.numericPrice;
  if (range.min || range.max !== MAX_PRICE) {
    if (!(price > 0) || price < range.min || (range.max !== MAX_PRICE && price > range.max)) return false;
  }
  for (const key of ["ram", "storage"]) {
    if (!filters[key].length) continue;
    const choices = extractMemoryFilterLabels(option[key]);
    if (!filters[key].some(value => choices.includes(value))) return false;
  }
  if (filters.additionalFeatures.includes("high-ram") &&
      !extractMemoryFilterLabels(option.ram).some(value => value.endsWith("GB") && parseFloat(value) >= 12)) return false;
  const color = option.variant?.color_name || option.variant?.color || option.variant?.colorName;
  return !filters.color.length || filters.color.includes(color);
}

const money = value => "₹" + value.toLocaleString("en-IN");
export function priceLabel({ min, max }) {
  if (!min && max === MAX_PRICE) return "";
  if (max === MAX_PRICE) return min === 50001 ? "Above ₹50,000" : "From " + money(min);
  return min ? money(min) + " to " + money(max) : "Under " + money(max);
}

const brandNames = { iqoo: "iQOO", oneplus: "OnePlus", oppo: "OPPO", poco: "POCO" };
export const brandLabel = value => brandNames[slug(value)] || toReadableListingLabel(value);
const capabilities = {
  "long-battery": "6,000 mAh or Larger Batteries",
  "high-camera": "50 MP or Higher Rear Cameras",
  "fast-charging": "65W or Faster Charging",
  "wireless-charging": "Wireless Charging",
  "high-refresh-rate": "120Hz or Faster Displays",
  "high-ram": "12 GB RAM or More",
  "ip-rating": "an IP Rating",
  fingerprint: "Fingerprint Sensors",
  ois: "Optical Image Stabilisation (OIS)",
  periscope: "Periscope Cameras",
  "ufs-4": "UFS 4.x Storage",
  lpddr5x: "LPDDR5X RAM",
};
const cleanText = text => String(text || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

export function listingSeo({ filters, feed, searchQuery }, brands = [], date = new Date(), count) {
  const single = filters.brand.length === 1 && slug(filters.brand[0]);
  const brand = single && brands.find(item =>
    /^(true|1|visible|active|yes)$/i.test(String(item?.status ?? true)) &&
    cleanText(item?.raw?.description || item?.description) &&
    slug(item.slug || item.name).replace(/^google-pixel$/, "google") === single);
  const owned = cleanText(brand?.raw?.description || brand?.description);
  const names = filters.brand.map(brandLabel).join(" & ");
  const budget = priceLabel(filters.priceRange);
  const featureNames = filters.additionalFeatures.map(id => capabilities[id] || getSmartphoneFeatureRouteMeta(id)?.name);
  const before = [], after = [];
  filters.additionalFeatures.forEach((id, index) => {
    const labels = ["5g", "amoled", "gaming"].includes(id) ? before : after;
    labels.push(featureNames[index]);
  });
  const specs = groups.filter(key => !["brand", "additionalFeatures"].includes(key) && filters[key].length)
    .map(key => {
      const labels = filters[key].map(value => key === "battery"
        ? value.replace(/^(\d+)mah-plus$/, "$1 mAh+ Battery")
          .replace(/^fast-charge-(\d+)w-plus$/, "$1W+ Fast Charging")
          .replace(/^wireless-charging$/, "Wireless Charging")
        : cleanText(value));
      const suffix = {ram: " RAM", storage: " Storage", rearCamera: " Rear Camera", frontCamera: " Front Camera"};
      return labels.join(key === "battery" ? " and " : " or ") + (suffix[key] || "");
    });
  const prefix = { new: "Latest", upcoming: "Upcoming", trending: "Trending" }[feed];
  const subject = [prefix, names, ...before, "Smartphones", budget].filter(Boolean).join(" ");
  const details = [...after, ...specs];
  const query = cleanText(searchQuery).slice(0, 45);
  const heading = subject + (details.length ? " with " + details.join(", ") : "") + " in India" +
    (query ? ' matching "' + query + '"' : "");
  const month = date.toLocaleDateString("en-IN", {month: "long", year: "numeric", timeZone: "Asia/Kolkata"});
  const plain = !feed && !budget && !featureNames.length && !specs.length && !searchQuery;
  const landing = !feed && !specs.length && !query && filters.brand.length <= 1 &&
    featureNames.length <= 1 && !(budget && (names || featureNames.length || filters.priceRange.min && filters.priceRange.max !== MAX_PRICE));
  const titleSubject = budget && !names && !featureNames.length && landing
    ? heading.replace("Smartphones", "Phones") : heading;
  const title = (landing ? "Best " : "") + titleSubject + " (" + month + ") | MobilesX";
  const action = {
    new: "Check launch dates, prices and available variants for newly released phones.",
    upcoming: "Check expected launch dates, estimated prices and preview specifications as they become available.",
    trending: "Compare prices, cameras and battery capacity on popular phones.",
  }[feed] || (budget
    ? "Check which RAM and storage variants fit your budget and compare their store prices."
    : "Compare prices, RAM, storage, cameras and battery capacity across available models.");
  const hasCount = Number.isInteger(count) && count >= 0;
  const summary = hasCount ? count + (count === 1 ? " model" : " models") : "";
  const featureAdvice = {
    "5g": "Compare supported 5G bands, prices and storage variants before choosing a phone.",
    "amoled": "Compare screen size, refresh rate and prices across AMOLED models.",
    "long-battery": "Compare battery capacity and wired charging speed. Actual battery life varies with use.",
    "fast-charging": "Compare listed wired charging power and check which models include a compatible charger.",
    "high-camera": "Compare rear camera resolution and stabilisation. Megapixels alone do not predict photo quality.",
    "gaming": "Includes gaming models and selected chipsets with 120Hz or faster displays. Game performance varies.",
    "ip-rating": "Check the listed IP rating for each model before comparing dust and water resistance.",
  };
  const guidance = !feed && !budget && featureNames.length === 1
    ? featureAdvice[filters.additionalFeatures[0]] || action : action;
  const lead = summary ? heading + " (" + summary + "). " : "Explore " + heading + ". ";
  let description = lead + guidance;
  if (count === 0) {
    description = heading + ". " + (feed === "upcoming" && !names && !budget && !details.length && !before.length && !query
      ? "No upcoming models are currently listed. Check back for expected launch dates and prices."
      : "No matching phones are currently listed. Try a wider budget or fewer filters.");
  }
  if (plain && owned) {
    const sentence = owned.match(/^.{35,160}?[.!?](?=\s|$)/)?.[0];
    description = sentence || (owned.length > 160 ? owned.slice(0, 157).replace(/\s+\S*$/, "") + "…" : owned);
  }
  const intro = plain && owned
    ? (summary ? summary + " listed. " : "") + owned
    : description;
  return { title, heading, description, intro };
}
