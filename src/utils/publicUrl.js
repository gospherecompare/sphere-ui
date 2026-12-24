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

// The shared catalog also serves a site mounted under /tech.
export const siteComparisonPath = (value) =>
  toCanonicalPagePath(value).replace(/^\/tech\/compare(?=\/|$)/, "/compare");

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
