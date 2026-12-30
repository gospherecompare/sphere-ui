import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { readSitemaps, sitemapLocations } from "./sitemaps.js";

const production = "https://mobilesx.in";
const base = new URL(process.argv[2] || "http://127.0.0.1:8787").origin;
const local = new URL(base).hostname === "127.0.0.1";
const preview = new URL(base).hostname.endsWith(".workers.dev");
const sitemaps = readSitemaps("dist", production);
const urls = sitemaps.flatMap(map => map.urls);
const localFiles = readdirSync("dist/assets").filter(name => /\.(js|css)$/.test(name));
const redirects = readFileSync("dist/_redirects", "utf8").trim().split(/\r?\n/)
  .map(line => line.split(" ")).filter(([path]) => !path.includes(":"));

async function get(path, status, type) {
  let result, body;
  try {
    result = await fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(20000) });
    body = await result.text();
  } catch (error) {
    throw new Error("Network request failed for " + base + path, { cause: error });
  }
  if (result.status !== status) {
    const details = ["location", "cf-ray", "cf-cache-status", "cf-mitigated"]
      .filter(key => result.headers.has(key)).map(key => key + "=" + result.headers.get(key));
    assert.fail(path + " expected " + status + ", returned " + result.status + " " + details.join(" "));
  }
  if (type) {
    assert.match(result.headers.get("content-type") || "", type, path);
    assert(body.trim().length > 0, path);
  }
  return { body, headers: result.headers };
}

async function checkRedirect(from, to) {
  const { headers } = await get(from + "?maxPrice=20000", 301);
  assert.equal(new URL(headers.get("location"), base).href, base + to + "?maxPrice=20000", from);
}

const tasks = [];
for (const url of urls) {
  const path = new URL(url).pathname;
  tasks.push(async () => {
    const { body, headers } = await get(path, 200, /text\/html/);
    assert(body.includes('<link rel="canonical" href="' + url + '"'), path + " canonical");
    assert.match(body, /<h1\b[^>]*>\s*\S/i, path + " missing initial heading");
    assert.match(body, /<meta name="robots" content="index,\s*follow/i, path + " robots");
    assert(!/immutable/.test(headers.get("cache-control")), path);
    if (preview) assert.match(headers.get("x-robots-tag") || "", /noindex/, path);
    if (base === production) assert.doesNotMatch(headers.get("x-robots-tag") || "", /noindex/, path);
    if (path.startsWith("/compare/")) assert(body.includes('data-compare-prerendered="detail"'), path);
    if (local && path !== "/") await checkRedirect(path + "/", path);
  });
}
// Vite chunk hashes can differ between local Windows and Cloudflare's Linux build.
// Start with the release's actual entry points and hashed lazy imports.
async function releaseAssets() {
  const { body } = await get("/", 200, /text\/html/);
  const imports = text => [...text.matchAll(/["'`](?:\.\/|\/?assets\/)([\w.-]+\.(?:js|css))["'`]/g)]
    .map(match => match[1]);
  const names = new Set(imports(body));
  for (const name of [...names].filter(name => name.endsWith(".js"))) {
    const entry = await get("/assets/" + name, 200, /javascript/);
    for (const file of imports(entry.body)) names.add(file);
  }
  assert.equal(names.size, localFiles.length, "Check the release's asset graph against the local build");
  return [...names];
}
const scripts = local ? localFiles : await releaseAssets();
for (const name of scripts) {
  tasks.push(async () => {
    const { body, headers } = await get("/assets/" + name, 200, name.endsWith(".js") ? /javascript/ : /text\/css/);
    assert(!body.trimStart().startsWith("<"), name);
    assert.match(headers.get("cache-control") || "", /immutable/, name);
  });
}
for (const [from, to] of redirects) {
  if (local || ["/News", "/tech/phonefinder", "/smartphones/latest", "/mobiles/"].includes(from)
    || /^\/compare\/[^/]+\/$/.test(from)) {
    tasks.push(() => checkRedirect(from, to));
  }
}
for (const path of ["/smartphones/brand/oppo", "/compare", "/news", "/tvs"]) {
  await checkRedirect(path + "/", path);
}
for (const path of ["/no-such-page-mx-check", "/compare/no-such-comparison-mx", "/assets/missing-mx.js"]) {
  await get(path, 404);
}
await get("/compare?models=test-one-and-test-two-comparison", 200, /text\/html/);
const { body: policy } = await get("/robots.txt", 200, /text\/plain/);
for (const name of ["sitemap.xml", "news-sitemap.xml"]) {
  assert(policy.includes("Sitemap: " + production + "/" + name), "Missing crawler link to " + name);
}
await get("/news-sitemap.xml", 200, /xml/);
// A stale edge copy can still be valid XML with a 200 response. Compare the
// actual URL sets, allowing lastmod and feed ordering to differ across builds.
const index = { name: "sitemap.xml", urls: sitemaps.map(map => production + "/" + map.name) };
for (const map of [index, ...sitemaps]) {
  const { body } = await get("/" + map.name, 200, /xml/);
  assert.deepEqual(new Set(sitemapLocations(body)), new Set(map.urls), map.name + " differs from build");
}
for (const file of ["encrypted-image-worker.js", "firebase-messaging-sw.js"]) {
  await get("/" + file, 200, /javascript/);
}
for (const file of ["favicon.ico", "images/favicon.ico"]) await get("/" + file, 200, /image/);
const total = tasks.length;
await Promise.all(Array.from({ length: local ? 8 : 3 }, async () => {
  while (tasks.length) await tasks.shift()();
}));
console.log(base, total, "checks passed including", urls.length, "sitemap pages and", scripts.length, "JS/CSS assets.");
