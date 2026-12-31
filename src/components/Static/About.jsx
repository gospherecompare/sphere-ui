import React from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiArrowUpRight, FiColumns, FiBookOpen, FiSliders } from "react-icons/fi";
import { CompanyNavigation, CompanyPageFrame } from "../ui/CompanyPageShell";
import { companyPages } from "../../utils/companyPages";
import { PHONE_FINDER_PATH } from "../../utils/phoneFinderSeo";

const catalogue = [
  ["phones", "Smartphones", "/smartphones"],
  ["tvs", "Smart TVs", "/tvs"],
  ["comparisons", "Comparisons", "/compare"],
  ["articles", "News articles", "/news"],
];

const tools = [
  {
    icon: FiSliders, title: "Phone Finder", path: PHONE_FINDER_PATH,
    text: "Set a budget and choose what matters most, from a smaller screen to a larger battery.",
  },
  {
    icon: FiColumns, title: "Compare devices", path: "/compare",
    text: "Line up as many as four devices. Choose a storage variant and show only the differences.",
  },
  {
    icon: FiBookOpen, title: "Technology news", path: "/news",
    text: "Follow India launches, software updates and price changes for the devices on your shortlist.",
  },
];

function CatalogueFigures({ stats }) {
  const figures = catalogue.filter(([key]) => stats?.[key] > 0);
  if (!figures.length) return null;
  return (
    <nav className="mxco-wrap mxa-figures" aria-label="Explore the MobilesX catalogue">
      {figures.map(([key, label, path]) => (
        <Link key={key} to={path}>
          <strong>{stats[key].toLocaleString("en-IN")}</strong>
          <span>{label} <FiArrowUpRight aria-hidden="true" /></span>
        </Link>
      ))}
    </nav>
  );
}

export default function About({ catalogStats = import.meta.env.MX_CATALOG_STATS }) {
  return (
    <CompanyPageFrame path="/about">
      <header className="mxa-hero">
        <div className="mxco-wrap mxa-split">
          <div className="mxa-intro">
            <h1 className="mxa-label">{companyPages["/about"].heading}</h1>
            <p className="mxa-headline">Helping India choose <span>the right tech.</span></p>
            <p>We bring phone and smart TV specifications, Indian retail prices and technology news together so you can decide what's worth paying for.</p>
            <div className="mxa-actions">
              <Link className="mxa-button" to={PHONE_FINDER_PATH}>Find a phone <FiArrowRight aria-hidden="true" /></Link>
              <a href="#why-mobilesx">Our story</a>
            </div>
          </div>
          <div className="mxa-art" aria-hidden="true">
            <div className="mxa-orbit" />
            <img className="mxa-galaxy" src="/home/galaxy-s26-ultra.webp" width="1400" height="933" alt="" fetchPriority="high" />
            <img className="mxa-pixel" src="/home/pixel-10.png" width="296" height="720" alt="" />
          </div>
        </div>
      </header>
      <CatalogueFigures stats={catalogStats} />
      <div className="mxco-wrap">
        <section id="why-mobilesx" className="mxa-story mxa-split" tabIndex={-1}>
          <div>
            <p className="mxa-label">Our purpose</p>
            <h2>What does the extra &#8377;5,000 buy you?</h2>
          </div>
          <div className="mxa-copy">
            <p>That's the kind of question we built MobilesX to answer. Two listings can look identical until you check the storage, the model number or the bank offer behind the price.</p>
            <p>We put those details side by side. You can check the same memory configuration across <Link to="/smartphones">phones</Link>, or see how the panel changes between screen sizes in a <Link to="/tvs">TV series</Link>.</p>
          </div>
        </section>
        <section id="how-mobilesx-works" className="mxa-tools" aria-label="How MobilesX works" tabIndex={-1}>
          {tools.map(({ icon, title, path, text }) => (
            <Link key={path} to={path}>
              {React.createElement(icon, { "aria-hidden": true })}
              <h2>{title} <FiArrowRight aria-hidden="true" /></h2>
              <p>{text}</p>
            </Link>
          ))}
        </section>
      </div>
      <section id="editorial-standards" className="mxa-standards" tabIndex={-1}>
        <div className="mxco-wrap mxa-split">
          <div>
            <p className="mxa-label">Editorial standards</p>
            <h2>How we cover technology</h2>
            <Link to="/contact#news">Contact the editorial team <FiArrowRight aria-hidden="true" /></Link>
          </div>
          <div className="mxa-copy">
            <h3>Sources and specifications</h3>
            <p>We distinguish confirmed announcements from early reports and identify manufacturer claims. A spec sheet tells you a battery's capacity. A hands-on test tells you how long it lasted under specific conditions.</p>
            <h3 id="retailer-links" tabIndex={-1}>Prices and affiliate links</h3>
            <p>We identify the market and configuration behind a price. Some <Link to="/terms#third-party-services">retailer links</Link> may earn us a commission. We keep commercial arrangements separate from editorial decisions. Sellers handle orders, returns and refunds.</p>
            <h3 id="data-accuracy" tabIndex={-1}>Corrections</h3>
            <p>Spotted an error? <Link to="/contact#support">Report a listing</Link> with the page link, model number and source. For news corrections, send the article and supporting information to our <Link to="/contact#news">editors</Link>.</p>
          </div>
        </div>
      </section>
      <section id="future" className="mxco-wrap mxa-end" tabIndex={-1}>
        <div>
          <h2>What's next for MobilesX</h2>
          <p>We're working to make regional variants and price differences easier to spot. Tell us what would help you choose your next device.</p>
        </div>
        <Link className="mxa-button" to="/contact">Get in touch <FiArrowRight aria-hidden="true" /></Link>
      </section>
      <CompanyNavigation path="/about" />
    </CompanyPageFrame>
  );
}
