import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE_ORIGIN = "https://mobilesx.in";
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(scriptDir, "..");
const distDir = path.join(clientRoot, "dist");
const newsDir = path.join(distDir, "news");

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

const stripMarkup = (value = "") =>
  decodeHtml(String(value || "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

const extract = (html, pattern, label) => {
  const match = html.match(pattern);
  const value = match?.[1] ?? match?.[2] ?? "";
  assert(value, `Missing ${label}`);
  return decodeHtml(value.trim());
};

const assertResponsiveCloudinaryImage = (imageMarkup, label) => {
  const source = imageMarkup.match(/\bsrc=["']([^"']+)["']/i)?.[1] || "";
  if (!/https:\/\/res\.cloudinary\.com\/.*\/upload\//i.test(source)) return;

  assert(
    /\/upload\/c_limit,w_\d+,q_auto,f_auto\//i.test(source),
    `${label} does not use a resized Cloudinary source`,
  );
  assert(
    /\bsrcset=["'][^"']+\/upload\/c_limit,w_\d+,q_auto,f_auto\/[^"']+\s+\d+w/i.test(
      imageMarkup,
    ),
    `${label} is missing responsive Cloudinary candidates`,
  );
};

const inspectHead = (html, routeLabel) => {
  const title = extract(html, /<title>([\s\S]*?)<\/title>/i, `${routeLabel} title`);
  const description = extract(
    html,
    /<meta\s+name=["']description["'][^>]*content=(?:"([^"]*)"|'([^']*)')/i,
    `${routeLabel} meta description`,
  );
  const robots = extract(
    html,
    /<meta\s+name=["']robots["'][^>]*content=["']([^"']+)["']/i,
    `${routeLabel} robots meta`,
  );
  const canonical = extract(
    html,
    /<link\s+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i,
    `${routeLabel} canonical`,
  );
  const ogUrl = extract(
    html,
    /<meta\s+property=["']og:url["'][^>]*content=["']([^"']+)["']/i,
    `${routeLabel} og:url`,
  );

  assert(!/noindex/i.test(robots), `${routeLabel} unexpectedly contains noindex`);
  assert(/\bindex\b/i.test(robots), `${routeLabel} is missing index`);
  assert(/\bfollow\b/i.test(robots), `${routeLabel} is missing follow`);
  assert(canonical === ogUrl, `${routeLabel} canonical and og:url differ`);
  assert(
    new URL(canonical).pathname === "/" || !new URL(canonical).pathname.endsWith("/"),
    `${routeLabel} canonical has an unexpected trailing slash`,
  );
  assert(
    !/<meta\s+http-equiv=["']refresh["']/i.test(html),
    `${routeLabel} contains a meta refresh`,
  );

  return { title, description, canonical };
};

const assertCanonicalNewsLinks = (html, routeLabel) => {
  const hrefs = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)].map(
    (match) => decodeHtml(match[1]),
  );
  const articleLinks = hrefs.filter((href) => {
    try {
      const pathname = new URL(href, SITE_ORIGIN).pathname;
      return pathname.startsWith("/news/") && pathname !== "/news/";
    } catch {
      return false;
    }
  });

  articleLinks.forEach((href) => {
    const parsedUrl = new URL(href, SITE_ORIGIN);
    const pathname = parsedUrl.pathname;
    assert(
      parsedUrl.hostname === "mobilesx.in",
      `${routeLabel} links to an unexpected site hostname: ${href}`,
    );
    assert(
      pathname === "/" || !pathname.endsWith("/"),
      `${routeLabel} links to ${href} with an unexpected trailing slash`,
    );
  });

  return articleLinks;
};

const findDuplicates = (rows, field) => {
  const grouped = new Map();
  rows.forEach((row) => {
    const key = String(row[field] || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
    if (!key) return;
    grouped.set(key, [...(grouped.get(key) || []), row.slug]);
  });
  return [...grouped.values()].filter((slugs) => slugs.length > 1);
};

const run = async () => {
  const listingHtml = await fs.readFile(path.join(distDir, "news.html"), "utf8");
  const sitemapXml = await fs.readFile(path.join(distDir, "sitemap.xml"), "utf8");
  const listingHead = inspectHead(listingHtml, "/news/");

  assert(
    listingHead.canonical === `${SITE_ORIGIN}/news`,
    `/news/ canonical is ${listingHead.canonical}`,
  );
  assert(
    /<main\b[^>]*data-news-prerendered=["']listing["']/i.test(listingHtml),
    "/news/ is missing semantic prerendered content",
  );
  assert(/<h1\b/i.test(listingHtml), "/news/ is missing an initial h1");
  assert(
    /["']@type["']\s*:\s*["']BreadcrumbList["']/i.test(listingHtml),
    "/news/ is missing initial BreadcrumbList JSON-LD",
  );
  assert(
    /["']@type["']\s*:\s*["']ItemList["']/i.test(listingHtml),
    "/news/ is missing initial ItemList JSON-LD",
  );
  assert(
    !/["']@type["']\s*:\s*["']NewsArticle["']/i.test(listingHtml),
    "/news/ must not contain NewsArticle JSON-LD",
  );
  const listingLinks = assertCanonicalNewsLinks(listingHtml, "/news");
  assert(listingLinks.length > 0, "/news/ has no crawlable article links");
  [...listingHtml.matchAll(/<img\b[^>]*>/gi)].forEach(([imageMarkup], index) =>
    assertResponsiveCloudinaryImage(imageMarkup, `/news image ${index + 1}`),
  );

  const directoryEntries = await fs.readdir(newsDir, { withFileTypes: true });
  const articleFiles = directoryEntries.filter(
    (entry) => entry.isFile() && entry.name.endsWith(".html"),
  );
  assert(articleFiles.length > 0, "No generated news article routes were found");

  const rows = [];
  for (const entry of articleFiles) {
    const slug = entry.name.replace(/\.html$/i, "");
    const routeLabel = `/news/${slug}`;
    const html = await fs.readFile(
      path.join(newsDir, `${slug}.html`),
      "utf8",
    );
    const head = inspectHead(html, routeLabel);
    const expectedCanonical = `${SITE_ORIGIN}${routeLabel}`;

    assert(
      head.canonical === expectedCanonical,
      `${routeLabel} canonical is ${head.canonical}`,
    );
    assert(
      /<main\b[^>]*data-news-prerendered=["']article["']/i.test(html),
      `${routeLabel} is missing semantic prerendered content`,
    );
    assert(/<h1\b/i.test(html), `${routeLabel} is missing an initial h1`);
    const articleMarkup = extract(
      html,
      /<article\b[^>]*>([\s\S]*?)<\/article>/i,
      `${routeLabel} article body`,
    );
    const articleText = stripMarkup(articleMarkup);
    assert(
      articleText.length >= 100,
      `${routeLabel} initial article body is unexpectedly short`,
    );
    assert(
      /["']@type["']\s*:\s*["']NewsArticle["']/i.test(html),
      `${routeLabel} is missing initial NewsArticle JSON-LD`,
    );
    assert(
      /["']@type["']\s*:\s*["']BreadcrumbList["']/i.test(html),
      `${routeLabel} is missing initial BreadcrumbList JSON-LD`,
    );
    const heroFigure = html.match(
      /<figure class="mt-8">[\s\S]*?<\/figure>/i,
    )?.[0];
    if (heroFigure) {
      const heroImage = heroFigure.match(/<img\b[^>]*>/i)?.[0];
      if (heroImage) {
        assertResponsiveCloudinaryImage(heroImage, `${routeLabel} hero image`);
      }
    }
    assertCanonicalNewsLinks(html, routeLabel);
    assert(
      sitemapXml.includes(`<loc>${expectedCanonical}</loc>`),
      `${routeLabel} canonical is absent from dist/sitemap.xml`,
    );
    assert(
      !head.title.includes("MobileX - Compare tech with clarity"),
      `${routeLabel} has the generic fallback title`,
    );

    rows.push({
      slug,
      title: head.title,
      description: head.description,
      canonical: head.canonical,
      articleText,
    });
  }

  for (const field of ["title", "description", "canonical", "articleText"]) {
    const duplicates = findDuplicates(rows, field);
    assert(
      duplicates.length === 0,
      `Duplicate ${field} values found: ${duplicates.map((group) => group.join(", ")).join("; ")}`,
    );
  }

  console.log(
    `[news-indexing] Verified /news/ and ${rows.length} article routes: initial content, metadata, schemas, canonical links, sitemap parity, and duplicate checks passed.`,
  );

};

await run();
