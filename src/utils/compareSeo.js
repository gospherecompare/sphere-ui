const SITE_NAME = "MobilesX";

const limitSeoText = (value = "", maxLength = 160) => {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(1, maxLength - 3)).trim()}...`;
};

const getSeoFingerprint = (value = "") => {
  let hash = 2166136261;
  for (const character of String(value || "")) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).slice(0, 5);
};

const compactCompareName = (name = "") => {
  const words = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length <= 3) return words.join(" ");
  return `${words.slice(0, 2).join(" ")} ${words[words.length - 1]}`;
};

const buildLegacyCompareTitle = (names = []) => {
  if (!names.length) return `Compare Smartphones, TVs and Devices | ${SITE_NAME}`;

  const suffix = `: Specs & Price | ${SITE_NAME}`;
  const compactNames = names.map(compactCompareName);
  const label = compactNames.join(" vs ");
  const shorteningLostWords = names.some(
    (name, index) => compactNames[index] !== name,
  );
  if (label.length <= 60 - suffix.length && !shorteningLostWords) {
    return `${label}${suffix}`;
  }

  const fingerprint = getSeoFingerprint(names.join("|"));
  const labelBudget = 60 - suffix.length - fingerprint.length - 3;
  return `${limitSeoText(label, labelBudget)} (${fingerprint})${suffix}`;
};

const buildLegacyCompareDescription = (names = []) =>
  limitSeoText(
    `Compare ${names.join(" and ") || "these devices"} on price, specifications, features, and performance in India with current product details on ${SITE_NAME}.`,
    160,
  );

const cleanCompareNames = (names = []) =>
  (Array.isArray(names) ? names : [])
    .map((name) => String(name || "").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, 3);

const formatTitleNames = (names) => {
  if (names.length < 2) return names[0] || "";
  if (names.length === 2) return `${names[0]} vs ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
};

export const getCompareNamesFromSlug = (slug = "") => {
  const value = String(slug || "").replace(/-comparison$/i, "");
  const parts = value.split(/-and-/i).filter(Boolean);
  const brandNames = {
    apple: "Apple",
    google: "Google",
    iqoo: "iQOO",
    iphone: "iPhone",
    motorola: "Motorola",
    oneplus: "OnePlus",
    oppo: "OPPO",
    pixel: "Pixel",
    poco: "POCO",
    realme: "realme",
    redmi: "Redmi",
    samsung: "Samsung",
    vivo: "vivo",
    xiaomi: "Xiaomi",
  };

  return parts
    .map((part) =>
      part
        .split("-")
        .filter(Boolean)
        .map((word) => brandNames[word.toLowerCase()] || `${word[0]?.toUpperCase() || ""}${word.slice(1)}`)
        .join(" "),
    )
    .filter(Boolean);
};

export const buildCompareSeoMetadata = (rawNames = []) => {
  const names = cleanCompareNames(rawNames);

  if (names.length < 2) {
    const title = buildLegacyCompareTitle(names);
    const description = buildLegacyCompareDescription(names);
    return {
      heading: "Compare Phones Your Way",
      title,
      description,
      ogTitle: title,
      ogDescription: description,
    };
  }

  if (names.length === 2) {
    const description = buildLegacyCompareDescription(names);
    const title = buildLegacyCompareTitle(names);
    return {
      heading: `${names[0]} vs ${names[1]} Comparison`,
      title,
      description,
      ogTitle: title,
      ogDescription: description,
    };
  }

  const titleNames = formatTitleNames(names);
  const title = buildLegacyCompareTitle(names);
  const description = buildLegacyCompareDescription(names);
  return {
    heading: `Compare ${titleNames}`,
    title,
    description,
    ogTitle: title,
    ogDescription: description,
  };
};
