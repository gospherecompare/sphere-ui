import React from "react";
import { PolicyPage } from "../ui/CompanyPageShell";
import { primaryContactEmail as CONTACT_EMAIL } from "../../utils/mobileXContactChannels";

const EFFECTIVE_DATE = "August 1, 2026";

const sections = [
  {
    id: "scope",
    group: "Overview",
    navLabel: "Policy scope",
    title: "Scope of this policy",
    paragraphs: [
      "This Privacy Policy explains how MobilesX handles information when you visit mobilesx.in, use smartphone discovery and comparison features, read editorial content, submit a contact request or interact with related services.",
      "This policy applies to information handled by MobilesX. Third-party retailers, analytics providers, advertising platforms and external websites operate under their own privacy policies.",
    ],
  },

  {
    id: "information-collected",
    navLabel: "Information we collect",
    title: "Information we may collect",
    description:
      "The information available to MobilesX depends on how you use the platform.",
    bullets: [
      "Information you provide directly, such as your name, email address and message when contacting the team",
      "Messages you submit to Ask MX and details of the devices you discuss so that the assistant can respond",
      "Technical information such as browser type, device type, operating system, approximate region, referring page and IP-related security signals",
      "Usage information such as pages viewed, searches, comparison interactions, clicks and session timing",
      "Notification preferences and permission status when you choose to enable browser or app notifications",
      "Diagnostic information used to detect errors, abuse, performance issues and security incidents",
    ],
  },

  {
    id: "how-information-is-used",
    navLabel: "How we use data",
    title: "How information may be used",
    bullets: [
      "Provide and maintain smartphone discovery, comparison, news and support features",
      "Respond to enquiries, corrections, editorial tips and business requests",
      "Improve search relevance, navigation, page performance and product data quality",
      "Measure aggregated engagement and understand which content is useful",
      "Protect the platform against spam, fraud, misuse and technical threats",
      "Comply with valid legal obligations and enforce platform terms",
    ],
  },

  {
    id: "cookies-and-measurement",
    group: "Data handling",
    navLabel: "Cookies & analytics",
    title: "Cookies, analytics and similar technologies",
    paragraphs: [
      "MobilesX may use cookies, local storage, analytics tools and similar technologies to remember preferences, understand usage, measure performance and support advertising or affiliate attribution. Some technologies may be provided by third parties.",
      "For example, MobilesX can store saved phones, recently viewed models and recent searches in your browser. Ask MX can also save recent messages and conversation context on this device. The app stops restoring that saved chat after seven days of inactivity. This time limit applies to the browser copy.",
      "You can control many cookies through your browser settings. Blocking some technologies may affect preferences, analytics, notifications or parts of the site experience.",
    ],
  },

  {
    id: "sharing",
    navLabel: "Data sharing",
    title: "When information may be shared",
    paragraphs: [
      "MobilesX does not sell personal information as a standalone data product. Information may be shared with service providers that support hosting, analytics, communications, security, advertising, affiliate measurement or other platform operations, subject to appropriate contractual or technical controls where applicable.",
      "Information may also be disclosed when required by law, necessary to protect rights or safety, or connected with a legitimate business reorganisation, acquisition or transfer of assets.",
    ],
  },

  {
    id: "retention-and-security",
    navLabel: "Retention & security",
    title: "Retention and security",
    paragraphs: [
      "Information is retained only for as long as reasonably necessary for the purposes described in this policy, including support, security, analytics, dispute resolution and legal requirements. Retention periods can vary by information type and service provider.",
      "No online system can guarantee absolute security. MobilesX uses reasonable safeguards, but users should avoid sending sensitive personal, financial or authentication information through general contact channels.",
    ],
  },

  {
    id: "your-choices",
    group: "Your privacy",
    navLabel: "Choices & requests",
    title: "Your choices and privacy requests",
    bullets: [
      "Clear site data for mobilesx.in in your browser settings to remove locally saved phones, recent activity and chat history from that browser",
      "Disable notifications through browser or device settings",
      "Request correction or deletion of information you submitted, where applicable",
      "Ask how a privacy request will be verified and processed",
      "Contact MobilesX with questions about this policy or the handling of your information",
    ],
  },

  {
    id: "children",
    title: "Children's privacy",
    paragraphs: [
      "MobilesX is a general-audience technology platform and is not designed to knowingly collect personal information from children below the age required for independent consent in their jurisdiction. A parent or guardian who believes a child provided personal information may contact MobilesX for review.",
    ],
  },

  {
    id: "changes",
    navLabel: "Policy updates",
    title: "Changes to this policy",
    paragraphs: [
      "This policy may be updated as the platform, service providers or legal requirements change. The effective date at the top of the page will be revised when material changes are published.",
    ],
  },

  {
    id: "contact",
    title: "Privacy contact",
    paragraphs: [
      <>Privacy questions and requests can be sent to <a href={"mailto:" + CONTACT_EMAIL}>{CONTACT_EMAIL}</a>. Include enough information to understand the request, but do not send passwords, payment details or government identification unless specifically required through a secure process.</>,
    ],
  },
];

function PrivacyArtwork() {
  return (
    <svg className="mxp-art" viewBox="0 0 440 260" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="mxp-glass" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fff" /><stop offset="1" stopColor="#a3c8ff" />
        </linearGradient>
        <linearGradient id="mxp-shield" x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="#568dff" /><stop offset="1" stopColor="#103ad1" />
        </linearGradient>
      </defs>
      <circle cx="225" cy="130" r="153" stroke="#b8d3ff" />
      <circle cx="225" cy="130" r="113" fill="#d1e3ff" />
      <path d="M15 161C106 58 421 7 422 98C424 177 4 252 15 161Z"
        stroke="#81aafa" strokeWidth="2" strokeDasharray="5 7" />
      <circle cx="393" cy="68" r="6" fill="#3266ef" />
      <circle cx="62" cy="198" r="6" fill="#75aaff" />
      <g transform="rotate(-12 195 129)">
        <rect x="135" y="19" width="120" height="218" rx="22" fill="#1c4599" />
        <rect x="139" y="19" width="120" height="218" rx="22" fill="#10275e" />
        <rect x="145" y="25" width="108" height="206" rx="17" fill="url(#mxp-glass)" />
        <rect x="183" y="31" width="32" height="7" rx="3.5" fill="#10275e" />
        <image href="/mobilesx-logo.svg" x="178" y="57" width="42" height="21" />
        <rect x="159" y="93" width="80" height="30" rx="8" fill="white" />
        {[172, 183, 194, 205, 216, 227].map(x => <circle key={x} cx={x} cy="108" r="3" fill="#2455f4" />)}
        <path d="M166 143H226M166 157H207" stroke="#88afff" strokeWidth="6" strokeLinecap="round" />
        <path d="M182 222H216" stroke="#10275e" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g transform="rotate(10 289 156)">
        <path d="M289 74Q322 95 361 98V147Q361 204 289 236Q217 204 217 147V98Q256 95 289 74Z"
          stroke="#f8fbff" strokeWidth="5" strokeLinejoin="round" fill="url(#mxp-shield)" />
        <path d="M289 78Q322 98 358 100V147Q358 202 289 233Z" fill="#103bb8" opacity=".38" />
        <rect x="259" y="143" width="60" height="46" rx="9" fill="white" />
        <path d="M271 144V132a18 18 0 0 1 36 0V144" stroke="white" strokeWidth="9" />
        <circle cx="289" cy="162" r="6" fill="#2455ed" />
        <path d="M289 162V173" stroke="#2455ed" strokeWidth="6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function PrivacyPolicy() {
  return (
    <PolicyPage
      path="/privacy-policy"
      intro={<>How MobilesX collects and uses information, when we share it and how you can <a href="#your-choices">manage your privacy</a>.</>}
      effectiveDate={EFFECTIVE_DATE}
      sections={sections}
      artwork={<PrivacyArtwork />}
    />
  );
}
