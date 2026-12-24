import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, it } from "vitest";
import { buildSitemaps, readSitemaps, sitemapSection, writeSitemaps } from "./sitemaps.js";

const origin = "https://mobilesx.in";
const entry = (url, product = false) => ({
  loc: origin + url,
  section: sitemapSection(url, product),
  lastmod: "2026-01-12",
});
let directory;
function temporaryDirectory() {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), "mobilesx-sitemaps-"));
  return directory;
}
afterEach(() => {
  if (!directory) return;
  for (const file of fs.readdirSync(directory)) fs.unlinkSync(path.join(directory, file));
  fs.rmdirSync(directory);
  directory = undefined;
});

it("keeps detail pages, listings and general pages separate across builds", () => {
  const rows = [
    entry("/smartphones/example-price-in-india", true), entry("/tvs/example", true),
    entry("/compare/example"), entry("/smartphones/brand/example"),
    entry("/tvs/latest"), entry("/tvs/features/oled"), entry("/smartphones/filter/new"),
    entry("/news/research&development"), entry("/"), entry("/news"),
  ];
  const files = buildSitemaps(rows, origin);
  writeSitemaps(temporaryDirectory(), files);
  const maps = readSitemaps(directory, origin);
  expect(maps.map((map) => map.name)).toEqual([
    "sitemap-smartphones.xml", "sitemap-tvs.xml", "sitemap-comparisons.xml",
    "sitemap-brands.xml", "sitemap-categories.xml", "sitemap-articles.xml", "sitemap-pages.xml",
  ]);
  expect(maps.flatMap((map) => map.urls)).toEqual(rows.map((row) => row.loc));
  expect(maps[4].urls).toHaveLength(3);
  expect(maps[5].xml).toContain("research&amp;development");
  expect(maps[5].xml).toContain("<lastmod>2026-01-12</lastmod>");
  expect(files.get("sitemap.xml")).not.toContain("news-sitemap.xml");
  expect(() => buildSitemaps([...rows, rows[0]], origin)).toThrow(/Duplicate/);
});

it("automatically partitions large sections and retires only obsolete generated children", () => {
  const rows = Array.from({ length: 50_001 }, (_, i) => entry("/news/article-" + i));
  writeSitemaps(temporaryDirectory(), buildSitemaps(rows, origin));
  const previous = readSitemaps(directory, origin);
  expect(previous.map((map) => map.urls.length)).toEqual([50_000, 1]);
  expect(previous[1].name).toBe("sitemap-articles-2.xml");
  fs.writeFileSync(path.join(directory, "news-sitemap.xml"), "separate");
  writeSitemaps(directory, buildSitemaps(rows.slice(0, 1), origin), previous);
  expect(fs.readdirSync(directory).sort()).toEqual(["news-sitemap.xml", "sitemap-articles.xml", "sitemap.xml"]);
  expect(readSitemaps(directory, origin)[0].urls).toEqual([rows[0].loc]);
});

it("accepts the legacy flat sitemap only during migration and fails on missing or external children", () => {
  const files = buildSitemaps([entry("/")], origin);
  const file = path.join(temporaryDirectory(), "sitemap.xml");
  fs.writeFileSync(file, files.get("sitemap-pages.xml"));
  expect(readSitemaps(directory, origin, { allowLegacy: true })[0].urls).toEqual([origin + "/"]);
  expect(() => readSitemaps(directory, origin)).toThrow(/index/);
  fs.writeFileSync(file, files.get("sitemap.xml"));
  expect(() => readSitemaps(directory, origin)).toThrow(/sitemap-pages.xml/);
  fs.writeFileSync(file, files.get("sitemap.xml").replace(origin, "https://example.org"));
  expect(() => readSitemaps(directory, origin)).toThrow(/Unexpected child/);
});
