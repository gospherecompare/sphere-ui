import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight, FiChevronDown, FiBriefcase, FiCheck, FiCopy, FiEdit3,
  FiLifeBuoy, FiMail, FiLock,
} from "react-icons/fi";
import { CompanyNavigation, CompanyPageFrame } from "../ui/CompanyPageShell";
import { companyPages } from "../../utils/companyPages";
import { mobileXContactEmailMap } from "../../utils/mobileXContactChannels";

const topics = [
  {
    key: "support",
    icon: FiLifeBuoy,
    title: "Product & site support",
    detail: "Report a price mismatch, incorrect specs or a problem with Phone Finder or comparisons.",
  },
  {
    key: "news",
    icon: FiEdit3,
    title: "Editorial & press",
    detail: "Send a news tip, share an India launch announcement or suggest a correction to an article.",
  },
  {
    key: "business",
    icon: FiBriefcase,
    title: "Business partnerships",
    detail: "Discuss advertising, sponsorships or affiliate partnerships. Include your company, goals and timeline.",
  },
  {
    key: "contact",
    icon: FiMail,
    title: "General enquiries & privacy",
    detail: "Share feedback, ask a privacy question or get in touch if you're unsure which team to contact.",
  },
];

const questions = [
  {
    title: "How do I report a price or specification error?",
    answer: <>Send <a href="#support">product support</a> the MobilesX page and the manufacturer or retailer link. Include the RAM and storage for a phone, or the screen size and full model number for a TV. Mention any bank or exchange offer shown.</>,
  },
  {
    title: "Who can help with my order, return or refund?",
    answer: <>Contact the retailer on your receipt or order confirmation. MobilesX helps you research devices and compare prices. The retailer handles payment, delivery and returns.</>,
  },
  {
    title: "What should I send the editorial team?",
    answer: <>For a launch, share the official source, date, market and any embargo. For a correction, include the article link and supporting evidence. Read our <Link to="/about#editorial-standards">editorial standards</Link>.</>,
  },
  {
    title: "How do I make a privacy request?",
    answer: <>Review <Link to="/privacy-policy#your-choices">your privacy choices</Link> or email <a href="#contact">general enquiries</a> with a description of the information involved and the change you want.</>,
  },
];

function ContactArtwork() {
  return (
    <svg className="mxc-art" viewBox="0 0 440 240" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="mxc-fold" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#599aff" /><stop offset="1" stopColor="#174bf1" />
        </linearGradient>
      </defs>
      <circle cx="238" cy="124" r="152" stroke="#c4d9ff" />
      <circle cx="238" cy="124" r="113" fill="#d2e4ff" />
      <path d="M0 173C68 213 99 126 56 130C17 134 57 206 136 157M316 95Q375 62 376 130Q380 197 444 171"
        stroke="#608aff" strokeWidth="2" strokeDasharray="5 7" strokeLinecap="round" />
      <g transform="rotate(-9 224 131)">
        <path d="M130 104L215 39Q224 32 233 39L318 104V199H130Z" fill="#103cbd" />
        <rect x="149" y="63" width="150" height="123" rx="9" fill="white" />
        <image href="/mobilesx-logo.svg" x="200" y="80" width="48" height="24" />
        <path d="M184 119H264M199 130H249" stroke="#c3d8ff" strokeWidth="6" strokeLinecap="round" />
        <path d="M130 104L224 165L318 104V199Q318 206 310 206H138Q130 206 130 199Z" fill="#77acff" />
        <path d="M130 202L215 147Q224 141 233 147L318 202Q316 206 310 206H138Q132 206 130 202Z" fill="url(#mxc-fold)" />
      </g>
      <path d="M315 61L404 23L379 96L356 71Z" fill="url(#mxc-fold)" />
      <path d="M344 68L404 23L356 71L346 85Z" fill="#17368b" />
      <path d="M346 85L356 71L362 78Z" fill="#79a7ff" />
    </svg>
  );
}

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
      setStatus("Select the email address to copy it manually.");
    }
  }

  return (
    <div className="mxc-email">
      <a href={"mailto:" + email}>{email} <FiArrowUpRight aria-hidden="true" /></a>
      <button type="button" onClick={copy} aria-label={"Copy " + email} title="Copy email address">
        {status === "Copied" ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
        <span>{status === "Copied" ? "Copied" : "Copy"}</span>
      </button>
      <span role="status" className={status === "Copied" ? "sr-only" : undefined}>{status}</span>
    </div>
  );
}

export default function Contact() {
  return (
    <CompanyPageFrame path="/contact">
      <header className="mxc-hero">
        <div className="mxco-wrap">
          <div>
            <h1>{companyPages["/contact"].heading}</h1>
            <p>Found a price that looks wrong? Have a story to share? Choose a team below to email us directly.</p>
          </div>
          <ContactArtwork />
        </div>
      </header>
      <div className="mxco-wrap">
        <div className="mxc-directory">
          {topics.map(({ key, icon, title, detail }) => (
            <section key={key} id={key} tabIndex={-1} className={"mxc-team mxc-" + key}>
              <h2>
                <span>{React.createElement(icon, { "aria-hidden": true })}</span>
                {title}
              </h2>
              <p>{detail}</p>
              <EmailLink email={mobileXContactEmailMap[key]} />
            </section>
          ))}
        </div>
        <section className="mxc-guide">
          <div>
            <h2>Before you email</h2>
            <p><FiLock aria-hidden="true" />Keep passwords, payment details and identity documents out of your email.</p>
          </div>
          <div>
            {questions.map(({ title, answer }) => (
              <details key={title}>
                <summary>{title} <FiChevronDown aria-hidden="true" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
      <CompanyNavigation path="/contact" />
    </CompanyPageFrame>
  );
}
