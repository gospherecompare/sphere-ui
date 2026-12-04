import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const SITE_ORIGIN = "https://mobilesx.in";
const PREVIEW_ORIGIN = "http://127.0.0.1:4174";
const testDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(testDir, "../dist");
const LEGACY_SMARTPHONE_LINK =
  /^\/(?:smartphones$|smartphone(?:\/|$)|mobiles$|india\/smartphones(?:\/|$)|smartphones\/(?:filter|brand|feature|latest|upcoming|top)(?:\/|$)|smartphones\/[^/]+$|trending\/smartphones$)/i;

const decodeXml = (value = "") =>
  String(value)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");

const getSitemapPaths = async (filename = "sitemap.xml") => {
  const xml = await fs.readFile(path.join(distDir, filename), "utf8");
  return [...xml.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)].map(
    (match) => new URL(decodeXml(match[1].trim())).pathname,
  );
};

const getGeneratedPagePaths = async () => {
  const files = [];
  const visit = async (directory, relativeDirectory = "") => {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      const relativePath = path.posix.join(relativeDirectory, entry.name);
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(absolutePath, relativePath);
      } else if (entry.isFile() && entry.name.endsWith(".html")) {
        files.push(
          relativePath === "index.html"
            ? "/"
            : `/${relativePath.replace(/\.html$/i, "")}`,
        );
      }
    }
  };

  await visit(distDir);
  return files;
};

const canonicalTestPaths = async () => {
  const paths = await getSitemapPaths();
  const product = paths.find((pathname) =>
    /^\/smartphones\/brands\/[^/]+\/[^/]+$/.test(pathname),
  );
  const news = paths.find((pathname) => pathname.startsWith("/news/"));
  return [
    ...new Set([
      "/",
      "/smartphones/directory/all-models/list",
      "/smartphones/brands/google/models",
      product,
      news,
    ].filter(Boolean)),
  ];
};

const assertNoLegacyHost = (value, label) => {
  expect(value, `${label} contains the retired domain`).not.toMatch(/tryhook\.shop/i);
};

const escapeRegExp = (value = "") => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test("prerendered pages keep one React Helmet canonical after client render", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /hydration|did not match|server html/i.test(message.text())
    ) {
      errors.push(message.text());
    }
  });

  for (const pathname of await canonicalTestPaths()) {
    const url = `${PREVIEW_ORIGIN}${pathname}`;
    const response = await page.goto(url, { waitUntil: "domcontentloaded" });
    expect(response, `${pathname} did not return a document`).not.toBeNull();
    expect(response.status(), `${pathname} returned a non-success status`).toBe(200);
    expect(response.url(), `${pathname} changed URL while loading`).toBe(url);
    expect(response.request().redirectedFrom(), `${pathname} redirected`).toBeNull();

    const rawHtml = await response.text();
    expect(rawHtml).toMatch(/<title>[^<]{15,}<\/title>/i);
    const canonical = escapeRegExp(`${SITE_ORIGIN}${pathname}`);
    expect(rawHtml).toMatch(
      new RegExp(`<link\\s+rel=["']canonical["'][^>]*href=["']${canonical}["']`, "i"),
    );
    expect(rawHtml).toMatch(
      new RegExp(`<meta\\s+property=["']og:url["'][^>]*content=["']${canonical}["']`, "i"),
    );
    expect(rawHtml).toMatch(/<main\b/i);
    assertNoLegacyHost(rawHtml, `${pathname} HTML`);
    if (
      pathname.endsWith("/models") ||
      pathname.includes("/price-range/")
    ) {
      expect(rawHtml).toMatch(
        /<main\b[^>]*data-listing-prerendered=["']true["']/i,
      );
      expect(rawHtml).toMatch(
        /<a\b[^>]*href=["']\/smartphones\/brands\/[^"']+["']/i,
      );
    }

    await expect(page.locator("head title")).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /\bindex\b.*\bfollow\b/i,
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      `${SITE_ORIGIN}${pathname}`,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE_ORIGIN}${pathname}`,
    );
    await expect(page.locator("#root")).not.toBeEmpty();

    const title = await page.title();
    expect(title.trim().length).toBeGreaterThanOrEqual(15);
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description?.trim().length).toBeGreaterThanOrEqual(50);

    const htmlState = await page.locator("html").evaluate((node) => node.outerHTML);
    assertNoLegacyHost(htmlState, `${pathname} hydrated document`);

    const internalLinks = await page.locator("a[href]").evaluateAll((anchors) =>
      anchors
        .map((anchor) => anchor.getAttribute("href"))
        .filter(
          (href) =>
            href &&
            (href.startsWith("/") || href.startsWith("https://mobilesx.in/")),
        ),
    );
    internalLinks.forEach((href) => {
      const linkUrl = new URL(href, SITE_ORIGIN);
      expect(linkUrl.origin).toBe(SITE_ORIGIN);
      expect(linkUrl.pathname).not.toMatch(LEGACY_SMARTPHONE_LINK);
    });

    if (pathname.startsWith("/smartphones/")) {
      await expect(page.locator('script#hook-prerender-data')).toHaveCount(1);
      if (pathname.endsWith("/models") || pathname.includes("/price-range/")) {
        await expect(page.locator("main h1").first()).toBeVisible();
      }
    }

    const badJsonLd = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
      nodes.some((node) => /tryhook\.shop/i.test(node.textContent || "")),
    );
    expect(badJsonLd, `${pathname} JSON-LD contains the retired domain`).toBe(false);
    await page.goto(PREVIEW_ORIGIN, { waitUntil: "domcontentloaded" });
  }

  expect(errors, "React hydration produced runtime errors").toEqual([]);
});

test("sitemaps and robots use only the non-www MobilesX origin", async ({ request }) => {
  const [sitemapResponse, newsSitemapResponse, robotsResponse] = await Promise.all([
    request.get(`${PREVIEW_ORIGIN}/sitemap.xml`),
    request.get(`${PREVIEW_ORIGIN}/news-sitemap.xml`),
    request.get(`${PREVIEW_ORIGIN}/robots.txt`),
  ]);
  expect(sitemapResponse.status()).toBe(200);
  expect(newsSitemapResponse.status()).toBe(200);
  expect(robotsResponse.status()).toBe(200);

  const sitemap = await sitemapResponse.text();
  const newsSitemap = await newsSitemapResponse.text();
  const robots = await robotsResponse.text();
  const locs = [...sitemap.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)].map((match) =>
    decodeXml(match[1].trim()),
  );
  expect(locs.length).toBeGreaterThan(0);
  expect(new Set(locs).size).toBe(locs.length);
  for (const loc of [...locs, ...[...newsSitemap.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)].map((match) => decodeXml(match[1].trim()))]) {
    expect(new URL(loc).origin).toBe(SITE_ORIGIN);
    expect(loc).not.toContain("www.mobilesx.in");
    assertNoLegacyHost(loc, "Sitemap URL");
  }
  expect(newsSitemap).toMatch(/<urlset\b/i);
  expect(newsSitemap).toMatch(/<\/urlset>/i);
  expect(robots).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
  assertNoLegacyHost(robots, "robots.txt");
  assertNoLegacyHost(sitemap, "sitemap.xml");
  assertNoLegacyHost(newsSitemap, "news-sitemap.xml");
});

test("every generated app URL serves directly without an HTTP redirect", async ({ request }) => {
  const sitemapPaths = await getSitemapPaths();
  const generatedPaths = await getGeneratedPagePaths();
  const generatedPathSet = new Set(generatedPaths);
  expect(generatedPaths.length).toBeGreaterThan(0);
  expect(sitemapPaths.filter((pathname) => !generatedPathSet.has(pathname))).toEqual([]);

  const failures = [];
  const batchSize = 40;

  for (let start = 0; start < generatedPaths.length; start += batchSize) {
    const batch = generatedPaths.slice(start, start + batchSize);
    const responses = await Promise.all(
      batch.map(async (pathname) => {
        const response = await request.get(`${PREVIEW_ORIGIN}${pathname}`, {
          maxRedirects: 0,
        });
        return {
          pathname,
          status: response.status(),
          location: response.headers().location || "",
        };
      }),
    );

    failures.push(
      ...responses.filter(
        (response) => response.status !== 200 || response.location,
      ),
    );
  }

  expect(failures, "sitemap URLs must return 200 with no Location header").toEqual([]);
});

test("Amplify build emits canonical pages without redirect configuration", async () => {
  const redirectConfigPaths = [
    path.join(testDir, "../amplify-redirects.json"),
    path.join(testDir, "../public/_redirects"),
  ];
  for (const redirectConfigPath of redirectConfigPaths) {
    await expect(fs.access(redirectConfigPath)).rejects.toThrow();
  }

  const canonicalHtml = await fs.readFile(
    path.join(distDir, "smartphones/directory/all-models/list.html"),
    "utf8",
  );
  expect(canonicalHtml).not.toMatch(/<meta\s+http-equiv=["']refresh["']/i);
  expect(canonicalHtml).not.toMatch(/window\.location\.replace\(/i);
  await expect(fs.access(path.join(distDir, "smartphones.html"))).rejects.toThrow();
});

test("prerendered listing links agree with the route payload", async ({ page }) => {
  const response = await page.goto(`${PREVIEW_ORIGIN}/smartphones/directory/all-models/list`, {
    waitUntil: "domcontentloaded",
  });
  expect(response?.status()).toBe(200);
  const rawHtml = await response.text();
  expect(rawHtml).toMatch(/<main\b[^>]*data-listing-prerendered=["']true["']/i);
  expect(rawHtml).toMatch(/<script\s+id=["']hook-prerender-data["']/i);
  expect(rawHtml).toMatch(/<a\b[^>]*href=["']\/smartphones\/brands\/[^"']+["']/i);

  const internalLinks = await page.locator('a[href]').evaluateAll((anchors) =>
    anchors
      .map((anchor) => anchor.getAttribute("href"))
      .filter((href) => href && (href.startsWith("/") || href.startsWith("https://mobilesx.in/"))),
  );
  expect(internalLinks.length).toBeGreaterThan(0);
  for (const href of internalLinks) {
    expect(href).not.toMatch(/tryhook\.shop|www\.mobilesx\.in/i);
    const parsed = new URL(href, SITE_ORIGIN);
    expect(parsed.origin).toBe(SITE_ORIGIN);
    expect(parsed.pathname === "/" || !parsed.pathname.endsWith("/")).toBe(true);
    expect(parsed.pathname).not.toMatch(LEGACY_SMARTPHONE_LINK);
  }

  await expect(page.locator("main")).toBeVisible();
  await expect(page.locator('script#hook-prerender-data')).toHaveCount(1);
  const payload = await page.locator("script#hook-prerender-data").textContent();
  expect(payload).toContain('"smartphones"');
});

test("smartphone listing keeps its SEO head and content at a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto(
    `${PREVIEW_ORIGIN}/smartphones/directory/all-models/list`,
    { waitUntil: "domcontentloaded" },
  );
  expect(response?.status()).toBe(200);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${SITE_ORIGIN}/smartphones/directory/all-models/list`,
  );
  await expect(page.locator("main h1").first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: /sort results/i }),
  ).toBeVisible();

  const viewport = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(viewport.scrollWidth, "mobile page has horizontal overflow").toBeLessThanOrEqual(
    viewport.width + 1,
  );
});
