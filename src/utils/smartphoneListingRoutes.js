import { toCanonicalPagePath } from "./publicUrl";

const SMARTPHONE_ROOT = "/smartphones";

export const SMARTPHONE_CANONICAL_LISTING_PATHS = {
  all: `${SMARTPHONE_ROOT}/directory/all-models/list`,
  latest: `${SMARTPHONE_ROOT}/discover/latest/launches`,
  trending: "/tech/trending/smartphones",
  upcoming: `${SMARTPHONE_ROOT}/discover/upcoming/launches`,
};

export const SMARTPHONE_PRICE_FILTERS = [
  "under-10000",
  "under-15000",
  "under-20000",
  "under-25000",
  "under-30000",
  "under-40000",
  "under-50000",
  "above-50000",
];

export const SMARTPHONE_FEATURE_ROUTE_META = {
  "ai-features": {
    name: "AI Features",
    description: "AI tools & assistants",
    category: "ai",
    urlSlug: "ai-smartphones",
  },
  "high-camera": {
    name: "High MP Camera",
    description: "50MP+ cameras",
    category: "camera",
    urlSlug: "camera-phones",
  },
  "long-battery": {
    name: "Long Battery",
    description: "6000mAh+",
    category: "battery",
    urlSlug: "long-battery-phones",
  },
  "fast-charging": {
    name: "Fast Charge",
    description: "65W+ charging",
    category: "charging",
    urlSlug: "fast-charging-phones",
  },
  "wireless-charging": {
    name: "Wireless",
    description: "Wireless charging",
    category: "charging",
    urlSlug: "wireless-charging-phones",
  },
  amoled: {
    name: "AMOLED",
    description: "AMOLED displays",
    category: "display",
    urlSlug: "amoled-phones",
  },
  "high-refresh-rate": {
    name: "120Hz+",
    description: "Smooth display",
    category: "display",
    urlSlug: "high-refresh-rate-phones",
  },
  "5g": {
    name: "5G",
    description: "5G connectivity",
    category: "network",
    urlSlug: "5g-phones",
  },
  "wifi-7": {
    name: "Wi-Fi 7",
    description: "Latest Wi-Fi",
    category: "network",
    urlSlug: "wifi-7-phones",
  },
  "ip-rating": {
    name: "IP Rated",
    description: "IP68/IP69",
    category: "durability",
    urlSlug: "ip-rated-phones",
  },
  "high-ram": {
    name: "High RAM",
    description: "12GB+ RAM",
    category: "performance",
    urlSlug: "high-ram-phones",
  },
  gaming: {
    name: "Gaming",
    description: "Gaming phones",
    category: "gaming",
    urlSlug: "gaming-phones",
  },
  esim: {
    name: "eSIM",
    description: "eSIM support",
    category: "connectivity",
    urlSlug: "esim-phones",
  },
  nfc: {
    name: "NFC",
    description: "Tap to pay",
    category: "connectivity",
    urlSlug: "nfc-phones",
  },
  ois: {
    name: "OIS",
    description: "Optical stabilization",
    category: "camera",
    urlSlug: "ois-phones",
  },
  periscope: {
    name: "Periscope",
    description: "Periscope lens",
    category: "camera",
    urlSlug: "periscope-phones",
  },
  "ufs-4": {
    name: "UFS 4.x",
    description: "Fast storage",
    category: "storage",
    urlSlug: "ufs-4-phones",
  },
  lpddr5x: {
    name: "LPDDR5X",
    description: "Fast RAM",
    category: "memory",
    urlSlug: "lpddr5x-phones",
  },
  fingerprint: {
    name: "Fingerprint",
    description: "Fingerprint sensor",
    category: "security",
    urlSlug: "fingerprint-phones",
  },
};

const KNOWN_SMARTPHONE_BRANDS = [
  "oneplus",
  "motorola",
  "samsung",
  "infinix",
  "realme",
  "xiaomi",
  "nothing",
  "redmi",
  "poco",
  "iqoo",
  "vivo",
  "oppo",
  "apple",
  "google",
  "lava",
  "hmd",
];

const safeDecode = (value = "") => {
  try {
    return decodeURIComponent(String(value || ""));
  } catch {
    return String(value || "");
  }
};

export const normalizeSmartphoneListingSlug = (value = "") =>
  safeDecode(value)
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const inferSmartphoneBrandSlug = (productName = "") => {
  const slug = normalizeSmartphoneListingSlug(productName);
  if (!slug) return "";
  const knownBrand = KNOWN_SMARTPHONE_BRANDS.find(
    (brand) => slug === brand || slug.startsWith(`${brand}-`),
  );
  return knownBrand || slug.split("-")[0] || "";
};

export const buildSmartphoneDetailPath = (productName = "", brand = "") => {
  const fullSlug = normalizeSmartphoneListingSlug(productName).replace(
    /-price-in-india$/,
    "",
  );
  if (!fullSlug) return SMARTPHONE_CANONICAL_LISTING_PATHS.all;

  const brandSlug = normalizeSmartphoneListingSlug(brand) ||
    inferSmartphoneBrandSlug(fullSlug) ||
    "other";
  const modelSlug = fullSlug.startsWith(`${brandSlug}-`)
    ? fullSlug.slice(brandSlug.length + 1)
    : fullSlug;

  return `${SMARTPHONE_ROOT}/brands/${brandSlug}/${modelSlug || fullSlug}`;
};

export const parseSmartphoneDetailPath = (pathname = "") => {
  const rawPath = String(pathname || "").replace(/\/+$/g, "") || "/";
  const normalizedPath = rawPath.replace(
    /^\/india(?=\/smartphones(?:\/|$))/i,
    "",
  );
  const canonical = normalizedPath.match(
    /^\/smartphones\/brands\/([^/]+)\/([^/]+)$/i,
  );
  if (canonical) {
    const brandSlug = normalizeSmartphoneListingSlug(canonical[1]);
    const modelSlug = normalizeSmartphoneListingSlug(canonical[2]);
    if (!brandSlug || !modelSlug || modelSlug === "models") return null;
    return {
      brandSlug,
      modelSlug,
      canonicalPath: `${SMARTPHONE_ROOT}/brands/${brandSlug}/${modelSlug}`,
      isLegacy: normalizedPath !== rawPath,
    };
  }

  const legacy = normalizedPath.match(/^\/(?:smartphones|smartphone)\/([^/]+)$/i);
  if (!legacy) return null;
  const legacySlug = normalizeSmartphoneListingSlug(legacy[1]).replace(
    /-price-in-indi(?:a)?$/,
    "",
  );
  if (!legacySlug || ["latest", "upcoming", "top"].includes(legacySlug)) {
    return null;
  }
  const brandSlug = inferSmartphoneBrandSlug(legacySlug);
  const modelSlug = legacySlug.startsWith(`${brandSlug}-`)
    ? legacySlug.slice(brandSlug.length + 1)
    : legacySlug;
  return {
    brandSlug,
    modelSlug,
    canonicalPath: `${SMARTPHONE_ROOT}/brands/${brandSlug}/${modelSlug || legacySlug}`,
    isLegacy: true,
  };
};

export const toReadableListingLabel = (value = "") => {
  const normalized = safeDecode(value)
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) return "";
  return normalized
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

export const getSmartphoneFeatureRouteMeta = (featureValue = "") => {
  const id = normalizeSmartphoneListingSlug(featureValue);
  if (!id) return null;
  const matched = SMARTPHONE_FEATURE_ROUTE_META[id] || null;
  return {
    id,
    name: matched?.name || toReadableListingLabel(id),
    description: matched?.description || toReadableListingLabel(id),
    category: matched?.category || "other",
    urlSlug: matched?.urlSlug || `${id}-phones`,
  };
};

const getFeatureIdFromUrlParts = (category, urlSlug) => {
  const normalizedCategory = normalizeSmartphoneListingSlug(category);
  const normalizedUrlSlug = normalizeSmartphoneListingSlug(urlSlug);
  return (
    Object.entries(SMARTPHONE_FEATURE_ROUTE_META).find(
      ([, meta]) =>
        meta.category === normalizedCategory && meta.urlSlug === normalizedUrlSlug,
    )?.[0] || ""
  );
};

const toQueryString = (query = null) => {
  if (!query) return "";
  if (typeof query === "string") {
    const normalized = query.replace(/^\?+/, "").trim();
    return normalized ? `?${normalized}` : "";
  }

  if (query instanceof URLSearchParams) {
    const text = query.toString();
    return text ? `?${text}` : "";
  }

  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value == null) return;
    if (Array.isArray(value)) {
      const joined = value
        .map((item) => String(item || "").trim())
        .filter(Boolean);
      if (joined.length) params.set(key, joined.join(","));
      return;
    }
    const text = String(value).trim();
    if (text) params.set(key, text);
  });
  const text = params.toString();
  return text ? `?${text}` : "";
};

const featurePath = (feature) => {
  const meta = getSmartphoneFeatureRouteMeta(feature);
  return meta
    ? `${SMARTPHONE_ROOT}/features/${meta.category}/${meta.urlSlug}`
    : "";
};

const listingPath = ({ brand = "", feature = "" } = {}) => {
  const brandSlug = normalizeSmartphoneListingSlug(brand);
  const featureRoute = featurePath(feature);
  if (brandSlug && featureRoute) {
    const [, , , , category, urlSlug] = featureRoute.split("/");
    return `${SMARTPHONE_ROOT}/brands/${brandSlug}/features/${category}/${urlSlug}`;
  }
  if (brandSlug) {
    return `${SMARTPHONE_ROOT}/brands/${brandSlug}/models`;
  }
  return featureRoute || SMARTPHONE_CANONICAL_LISTING_PATHS.all;
};

export const buildSmartphoneListingPath = ({
  brand = "",
  feature = "",
  query = null,
} = {}) => `${listingPath({ brand, feature })}${toQueryString(query)}`;

export const buildSmartphoneBrandPath = (brand = "", query = null) =>
  buildSmartphoneListingPath({ brand, query });

export const buildSmartphoneFeaturePath = (feature = "", query = null) =>
  buildSmartphoneListingPath({ feature, query });

export const buildSmartphoneFilterPath = (filter = "", query = null) => {
  const filterSlug = normalizeSmartphoneListingSlug(filter);
  const path =
    filterSlug === "new" || filterSlug === "latest"
      ? SMARTPHONE_CANONICAL_LISTING_PATHS.latest
      : filterSlug === "trending"
        ? SMARTPHONE_CANONICAL_LISTING_PATHS.trending
        : filterSlug === "upcoming"
          ? SMARTPHONE_CANONICAL_LISTING_PATHS.upcoming
          : SMARTPHONE_PRICE_FILTERS.includes(filterSlug)
            ? `${SMARTPHONE_ROOT}/price-range/${filterSlug}/phones`
            : SMARTPHONE_CANONICAL_LISTING_PATHS.all;
  return `${path}${toQueryString(query)}`;
};

export const buildPublicSmartphoneListingPath = ({
  brand = "",
  feature = "",
  query = null,
} = {}) =>
  toCanonicalPagePath(buildSmartphoneListingPath({ brand, feature, query }));

export const buildPublicSmartphoneBrandPath = (brand = "", query = null) =>
  buildPublicSmartphoneListingPath({ brand, query });

export const buildPublicSmartphoneFeaturePath = (feature = "", query = null) =>
  buildPublicSmartphoneListingPath({ feature, query });

export const buildPublicSmartphoneFilterPath = (filter = "", query = null) =>
  toCanonicalPagePath(buildSmartphoneFilterPath(filter, query));

export const stripSmartphoneSeoQueryParams = (search = "") => {
  const params = new URLSearchParams(search || "");
  params.delete("brand");
  params.delete("feature");
  return params;
};

const result = ({
  brandSlug = "",
  featureSlug = "",
  filterSlug = "",
  canonicalPath,
}) => ({
  brandSlug,
  featureSlug,
  filterSlug,
  canonicalPath: toCanonicalPagePath(canonicalPath),
});

export const parseSmartphoneListingPath = (pathname = "") => {
  const rawPath = String(pathname || "").trim();
  if (!rawPath) return null;
  const trimmedPath = rawPath.replace(/\/+$/g, "") || "/";
  const normalizedPath = trimmedPath.replace(
    /^\/india(?=\/smartphones(?:\/|$))/i,
    "",
  );
  if (normalizedPath === "/") return null;

  const canonicalStatic = Object.entries(SMARTPHONE_CANONICAL_LISTING_PATHS).find(
    ([, path]) => path === normalizedPath,
  );
  if (canonicalStatic) {
    const [key, path] = canonicalStatic;
    return result({
      filterSlug: key === "latest" ? "new" : key === "all" ? "" : key,
      canonicalPath: path,
    });
  }

  const canonicalBrandFeature = normalizedPath.match(
    /^\/smartphones\/brands\/([^/]+)\/features\/([^/]+)\/([^/]+)$/i,
  );
  if (canonicalBrandFeature) {
    const brandSlug = normalizeSmartphoneListingSlug(canonicalBrandFeature[1]);
    const featureSlug = getFeatureIdFromUrlParts(
      canonicalBrandFeature[2],
      canonicalBrandFeature[3],
    );
    if (featureSlug) {
      return result({
        brandSlug,
        featureSlug,
        canonicalPath: listingPath({ brand: brandSlug, feature: featureSlug }),
      });
    }
  }

  const canonicalBrand = normalizedPath.match(
    /^\/smartphones\/brands\/([^/]+)\/models$/i,
  );
  if (canonicalBrand) {
    const brandSlug = normalizeSmartphoneListingSlug(canonicalBrand[1]);
    return result({
      brandSlug,
      canonicalPath: listingPath({ brand: brandSlug }),
    });
  }

  const canonicalFeature = normalizedPath.match(
    /^\/smartphones\/features\/([^/]+)\/([^/]+)$/i,
  );
  if (canonicalFeature) {
    const featureSlug = getFeatureIdFromUrlParts(
      canonicalFeature[1],
      canonicalFeature[2],
    );
    if (featureSlug) {
      return result({
        featureSlug,
        canonicalPath: listingPath({ feature: featureSlug }),
      });
    }
  }

  const canonicalBudget = normalizedPath.match(
    /^\/smartphones\/price-range\/([^/]+)\/phones$/i,
  );
  if (canonicalBudget) {
    const filterSlug = normalizeSmartphoneListingSlug(canonicalBudget[1]);
    if (SMARTPHONE_PRICE_FILTERS.includes(filterSlug)) {
      return result({
        filterSlug,
        canonicalPath: buildSmartphoneFilterPath(filterSlug),
      });
    }
  }

  if (normalizedPath === "/smartphones" || normalizedPath === "/smartphone") {
    return result({ canonicalPath: SMARTPHONE_CANONICAL_LISTING_PATHS.all });
  }
  if (normalizedPath === "/smartphones/latest") {
    return result({
      filterSlug: "new",
      canonicalPath: SMARTPHONE_CANONICAL_LISTING_PATHS.latest,
    });
  }
  if (
    normalizedPath === "/smartphones/upcoming" ||
    normalizedPath === "/smartphones/filter/upcoming"
  ) {
    return result({
      filterSlug: "upcoming",
      canonicalPath: SMARTPHONE_CANONICAL_LISTING_PATHS.upcoming,
    });
  }
  if (
    normalizedPath === "/trending/smartphones" ||
    normalizedPath === "/smartphones/discover/trending/weekly" ||
    normalizedPath === "/smartphones/top" ||
    normalizedPath === "/smartphones/filter/trending"
  ) {
    return result({
      filterSlug: "trending",
      canonicalPath: SMARTPHONE_CANONICAL_LISTING_PATHS.trending,
    });
  }

  const legacyFilter = normalizedPath.match(/^\/smartphones\/filter\/([^/]+)$/i);
  if (legacyFilter) {
    const filterSlug = normalizeSmartphoneListingSlug(legacyFilter[1]);
    const canonicalPath = buildSmartphoneFilterPath(filterSlug);
    if (canonicalPath !== SMARTPHONE_CANONICAL_LISTING_PATHS.all) {
      return result({ filterSlug, canonicalPath });
    }
  }

  const legacyBrandFeature = normalizedPath.match(
    /^\/smartphones\/brand\/([^/]+)\/feature\/([^/]+)$/i,
  );
  if (legacyBrandFeature) {
    const brandSlug = normalizeSmartphoneListingSlug(legacyBrandFeature[1]);
    const featureSlug = normalizeSmartphoneListingSlug(legacyBrandFeature[2]);
    return result({
      brandSlug,
      featureSlug,
      canonicalPath: listingPath({ brand: brandSlug, feature: featureSlug }),
    });
  }

  const legacyFeatureBrand = normalizedPath.match(
    /^\/smartphones\/feature\/([^/]+)\/brand\/([^/]+)$/i,
  );
  if (legacyFeatureBrand) {
    const featureSlug = normalizeSmartphoneListingSlug(legacyFeatureBrand[1]);
    const brandSlug = normalizeSmartphoneListingSlug(legacyFeatureBrand[2]);
    return result({
      brandSlug,
      featureSlug,
      canonicalPath: listingPath({ brand: brandSlug, feature: featureSlug }),
    });
  }

  const legacyBrand = normalizedPath.match(/^\/smartphones\/brand\/([^/]+)$/i);
  if (legacyBrand) {
    const brandSlug = normalizeSmartphoneListingSlug(legacyBrand[1]);
    return result({
      brandSlug,
      canonicalPath: listingPath({ brand: brandSlug }),
    });
  }

  const legacyFeature = normalizedPath.match(/^\/smartphones\/feature\/([^/]+)$/i);
  if (legacyFeature) {
    const featureSlug = normalizeSmartphoneListingSlug(legacyFeature[1]);
    return result({
      featureSlug,
      canonicalPath: listingPath({ feature: featureSlug }),
    });
  }

  return null;
};
