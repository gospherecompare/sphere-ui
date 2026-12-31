import React from "react";
import { Link } from "react-router-dom";
import { FiSliders, FiColumns, FiBookOpen } from "react-icons/fi";
import CompanyPageShell from "../ui/CompanyPageShell";
import { PHONE_FINDER_PATH } from "../../utils/phoneFinderSeo";

const highlights = [
  {
    icon: FiSliders,
    title: "Phone Finder",
    text: "Build a shortlist around your budget, screen size and battery needs.",
    to: PHONE_FINDER_PATH,
  },
  {
    icon: FiColumns,
    title: "Device comparison",
    text: "Compare prices and specifications for up to four devices side by side.",
    to: "/compare",
  },
  {
    icon: FiBookOpen,
    title: "Technology news",
    text: "Follow launches, software updates and price changes in India.",
    to: "/news",
  },
];

const sections = [
  {
    id: "why-mobilesx",
    title: "Our purpose",
    paragraphs: [
      "A phone can have several prices under the same model name. One listing may offer more storage, another may require a bank offer, and a third may be for a different market.",
      "MobilesX brings model details, variant prices and retailer listings together so buyers can see what each offer includes before they choose a device.",
    ],
  },
  {
    id: "how-mobilesx-works",
    title: "How to compare products",
    paragraphs: [
      <>Start with the features you need. For <Link to="/smartphones">smartphones</Link>, select the same RAM and storage combination on each model before comparing prices. For <Link to="/tvs">smart TVs</Link>, check the screen size and model number, since panel specifications can vary within a series.</>,
      <>Use the differences filter in a <Link to="/compare">side-by-side comparison</Link> to see what a higher price buys you. A larger battery gives you more capacity, for example, while battery life also depends on the display, processor and how you use the phone.</>,
    ],
  },
  {
    id: "editorial-standards",
    title: "Editorial standards",
    paragraphs: [
      "Our editorial standards guide how we cover new products and explain changes to existing models.",
    ],
    bullets: [
      "Identify the source of a report and distinguish confirmed announcements from early information.",
      "Attribute manufacturer claims and explain what published specifications can tell a buyer.",
      "Include the relevant market, launch date and configuration when reporting prices.",
      "Keep commercial arrangements separate from editorial conclusions.",
    ],
  },
  {
    id: "data-accuracy",
    navLabel: "Product corrections",
    title: "Product information and corrections",
    paragraphs: [
      "Prices, availability and specifications can change by retailer, region and software version. Confirm the exact variant, final price and warranty with the seller before ordering.",
      <>If a listing is inaccurate, <Link to="/contact#support">send a correction</Link> with the page address, model number and a link to the manufacturer or retailer. For a news article, contact the <Link to="/contact#news">editorial team</Link> with the article link and supporting source.</>,
    ],
  },
  {
    id: "future",
    title: "Our priorities",
    paragraphs: [
      "We are working to make regional variants easier to identify, explain price differences more clearly and connect launch coverage with the specifications buyers see in stores.",
    ],
  },
];

export default function About() {
  return (
    <CompanyPageShell
      path="/about"
      intro="MobilesX is a product research and technology news platform for India. We help buyers compare smartphones and smart TVs by price, specifications and availability."
      highlights={highlights}
      sections={sections}
    />
  );
}
