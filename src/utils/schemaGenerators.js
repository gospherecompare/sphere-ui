/**
 * Schema.org generators for SEO
 * Creates structured data objects for different content types
 */
import { toCanonicalPageUrl } from "./publicUrl";

const SITE_ORIGIN = "https://mobilesx.in";

/**
 * Convert relative/absolute URLs to full absolute URLs
 */
const toAbsoluteUrl = (value, fallbackPath = "/") => {
  if (!value) return `${SITE_ORIGIN}${fallbackPath}`;

  const raw = String(value).trim();
  if (!raw) return `${SITE_ORIGIN}${fallbackPath}`;

  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("/")) return `${SITE_ORIGIN}${raw}`;

  return `${SITE_ORIGIN}/${raw}`;
};

const toAbsolutePageUrl = (value, fallbackPath = "/") =>
  toCanonicalPageUrl(value || fallbackPath, SITE_ORIGIN);

const normalizeImageObject = (
  entry,
  { width = 1200, height = 630, alt = "" } = {},
) => {
  if (!entry) return null;

  if (typeof entry === "string") {
    return {
      "@type": "ImageObject",
      url: toAbsoluteUrl(entry),
      width,
      height,
      ...(alt ? { caption: alt } : {}),
    };
  }

  if (typeof entry !== "object") return null;

  const rawUrl = entry.url || entry.src || entry.image || entry["@id"];
  if (!rawUrl) return null;

  const resolvedWidth = Number(entry.width ?? width);
  const resolvedHeight = Number(entry.height ?? height);
  const caption = entry.caption || entry.alt || alt || "";

  const imageObject = {
    "@type": "ImageObject",
    url: toAbsoluteUrl(rawUrl),
  };

  if (Number.isFinite(resolvedWidth) && resolvedWidth > 0) {
    imageObject.width = resolvedWidth;
  }

  if (Number.isFinite(resolvedHeight) && resolvedHeight > 0) {
    imageObject.height = resolvedHeight;
  }

  if (caption) {
    imageObject.caption = caption;
  }

  return imageObject;
};

/**
 * Generate Product schema for product detail pages
 * Always pass the dynamic URL!
 */
export const createProductSchema = ({
  name,
  description,
  image,
  imageWidth = 1200,
  imageHeight = 630,
  imageAlt = "",
  price,
  priceCurrency = "INR",
  offerUrl = null,
  url,
  brand = null,
  rating = null,
  ratingCount = null,
  availability = "InStock",
  sku = null,
  mpn = null,
} = {}) => {
  const normalizedPrice = (() => {
    if (price == null || price === "") return null;
    if (typeof price === "number" && Number.isFinite(price)) {
      return price > 0 ? String(price) : null;
    }
    const cleaned = String(price)
      .replace(/[^\d.]/g, "")
      .trim();
    const numericPrice = Number(cleaned);
    return Number.isFinite(numericPrice) && numericPrice > 0
      ? cleaned
      : null;
  })();
  const normalizedOfferUrl = (() => {
    const raw = String(offerUrl || "").trim();
    if (!raw) return null;
    try {
      const parsed = new URL(raw);
      return parsed.protocol === "https:" ? parsed.href : null;
    } catch {
      return null;
    }
  })();

  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: name || "",
    description: description || "",
    url: toAbsolutePageUrl(url || "/"),
  };

  if (image) {
    const imageDefaults = {
      width: imageWidth,
      height: imageHeight,
      alt: imageAlt,
    };
    const normalizedImages = (Array.isArray(image) ? image : [image])
      .map((entry) => normalizeImageObject(entry, imageDefaults))
      .filter(Boolean);

    if (normalizedImages.length) {
      schema.image =
        normalizedImages.length === 1 ? normalizedImages[0] : normalizedImages;
    }
  }

  if (brand) {
    schema.brand = {
      "@type": "Brand",
      name: brand,
    };
  }

  if (normalizedPrice && normalizedOfferUrl) {
    const offer = {
      "@type": "Offer",
      price: normalizedPrice,
      priceCurrency: priceCurrency,
      url: normalizedOfferUrl,
    };
    if (availability) {
      offer.availability = `https://schema.org/${availability}`;
    }
    schema.offers = offer;
  }

  if (sku) schema.sku = String(sku);
  if (mpn) schema.mpn = String(mpn);

  if (Number(rating) > 0 && Number(ratingCount) > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: String(rating),
      ratingCount: String(ratingCount),
    };
  }

  return schema.name ? schema : null;
};

/**
 * Map launch status values to schema.org Offer availability
 */
export const mapAvailabilityFromStatus = (status) => {
  const value = String(status || "")
    .toLowerCase()
    .trim();
  if (!value) return "InStock";
  if (
    value.includes("announced") ||
    value.includes("rumored") ||
    value.includes("upcoming") ||
    value.includes("scheduled") ||
    value.includes("coming soon")
  ) {
    return "PreSale";
  }
  if (value.includes("released") || value.includes("available")) {
    return "InStock";
  }
  return "InStock";
};

/**
 * Generate ItemList schema for category/filter pages
 */
export const createItemListSchema = ({
  name,
  url,
  items = [],
  description = null,
} = {}) => {
  const canonicalUrl = toAbsolutePageUrl(url || "/");
  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${canonicalUrl}#itemlist`,
    name: name || "Products",
    url: canonicalUrl,
  };

  if (description) {
    schema.description = description;
  }

  if (items.length > 0) {
    schema.itemListElement = items.map((item, index) => {
      const entry = {
        "@type": "ListItem",
        position: index + 1,
        name: item.name || "",
      };
      if (item.url) entry.url = toAbsolutePageUrl(item.url);
      if (item.image) entry.image = toAbsoluteUrl(item.image);
      return entry;
    });
  }

  return schema;
};

/**
 * Generate BreadcrumbList schema for navigation
 */
export const createBreadcrumbSchema = (breadcrumbs = []) => {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label || "",
      item: item.url ? toAbsolutePageUrl(item.url) : toAbsolutePageUrl("/"),
    })),
  };
};

/**
 * Generate CollectionPage schema for category pages
 */
export const createCollectionSchema = ({
  name,
  description,
  url,
  image = null,
} = {}) => {
  const canonicalUrl = toAbsolutePageUrl(url || "/");
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${canonicalUrl}#collection`,
    name: name || "",
    description: description || "",
    url: canonicalUrl,
    image: image || `${SITE_ORIGIN}/mobilex-favicon.svg`,
  };
};

/**
 * Generate NewsArticle schema for editorial story pages
 */
export const createNewsArticleSchema = ({
  headline,
  description,
  url,
  image,
  imageWidth = 1200,
  imageHeight = 630,
  imageAlt = "",
  datePublished,
  dateModified = null,
  authorName = "MobilesX News",
  publisherName = "MobilesX",
  articleSection = "",
  keywords = [],
  articleBody = "",
  productName = "",
  brandName = "",
} = {}) => {
  const schema = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: headline || "",
    description: description || "",
    url: toAbsolutePageUrl(url || "/"),
    datePublished: datePublished || undefined,
    dateModified: dateModified || datePublished || undefined,
    author: {
      "@type": "Person",
      name: authorName,
    },
    publisher: {
      "@type": "Organization",
      name: publisherName,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_ORIGIN}/mobilex-favicon.svg`,
      },
    },
    mainEntityOfPage: toAbsolutePageUrl(url || "/"),
    isPartOf: {
      "@type": "WebSite",
      name: "MobilesX",
      url: toAbsolutePageUrl("/"),
    },
  };

  if (image) {
    const normalized = normalizeImageObject(image, {
      width: imageWidth,
      height: imageHeight,
      alt: imageAlt,
    });
    if (normalized) schema.image = normalized;
  }

  if (articleSection) {
    schema.articleSection = articleSection;
  }

  const normalizedKeywords = Array.isArray(keywords)
    ? keywords.filter(Boolean)
    : String(keywords || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);

  if (normalizedKeywords.length) {
    schema.keywords = normalizedKeywords.join(", ");
  }

  if (articleBody) {
    schema.articleBody = articleBody;
  }

  if (productName) {
    schema.about = {
      "@type": "Product",
      name: productName,
    };

    if (brandName) {
      schema.about.brand = {
        "@type": "Brand",
        name: brandName,
      };
    }
  }

  if (brandName) {
    schema.mentions = [
      {
        "@type": "Brand",
        name: brandName,
      },
    ];
  }

  return schema;
};

/**
 * Generate Organization schema (place in global layout/root)
 */
export const createOrganizationSchema = () => {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "MobilesX",
    url: toAbsolutePageUrl("/"),
    logo: `${SITE_ORIGIN}/mobilex-favicon.svg`,
    description:
      "Compare smartphones, laptops, TVs, and gadgets with specs, prices, and reviews",
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Customer Support",
      email: "support@mobilesx.in",
    },
  };
};

/**
 * Generate WebSite schema with search action (place in global layout/root)
 */
export const createWebsiteSchema = () => {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "MobilesX",
    url: toAbsolutePageUrl("/"),
    description: "Smart device comparison platform",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_ORIGIN}/smartphones/directory/all-models/list?q={search_term_string}`,
      },
      query_input: "required name=search_term_string",
    },
  };
};

/**
 * Generate WebApplication schema for comparison tool
 */
export const createWebApplicationSchema = ({
  name,
  description,
  url,
  applicationCategory = "Productivity",
} = {}) => {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: name || "Device Comparison Tool",
    description:
      description ||
      "Compare smartphones, laptops, TVs, and networking devices side-by-side",
    url: toAbsolutePageUrl(url || "/tech/compare"),
    applicationCategory: applicationCategory,
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
  };
};

/**
 * Generate ContactPage schema for contact pages
 */
export const createContactPageSchema = ({
  name,
  description,
  url,
  contactEmail = "support@mobilesx.in",
  contactPoints = [],
  contactPhone = null,
  contactAddress = null,
} = {}) => {
  const normalizedContactPoints = Array.isArray(contactPoints)
    ? contactPoints
        .map((point) => {
          if (!point?.email) return null;

          const contactPoint = {
            "@type": "ContactPoint",
            contactType: point.contactType || "Customer Support",
            email: point.email,
          };

          if (point.telephone) {
            contactPoint.telephone = point.telephone;
          }

          if (point.areaServed) {
            contactPoint.areaServed = point.areaServed;
          }

          return contactPoint;
        })
        .filter(Boolean)
    : [];

  const schema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: name || "Contact Us",
    description: description || "Get in touch with MobilesX support team",
    url: toAbsolutePageUrl(url || "/contact"),
    contactPoint:
      normalizedContactPoints.length > 0
        ? normalizedContactPoints
        : {
            "@type": "ContactPoint",
            contactType: "Customer Support",
            email: contactEmail,
          },
  };

  if (contactPhone && !normalizedContactPoints.length) {
    schema.contactPoint.telephone = contactPhone;
  }

  if (contactAddress && !normalizedContactPoints.length) {
    schema.contactPoint.areaServed = contactAddress;
  }

  return schema;
};

/**
 * Generate AboutPage schema for about pages
 */
export const createAboutPageSchema = ({
  name,
  description,
  url,
  organizationName = "MobilesX",
} = {}) => {
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: name || "About Us",
    description:
      description ||
      "Learn about MobilesX - a device comparison and research platform",
    url: toAbsolutePageUrl(url || "/about"),
    about: {
      "@type": "Organization",
      name: organizationName,
      url: toAbsolutePageUrl("/"),
      logo: `${SITE_ORIGIN}/mobilex-favicon.svg`,
      description:
        "Compare smartphones, laptops, TVs, and gadgets with specs, prices, and trend insights",
    },
  };
};

/**
 * Generate WebPage schema for generic pages (legal, info)
 */
export const createWebPageSchema = ({
  name,
  description,
  url,
  pageType = "WebPage",
} = {}) => {
  return {
    "@context": "https://schema.org",
    "@type": pageType || "WebPage",
    name: name || "Page",
    description: description || "",
    url: toAbsolutePageUrl(url || "/"),
  };
};

export default {
  createProductSchema,
  createItemListSchema,
  createBreadcrumbSchema,
  createCollectionSchema,
  createNewsArticleSchema,
  createOrganizationSchema,
  createWebsiteSchema,
  createWebApplicationSchema,
  createContactPageSchema,
  createAboutPageSchema,
  createWebPageSchema,
};
