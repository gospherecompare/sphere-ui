import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight, FiChevronDown, FiBriefcase, FiCheck, FiCopy, FiEdit3,
  FiLifeBuoy, FiMail, FiInfo,
} from "react-icons/fi";
import CompanyPageShell from "../ui/CompanyPageShell";
import { mobileXContactEmailMap } from "../../utils/mobileXContactChannels";

const topics = [
  {
    key: "support",
    icon: FiLifeBuoy,
    title: "Product support & corrections",
    detail: "Report an incorrect price, a missing specification or a problem using the site.",
    hint: "Include the page link, device variant and a source for the correct information.",
  },
  {
    key: "news",
    icon: FiEdit3,
    title: "Editorial & press",
    detail: "Send product announcements, story ideas or corrections to our editorial team.",
    hint: "Share the official source, launch date, market and any embargo details.",
  },
  {
    key: "business",
    icon: FiBriefcase,
    title: "Business partnerships",
    detail: "Discuss advertising, sponsorships, affiliate opportunities or a collaboration.",
    hint: "Include your organisation, campaign goals, timeline and contact details.",
  },
  {
    key: "contact",
    icon: FiMail,
    title: "General enquiries",
    detail: "Send feedback, ask a privacy question or get help choosing the right team.",
    hint: "Explain your request and include any relevant links. Leave out sensitive information.",
  },
];

function EmailLink({ email }) {
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(""), 3200);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setStatus("Copied");
    } catch {
      setStatus("Select the address to copy it manually.");
    }
  }

  return (
    <div className="mxco-email">
      <a href={"mailto:" + email}>{email} <FiArrowUpRight aria-hidden="true" /></a>
      <button type="button" onClick={copy} aria-label={"Copy " + email} title="Copy email address">
        {status === "Copied" ? <FiCheck /> : <FiCopy />} <b>Copy</b>
      </button>
      <span role="status">{status}</span>
    </div>
  );
}

export default function Contact() {
  return (
    <CompanyPageShell
      path="/contact"
      intro="Reach the right team for product support, editorial enquiries, business partnerships or questions about MobilesX."
    >
      <div className="mxco-topics">
        {topics.map(({ key, icon, title, detail, hint }) => (
          <section key={key} id={key} className={"mxco-topic mxco-" + key}>
            <div className="mxco-symbol">{React.createElement(icon, { "aria-hidden": true })}</div>
            <div>
              <h2>{title}</h2>
              <p>{detail}</p>
              <details>
                <summary>What to include <FiChevronDown aria-hidden="true" /></summary>
                <p>{hint}</p>
              </details>
            </div>
            <EmailLink email={mobileXContactEmailMap[key]} />
          </section>
        ))}
      </div>
      <div className="mxco-help">
        <FiInfo aria-hidden="true" />
        <p>For engineering and content roles, <Link to="/careers">apply through our careers page</Link>.</p>
      </div>
    </CompanyPageShell>
  );
}
