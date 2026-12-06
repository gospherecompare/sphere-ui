const PRICE_LIMIT_PATTERN =
  /\b(?:under|below|less\s+than|up\s+to|upto|within|max(?:imum)?)\s*(?:(?:₹|rs\.?|inr)\s*)?([\d,]+(?:\.\d+)?)\s*(k|thousand|l|lakh|lakhs)?\b/i;

const SEARCH_FILLER_WORDS =
  /\b(?:latest|newest|new|upcoming|best|top|find|show|search|for|me|under|below|less|than|up|to|within|budget|price|phones?|smartphones?|mobiles?|devices?|tvs?|televisions?|laptops?|routers?|networking|networks?)\b/gi;

const parsePriceLimit = (match) => {
  if (!match) return null;
  const amount = Number(String(match[1]).replace(/,/g, ""));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const unit = String(match[2] || "").toLowerCase();
  const multiplier =
    unit === "k" || unit === "thousand"
      ? 1000
      : unit === "l" || unit.startsWith("lakh")
        ? 100000
        : 1;
  return amount * multiplier;
};

export const parseSearchIntent = (value) => {
  const original = String(value || "")
    .trim()
    .replace(/\s+/g, " ");
  const priceMatch = original.match(PRICE_LIMIT_PATTERN);
  let productType = null;
  if (/\btvs?\b|\btelevisions?\b/i.test(original)) {
    productType = "tv";
  } else if (/\blaptops?\b/i.test(original)) {
    productType = "laptop";
  } else if (/\b(?:networking|network|routers?|wi[\s-]?fi|mesh)\b/i.test(original)) {
    productType = "networking";
  } else if (/\b(phones?|smartphones?|mobiles?)\b/i.test(original)) {
    productType = "smartphone";
  }
  const query = original
    .replace(PRICE_LIMIT_PATTERN, " ")
    .replace(SEARCH_FILLER_WORDS, " ")
    .replace(/[₹,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const hasSearchIntent = Boolean(priceMatch || productType);

  return {
    query: query || (hasSearchIntent ? "" : original),
    maxPrice: parsePriceLimit(priceMatch),
    productType,
  };
};
