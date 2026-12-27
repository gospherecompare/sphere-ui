const SITE_NAME = "MobilesX";

const compareNames = (names) => names
  .map((name) => typeof name === "string" ? name.replace(/\s+/g, " ").trim() : "")
  .filter((name) => name && !/^(?:unknown(?: device)?|device|compared product|undefined|null|n\/a)$/i.test(name));

export const buildCompareHeading = (names = []) => {
  const clean = compareNames(names);
  if (!clean.length) return "Compare phones, TVs and more";
  return clean.length === 1 ? "Compare " + clean[0] : clean.join(" vs ");
};

export const buildCompareSeoTitle = (names = []) => {
  const clean = compareNames(names);
  if (!clean.length) return "Compare Mobile Phones, TVs & More | MobilesX";
  if (clean.length === 1) return buildCompareHeading(clean) + " | MobilesX";
  return buildCompareHeading(clean) + ": Specs & Price | MobilesX";
};

export const buildCompareSeoDescription = (names = []) => {
  const clean = compareNames(names);
  if (!clean.length) return "Compare prices, features and specifications of mobile phones, smart TVs and more in India. Select up to four devices to see the differences side by side.";
  const format = (items) => items.length === 1 ? items[0] : items.slice(0, -1).join(", ") + " and " + items.at(-1);
  const label = format(clean);
  const full = clean.length === 1
    ? `Compare ${label} with another device to see prices, specifications and key differences side by side.`
    : `Compare ${label} in India. Check prices, key specifications, features and performance side by side.`;
  if (full.length <= 160) return full;
  const short = `Compare prices and specifications for ${label} in India.`;
  if (short.length <= 160) return short;
  // Reserve space for every model even for unusually long catalogue names.
  const prefix = "Compare specs for ";
  const limit = Math.floor((159 - prefix.length - format(clean.map(() => "")).length) / clean.length);
  const models = clean.map((name) => name.length <= limit ? name : name.slice(0, limit - 1).trimEnd() + "…");
  return prefix + format(models) + ".";
};

// Keep editorial metadata only when it describes the current set of models.
export const getComparisonMetadata = (names = [], page = {}) => {
  const clean = compareNames(names);
  const key = (text) => " " + text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim() + " ";
  const matches = (text) => clean.length >= 2 && typeof text === "string" &&
    clean.every((name) => key(text).includes(key(name)));
  const title = page?.title;
  const description = page?.meta_description || page?.metaDescription || page?.description;
  return {
    heading: buildCompareHeading(clean),
    title: matches(title) ? normalizeSeoTitle(title.replace(/\bMobileX\b/gi, SITE_NAME)) : buildCompareSeoTitle(clean),
    description: matches(description) && description.trim().length <= 160
      ? description.trim() : buildCompareSeoDescription(clean),
  };
};

export const SMARTPHONE_FEATURE_TITLE_MAP = {
  "high mp camera": "Camera Phones",
  "long battery": "Battery Phones",
  gaming: "Gaming Phones",
  amoled: "AMOLED Display Phones",
  "5g": "5G Smartphones",
  nfc: "Smartphones with NFC",
  "high-refresh-rate": "High Refresh Rate Phones",
  "fast-charge": "Fast Charging Phones",
};

export const getSmartphoneFeatureTitle = (feature = "") => {
  const normalized = String(feature || "")
    .trim()
    .toLowerCase();
  return SMARTPHONE_FEATURE_TITLE_MAP[normalized] || `${feature} Smartphones`;
};

const BRAND_DUPLICATE_RE = /(?:\s*[|–—-]\s*MobilesX){2,}$/i;

/**
 * Keep page titles readable and descriptive without stripping useful punctuation.
 * Google may rewrite titles, so this helper focuses on clarity rather than a
 * brittle character-count rule.
 */
export const normalizeSeoTitle = (value = "") => {
  const text = String(value || "")
    .replace(/[\u2013\u2014]/g, "–")
    .replace(/\s*[|]\s*/g, " | ")
    .replace(/\s+[–-]\s+/g, " – ")
    .replace(/\s+/g, " ")
    .replace(BRAND_DUPLICATE_RE, ` | ${SITE_NAME}`)
    .trim();

  return text || `${SITE_NAME} – Compare tech with clarity`;
};
