const DEFAULT_SITE_ORIGIN = "https://mobilesx.in";

const parseUrlLike = (value = "", baseOrigin = DEFAULT_SITE_ORIGIN) => {
  const raw = String(value || "").trim();
  if (!raw) {
    return {
      origin: baseOrigin,
      pathname: "/",
      search: "",
      hash: "",
      isAbsolute: false,
    };
  }

  if (raw.startsWith("//")) {
    const parsed = new URL(`https:${raw}`);
    return {
      origin: parsed.origin,
      pathname: parsed.pathname || "/",
      search: parsed.search || "",
      hash: parsed.hash || "",
      isAbsolute: true,
    };
  }

  try {
    const parsed = /^https?:\/\//i.test(raw)
      ? new URL(raw)
      : new URL(raw, baseOrigin);
    return {
      origin: parsed.origin || baseOrigin,
      pathname: parsed.pathname || "/",
      search: parsed.search || "",
      hash: parsed.hash || "",
      isAbsolute: /^https?:\/\//i.test(raw),
    };
  } catch {
    const [pathAndSearch = "/", hash = ""] = raw.split("#", 2);
    const [pathname = "/", search = ""] = pathAndSearch.split("?", 2);
    return {
      origin: baseOrigin,
      pathname: pathname.startsWith("/") ? pathname : `/${pathname}`,
      search: search ? `?${search}` : "",
      hash: hash ? `#${hash}` : "",
      isAbsolute: false,
    };
  }
};

export const toCanonicalPagePath = (value = "") => {
  const parsed = parseUrlLike(value);
  let pathname = parsed.pathname || "/";

  if (!pathname.startsWith("/")) pathname = `/${pathname}`;
  if (pathname.length > 1) pathname = pathname.replace(/\/+$/g, "");

  return `${pathname}${parsed.search || ""}${parsed.hash || ""}`;
};

export const toCanonicalPageUrl = (
  value = "/",
  siteOrigin = DEFAULT_SITE_ORIGIN,
) => {
  const parsed = parseUrlLike(value, siteOrigin);
  const hostname = new URL(parsed.origin || siteOrigin).hostname;
  const origin = /^(?:www\.)?mobilesx\.in$/i.test(hostname)
    ? DEFAULT_SITE_ORIGIN
    : String(parsed.origin || siteOrigin).replace(/\/+$/g, "");
  // Canonical URLs identify the preferred document URL, so tracking/filter
  // parameters and fragments are intentionally removed.
  const path = toCanonicalPagePath(parsed.pathname || "/");
  return `${origin}${path}`;
};

// Keep the original public order where multiple URLs compare the same models.
export const comparisonAliases = new Map([
  [
    "/compare/vivo-x300-ultra-and-oneplus-n6x-comparison",
    "/compare/oneplus-n6x-and-vivo-x300-ultra-comparison",
  ],
  [
    "/compare/xiaomi-17t-and-nothing-phone-4b-comparison",
    "/compare/nothing-phone-4b-and-xiaomi-17t-comparison",
  ],
  [
    "/compare/vivo-v70-fe-and-realme-16-5g-comparison",
    "/compare/realme-16-5g-and-vivo-v70-fe-comparison",
  ],
  [
    "/compare/moto-g57-power-5g-and-realme-narzo-90x-comparison",
    "/compare/realme-narzo-90x-and-moto-g57-power-5g-comparison",
  ],
  [
    "/compare/vivo-y19s-5g-and-realme-narzo-90x-comparison",
    "/compare/realme-narzo-90x-and-vivo-y19s-5g-comparison",
  ],
  [
    "/compare/redmi-note-15-5g-and-redmi-note-15-pro-5g-comparison",
    "/compare/redmi-note-15-pro-5g-and-redmi-note-15-5g-comparison",
  ],
  [
    "/compare/redmi-15c-5g-and-redmi-15-5g-comparison",
    "/compare/redmi-15-5g-and-redmi-15c-5g-comparison",
  ],
  [
    "/compare/vivo-y19s-5g-and-moto-g57-power-5g-comparison",
    "/compare/moto-g57-power-5g-and-vivo-y19s-5g-comparison",
  ],
  [
    "/compare/realme-p4-5g-and-realme-narzo-90x-and-oneplus-13-comparison",
    "/compare/realme-p4-5g-and-oneplus-13-and-realme-narzo-90x-comparison",
  ],
]);

// The shared catalog also serves a site mounted under /tech.
export const siteComparisonPath = (value) => {
  const path = toCanonicalPagePath(value)
    .replace(/^\/tech\/compare(?=\/|$)/, "/compare")
    .replace(/^\/compare\/([a-z0-9-]+)-vs-([a-z0-9-]+)$/, "/compare/$1-and-$2-comparison");
  return comparisonAliases.get(path) || path;
};

// Device order is a display preference, not a different comparison.
export function comparisonKey(path) {
  const slug = path.match(/^\/compare\/([a-z0-9-]+)-comparison$/)?.[1];
  const parts = slug?.split("-and-") || [];
  return parts.length >= 2 && parts.length <= 4 && parts.every(Boolean) &&
    new Set(parts).size === parts.length ? parts.sort().join("/") : "";
}

// Older TV links include a size that is now stored on the variant.
export const tvSizeVariant = (slug, baseSlug, variants) => {
  const size = slug?.match(/-(\d{2,3})-inch-/);
  if (!size || slug.replace(size[0], "-") !== baseSlug || !Array.isArray(variants)) return -1;
  return variants.findIndex((v) => Number.parseInt(
    v.screen_size_value ?? v.screen_size ?? v.attributes?.screen_size, 10,
  ) === Number(size[1]));
};

export default {
  toCanonicalPagePath,
  toCanonicalPageUrl,
};
