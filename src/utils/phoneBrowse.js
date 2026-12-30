import {
  buildSmartphoneBrandPath,
  buildSmartphoneFilterPath,
  SMARTPHONE_CANONICAL_LISTING_PATHS,
} from "./smartphoneListingRoutes";

const counts = import.meta.env.MX_PHONE_COUNTS || {};
const tvBrands = import.meta.env.MX_TV_BRANDS || [];

// Brand suggestions come from the shared device directory. Only link to a
// phone landing page when it has inventory. TV filters need the catalog case.
export function brandSearchTarget(name, preferred = "", directory = counts, televisions = tvBrands) {
  const label = String(name || "").trim();
  if (!label) return null;
  const path = buildSmartphoneBrandPath(/^google pixel$/i.test(label) ? "Google" : label);
  const tv = televisions.find(brand => brand.toLowerCase() === label.toLowerCase());
  if (tv && (!directory[path] || preferred === "tvs")) {
    return { category: "tvs", path: "/tvs?" + new URLSearchParams({ brand: tv }) };
  }
  return directory[path] ? { category: "smartphones", path } : null;
}

export function priceBucketLabel(filter, directory = counts) {
  const count = directory[buildSmartphoneFilterPath(filter)];
  return count == null ? "" : `${count} ${count === 1 ? "phone" : "phones"}`;
}

export function phoneBrands(brands, limit, directory = counts) {
  const entries = new Map();
  for (const brand of brands) {
    if (!brand?.name) continue;
    // The logo directory calls the brand Google Pixel, while the published
    // phone catalogue uses Google for those same models.
    const name = /^google pixel$/i.test(brand.name.trim()) ? "Google" : brand.name;
    const path = buildSmartphoneBrandPath(name);
    if (directory[path] && !entries.has(path)) {
      entries.set(path, { ...brand, name, path, count: directory[path] });
    }
  }
  return [...entries.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export function phoneBrowsePath(pathname) {
  const budget = pathname.match(/^\/smartphones\/price-range\/((?:under|above)-\d+)\/phones\/?$/);
  if (budget) return buildSmartphoneFilterPath(budget[1]);
  if (pathname === "/tech/trending/smartphones") return SMARTPHONE_CANONICAL_LISTING_PATHS.trending;
  if (pathname === "/smartphones/discover/latest/launches") return SMARTPHONE_CANONICAL_LISTING_PATHS.latest;
  return pathname;
}

// A broad listing uses a featured product to fetch discovery data. Its brand
// isn't a shopper preference. Only narrow the shortcuts on a brand listing.
export function phoneShortcuts(brand, directory = counts, currentPath = "") {
  const links = [];
  const add = (path, label) => {
    if (directory[path] && path !== currentPath) links.push({ path, label });
  };
  if (brand) {
    const path = buildSmartphoneBrandPath(brand);
    add(path + "/feature/5g", `${brand} 5G phones`);
    add(buildSmartphoneBrandPath(brand, { maxPrice: 20000 }), `${brand} phones under ₹20,000`);
  }
  add(SMARTPHONE_CANONICAL_LISTING_PATHS.trending, "Trending phones");
  add(SMARTPHONE_CANONICAL_LISTING_PATHS.latest, "Latest launches");
  add("/smartphones/feature/ois", "Cameras with optical stabilisation");
  add("/smartphones/feature/high-refresh-rate", "120 Hz or faster displays");
  add("/smartphones/feature/fast-charging", "Fast charging");
  add("/smartphones/feature/amoled", "AMOLED displays");
  return links.slice(0, 5);
}
