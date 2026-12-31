import React from "react";
import { FiEye, FiLock, FiUserCheck } from "react-icons/fi";
import CompanyPageShell from "../ui/CompanyPageShell";
import { primaryContactEmail as CONTACT_EMAIL } from "../../utils/mobileXContactChannels";

const EFFECTIVE_DATE = "August 1, 2026";

const highlights = [
  {
    icon: FiEye,
    title: "Information we collect",
    to: "#information-collected",
    text: "The details you provide and the data your browser shares.",
  },
  {
    icon: FiLock,
    title: "Data protection",
    to: "#retention-and-security",
    text: "How we handle storage, retention and security.",
  },
  {
    icon: FiUserCheck,
    title: "Your privacy choices",
    to: "#your-choices",
    text: "How to ask about your data or request a correction.",
  },
];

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
      "Adjust cookies and site data through your browser settings",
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

export default function PrivacyPolicy() {
  return (
    <CompanyPageShell
      path="/privacy-policy"
      intro="How MobilesX collects and uses information, when we share it and how you can manage your privacy."
      updated={EFFECTIVE_DATE}
      highlights={highlights}
      sections={sections}
    />
  );
}
