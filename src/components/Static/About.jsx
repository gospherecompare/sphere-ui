import React from "react";

import {
  FaBalanceScale,
  FaChartLine,
  FaCheckCircle,
  FaCompass,
  FaHandshake,
  FaNewspaper,
  FaShieldAlt,
} from "react-icons/fa";

import SEO from "../SEO";
import CompanyPageShell from "../ui/CompanyPageShell";
import InternalLinkHub from "../ui/InternalLinkHub";
import { createAboutPageSchema } from "../../utils/schemaGenerators";

const SITE_ORIGIN = "https://mobilesx.in";

const highlights = [
  {
    icon: FaCompass,
    title: "Discover with purpose",
    text: "Find smartphones by brand, budget, feature, release status and real research intent instead of browsing endless lists.",
  },
  {
    icon: FaBalanceScale,
    title: "Compare what matters",
    text: "Compare specifications side by side while highlighting the differences that actually affect everyday use.",
  },
  {
    icon: FaNewspaper,
    title: "Connect products with context",
    text: "Product information, launches, updates and technology coverage are connected so research does not stop at specifications.",
  },
  {
    icon: FaHandshake,
    title: "Work with MobilesX",
    text: "Brands, retailers and agencies can contact our business team to discuss relevant campaigns, product information and commercial opportunities.",
  },
];

const sections = [
  {
    id: "why-mobilesx",
    title: "Why MobilesX exists",
    description:
      "Choosing a device should be a research process, not a tab-collecting exercise.",
    paragraphs: [
      "Phones, TVs, laptops and connected devices come with more specifications than ever, but more data does not automatically make a decision easier. What matters is understanding which differences are meaningful and how they affect everyday use.",
      "MobilesX brings product discovery, specifications, comparisons, pricing context and technology coverage into one connected experience. The goal is simple: help people move from a search to a more confident decision with less friction.",
    ],
  },

  {
    id: "how-mobilesx-works",
    title: "How MobilesX helps",
    description:
      "The platform is designed around the way people research consumer technology.",
    paragraphs: [
      "A visitor can discover a device, understand its key strengths, inspect detailed specifications, compare alternatives and continue into related coverage without restarting the research journey.",
    ],
    bullets: [
      "Discover smartphones, TVs, laptops and networking products by category and feature",
      "Compare devices with difference-focused presentation",
      "Review specifications, variants, pricing signals and retailer offers where available",
      "Explore alternatives, popular comparisons and related technology coverage",
    ],
  },

  {
    id: "brand-partnerships",
    title: "For brands and retail partners",
    description:
      "Partnerships should help people understand products and make better-informed choices.",
    paragraphs: [
      "Brands, manufacturers, retailers and agencies can contact the MobilesX business team to discuss advertising and sponsorship, affiliate or merchant opportunities, launch information, and accurate product data for smartphones, TVs, laptops and networking products.",
      "To help us assess a proposal, include your organisation and website, the products and markets involved, the campaign objective, proposed timing, and the kind of collaboration you have in mind. Ask the business team for current audience information, available placements and pricing.",
      "Commercial activity is kept distinct from independent editorial conclusions. Paid campaigns do not guarantee positive reviews, product scores, rankings or editorial coverage.",
    ],
    bullets: [
      "Send official product specifications, launch dates, regional availability and press materials",
      "Describe the campaign goal, target market, timing and requested deliverables",
      "Ask about current audience information, advertising formats and affiliate or merchant opportunities",
      "Expect sponsored activity to be identified clearly and reviewed for relevance",
    ],
  },
  {
    id: "editorial-standards",
    title: "Our editorial standards",
    description: "Clarity, attribution and context come before hype.",
    paragraphs: [
      "MobilesX aims to distinguish confirmed information from early reports, manufacturer claims from practical interpretation and editorial context from raw product data.",
      "When information changes, affected pages should be updated and corrections should remain easy for readers to report.",
    ],
    bullets: [
      "Use clear language instead of unnecessary technical jargon",
      "Attribute reporting and avoid presenting rumours as confirmed facts",
      "Provide relevant dates and update context when information changes",
      "Keep commercial information separate from editorial conclusions",
    ],
  },

  {
    id: "data-accuracy",
    title: "Product data and accuracy",
    description: "Specifications are useful only when their context is clear.",
    paragraphs: [
      "Specifications, prices and availability may vary by region, configuration, retailer and software version. MobilesX organises this information for research, but important purchase details should always be verified with the manufacturer or retailer.",
      "Readers can report incorrect specifications, outdated information or broken links through the contact page. These reports help improve the quality of the platform.",
    ],
    bullets: [
      "Regional and variant differences are treated as important context",
      "Important specifications should be traceable to reliable sources",
      "Outdated information should be corrected when identified",
      "Critical purchase details should be independently verified",
    ],
  },

  {
    id: "future",
    title: "Where MobilesX is going",
    description:
      "Build a better decision system, not simply a larger catalogue.",
    paragraphs: [
      "MobilesX is evolving toward stronger comparison explanations, clearer recommendation signals, more transparent product timelines and deeper connections between product research and editorial coverage.",
      "The long-term objective is to help every visitor understand what a device offers, why it may fit their needs and which trade-offs they are accepting.",
    ],
  },
];

const About = () => {
  const canonical = `${SITE_ORIGIN}/about/`;

  const schema = createAboutPageSchema({
    name: "About MobilesX",
    description:
      "Learn how MobilesX connects consumer technology discovery, comparisons, specifications, pricing context and reporting to help people make clearer buying decisions.",
    url: canonical,
    organizationName: "MobilesX",
  });

  return (
    <>
      <SEO
        title="About MobilesX | Consumer Technology Research and Comparisons"
        description="Learn how MobilesX helps people discover and compare smartphones, TVs, laptops and connected products, understand trade-offs, and follow technology news."
        url={canonical}
        schema={schema}
      />

      <CompanyPageShell
        eyebrow="About MobilesX"
        title="A clearer way to research your next device."
        intro="MobilesX is a consumer technology research and publishing platform that helps people discover, compare and understand smartphones, TVs, laptops and more."
        icon={FaChartLine}
        highlights={highlights}
        sections={sections}
        pageClassName="hooks-company-page--white"
        contactLabel="Discuss a partnership"
        contactTo="mailto:business@mobilesx.in?subject=MobilesX%20partnership%20enquiry"
      />

      <InternalLinkHub compact />
    </>
  );
};

export default About;
