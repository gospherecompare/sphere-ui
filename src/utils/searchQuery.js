// Some catalogue responses contain a stringified object in place of a spec.
export function formatSearchDetails({ variant_types, key_features }) {
  const values = (items, limit) => (Array.isArray(items) ? items : [])
    .filter((item) => typeof item === "string" || Number.isFinite(item))
    .map((item) => String(item).trim())
    .filter((item) => item && !item.includes("[object Object]"))
    .slice(0, limit);
  return [...new Set([...values(variant_types, 1), ...values(key_features, 2)])].join(" · ");
}

const PRODUCT_TYPE_PATTERNS = [
  {
    productType: "smartphone",
    pattern: /\b(?:smart\s*phones?|mobile\s*phones?|mobiles?|cell\s*phones?|phones?)\b/i,
  },
  {
    productType: "tv",
    pattern: /\b(?:tvs?|televisions?)\b/i,
  },
  {
    productType: "laptop",
    pattern: /\b(?:laptops?|notebooks?)\b/i,
  },
  {
    productType: "networking",
    pattern: /\b(?:networking|routers?)\b/i,
  },
];

const parsePriceAmount = (value, suffix = "") => {
  const amount = Number(String(value).replace(/,/g, ""));
  if (!Number.isFinite(amount)) return null;

  const multiplier = suffix.toLowerCase() === "k" ? 1000 : 1;
  return amount * multiplier;
};

export const parseSearchIntent = (value = "") => {
  const originalQuery = String(value || "").trim();
  let query = originalQuery;
  let maxPrice = null;
  let productType = null;

  const priceMatch = query.match(
    /\b(?:under|below|less\s+than|up\s+to|upto|max(?:imum)?)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k)?\b/i,
  );
  if (priceMatch) {
    maxPrice = parsePriceAmount(priceMatch[1], priceMatch[2]);
    query = query.replace(priceMatch[0], " ");
  }

  for (const entry of PRODUCT_TYPE_PATTERNS) {
    if (entry.pattern.test(query)) {
      productType = entry.productType;
      query = query.replace(entry.pattern, " ");
      break;
    }
  }

  if (productType) {
    query = query.replace(/\b(?:best|top)\b/gi, " ");
  }

  query = query.replace(/\s+/g, " ").trim();
  return { query, maxPrice, productType };
};
