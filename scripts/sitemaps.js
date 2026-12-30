import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";

const sections = ["smartphones", "tvs", "comparisons", "brands", "categories", "articles", "pages"];
const childName = new RegExp(`^sitemap-(${sections.join("|")})(?:-[1-9]\\d*)?\\.xml$`);
const maxEntries = 50_000;
const maxBytes = 50 * 1024 * 1024;
const header = '<?xml version="1.0" encoding="UTF-8"?>\n';
const namespace = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
const start = header + `<urlset ${namespace}>\n`;
const end = "</urlset>\n";

export const escapeSitemapXml = (value) => String(value)
  .replaceAll("&", "&amp;").replaceAll('"', "&quot;")
  .replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// Use the same product catalog as the HTML renderer, so a listing such as
// /tvs/latest never becomes a product just because it has a single slug.
export function sitemapSection(pathname, isProduct) {
  if (isProduct && pathname.startsWith("/smartphones/")) return "smartphones";
  if (isProduct && pathname.startsWith("/tvs/")) return "tvs";
  if (pathname.startsWith("/compare/")) return "comparisons";
  if (pathname.startsWith("/news/")) return "articles";
  if (/^\/(smartphones|tvs|networking)\/brands?\//.test(pathname)) return "brands";
  if (/^\/(smartphones|tvs|networking|trending)(\/|$)/.test(pathname)) return "categories";
  return "pages";
}

export function buildSitemaps(entries, origin) {
  const groups = new Map(sections.map((section) => [section, []]));
  const seen = new Set();
  for (const entry of entries) {
    if (seen.has(entry.loc)) throw new Error("Duplicate sitemap URL: " + entry.loc);
    seen.add(entry.loc);
    groups.get(entry.section).push(entry);
  }

  const files = new Map();
  const emptyBytes = Buffer.byteLength(start + end);
  for (const [section, rows] of groups) {
    let part = 1;
    let bytes = emptyBytes;
    let lines = [];
    const flush = () => {
      if (!lines.length) return;
      const suffix = part === 1 ? "" : "-" + part;
      files.set(`sitemap-${section}${suffix}.xml`, start + lines.join("") + end);
      part++;
      bytes = emptyBytes;
      lines = [];
    };
    for (const { loc, lastmod } of rows) {
      const modified = lastmod ? `    <lastmod>${escapeSitemapXml(lastmod)}</lastmod>\n` : "";
      const line = `  <url>\n    <loc>${escapeSitemapXml(loc)}</loc>\n${modified}  </url>\n`;
      const size = Buffer.byteLength(line);
      if (size + emptyBytes > maxBytes) throw new Error("Sitemap entry too large");
      if (lines.length === maxEntries || bytes + size > maxBytes) flush();
      lines.push(line);
      bytes += size;
    }
    flush();
  }

  // Child-file modification times aren't available across clean deployments.
  // Keep the real per-page dates and omit speculative index timestamps.
  const links = [...files.keys()].map((file) =>
    `  <sitemap>\n    <loc>${escapeSitemapXml(origin + "/" + file)}</loc>\n  </sitemap>\n`);
  const index = header + `<sitemapindex ${namespace}>\n` + links.join("") + "</sitemapindex>\n";
  if (!links.length || links.length > maxEntries || Buffer.byteLength(index) > maxBytes) {
    throw new Error("Sitemap index is empty or exceeds the sitemap protocol limits");
  }
  files.set("sitemap.xml", index);
  return files;
}

// Compare exact URLs rather than counts. A new item cannot mask an accidental
// removal caused by an incomplete feed or a failed API call.
export function assertPublishedRoutes(previous, routes, origin) {
  const current = new Set(routes.map((path) => origin + path));
  const lost = previous.flatMap((sitemap) => sitemap.urls).filter((url) => !current.has(url));
  if (lost.length) throw new Error("Build would remove published URLs: " + lost.join(", "));
}

export function writeSitemaps(directory, files, previous = []) {
  fs.mkdirSync(directory, { recursive: true });
  for (const [name, content] of files) {
    const file = path.join(directory, name);
    if (!fs.existsSync(file) || fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n") !== content) {
      fs.writeFileSync(file, content);
    }
  }
  // Only retire files referenced by the previous index. Leave other XML alone.
  for (const { name } of previous) {
    if (name && childName.test(name) && !files.has(name)) fs.unlinkSync(path.join(directory, name));
  }
}

export function sitemapLocations(xml) {
  const values = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(([, loc]) =>
    loc.replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&"));
  if (!values.length || values.length > maxEntries || new Set(values).size !== values.length) {
    throw new Error("Sitemap contains missing, excessive or duplicate entries");
  }
  return values;
}

// Read our generated files locally. The index is never a source of HTML routes.
export function readSitemaps(directory, origin, { allowLegacy = false } = {}) {
  const read = (name) => {
    const xml = fs.readFileSync(path.join(directory, name), "utf8");
    if (Buffer.byteLength(xml) > maxBytes) throw new Error("Oversized sitemap: " + name);
    return xml;
  };
  const index = read("sitemap.xml");
  if (allowLegacy && index.includes("<urlset ")) return [{ urls: sitemapLocations(index) }];
  if (!index.includes("<sitemapindex ")) throw new Error("Expected a sitemap index");
  return sitemapLocations(index).map((loc) => {
    const name = loc.slice(origin.length + 1);
    const match = childName.exec(name);
    if (!match || loc !== origin + "/" + name) throw new Error("Unexpected child sitemap: " + loc);
    const xml = read(name);
    if (!xml.includes("<urlset ")) throw new Error("Expected a URL set: " + name);
    return { name, section: match[1], urls: sitemapLocations(xml), xml };
  });
}
