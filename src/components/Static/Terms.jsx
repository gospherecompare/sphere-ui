import React from "react";
import { Link } from "react-router-dom";
import { PolicyPage } from "../ui/CompanyPageShell";
import { primaryContactEmail as CONTACT_EMAIL } from "../../utils/mobileXContactChannels";

const EFFECTIVE_DATE = "August 1, 2026";

const sections = [
  {
    id: "acceptance",
    group: "Overview",
    navLabel: "Acceptance of terms",
    title: "Acceptance of these terms",

    paragraphs: [
      <>By accessing or using MobilesX, you agree to these Terms and Conditions and the <Link to="/privacy-policy">Privacy Policy</Link>. If you do not agree, do not use the platform.</>,

      "MobilesX may update these terms as features, business practices or legal requirements change. Continued use after an updated version is published means you accept the revised terms.",
    ],
  },

  {
    id: "platform-purpose",
    title: "Platform purpose",

    paragraphs: [
      "MobilesX provides information about smartphones and smart TVs for research and education. Phone Finder, comparisons and Ask MX can help you narrow your choices. Check recommendations against the specifications for the model sold in your region.",

      "Content is not legal, financial, medical, investment or other professional advice. Product recommendations and editorial opinions reflect the information and judgment available at the time of publication.",
    ],
  },

  {
    id: "accuracy",
    navLabel: "Product details & pricing",
    title: "Product information, pricing and accuracy",

    paragraphs: [
      "MobilesX works to present useful information, but specifications, images, launch dates, software features, variants, prices, offers and availability may be incomplete, delayed or different across markets and retailers.",

      "For example, a starting price may refer to the lowest storage option. A retailer may show a lower price that requires a bank offer or a trade-in.",

      "Before purchasing, users should verify important details directly with the manufacturer, authorised seller or service provider. MobilesX is not the seller of products displayed on the platform unless a page expressly states otherwise.",
    ],
  },

  {
    id: "permitted-use",
    group: "Using MobilesX",
    title: "Permitted use",

    bullets: [
      "Use MobilesX for lawful personal research, comparison and reading",

      "Share links to public pages and quote limited excerpts with clear attribution",

      "Submit corrections, support requests and editorial information in good faith",

      "Respect technical limits, access controls and intellectual-property rights",
    ],
  },

  {
    id: "prohibited-use",
    title: "Prohibited use",

    bullets: [
      "Attempting unauthorised access to accounts, systems, APIs or infrastructure",

      "Large-scale scraping, copying or redistribution that bypasses published access controls",

      "Introducing malicious code, automated abuse, spam or disruptive traffic",

      "Misrepresenting affiliation with MobilesX or using MobilesX branding without permission",

      "Using the platform to violate law, privacy, intellectual-property or third-party rights",
    ],
  },

  {
    id: "third-party-services",
    navLabel: "Retailers & affiliate links",
    title: "Retailers, affiliate links and third-party services",

    paragraphs: [
      "MobilesX may link to retailers, manufacturers, advertisers, analytics providers and other external services. Their content, pricing, availability, security and policies are controlled by those third parties.",

      "Some outbound links may be affiliate links, which can allow MobilesX to earn a commission without changing the price paid by the user. Commercial relationships do not guarantee that a product is suitable for every user.",
    ],
  },

  {
    id: "intellectual-property",
    navLabel: "Intellectual property",
    title: "Content and intellectual property",

    paragraphs: [
      "MobilesX and its licensors retain rights in original text, design, branding, databases, software and platform features. Manufacturer names, trademarks and product imagery belong to their respective owners.",

      "Except where law permits, users may not reproduce, republish, sell, modify or commercially exploit substantial portions of the platform without written permission.",
    ],
  },

  {
    id: "user-submissions",
    navLabel: "User submissions",
    title: "Corrections, messages and other submissions",

    paragraphs: [
      "When you submit a correction, tip, message or other material, you confirm that you have the right to share it and that it does not unlawfully infringe another person's rights. Do not submit confidential or sensitive material through general contact channels.",

      "MobilesX may use submitted information to review the request, correct content, respond to you and improve the platform. Publication of any submission is at the discretion of MobilesX.",
    ],
  },

  {
    id: "availability",
    group: "Service & legal",
    navLabel: "Service availability",
    title: "Availability and changes to the service",

    paragraphs: [
      "MobilesX may change, suspend or discontinue features, routes, data sources or content without guaranteeing continuous availability. Maintenance, provider outages, security events and technical failures may affect access.",
    ],
  },

  {
    id: "disclaimers",
    navLabel: "Disclaimers & liability",
    title: "Disclaimers and limitation of liability",

    paragraphs: [
      "To the extent permitted by applicable law, MobilesX is provided on an “as available” basis without warranties that every page will be uninterrupted, error-free or fully current.",

      "MobilesX and its contributors are not responsible for indirect or consequential losses arising from reliance on platform content, third-party services, purchase decisions, unavailable features or unauthorised access outside reasonable control. Nothing in these terms excludes liability that cannot legally be excluded.",
    ],
  },

  {
    id: "governing-law",
    navLabel: "Governing law & disputes",
    title: "Governing law and disputes",

    paragraphs: [
      "These terms are governed by the laws applicable to the entity operating MobilesX, subject to any mandatory consumer rights in the user's jurisdiction. Parties should first attempt to resolve concerns by contacting MobilesX before pursuing formal remedies.",
    ],
  },

  {
    id: "contact",
    navLabel: "Contact about terms",
    title: "Contact about these terms",

    paragraphs: [
      <>Email <a href={"mailto:" + CONTACT_EMAIL}>{CONTACT_EMAIL}</a> with the section and your question. For incorrect prices or specifications, <Link to="/contact#support">report a product correction</Link>.</>,
    ],
  },
];

function TermsArtwork() {
  return (
    <svg className="mxp-art" viewBox="0 0 440 260" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="mx-terms-cover" x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="#6099ff" /><stop offset="1" stopColor="#153dca" />
        </linearGradient>
        <linearGradient id="mx-terms-paper" x1="0" y1="0" x2=".5" y2="1">
          <stop stopColor="white" /><stop offset="1" stopColor="#e7f1ff" />
        </linearGradient>
      </defs>
      <circle cx="225" cy="130" r="153" stroke="#b8d3ff" />
      <circle cx="225" cy="130" r="113" fill="#d1e3ff" />
      <path d="M15 161C106 58 421 7 422 98C424 177 4 252 15 161Z"
        stroke="#81aafa" strokeWidth="2" strokeDasharray="5 7" />
      <circle cx="393" cy="68" r="6" fill="#3266ef" />
      <circle cx="62" cy="198" r="6" fill="#75aaff" />
      <g transform="rotate(-11 210 130)">
        <rect x="122" y="26" width="161" height="209" rx="14" fill="#1236a3" />
        <rect x="126" y="23" width="161" height="209" rx="14" fill="url(#mx-terms-cover)" />
        <path d="M150 35H239L274 70V211Q274 220 265 220H150Q141 220 141 211V44Q141 35 150 35Z" fill="url(#mx-terms-paper)" />
        <path d="M239 35L274 70H247Q239 70 239 62Z" fill="#a1c5ff" />
        <image href="/mobilesx-logo.svg" x="157" y="53" width="48" height="24" />
        <path d="M160 96H248M160 111H234M160 126H247M160 141H213"
          stroke="#a6c6fd" strokeWidth="6" strokeLinecap="round" />
        <path d="M158 190H232" stroke="#95baff" strokeWidth="3" strokeLinecap="round" />
        <path d="M161 181C173 152 181 148 176 174S198 151 193 172S207 174 220 176"
          stroke="#2758ed" strokeWidth="4" strokeLinecap="round" />
      </g>
      <g transform="rotate(36 312 116)">
        <rect x="299" y="18" width="26" height="139" rx="10" fill="#163189" />
        <path d="M299 43H325V153H299Z" fill="url(#mx-terms-cover)" />
        <path d="M299 153L312 183L325 153Z" fill="#fff" />
        <path d="M307 171L312 183L317 171Z" fill="#132d81" />
        <path d="M299 43H325M299 146H325" stroke="#bedeff" strokeWidth="5" />
      </g>
      <circle cx="289" cy="192" r="43" fill="url(#mx-terms-cover)" stroke="white" strokeWidth="5" />
      <path d="M271 192L284 205L307 179" stroke="white" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Terms() {
  return (
    <PolicyPage
      path="/terms"
      intro={<>How to use our comparison tools, interpret <a href="#accuracy">listed prices</a> and follow <a href="#third-party-services">retailer links</a>.</>}
      effectiveDate={EFFECTIVE_DATE}
      sections={sections}
      artwork={<TermsArtwork />}
    />
  );
}
