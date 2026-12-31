import { createAboutPageSchema, createContactPageSchema, createWebPageSchema } from "./schemaGenerators.js";
import { mobileXContactChannels } from "./mobileXContactChannels.js";
import { toCanonicalPageUrl } from "./publicUrl.js";

export const companyPages = {
  "/about": {
    label: "About",
    heading: "About MobilesX",
    title: "About MobilesX | Technology Research and Comparisons",
    description: "Learn how MobilesX helps people discover smartphones, compare specifications, understand trade-offs and follow relevant mobile technology news.",
    keywords: "about MobilesX, product comparison, smartphone research, technology news",
  },
  "/contact": {
    label: "Contact",
    heading: "Contact MobilesX",
    title: "Contact MobilesX | Support, Corrections and Partnerships",
    description: "Contact the MobilesX team for product data corrections, website support, editorial tips, press material, partnerships and general enquiries.",
    keywords: "MobilesX contact, product corrections, support, partnerships, press enquiries",
  },
  "/careers": {
    label: "Careers",
    heading: "Careers at MobilesX",
    title: "Careers at MobilesX | Join Our Team",
    description: "Explore opportunities at MobilesX and help build clearer product discovery, comparison, editorial and shopping experiences for technology buyers.",
    keywords: "MobilesX careers, frontend, backend, content developer, fullstack, Python",
  },
  "/privacy-policy": {
    label: "Privacy",
    heading: "Privacy Policy",
    title: "Privacy Policy | MobilesX",
    description: "Read the MobilesX Privacy Policy covering information collection, cookies, analytics, security, retention, service providers and privacy choices.",
    keywords: "MobilesX privacy policy, cookies, data privacy, personal data rights",
  },
  "/terms": {
    label: "Terms",
    heading: "Terms and Conditions",
    title: "Terms and Conditions | MobilesX",
    description: "Read the MobilesX terms covering smartphone information, responsible use, third-party links, affiliate disclosures and service limitations.",
    keywords: "MobilesX terms of use, website terms, content accuracy, affiliate disclosures",
  },
};

export function companySchema(path) {
  const { heading, description } = companyPages[path];
  const page = { name: heading, description, url: toCanonicalPageUrl(path) };
  if (path === "/about") return createAboutPageSchema(page);
  if (path === "/contact") {
    return createContactPageSchema({ ...page, contactPoints: mobileXContactChannels });
  }
  return createWebPageSchema(page);
}
