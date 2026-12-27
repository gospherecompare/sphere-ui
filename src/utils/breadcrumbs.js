import { toCanonicalPagePath } from "./publicUrl.js";

const decodeSegment = (value = "") => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

const titleCase = (value = "") =>
  decodeSegment(String(value || ""))
    .replace(/-price-in-india$/i, "")
    .replace(/-comparison$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .replace(/\s+/g, " ")
    .trim();

const filterLabels = {
  new: "Latest Smartphones",
  "under-10000": "Phones Under ₹10,000",
  "under-15000": "Phones Under ₹15,000",
  "under-20000": "Phones Under ₹20,000",
  "under-25000": "Phones Under ₹25,000",
  "under-30000": "Phones Under ₹30,000",
  "under-40000": "Phones Under ₹40,000",
  "under-50000": "Phones Under ₹50,000",
  "above-50000": "Phones Above ₹50,000",
};

const routeLabels = {
  smartphones: "Smartphones",
  phonefinder: "Phone Finder",
  laptops: "Laptops",
  tvs: "TVs",
  networking: "Networking",
  trending: "Trending",
  compare: "Compare",
  "popular-comparisons": "Popular Comparisons",
  news: "News",
  about: "About MobilesX",
  careers: "Careers",
  contact: "Contact",
  "privacy-policy": "Privacy Policy",
  terms: "Terms & Conditions",
  brand: "Brands",
  feature: "Features",
  filter: "Browse by Price",
  upcoming: "Upcoming Smartphones",
};

const detailRoutePrefixes = new Set([
  "smartphones",
  "laptops",
  "tvs",
  "networking",
]);

export const buildCrumbs = (pathname, dynamicHeading) => {
  const cleanPath = String(pathname || "/").replace(/\/+$/g, "") || "/";
  if (cleanPath === "/") return [];

  const segments = cleanPath.split("/").filter(Boolean);
  const crumbs = [{ label: "Home", path: "/" }];
  let accumulated = "";

  segments.forEach((segment, index) => {
    accumulated += `/${segment}`;
    const previous = segments[index - 1];
    const isLast = index === segments.length - 1;
    const isProductDetail =
      segments.length === 2 &&
      detailRoutePrefixes.has(segments[0]) &&
      index === 1;
    const isNewsDetail =
      segments[0] === "news" && segments.length === 2 && index === 1;
    const isCompareDetail =
      segments[0] === "compare" && segments.length === 2 && index === 1;

    let label = routeLabels[segment] || titleCase(segment);

    if (previous === "filter")
      label = filterLabels[segment] || titleCase(segment);
    if (previous === "brand") label = `${titleCase(segment)} Phones`;
    if (previous === "feature") label = titleCase(segment);
    if ((isProductDetail || isNewsDetail) && isLast && dynamicHeading) {
      label = dynamicHeading;
    }
    if (isCompareDetail) {
      label = titleCase(segment).replace(/\bAnd\b/g, "vs");
    }

    const shouldSkipUtilitySegment = ["filter", "feature", "brand"].includes(
      segment,
    );
    if (!shouldSkipUtilitySegment) {
      crumbs.push({ label, path: toCanonicalPagePath(accumulated) });
    }
  });

  return crumbs;
};
