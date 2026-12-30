import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { matchRoutes } from "react-router-dom";
import { readSitemaps, sitemapSection } from "./sitemaps.js";
import { mobileXContactChannels } from "../src/utils/mobileXContactChannels.js";
import { readListing, listingSeo } from "../src/utils/smartphoneListingState.js";
import { LEGACY_PHONE_FINDER_PATH, PHONE_FINDER_PATH, PHONE_FINDER_SEO } from "../src/utils/phoneFinderSeo.js";

const origin = "https://mobilesx.in";
const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
const routes = [...app.matchAll(/<Route\s+path=(?:"([^"]+)"|\{PHONE_FINDER_PATH\})\s+element=\{\s*<(\w+)/g)]
  .map(([, pattern, view]) => ({ path: pattern || PHONE_FINDER_PATH, view }));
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
assert(indexed.has(origin + "/phonefinder") && !indexed.has(origin + LEGACY_PHONE_FINDER_PATH), "Unexpected Phone Finder sitemap URL");
assert(
  read(LEGACY_PHONE_FINDER_PATH.slice(1) + "/index.html") === read(PHONE_FINDER_PATH.slice(1) + "/index.html"),
  "Phone Finder bookmarks must serve the canonical page directly",
);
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
const redirectSources = new Set(
  [...read("_redirects").matchAll(/^(\/\S*)\s+\S+\s+3\d\d!?\s*$/gm)].map(match => match[1]),
);
let directLinks = 0;
const comparisonUrls = new Set();
let guideCount = 0;
const brandTitles = new Set();
const listingTitles = new Set();
const listingDescriptions = new Set();
const comparedModels = new Set();
let offers = 0;
let images = 0;
for (const url of urls) {
  const { pathname } = new URL(url);
  const target = matchRoutes(routes, pathname)?.at(-1)?.route;
  assert(target && target.path !== "*" && !target.view.endsWith("Redirect"),
    "No direct React page for " + url);
  assert.equal(url, origin + pathname, "Unexpected host, query or fragment");
  assert(pathname === "/" || !pathname.endsWith("/"), url);
  const html = read(path.join(pathname, "index.html"));
  assert(!redirectSources.has(pathname), "Sitemap route has a hosting redirect " + url);
  assert(!/<meta\b[^>]*http-equiv=["']?refresh\b/i.test(html), "Meta redirect on " + url);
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
  for (const preview of [
    single(/<meta property="og:image" content="([^"]+)"/gi),
    single(/<meta name="twitter:image" content="([^"]+)"/gi),
  ]) {
    const src = new URL(preview);
    assert.equal(src.protocol, "https:", url);
    if (src.origin === origin) assert(readFileSync(path.join(dist, src.pathname)).length, url);
  }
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
    if (!["mobilesx.in", "www.mobilesx.in"].includes(target.hostname)) continue;
    const destination = origin + target.pathname;
    assert(target.origin === origin && indexed.has(destination),
      url + " links to a noncanonical destination " + href);
    if (pathname === PHONE_FINDER_PATH || target.pathname === PHONE_FINDER_PATH ||
        /^\/compare(?:\/|$)/.test(target.pathname)) {
      assert(!target.search, url + " uses an indirect link " + href);
    }
    if (target.search) continue;
    directLinks++;
    if (!target.hash) links.add(destination);
  }
  graph.set(url, links);
  const hasGuide = body.includes('data-buying-guide="true"');
  if (hasGuide) guideCount++;
  if (body.includes('data-product-prerendered="true"') || comparisonUrls.has(url)) {
    const phone = /^\/smartphones\/[^/]+-price-in-india$/.test(pathname);
    if (phone) {
      assert(!hasGuide && !body.includes('class="mx-guide-facts"'), "Unexpected smartphone buying panel " + url);
      assert(body.includes('<details class="mx-phone-links">'), "Missing related phone links " + url);
    } else {
      assert(hasGuide && body.includes('class="mx-guide-facts"'), "Missing buying advice " + url);
    }
    const guide = phone
      ? body.split('<details class="mx-phone-links">')[1].split("</details>")[0]
      : body.split('data-buying-guide="true"')[1].split("</section>")[0];
    assert(!/\b(?:undefined|NaN|null|Infinity)\b|\[object Object\]/.test(guide), "Invalid guide value " + url);
    assert(!links.has(url), "Product or comparison links to itself " + url);
  }
  const schemas = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap(([, json]) => JSON.parse(json));
  const byType = (type) => schemas.filter((entry) => entry["@type"] === type);
  if (pathname === "/contact") {
    const [page] = byType("ContactPage");
    assert.equal(page?.url, url);
    assert(!("contactPoint" in page), "contactPoint belongs on the organization");
    assert.equal(page.mainEntity?.["@type"], "Organization");
    assert.deepEqual(page.mainEntity.contactPoint, mobileXContactChannels.map(({ email, contactType }) =>
      ({ "@type": "ContactPoint", email, contactType })));
  }
  const phoneListing = readListing(pathname);
  if (phoneListing) {
    const description = single(/<meta name="description" content="([^"]+)"/gi);
    assert(!listingTitles.has(title), "Duplicate smartphone listing title " + url);
    assert(!listingDescriptions.has(description), "Duplicate smartphone listing description " + url);
    listingTitles.add(title);
    listingDescriptions.add(description);
    assert.equal(single(/<h1\b[^>]*>([^<]+)<\/h1>/gi), listingSeo(phoneListing).heading, url);
    assert.equal(single(/<meta property="og:title" content="([^"]+)"/gi), title, url);
    assert.equal(single(/<meta property="og:description" content="([^"]+)"/gi), description, url);
    assert.equal(byType("CollectionPage").length, 1, "Missing smartphone collection " + url);
    assert.equal(byType("CollectionPage")[0].url, url);
  }
  assert(byType("BreadcrumbList").length <= 1, "Duplicate breadcrumbs " + url);
  if (["/tvs/features/high-refresh-rate", "/tvs/features/large-screen"].includes(pathname)) {
    const items = byType("ItemList")[0]?.itemListElement;
    assert(items?.length, "Missing TV models " + url);
    for (const item of items) {
      assert(indexed.has(item.url) && links.has(item.url), "Unlinked TV " + item.url);
    }
  }
  if (pathname === PHONE_FINDER_PATH) {
    assert.equal(title, PHONE_FINDER_SEO.title);
    assert.equal(single(/<meta name="description" content="([^"]+)"/gi), PHONE_FINDER_SEO.description);
    assert.equal(single(/<meta property="og:image" content="([^"]+)"/gi), PHONE_FINDER_SEO.image.url);
    assert.equal(single(/<meta name="twitter:image" content="([^"]+)"/gi), PHONE_FINDER_SEO.image.url);
    assert(readFileSync(path.join(dist, new URL(PHONE_FINDER_SEO.image.url).pathname)).length > 0);
    assert.match(single(/<meta name="robots" content="([^"]+)"/gi), /\bfollow\b/i);
    const apps = byType("WebApplication");
    assert.equal(apps.length, 1);
    assert.equal(apps[0].url, url);
    assert.equal(apps[0].applicationCategory, PHONE_FINDER_SEO.applicationCategory);
    assert(!body.includes('aria-label="Breadcrumb"') && !body.includes('hooks-breadcrumb-wrap'),
      "Phone Finder should only include the structured breadcrumb");
    assert.deepEqual(byType("BreadcrumbList")[0]?.itemListElement.map(item => [item.name, item.item]),
      [["Home", origin + "/"], ["Phone Finder", url]]);
    assert(!links.has(url), "Phone Finder links to itself");
    const lists = byType("ItemList");
    assert.equal(lists.length, 1);
    assert.equal(lists[0].url, url);
    const items = lists[0].itemListElement;
    const results = body.split(">Phone results</h2>")[1]?.split("</section>")[0] || "";
    const modelLinks = [...results.matchAll(/<a\b[^>]*href="([^"]+)"/gi)].map(m => origin + m[1]);
    assert(modelLinks.length > 0 && new Set(modelLinks).size === modelLinks.length);
    assert.deepEqual(items.map(item => item.url), modelLinks);
    assert(items.every((item, i) => item.position === i + 1 && item.name && links.has(item.url)));
    assert(!body.includes("Explore smartphones in India"), "Unexpected Phone Finder directory");
    const text = body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
    for (const heading of ["Trending smartphones", "Mobile Phone Highlights in India", "Most searched smartphones", "Recently viewed smartphones"]) {
      assert(text.includes(heading), "Missing Phone Finder section " + heading);
    }
    assert([...links].some(href => href.endsWith("-price-in-india")), "Missing Phone Finder model links");
  }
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
      const variants = body.split("Variants and prices")[1]?.split("Key specifications")[0] || "";
      const prices = [...variants.matchAll(/₹([\d,]+)/g)].map(m => Number(m[1].replaceAll(",", "")));
      if (prices.length) assert(Number(offer.price) <= Math.min(...prices), "Lower variant price on " + url);
      offers++;
    }
    if (product.image) {
      assert.equal(single(/<meta property="og:image" content="([^"]+)"/gi),
        product.image.replaceAll("&", "&amp;"), "Product preview mismatch " + url);
      assert.match(product.image, /^https:\/\//);
      if (product.image.startsWith(origin + "/asset/products/")) {
        assert(readFileSync(path.join(dist, new URL(product.image).pathname)).length > 0, "Empty product image " + url);
      }
      assert(body.includes(product.image.replaceAll("&", "&amp;")), "Image mismatch " + url);
      images++;
    }
  }
}
const finder = origin + PHONE_FINDER_PATH;
console.log(`[links] ${directLinks} internal links point to canonical sitemap destinations.`);
for (const url of indexed) {
  const path = new URL(url).pathname;
  const listing = /^\/smartphones\/(filter|feature|brand)\/[^/]+$/.test(path);
  const shared = listing || ["/smartphones", "/trending/smartphones", "/smartphones/upcoming", "/compare"].includes(path);
  if (["/smartphones", "/compare", "/trending/smartphones", "/smartphones/filter/new"].includes(path)) {
    assert(graph.get(finder).has(url), "Phone Finder missing " + path);
  }
  if (shared || path === "/") assert(graph.get(url).has(finder), path + " missing Phone Finder link");
}
// Count distinct referring pages, excluding self links and repeated anchors.
const sources = new Map(urls.map(url => [url, new Set()]));
for (const [page, links] of graph) {
  for (const link of links) if (link !== page) sources.get(link).add(page);
}
const depth = new Map([[origin + "/", 0]]);
for (const [page, distance] of depth) {
  for (const link of graph.get(page)) if (!depth.has(link)) depth.set(link, distance + 1);
}
const missing = urls.filter((url) => !depth.has(url));
assert.deepEqual(missing, [], "Unreachable URLs " + missing.join(", "));
const weak = urls.filter(url => sources.get(url).size < 2);
const deep = urls.filter(url => depth.get(url) > 3);
console.log("[links] " + weak.length + " pages with fewer than two referring pages, " +
  deep.length + " beyond three clicks from home.");
assert.deepEqual(weak, [], "Add a second relevant referring page for " + weak.join(", "));
assert.deepEqual(deep, [], "Check navigation depth for " + deep.join(", "));
for (const url of comparisonUrls) {
  for (const model of url.slice((origin + "/compare/").length, -"-comparison".length).split("-and-")) {
    const product = origin + "/smartphones/" + model + "-price-in-india";
    assert(graph.get(product)?.has(url), product + " missing link to " + url);
    assert(graph.get(url).has(product), url + " missing link to " + product);
  }
  assert(graph.get(origin + "/popular-comparisons")?.has(url), "Missing comparison directory link " + url);
}
console.log("[guides] " + guideCount + " guides. Every comparison linked from a product and the directory.");
for (const file of ["app.html", "404.html"]) {
  const html = read(file);
  assert.match(html, /name="robots" content="noindex/);
  assert(!html.includes('rel="canonical"'), "Fallback declares a canonical " + file);
}
console.log(`[seo] ${urls.length} indexable URLs reachable from home, ${offers} priced products, ${images} product images. Canonicals, robots, HTML and JSON-LD passed.`);
