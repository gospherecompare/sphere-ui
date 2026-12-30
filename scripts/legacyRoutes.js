import { comparisonAliases } from "../src/utils/publicUrl.js";
import { LEGACY_PHONE_FINDER_PATH, PHONE_FINDER_PATH } from "../src/utils/phoneFinderSeo.js";

const oldFeatures = {
  "ai/ai-smartphones": "ai-features",
  "battery/long-battery-phones": "long-battery",
  "camera/camera-phones": "high-camera",
  "camera/ois-phones": "ois",
  "camera/periscope-phones": "periscope",
  "charging/fast-charging-phones": "fast-charging",
  "charging/wireless-charging-phones": "wireless-charging",
  "connectivity/esim-phones": "esim",
  "connectivity/nfc-phones": "nfc",
  "display/amoled-phones": "amoled",
  "display/high-refresh-rate-phones": "high-refresh-rate",
  "durability/ip-rated-phones": "ip-rating",
  "gaming/gaming-phones": "gaming",
  "memory/lpddr5x-phones": "lpddr5x",
  "network/5g-phones": "5g",
  "network/wifi-7-phones": "wifi-7",
  "performance/high-ram-phones": "high-ram",
  "security/fingerprint-phones": "fingerprint",
  "storage/ufs-4-phones": "ufs-4",
};

export function brand5gDestination(path, phones, eligible) {
  if (!phones.length || !eligible.length) return "";
  return eligible.length === phones.length ? path : path + "/feature/5g";
}

// Generate only direct replacements backed by the current, indexable catalog.
// Retired categories, unresolved models and empty filters have no substitute.
export function legacyRoutes(paths, catalogLinks, feedAliases = new Map()) {
  const indexed = new Set(paths);
  const redirects = new Map();
  const add = (from, to) => {
    if (!indexed.has(to) || indexed.has(from)) return;
    if (![from, to].every((p) => /^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(p))) {
      throw new Error("Invalid public alias " + from);
    }
    if (redirects.has(from) && redirects.get(from) !== to) {
      throw new Error("Ambiguous legacy destination " + from);
    }
    redirects.set(from, to);
  };
  add(LEGACY_PHONE_FINDER_PATH, PHONE_FINDER_PATH);
  add("/phone-finder", PHONE_FINDER_PATH);
  add("/tvs/k-55xr35m2", "/tvs/sony-bravia-3-ii-55-inch-4k-hdr-smart-led-google-tv");
  // Preserve real entry points without rewriting arbitrary missing URLs to a SPA.
  for (const from of ["/search", "/brands", "/mobiles", "/devices/smartphones"]) {
    add(from, "/smartphones");
  }
  for (const from of ["/appliances", "/devices/appliances", "/devices/tvs"]) {
    add(from, "/tvs");
  }
  add("/devices/networking", "/networking");
  add("/smartphones/latest", "/smartphones/filter/new");
  add("/smartphones/top", "/trending/smartphones");
  add("/trending", "/trending/smartphones");
  add("/trending/smartphone", "/trending/smartphones");
  add("/trending/tv", "/trending/tvs");
  add("/tvs/filter/new", "/tvs/latest");
  add("/smartphones/directory/all-models/list", "/smartphones");
  add("/smartphones/discover/latest/launches", "/smartphones/filter/new");
  add("/smartphones/discover/upcoming/launches", "/smartphones/upcoming");
  for (const [feature, slug] of Object.entries(oldFeatures)) {
    add("/smartphones/features/" + feature, "/smartphones/feature/" + slug);
  }
  for (const [alias, target] of [...comparisonAliases, ...feedAliases]) {
    add(alias, target);
    add("/tech" + alias, target);
  }
  const fiveG = new Set(catalogLinks.get("/smartphones/feature/5g") || []);
  for (const path of indexed) {
    const model = path.match(/^\/smartphones\/([a-z0-9-]+-price-in-india)$/)?.[1];
    if (model) {
      for (const prefix of ["/smartphone/", "/devices/smartphones/", "/devices/mobiles/"]) {
        add(prefix + model, path);
      }
    }
    const tv = path.match(/^\/tvs\/(?!latest$)([a-z0-9-]+)$/)?.[1];
    if (tv) {
      for (const prefix of ["/appliances/", "/devices/tvs/", "/devices/appliances/"]) {
        add(prefix + tv, path);
      }
    }
    const pair = path.match(/^\/smartphones\/brand\/([a-z0-9-]+)\/feature\/([a-z0-9-]+)$/);
    if (pair) add("/smartphones/feature/" + pair[2] + "/brand/" + pair[1], path);
    if (["/compare", "/tvs", "/trending/smartphones"].includes(path) || path.startsWith("/compare/")) {
      add("/tech" + path, path);
    }
    const range = path.match(/^\/smartphones\/filter\/((?:under|above)-\d+)$/);
    if (range) add("/smartphones/price-range/" + range[1] + "/phones", path);
    const brand = path.match(/^\/smartphones\/brand\/([a-z0-9-]+)$/)?.[1];
    if (!brand) continue;
    add("/brand/" + brand, path);
    const base = "/smartphones/brands/" + brand + "/";
    const phones = catalogLinks.get(path) || [];
    if (!phones.length) continue;
    add(base + "models", path);
    add(base + "features/network/5g-phones",
      brand5gDestination(path, phones, phones.filter((phone) => fiveG.has(phone))));
    for (const phone of phones) {
      const slug = phone.path.match(/^\/smartphones\/([a-z0-9-]+)-price-in-india$/)?.[1];
      if (!slug) continue;
      const model = slug.startsWith(brand + "-") ? slug.slice(brand.length + 1) : slug;
      if (model && model !== "models") add(base + model, phone.path);
    }
  }
  return redirects;
}

// Worker assets handle exact redirects before serving any matching file.
// Use segment placeholders for slashes to stay under the 2,000 static rule limit.
export function cloudflareRedirects(aliases, routes) {
  const rules = new Map([
    ["/index.html", "/"], ["/Smartphones", "/smartphones"],
    ["/Smartphones/", "/smartphones"], ["/News", "/news"], ["/News/", "/news"],
    ...aliases,
  ]);
  // Resolve old comparison orders before the generic slash rule. Keep the
  // bulk /tech/compare copies on the shared rule to conserve static slots.
  for (const [source, target] of rules) {
    if (source.endsWith("/") || source.includes(".")) continue;
    if (source.startsWith("/compare/") || !source.slice(1).includes("/")) {
      rules.set(source + "/", target);
    }
  }
  if (rules.size > 2000) throw new Error("Cloudflare static redirect limit exceeded");
  const lines = [];
  const pages = new Set(routes);
  for (const [source, target] of rules) {
    if (!pages.has(target) || pages.has(source) || rules.has(target)) {
      throw new Error("Invalid redirect " + source + " to " + target);
    }
    lines.push(source + " " + target + " 301");
  }
  // Anchor the first segment to a known public section. Do not match assets
  // or turn visitor-supplied strings into external redirect destinations.
  const patterns = new Set();
  for (const page of [...pages, ...rules.keys()]) {
    if (page === "/" || page.endsWith("/") || page.includes(".")) continue;
    const [first, ...rest] = page.slice(1).split("/");
    if (!rest.length) {
      if (pages.has(page)) lines.push(page + "/ " + page + " 301");
      continue;
    }
    patterns.add("/" + first + rest.map((_, i) => "/:part" + i).join(""));
  }
  if (lines.length > 2000 || patterns.size > 100) throw new Error("Cloudflare redirect limit exceeded");
  for (const path of patterns) lines.push(path + "/ " + path + " 301");
  return lines.join("\n") + "\n";
}

// Static hosting cannot forward query parameters in route replacements.
// Keep the target fixed and carry only the visitor's search and fragment.
export function legacyHtml(target, origin) {
  const url = origin + target;
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<title>Page moved | MobilesX</title><link rel="canonical" href="' + url + '">' +
    '<script>location.replace(' + JSON.stringify(target) + '+location.search+location.hash)</script>' +
    '<meta http-equiv="refresh" content="0;url=' + url + '"></head>' +
    '<body><a href="' + target + '">Continue to MobilesX</a></body></html>';
}
