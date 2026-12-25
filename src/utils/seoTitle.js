const SITE_NAME = "MobilesX";

// Shared by the prerenderer and the comparison page when the catalog has
// the devices but the comparison API has no editorial metadata.
export const buildCompareSeoTitle = (names = []) =>
  names.length ? names.join(" vs ") + ": Specs & Price | MobilesX" : "Compare Smartphones, TVs and Devices | MobileX";

export const buildCompareSeoDescription = (names = []) => {
  const label = names.filter(Boolean).join(" and ") || "these devices";
  const text = `Compare ${label} on price, specifications, features, and performance in India with current product details on MobilesX.`
    .replace(/\s+/g, " ").trim();
  return text.length <= 160 ? text : text.slice(0, 157).trim() + "...";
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
