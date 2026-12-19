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
  const comparison = paths.find((pathname) =>
    /^\/tech\/compare\/[^/]+$/.test(pathname),
  );
  return [
    ...new Set([
      "/",
      "/tech/phonefinder",
      "/tech/tvs",
      "/popular-comparisons",
      comparison,
      "/smartphones/directory/all-models/list",
      "/smartphones/brands/google/models",
      product,
      news,
    ].filter(Boolean)),
  ];
};

const assertNoLegacyHost = (value, label) => {
  expect(value, `${label} contains the retired domain`).not.toMatch(/tryhook\.shop/i);
  expect(value, `${label} contains the www MobilesX host`).not.toMatch(
    /(?:https?:)?\/\/www\.mobilesx\.in/i,
  );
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

test("Phone Finder, TV and comparison JSON-LD use their canonical page URLs", async ({ page }) => {
  const cases = [
    {
      pathname: "/tech/phonefinder",
      canonicalPath: "/tech/phonefinder",
      expectedType: "WebApplication",
    },
    {
      pathname: "/tech/tvs",
      canonicalPath: "/tech/tvs",
      expectedType: "CollectionPage",
    },
    {
      pathname: "/popular-comparisons",
      canonicalPath: "/popular-comparisons",
      expectedType: "CollectionPage",
    },
  ];

  for (const { pathname, canonicalPath, expectedType } of cases) {
    await page.goto(`${PREVIEW_ORIGIN}${pathname}`, {
      waitUntil: "domcontentloaded",
    });
    const schemaTexts = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const schemas = schemaTexts.map((value) => JSON.parse(value));
    const pageSchema = schemas.find((schema) => schema["@type"] === expectedType);
    expect(pageSchema, `${pathname} is missing ${expectedType} JSON-LD`).toBeTruthy();
    expect(pageSchema.url).toBe(`${SITE_ORIGIN}${canonicalPath}`);

    for (const schema of schemas.filter((entry) =>
      ["CollectionPage", "ItemList", "WebApplication"].includes(entry["@type"]),
    )) {
      expect(schema.url, `${pathname} ${schema["@type"]} URL`).toBe(
        `${SITE_ORIGIN}${canonicalPath}`,
      );
    }
  }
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
  expect(locs).toContain(`${SITE_ORIGIN}/trending/tvs`);
  expect(locs).not.toContain(`${SITE_ORIGIN}/trending/tv`);
  expect(locs.some((url) => /^https:\/\/mobilesx\.in\/tech\/compare\/[^/]+$/.test(url))).toBe(true);
  expect(locs.some((url) => /^https:\/\/mobilesx\.in\/compare\//.test(url))).toBe(false);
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

test("Amplify Gen 3 uses only the index HTML SPA fallback", async () => {
  const redirectConfigPaths = [
    path.join(testDir, "../amplify-redirects.json"),
    path.join(testDir, "../public/_redirects"),
  ];
  for (const redirectConfigPath of redirectConfigPaths) {
    await expect(fs.access(redirectConfigPath)).rejects.toThrow();
  }

  const amplifyConfig = JSON.parse(
    await fs.readFile(path.join(testDir, "../amplify.jsonc"), "utf8"),
  );
  expect(amplifyConfig.spa_fallback).toBe("/index.html");
  expect(amplifyConfig.routes).toBeUndefined();

  const canonicalHtml = await fs.readFile(
    path.join(distDir, "smartphones/directory/all-models/list.html"),
    "utf8",
  );
  expect(canonicalHtml).not.toMatch(/<meta\s+http-equiv=["']refresh["']/i);
  expect(canonicalHtml).not.toMatch(/window\.location\.replace\(/i);
  await expect(fs.access(path.join(distDir, "smartphones.html"))).rejects.toThrow();
});

test("discontinued URL patterns render NotFound without navigation", async ({ page }) => {
  const retiredPaths = [
    "/search?q=iphone",
    "/brands?brand=apple",
    "/brand/apple",
    "/phone-finder",
    "/technews",
    "/technews/old-story",
    "/compare",
    "/compare/iphone-and-pixel",
    "/speedtest",
    "/career",
    "/laptops/brand/lenovo",
    "/laptops/feature/gaming",
    "/laptops/filter/new",
    "/tvs/filter",
    "/tvs/filter/new",
    "/tvs",
    "/trending",
    "/trending/smartphones",
    "/trending/smartphone",
    "/trending/laptops",
    "/smartphones",
    "/smartphone",
    "/mobiles",
    "/devices",
    "/devices/smartphones",
    "/devices/smartphones/sample-phone",
    "/devices/mobiles/sample-phone",
    "/devices/tvs/sample-tv",
    "/devices/appliances",
    "/devices/appliances/sample-tv",
    "/devices/networking",
    "/appliances",
    "/appliances/sample-tv",
    "/products",
    "/products/mobiles",
    "/products/mobiles/sample-phone",
    "/blog",
    "/blogs/old-story",
    "/india/smartphones/discover/trending/weekly",
    "/india/smartphones/brands/google/models",
    "/smartphones/discover/trending/weekly",
    "/smartphones/brand/apple",
    "/smartphones/feature/ai-features",
    "/smartphones/feature/5g/brand/apple",
    "/smartphones/brand/apple/feature/5g",
    "/smartphones/filter/new",
    "/smartphones/filter/upcoming",
    "/smartphones/filter/trending",
    "/smartphones/filter/under-10000",
    "/smartphones/latest",
    "/smartphones/top",
    "/smartphones/upcoming",
    "/smartphones/vivo-t5-pro-5g-price-in-india",
    "/smartphones/vivo-t5-pro-5g-price-in-india/price-history",
    "/smartphone/sample-phone",
  ];

  for (const pathname of retiredPaths) {
    const url = `${PREVIEW_ORIGIN}${pathname}`;
    const response = await page.goto(url, { waitUntil: "domcontentloaded" });
    expect(response?.status(), `${pathname} local Vite response`).toBe(200);
    expect(response?.request().redirectedFrom(), `${pathname} HTTP redirect`).toBeNull();
    await expect(page, `${pathname} browser URL`).toHaveURL(url);
    await expect(
      page.getByRole("heading", { name: "Error 404" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Looks like you're lost." }),
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, follow",
    );
  }
});

test("approved static routes load without client navigation", async ({ page }) => {
  const routes = [
    "/",
    "/tech/phonefinder",
    "/speed-test",
    "/smartphones/directory/all-models/list",
    "/smartphones/discover/latest/launches",
    "/smartphones/discover/upcoming/launches",
    "/tech/trending/smartphones",
    "/tech/tvs",
    "/tvs/latest",
    "/laptops",
    "/laptops/latest",
    "/networking",
    "/trending/tvs",
    "/trending/networking",
    "/tech/compare",
    "/popular-comparisons",
    "/news",
    "/about",
    "/contact",
    "/careers",
    "/privacy-policy",
    "/terms",
  ];

  for (const pathname of routes) {
    const url = `${PREVIEW_ORIGIN}${pathname}`;
    const response = await page.goto(url, { waitUntil: "domcontentloaded" });
    expect(response?.status(), `${pathname} local Vite response`).toBe(200);
    expect(response?.request().redirectedFrom(), `${pathname} HTTP redirect`).toBeNull();
    await expect(page, `${pathname} browser URL`).toHaveURL(url);
    await expect(page.getByRole("heading", { name: "Error 404" })).toHaveCount(0);
    await expect(page.locator("h1").first()).toBeVisible();
  }
});

test("current routes keep the commit SEO templates after hydration", async ({ page }) => {
  const cases = [
    [
      "/smartphones/directory/all-models/list",
      /^Best Smartphones in India \(/,
      "Explore the latest smartphones with prices in India",
    ],
    [
      "/smartphones/discover/latest/launches",
      /^Latest Smartphones in India \(/,
      "Browse the latest smartphones across camera",
    ],
    [
      "/smartphones/discover/upcoming/launches",
      /^Upcoming Smartphones in India \(/,
      "Browse upcoming smartphones in India",
    ],
    [
      "/tech/trending/smartphones",
      /^Trending Smartphones in India \(/,
      "Browse trending smartphones in India",
    ],
    [
      "/smartphones/price-range/under-10000/phones",
      /^Best Phones Under /,
      "Explore the best smartphones under",
    ],
    [
      "/tech/tvs",
      /^Best TVs in India \(/,
      "Browse the best TVs in India ranked",
    ],
    [
      "/tvs/latest",
      /^Latest TVs in India \(/,
      "Browse newly launched TVs with",
    ],
    [
      "/tech/compare",
      /^Compare Smartphones, TVs and Devices/,
      "Compare these devices on price",
    ],
    [
      "/popular-comparisons",
      /^Popular Smartphone Comparisons in India/,
      "Explore popular smartphone comparisons",
    ],
    [
      "/news",
      /^Tech News, Gadget Launches, Reviews & Buying Guides/,
      "Stay updated with the latest smartphone",
    ],
  ];

  for (const [pathname, titlePattern, descriptionFragment] of cases) {
    const url = `${PREVIEW_ORIGIN}${pathname}`;
    const response = await page.goto(url, { waitUntil: "domcontentloaded" });
    expect(response?.status(), `${pathname} response`).toBe(200);
    expect(response?.request().redirectedFrom(), `${pathname} redirected`).toBeNull();
    await expect(page).toHaveURL(url);
    await expect(page).toHaveTitle(titlePattern);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      new RegExp(escapeRegExp(descriptionFragment)),
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE_ORIGIN}${pathname}`,
    );
  }
});

test("the retired TV listing root renders NotFound without navigation", async ({ page }) => {
  const url = `${PREVIEW_ORIGIN}/tvs`;
  const response = await page.goto(url, { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(200);
  expect(response?.request().redirectedFrom()).toBeNull();
  await expect(page).toHaveURL(url);
  await expect(page.getByRole("heading", { name: "Error 404" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, follow",
  );
});

test("unknown client routes render the not-found page", async ({ page }) => {
  await page.goto(`${PREVIEW_ORIGIN}/this-page-does-not-exist-audit-123`, {
    waitUntil: "domcontentloaded",
  });
  await expect(
    page.getByRole("heading", { name: "Error 404" }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, follow",
  );
});

test("a retired smartphone single-slug URL stays on NotFound without product lookup", async ({ page }) => {
  const url = `${PREVIEW_ORIGIN}/smartphones/vivo-t5-pro-5g-price-in-india`;
  const productLookupRequests = [];
  page.on("request", (request) => {
    if (/\/public\/smartphones\/(?:by-slug|by-brand-and-slug)\//i.test(request.url())) {
      productLookupRequests.push(request.url());
    }
  });

  const response = await page.goto(url, { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(200);
  expect(response?.request().redirectedFrom()).toBeNull();
  await expect(
    page.getByRole("heading", { name: "Error 404" }),
  ).toBeVisible({ timeout: 20000 });
  await expect(page).toHaveURL(url);
  await page.waitForTimeout(300);
  expect(productLookupRequests).toEqual([]);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, follow",
  );
});

test("canonical smartphone route shows the correct Infinix product", async ({ page }) => {
  const url = `${PREVIEW_ORIGIN}/smartphones/brands/infinix/gt-50-pro`;
  const response = await page.goto(url, { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL(url);
  await expect(
    page.getByRole("heading", { name: "Infinix GT 50 Pro" }).first(),
  ).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole("heading", { name: "Error 404" })).toHaveCount(0);
});

test("a mismatched API product cannot appear for an unknown canonical route", async ({ page }) => {
  const lookupRequests = [];
  await page.route("**/public/smartphones/by-brand-and-slug/vivo/no-such-model-codex-987", async (route) => {
    lookupRequests.push(route.request().url());
    await route.abort("failed");
  });
  await page.route("**/public/smartphones/by-slug/**", async (route) => {
    lookupRequests.push(route.request().url());
    await route.abort("failed");
  });
  const url = `${PREVIEW_ORIGIN}/smartphones/brands/vivo/no-such-model-codex-987`;
  const response = await page.goto(url, { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(200);
  expect(response?.request().redirectedFrom()).toBeNull();
  await expect(page).toHaveURL(url);
  await expect(page.getByRole("heading", { name: "Error 404" })).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole("heading", { name: "Infinix GT 50 Pro" })).toHaveCount(0);
  expect(lookupRequests.some((requestUrl) => requestUrl.includes("by-brand-and-slug/vivo/no-such-model-codex-987"))).toBe(true);
  expect(lookupRequests.some((requestUrl) => requestUrl.includes("by-slug/"))).toBe(false);
});

test("canonical smartphone price-history route remains available", async ({ page }) => {
  const url = `${PREVIEW_ORIGIN}/smartphones/brands/infinix/gt-50-pro/price-history`;
  const response = await page.goto(url, { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(200);
  expect(response?.request().redirectedFrom()).toBeNull();
  await expect(page).toHaveURL(url);
  await expect(page.getByRole("heading", { name: "Price history is unavailable" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Error 404" })).toHaveCount(0);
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
