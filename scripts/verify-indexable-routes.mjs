import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readSitemaps } from "./sitemaps.js";
import { comparisonAliases, comparisonKey } from "../src/utils/publicUrl.js";
import { retainedComparisons } from "./retainedComparisons.js";

const SITE_ORIGIN = "https://mobilesx.in";
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(scriptDir, "..");
const distDir = path.join(clientRoot, "dist");

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const decodeHtml = (value = "") =>
  String(value || "")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/&nbsp;/gi, " ");

const extract = (html, pattern, label) => {
  const value = html.match(pattern)?.[1] || "";
  assert(value, `Missing ${label}`);
  return decodeHtml(value.trim());
};

const normalizeDuplicateValue = (value = "") =>
  String(value || "").replace(/\s+/g, " ").trim().toLowerCase();

const routeFileFromUrl = (url) => {
  const pathname = new URL(url).pathname;
  const routeParts = pathname.split("/").filter(Boolean);
  return path.join(distDir, ...routeParts, "index.html");
};

const readRouteHtml = async (url) => {
  const filePath = routeFileFromUrl(url);
  try {
    return await fs.readFile(filePath, "utf8");
  } catch (error) {
    throw new Error(`Missing generated HTML for ${url}: ${filePath}`, {
      cause: error,
    });
  }
};

const inspectDescriptions = (html, url) => {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  const values = ['name="description"', 'property="og:description"', 'name="twitter:description"'].map((key) => {
    const matches = tags.filter((tag) => tag.includes(key));
    assert(matches.length === 1, `${url} has ${matches.length} tags for ${key}`);
    assert(matches[0].includes('data-rh="true"'), `${url} has an unmanaged ${key}`);
    return extract(matches[0], /\bcontent="([^"]+)"/i, `${url} ${key}`);
  });
  assert(new Set(values).size === 1, `${url} has inconsistent social descriptions`);
  return values[0];
};

const inspectIndexableHead = (html, url) => {
  assert(!/hook-prerender-data|__HOOKS_PRERENDER_DATA__/.test(html), `${url} embeds raw API data`);
  const title = extract(html, /<title>([\s\S]*?)<\/title>/i, `${url} title`);
  const description = inspectDescriptions(html, url);
  const robots = extract(
    html,
    /<meta\s+name=["']robots["'][^>]*content=["']([^"']+)["']/i,
    `${url} robots meta`,
  );
  const canonical = extract(
    html,
    /<link\s+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i,
    `${url} canonical`,
  );
  const ogUrl = extract(
    html,
    /<meta\s+property=["']og:url["'][^>]*content=["']([^"']+)["']/i,
    `${url} og:url`,
  );

  assert(title.length >= 15, `${url} has an unexpectedly short title`);
  assert(
    description.length >= 50,
    `${url} has an unexpectedly short meta description`,
  );
  assert(/\bindex\b/i.test(robots), `${url} is missing robots index`);
  assert(/\bfollow\b/i.test(robots), `${url} is missing robots follow`);
  assert(!/noindex/i.test(robots), `${url} unexpectedly contains noindex`);
  assert(canonical === url, `${url} canonical points to ${canonical}`);
  assert(ogUrl === url, `${url} og:url points to ${ogUrl}`);
  assert(
    !/<meta\s+http-equiv=["']refresh["']/i.test(html),
    `${url} contains a meta refresh redirect`,
  );

  return { title, description, canonical };
};

const readSchemas = (html) =>
  [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap(([, source]) => {
      const schema = JSON.parse(source);
      return schema["@graph"] || schema;
    });

const findDuplicateGroups = (rows, field) => {
  const groups = new Map();
  rows.forEach((row) => {
    const key = normalizeDuplicateValue(row[field]);
    if (!key) return;
    groups.set(key, [...(groups.get(key) || []), row.url]);
  });
  return [...groups.values()].filter((urls) => urls.length > 1);
};

const assertNoDuplicates = (rows, field) => {
  const duplicates = findDuplicateGroups(rows, field);
  assert(
    duplicates.length === 0,
    `Duplicate comparison ${field} values: ${duplicates
      .map((urls) => urls.join(", "))
      .join("; ")}`,
  );
};

const verifyControlRoute = async (urls, pathnamePattern, label) => {
  const url = urls.find((candidate) => pathnamePattern.test(new URL(candidate).pathname));
  assert(url, `Sitemap has no ${label} control URL`);
  const html = await readRouteHtml(url);
  inspectIndexableHead(html, url);
  return url;
};

const run = async () => {
  const urls = readSitemaps(distDir, SITE_ORIGIN).flatMap((map) => map.urls);

  assert(urls.length > 0, "dist/sitemap.xml contains no URLs");
  assert(new Set(urls).size === urls.length, "dist/sitemap.xml contains duplicate URLs");
  urls.forEach((url) => {
    const parsed = new URL(url);
    assert(parsed.origin === SITE_ORIGIN, `Sitemap URL uses another origin: ${url}`);
    assert(!parsed.search && !parsed.hash, `Sitemap URL contains a query or hash: ${url}`);
    assert(
      parsed.pathname === "/" || !parsed.pathname.endsWith("/"),
      `Sitemap URL has an unexpected trailing slash: ${url}`,
    );
  });

  const compareUrls = urls.filter((url) => /^\/compare\/[^/]+$/.test(new URL(url).pathname));
  assert(compareUrls.length > 0, "Sitemap contains no comparison detail URLs");
  // These three-phone URLs were crawled after dropping out of the popular
  // feed. Keep the original order while all three product pages still exist.
  for (const models of [
    ["iqoo-15", "realme-gt-7", "vivo-y31-pro-5g"],
    ["oneplus-15r", "oneplus-13", "iqoo-15"],
  ]) {
    const address = SITE_ORIGIN + "/compare/" + models.join("-and-") + "-comparison";
    const available = models.every(model => urls.includes(
      SITE_ORIGIN + "/smartphones/" + model + "-price-in-india",
    ));
    assert(compareUrls.includes(address) === available, "Historical comparison inventory mismatch " + address);
  }
  const keys = compareUrls.map((url) => comparisonKey(new URL(url).pathname));
  const redirects = new Map((await fs.readFile(path.join(distDir, "_redirects"), "utf8"))
    .trim().split(/\r?\n/).map(line => line.split(" ")));
  for (const route of retainedComparisons) {
    const key = comparisonKey(route);
    assert(key, "Invalid retained comparison " + route);
    const available = key.split("/").every(slug =>
      urls.includes(SITE_ORIGIN + "/smartphones/" + slug + "-price-in-india"));
    const canonical = compareUrls[keys.indexOf(key)];
    assert(Boolean(canonical) === available, "Check retained comparison inventory " + route);
    if (canonical && canonical !== SITE_ORIGIN + route) {
      assert(redirects.get(route) === new URL(canonical).pathname, "Missing direct redirect " + route);
    }
  }
  assert(keys.every(Boolean) && new Set(keys).size === keys.length,
    "Comparison sitemap contains an invalid or repeated set of devices");

  for (const [alias, canonical] of comparisonAliases) {
    if (!urls.includes(SITE_ORIGIN + canonical)) continue;
    assert(comparisonKey(alias) === comparisonKey(canonical), "Different models in alias " + alias);
    const target = await readRouteHtml(SITE_ORIGIN + canonical);
    for (const prefix of ["", "/tech"]) {
      assert(await readRouteHtml(SITE_ORIGIN + prefix + alias) === target,
        prefix + alias + " must serve the canonical comparison HTML");
    }
  }

  inspectDescriptions(await fs.readFile(path.join(distDir, "app.html"), "utf8"), "app.html");
  const rows = [];
  for (const url of compareUrls) {
    const html = await readRouteHtml(url);
    const head = inspectIndexableHead(html, url);
    const oldPath = SITE_ORIGIN + "/tech" + new URL(url).pathname;
    assert(await readRouteHtml(oldPath) === html, `${oldPath} must serve the same comparison without redirecting`);

    assert(
      /<main\b[^>]*data-compare-prerendered=["']detail["']/i.test(html),
      `${url} is missing semantic initial comparison HTML`,
    );
    const heading = extract(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i, `${url} heading`);
    const names = heading.split(" vs ");
    const words = (value) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    assert(names.every((name) => words(name) && [head.title, head.description].every(
      (field) => words(field).includes(words(name)))), `${url} metadata omits a model`);
    const productArticles = html.match(/<article\b/gi) || [];
    assert(
      productArticles.length === names.length && names.length >= 2 && names.length <= 3,
      `${url} has ${productArticles.length} initial product cards`,
    );
    const schemas = readSchemas(html);
    const find = (type) => schemas.find((schema) => schema["@type"] === type);
    assert(find("BreadcrumbList"), `${url} is missing BreadcrumbList JSON-LD`);
    assert(find("WebApplication")?.url === url, `${url} has an inconsistent WebApplication URL`);
    assert(
      find("ItemList")?.itemListElement?.length === productArticles.length,
      `${url} comparison schema and rendered product counts differ`,
    );

    rows.push({ url, ...head });
  }

  for (const field of ["title", "description", "canonical"]) {
    assertNoDuplicates(rows, field);
  }

  const controls = await Promise.all([
    verifyControlRoute(
      urls,
      /^\/smartphones\/(?!brand\/|filter\/|feature\/)[^/]+$/,
      "smartphone detail",
    ),
    verifyControlRoute(
      urls,
      /^\/tvs\/(?!brand\/|filter\/|feature\/)[^/]+$/,
      "TV detail",
    ),
    verifyControlRoute(urls, /^\/news\/[^/]+$/, "news article"),
  ]);

  console.log(
    `[indexable-routes] Verified ${compareUrls.length} comparison detail URLs, ${controls.length} unrelated control routes, sitemap/canonical parity, initial comparison content, schemas, unique metadata, and absence of inline API payloads.`,
  );
};

await run();
