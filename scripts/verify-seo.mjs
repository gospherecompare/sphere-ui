import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { readSitemaps, sitemapSection } from "./sitemaps.js";

const origin = "https://mobilesx.in";
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const read = (file) => readFileSync(path.join(dist, file), "utf8");
const sitemaps = readSitemaps(dist, origin);
const robots = read("robots.txt");
assert.match(robots, /User-agent:\s*\*\s*Allow:\s*\//i);
assert.deepEqual([...robots.matchAll(/^Sitemap:\s*(\S+)/gmi)].map((m) => m[1]), [
  origin + "/sitemap.xml", origin + "/news-sitemap.xml",
]);
const urls = sitemaps.flatMap((map) => map.urls);
const indexed = new Set(urls);
assert(indexed.has(origin + "/") && indexed.size === urls.length);
const sections = new Map();
for (const { name, xml, section, urls: members } of sitemaps) {
  for (const [, date] of xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)) {
    assert(Date.parse(date) <= Date.now(), "Invalid sitemap date " + date);
  }
  for (const url of members) sections.set(url, section);
  console.log(`[sitemap] ${name}: ${members.length} URLs`);
}
for (const [, url] of read("news-sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)) {
  assert(indexed.has(url) && url.startsWith(origin + "/news/"), "Invalid news URL " + url);
}

const graph = new Map();
const productLinks = new Set();
const comparisonUrls = new Set();
let guideCount = 0;
const brandTitles = new Set();
const comparedModels = new Set();
let offers = 0;
let images = 0;
for (const url of urls) {
  const { pathname } = new URL(url);
  assert.equal(url, origin + pathname, "Unexpected host, query or fragment");
  assert(pathname === "/" || !pathname.endsWith("/"), url);
  const html = read(path.join(pathname, "index.html"));
  const body = html.split('<div id="root">')[1]?.split("</body>")[0];
  assert(body && !html.includes("__HOOKS_PRERENDER_DATA__"), url);
  assert.equal(sections.get(url), sitemapSection(pathname, body.includes('data-product-prerendered="true"')), url);
  const single = (regex) => {
    const results = [...html.matchAll(regex)];
    assert.equal(results.length, 1, url + " expected one " + regex);
    return results[0][1];
  };
  assert.equal(single(/<link rel="canonical" href="([^"]+)"/gi), url);
  assert.equal(single(/<meta property="og:url" content="([^"]+)"/gi), url);
  assert.match(single(/<meta name="robots" content="([^"]+)"/gi), /\bindex\b/i);
  const title = single(/<title>([^<]+)<\/title>/gi);
  if (pathname.startsWith("/smartphones/brand/")) {
    assert(!brandTitles.has(title), "Duplicate brand title " + title);
    brandTitles.add(title);
    if (pathname.endsWith("/feature/5g")) {
      const brand = pathname.split("/")[3];
      assert(title.toLowerCase().includes(brand) && /5G/.test(title), url);
    }
  }
  if (pathname.startsWith("/compare/")) {
    comparisonUrls.add(url);
    const models = pathname.slice("/compare/".length, -"-comparison".length).split("-and-");
    assert([2, 3].includes(models.length) && new Set(models).size === models.length, url);
    const key = models.sort().join("|");
    assert(!comparedModels.has(key), "Duplicate ordering " + url);
    comparedModels.add(key);
    assert(body.includes('<th scope="row">'), "Missing comparison specs " + url);
    for (const model of models) {
      assert(body.includes('/smartphones/' + model + '-price-in-india"'), "Missing model link " + url);
    }
  }
  single(/<meta name="description" content="([^"]+)"/gi);
  single(/<h1\b[^>]*>([\s\S]+?)<\/h1>/gi);
  const links = new Set();
  for (const [, href] of body.matchAll(/<a\b[^>]*\shref="([^"]+)"/gi)) {
    const target = new URL(href, url);
    if (target.origin !== origin || target.search || target.hash) continue;
    assert(indexed.has(target.href), url + " links to " + href + " outside the sitemap");
    links.add(target.href);
  }
  graph.set(url, links);
  const hasGuide = body.includes('data-buying-guide="true"');
  if (hasGuide) guideCount++;
  if (body.includes('data-product-prerendered="true"') || comparisonUrls.has(url)) {
    assert(hasGuide && body.includes('class="mx-guide-facts"'), "Missing buying advice " + url);
    const guide = body.split('data-buying-guide="true"')[1].split("</section>")[0];
    assert(!/\b(?:undefined|NaN|null|Infinity)\b|\[object Object\]/.test(guide), "Invalid guide value " + url);
    assert(!links.has(url), "Product or comparison links to itself " + url);
    if (!comparisonUrls.has(url)) for (const link of links) {
      if (link.startsWith(origin + "/compare/")) productLinks.add(link);
    }
  }
  const schemas = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap(([, json]) => JSON.parse(json));
  const byType = (type) => schemas.filter((entry) => entry["@type"] === type);
  assert(byType("BreadcrumbList").length <= 1, "Duplicate breadcrumbs " + url);
  if (body.includes('data-product-prerendered="true"')) {
    assert.equal(byType("Product").length, 1, url);
    const product = byType("Product")[0];
    assert.equal(product.url, url);
    assert.equal(byType("BreadcrumbList")[0]?.itemListElement.at(-1).item, url);
    assert(product.name && product.additionalProperty?.length, "Missing specifications " + url);
    const offer = product.offers;
    if (offer) {
      assert(offer.priceCurrency === "INR" && Number(offer.price) > 0, url);
      assert.equal(offer.url, url);
      assert(body.includes(Number(offer.price).toLocaleString("en-IN")), "Price mismatch " + url);
      offers++;
    }
    if (product.image) {
      assert.match(product.image, /^https:\/\//);
      assert(body.includes(product.image.replaceAll("&", "&amp;")), "Image mismatch " + url);
      images++;
    }
  }
}
const reachable = new Set([origin + "/"]);
for (const url of reachable) for (const link of graph.get(url)) reachable.add(link);
const missing = urls.filter((url) => !reachable.has(url));
assert.deepEqual(missing, [], "Unreachable URLs " + missing.join(", "));
for (const url of comparisonUrls) {
  assert(productLinks.has(url), "Comparison missing a product link " + url);
  assert(graph.get(origin + "/popular-comparisons")?.has(url), "Missing comparison directory link " + url);
}
console.log("[guides] " + guideCount + " guides. Every comparison linked from a product and the directory.");
for (const file of ["app.html", "404.html"]) {
  const html = read(file);
  assert.match(html, /name="robots" content="noindex/);
  assert(!html.includes('rel="canonical"'), "Fallback declares a canonical " + file);
}
console.log(`[seo] ${urls.length} indexable URLs reachable from home, ${offers} priced products, ${images} product images. Canonicals, robots, HTML and JSON-LD passed.`);
