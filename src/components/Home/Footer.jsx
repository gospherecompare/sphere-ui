import { useState } from "react";
import {
  FiArrowUp,
  FiCheckCircle,
  FiChevronDown,
  FiMail,
} from "react-icons/fi";
import { Link, NavLink } from "react-router-dom";
import { buildApiUrl } from "../../utils/apiUrl";
import { PHONE_FINDER_PATH } from "../../utils/phoneFinderSeo";
import {
  SMARTPHONE_CANONICAL_LISTING_PATHS as phones,
  buildPublicSmartphoneBrandPath,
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
    id: "brands",
    title: "Phone brands",
    links: ["Apple", "Samsung", "OnePlus", "vivo", "OPPO"].map((brand) => [
      brand + " phones",
      buildPublicSmartphoneBrandPath(brand),
    ]),
  },
  {
    id: "discover",
    title: "Tools & categories",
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
    title: "Company",
    links: [
      ["About MobilesX", "/about"],
      ["Editorial standards", "/about#editorial-standards"],
      ["Product accuracy", "/about#data-accuracy"],
      ["Tech news", "/news"],
      ["Contact us", "/contact"],
    ],
  },
];

const features = [
  ["AMOLED display", "amoled"],
  ["Fast charging", "fast-charging"],
  ["eSIM", "esim"],
  ["Gaming", "gaming"],
  ["OIS camera", "ois"],
  ["High refresh rate", "high-refresh-rate"],
  ["Long battery life", "long-battery"],
  ["Wireless charging", "wireless-charging"],
];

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
      <h2 id="mxf-title">Phone launches &amp; price updates</h2>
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
            placeholder="Email address"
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
            {submitting ? "Subscribing…" : "Subscribe"}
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
            <h2>
              <span>{title}</span>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={"mxf-" + id}
                onClick={() => setOpenSection(isOpen ? null : id)}
              >
                {title} <FiChevronDown aria-hidden="true" />
              </button>
            </h2>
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
        <div className="mxf-directory">
          <div className="mxf-intro">
            <div className="mxf-brand">
              <Link to="/" aria-label="MobilesX home">
                <MobilesXLogo />
              </Link>
              <p>Compare phones and smart TVs, check prices in India and follow the latest tech news.</p>
            </div>
            <Newsletter />
          </div>
          <FooterNavigation />
        </div>
        <nav className="mxf-features" aria-label="Browse phones by feature">
          <h2>Phones by feature</h2>
          <ul>
            {features.map(([label, slug]) => (
              <li key={slug}>
                <Link to={buildPublicSmartphoneFeaturePath(slug)}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="mxf-end">
        <div className="mxf-inner mxf-base">
          <p>© {new Date().getFullYear()} MobilesX. All rights reserved.</p>
          <nav aria-label="Policies and support">
            <NavLink to="/privacy-policy">Privacy policy</NavLink>
            <NavLink to="/terms">Terms and conditions</NavLink>
            <Link to="/contact#support">Report a correction</Link>
          </nav>
          <button type="button" onClick={backToTop}>
            Back to top <FiArrowUp aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
