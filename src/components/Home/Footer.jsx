import { useState } from "react";
import {
  FiArrowRight,
  FiArrowUp,
  FiCheckCircle,
  FiChevronDown,
  FiMail,
} from "react-icons/fi";
import { Link } from "react-router-dom";
import { buildApiUrl } from "../../utils/apiUrl";
import { PHONE_FINDER_PATH } from "../../utils/phoneFinderSeo";
import {
  SMARTPHONE_CANONICAL_LISTING_PATHS as phones,
  buildPublicSmartphoneFeaturePath,
  buildPublicSmartphoneFilterPath,
} from "../../utils/smartphoneListingRoutes";
import MobilesXLogo from "../ui/MobileX";
import "./footer.css";

const footerSections = [
  {
    id: "phones",
    title: "Smartphones",
    links: [
      ["All smartphones", phones.all],
      ["Latest phones", phones.latest],
      ["Upcoming phones", phones.upcoming],
      ["Trending phones", phones.trending],
      ["5G phones", buildPublicSmartphoneFeaturePath("5g")],
    ],
  },
  {
    id: "price",
    title: "Phones by price",
    links: [10, 15, 20, 25, 30].map((price) => [
      "Under ₹" + price + ",000",
      buildPublicSmartphoneFilterPath("under-" + price + "000"),
    ]),
  },
  {
    id: "discover",
    title: "Explore",
    links: [
      ["Phone Finder", PHONE_FINDER_PATH],
      ["Compare devices", "/compare"],
      ["Popular comparisons", "/popular-comparisons"],
      ["Smart TVs", "/tvs"],
      ["Networking", "/networking"],
    ],
  },
  {
    id: "company",
    title: "MobilesX",
    links: [
      ["Tech news", "/news"],
      ["About us", "/about"],
      ["Careers", "/careers"],
      ["Contact us", "/contact"],
      ["Privacy policy", "/privacy-policy"],
      ["Terms of use", "/terms"],
    ],
  },
];

function PaperPlane() {
  return (
    <svg
      className="mxf-plane"
      viewBox="0 0 180 140"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M-12 113C54 130 86 65 51 69C20 73 48 134 101 86"
        stroke="#9acbff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="5 7"
      />
      <path d="M60 53 163 20 128 105 106 83 89 97 90 70Z" fill="#87bcff" />
      <path d="M60 53 163 20 90 70Z" fill="white" />
      <path d="M89 97 99 76 163 20 90 70Z" fill="#417ce9" />
      <path d="M99 76 163 20 128 105Z" fill="#deefff" />
      <path
        d="M41 27v12m-6-6h12m103 74v8m-4-4h8"
        stroke="#9acbff"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Newsletter() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);

  const handleNewsletterSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setMessage("");
    setMessageIsError(false);
    try {
      const response = await fetch(buildApiUrl("/email-updates/subscribe"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent: true }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message || "Could not subscribe right now.");
      }

      setEmail("");
      setMessage("Thanks! This address is subscribed to MobilesX updates.");
    } catch (error) {
      setMessage(error.message || "Could not subscribe right now.");
      setMessageIsError(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mxf-newsletter" aria-labelledby="mxf-title">
      <PaperPlane />
      <div className="mxf-copy">
        <h2 id="mxf-title">Get the latest from MobilesX</h2>
        <p>New launches, price drops and tech news in your inbox.</p>
      </div>
      <form
        onSubmit={handleNewsletterSubmit}
        aria-label="Subscribe to MobilesX updates"
      >
        <div className="mxf-field">
          <FiMail aria-hidden="true" />
          <input
            aria-label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            required
            maxLength={254}
            value={email}
            readOnly={submitting}
            onChange={(event) => {
              setEmail(event.target.value);
              setMessage("");
            }}
          />
          <button type="submit" disabled={submitting}>
            {submitting ? "Subscribing…" : "Subscribe"}{" "}
            <FiArrowRight aria-hidden="true" />
          </button>
        </div>
        {message && (
          <p
            className="mxf-feedback"
            role={messageIsError ? "alert" : "status"}
          >
            {!messageIsError && <FiCheckCircle aria-hidden="true" />}
            {message}
          </p>
        )}
      </form>
    </section>
  );
}

function FooterNavigation() {
  const [openSection, setOpenSection] = useState(null);
  return (
    <nav className="mxf-links" aria-label="Footer navigation">
      {footerSections.map(({ id, title, links }) => {
        const isOpen = openSection === id;
        return (
          <div className="mxf-group" key={id}>
            <h3>
              <span>{title}</span>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={"mxf-" + id}
                onClick={() => setOpenSection(isOpen ? null : id)}
              >
                {title} <FiChevronDown aria-hidden="true" />
              </button>
            </h3>
            <ul id={"mxf-" + id} className={isOpen ? "is-open" : ""}>
              {links.map(([label, href]) => (
                <li key={href}>
                  <Link to={href} onClick={() => setOpenSection(null)}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function backToTop() {
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const home = Array.from(document.querySelectorAll(".mx-nav-logo")).find(
    (link) => link.getClientRects().length > 0,
  );
  home?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
}

export default function Footer() {
  return (
    <footer className="mx-site-footer">
      <div className="mxf-inner">
        <Newsletter />
        <div className="mxf-main">
          <div className="mxf-brand">
            <Link to="/" aria-label="MobilesX home">
              <MobilesXLogo />
            </Link>
            <p>
              Compare specs, check prices and find your next phone or smart TV
              in India.
            </p>
            <button type="button" onClick={backToTop}>
              <FiArrowUp aria-hidden="true" /> Back to top
            </button>
          </div>
          <FooterNavigation />
        </div>
        <div className="mxf-base">
          <p>© {new Date().getFullYear()} MobilesX. All rights reserved.</p>
          <p>
            Prices and specifications may change.{" "}
            <Link to="/contact">Report an error</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
