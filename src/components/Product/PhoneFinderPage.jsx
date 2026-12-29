import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchPhoneMatches } from "../../utils/phoneFinder";
import { buildCanonicalComparePathFromDevices } from "../../utils/compareRoutes";
import { createSmartphoneDetailPath } from "../../utils/slugGenerator";
import { createWebApplicationSchema } from "../../utils/schemaGenerators";
import { PHONE_FINDER_SEO } from "../../utils/phoneFinderSeo";
import SEO from "../SEO";
import PhoneFinderBrowse from "./PhoneFinderBrowse";
import FinderCatalog from "./FinderCatalog.jsx";
import { HandsetArt } from "../Home/HomeSearch";
import {
  LuArrowRight, LuBatteryCharging, LuBriefcaseBusiness, LuCamera, LuCheck,
  LuChevronDown, LuChevronRight, LuClapperboard, LuCpu, LuGamepad2, LuLayoutGrid,
  LuPencil, LuRotateCcw, LuSlidersHorizontal, LuSmartphone, LuSparkles,
  LuTarget, LuWallet, LuStar,
} from "react-icons/lu";
import "../../styles/phone-finder.css";
import "../../styles/smartphone-rows.css";

const budgets = [
  [10000, 15000], [15000, 20000], [20000, 30000], [30000, 40000],
  [40000, 50000], [50000, 75000], [75000, 100000], [100000, 250000],
];

const primaryUses = [
  ["camera", "Photography", LuCamera, "blue"],
  ["gaming", "Gaming", LuGamepad2, "purple"],
  ["battery", "Battery life", LuBatteryCharging, "green"],
  ["performance", "Multitasking", LuCpu, "orange"],
  ["entertainment", "Entertainment", LuClapperboard, "pink"],
  ["work", "Work", LuBriefcaseBusiness, "cyan"],
  ["ai", "AI features", LuSparkles, "purple"],
  ["balanced", "Everyday use", LuLayoutGrid, "blue"],
];

const priorities = [
  ["camera", "Camera"],
  ["performance", "Performance"],
  ["battery", "Battery life"],
  ["display", "Display"],
  ["gaming", "Gaming"],
  ["ai", "AI features"],
  ["software", "Software"],
  ["design", "Design"],
  ["charging", "Fast charging"],
  ["durability", "Durability"],
  ["value", "Value for money"],
];

const mustHaves = [
  ["5g", "5G"],
  ["nfc", "NFC"],
  ["esim", "eSIM"],
  ["wirelessCharging", "Wireless charging"],
  ["ipRating", "IP rating"],
  ["telephoto", "Telephoto"],
  ["headphoneJack", "Headphone jack"],
  ["none", "None"],
];

const initialProfile = {
  minBudget: 15000,
  maxBudget: 20000,
  primaryUse: "",
  priorities: [],
  os: "no_preference",
  usageDuration: "2-3_years",
  size: "no_preference",
  mustHave: [],
};

const phoneFinderSchema = createWebApplicationSchema({
  name: PHONE_FINDER_SEO.title,
  description: PHONE_FINDER_SEO.description,
  url: PHONE_FINDER_SEO.canonicalPath,
  applicationCategory: PHONE_FINDER_SEO.applicationCategory,
});

const osOptions = [
  ["android", "Android"],
  ["ios", "iPhone / iOS"],
  ["no_preference", "No preference"],
];

const durationOptions = [
  ["1-2_years", "1–2 years"],
  ["2-3_years", "2–3 years"],
  ["3-4_years", "3–4 years"],
  ["4_plus_years", "4+ years"],
];

const sizeOptions = [
  ["compact", "Compact"],
  ["medium", "Medium"],
  ["large", "Large"],
  ["no_preference", "No preference"],
];

function Choices({ options, value, onChange, limit, icons = false }) {
  const multiple = Array.isArray(value);
  return (
    <div className={icons ? "pf-tiles" : "pf-chips"}>
      {options.map(([key, label, Icon, tone]) => {
        const selected = multiple ? value.includes(key) : value === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            disabled={multiple && limit != null && value.length >= limit && !selected}
            onClick={() => onChange(key)}
          >
            {Icon && <span className={`pf-icon pf-${tone}`}><Icon aria-hidden="true" /></span>}
            {label}
            {selected && <LuCheck className="pf-tick" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

function Question({ number, title, hint, error, children }) {
  return (
    <section className="pf-question" aria-labelledby={`pf-q${number}`}>
      <h2 id={`pf-q${number}`}>
        <span aria-hidden="true">{number}</span>{title}
        {hint && <small>{hint}</small>}
      </h2>
      {error && <p role="alert">{error}</p>}
      {children}
    </section>
  );
}

function FinderArt() {
  return (
    <div className="pf-art" aria-hidden="true">
      <div className="pf-phones">
        <div><img src="/home/galaxy-s26-ultra.webp" alt="" /></div>
        <div><img src="/home/pixel-10.png" alt="" /></div>
        <div><img src="/home/iphone-17-pro-max.webp" alt="" /></div>
      </div>
    </div>
  );
}

const labelFor = (options, key) => options.find(([id]) => id === key)?.[1];

function Summary({ profile }) {
  const rows = [
    [<LuWallet />, "Budget", budgetLabel(profile.minBudget, profile.maxBudget)],
    [<LuTarget />, "Main use", labelFor(primaryUses, profile.primaryUse)],
    [<LuStar />, "Priorities", profile.priorities.map(key => labelFor(priorities, key)).join(", ")],
    [<LuSmartphone />, "Operating system", labelFor(osOptions, profile.os)],
    [<LuSlidersHorizontal />, "Features", profile.mustHave.map(key => labelFor(mustHaves, key)).join(", ")],
  ];
  return (
    <dl className="pf-summary">
      {rows.map(([icon, name, value]) => (
        <div key={name}>
          <dt>{icon}{name}</dt>
          <dd>{value || <span>{name === "Features" ? "Optional" : "Not selected"}</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

const getPhoneImage = (phone) => phone.image || phone.image_url || phone.images?.[0];
const getPhoneDetailPath = (phone) => createSmartphoneDetailPath(phone.name);
const getPhoneDetailState = (phone) => ({ productId: phone.id });

const getScore = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number) : 0;
};

const formatPrice = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return "";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(number);
};

const budgetLabel = (min, max) => `${formatPrice(min)} \u2013 ${formatPrice(max)}`;

function Matches({ cards }) {
  if (!cards.length) {
    return (
      <div className="pf-empty">
        <LuSmartphone aria-hidden="true" />
        <h2>No matching phones found</h2>
        <p>Try a different price range or change your 5G preference.</p>
      </div>
    );
  }
  return (
    <div className="pf-matches">
      {cards.map((phone, index) => {
        const price = formatPrice(phone.price || phone.minPrice);
        const detail = { to: getPhoneDetailPath(phone), state: getPhoneDetailState(phone) };
        return (
          <article key={phone.id || phone.name} className="pf-match">
            <Link {...detail} className="pf-photo" aria-label={`View ${phone.name}`}>
              {getPhoneImage(phone)
                ? <img src={getPhoneImage(phone)} alt="" loading={index ? "lazy" : "eager"} />
                : <LuSmartphone aria-hidden="true" />}
            </Link>
            <div className="pf-product">
              <div className="pf-rank">
                {index === 0 && <strong><LuStar aria-hidden="true" />Best match</strong>}
                <span>{getScore(phone.matchScore)}% match</span>
              </div>
              <h2><Link {...detail}>{phone.name}</Link></h2>
              {price && <b>{price}</b>}
            </div>
            <div className="pf-reasons">
              {phone.reasons?.slice(0, index ? 2 : 4).map(reason => (
                <p key={reason}><LuCheck aria-hidden="true" />{reason}</p>
              ))}
              {phone.tradeoffs?.[0] && <p className="pf-tradeoff">{phone.tradeoffs[0]}</p>}
              <div className="pf-links">
                <Link {...detail}>View phone <LuChevronRight aria-hidden="true" /></Link>
                {index === 0 && (
                  <Link to={buildCanonicalComparePathFromDevices({ devices: cards.slice(0, 2) })}>
                    {cards.length > 1 ? "Compare top 2" : "Compare phones"} <LuArrowRight aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default function PhoneFinderPage() {
  const [guided, setGuided] = useState(false);
  const [profile, setProfile] = useState(initialProfile);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const headingRef = useRef(null);
  const resultsRef = useRef(null);

  useEffect(() => {
    if (!results) return;
    resultsRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [results]);

  const updateProfile = (changes) => {
    setProfile((current) => ({ ...current, ...changes }));
    setError("");
    setResults(null);
  };

  const togglePriority = (key) => {
    const selected = profile.priorities;
    updateProfile({
      priorities: selected.includes(key)
        ? selected.filter((item) => item !== key)
        : [...selected, key],
    });
  };

  const toggleMustHave = (key) => {
    const selected = profile.mustHave;
    updateProfile({
      mustHave: selected.includes(key)
        ? selected.filter((item) => item !== key)
        : key === "none"
          ? ["none"]
          : [...selected.filter((item) => item !== "none"), key],
    });
  };

  const submitFinder = async (event) => {
    event.preventDefault();

    if (!profile.primaryUse || profile.priorities.length === 0) {
      const missing = profile.primaryUse ? 3 : 2;
      setError(missing === 2 ? "Choose a main use for your phone." : "Choose at least one priority.");
      const target = document.getElementById(`pf-q${missing}`);
      target?.scrollIntoView({ block: "center" });
      target?.parentElement.querySelector("button")?.focus({ preventScroll: true });
      return;
    }

    setLoading(true);
    setError("");

    try {
      setResults(await fetchPhoneMatches(profile));
    } catch (err) {
      setError(err.message || "Something went wrong while finding phones.");
      setResults(null);
    } finally {
      setLoading(false);
    }
  };

  const editPreferences = () => {
    setResults(null);
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView({ block: "start" });
    });
  };

  return (
    <main className="hooks-smartphone-finder-page bg-white">
      <SEO
        title={PHONE_FINDER_SEO.title}
        description={PHONE_FINDER_SEO.description}
          image={PHONE_FINDER_SEO.image}
        url={PHONE_FINDER_SEO.canonicalPath}
        schema={phoneFinderSchema}
      />
      <div className={guided ? "pf pf-wrap" : "pf pf-wrap pf-catalog"}>
        <header className="pf-intro">
          {!guided && <HandsetArt />}
          <div>
            <h1 ref={headingRef} tabIndex={-1}>Phone <span>Finder</span>{!guided && <span aria-hidden="true">.</span>}</h1>
            <p>{!guided ? "Filter by budget and features. Compare up to three phones." : results
              ? [budgetLabel(profile.minBudget, profile.maxBudget), labelFor(primaryUses, profile.primaryUse),
                  ...profile.priorities.map(key => labelFor(priorities, key))].join(" \u00b7 ")
              : "Choose your budget and priorities to find phones that fit your needs."}</p>
          </div>
          <div className="pf-mode">
            {guided && !results && (
              <button type="button" className="pf-reset" disabled={loading}
                onClick={() => updateProfile(initialProfile)}>
                <LuRotateCcw aria-hidden="true" />Reset
              </button>
            )}
            <button type="button" className="pf-switch" disabled={loading}
              onClick={() => setGuided(!guided)}>
              {guided ? <><LuLayoutGrid aria-hidden="true" />All phones</> : <><LuSparkles aria-hidden="true" />Guide me</>}
            </button>
          </div>
        </header>
        {guided && (results ? (
          <section className="pf-layout" ref={resultsRef} tabIndex={-1} aria-label="Phone recommendations">
            <div>
              <div className="pf-results-head">
                <h2>{results.length} {results.length === 1 ? "match" : "matches"}</h2>
                <button type="button" onClick={editPreferences}><LuPencil aria-hidden="true" />Edit preferences</button>
              </div>
              <Matches cards={results} />
            </div>
            <aside className="pf-panel">
              <h2>Your preferences</h2>
              <Summary profile={profile} />
              <button type="button" className="pf-submit" onClick={editPreferences}>Refine results <LuSlidersHorizontal aria-hidden="true" /></button>
            </aside>
          </section>
        ) : (
          <form onSubmit={submitFinder} className="pf-layout" aria-busy={loading}>
            <fieldset disabled={loading}>
              <Question number="1" title="What's your budget?">
                <div className="pf-budgets">
                  {budgets.map(([min, max]) => (
                    <button
                      key={min}
                      type="button"
                      aria-pressed={profile.minBudget === min && profile.maxBudget === max}
                      onClick={() => updateProfile({ minBudget: min, maxBudget: max })}
                    >
                      {budgetLabel(min, max)}
                    </button>
                  ))}
                </div>
              </Question>
              <Question number="2" title="How will you use your phone?" error={!profile.primaryUse && error}>
                <Choices options={primaryUses} value={profile.primaryUse} icons
                  onChange={primaryUse => updateProfile({ primaryUse })} />
              </Question>
              <Question number="3" title="What matters most?" hint={`Pick up to 3 \u00b7 ${profile.priorities.length}/3`}
                error={profile.primaryUse && !profile.priorities.length && error}>
                <Choices options={priorities} value={profile.priorities} onChange={togglePriority} limit={3} />
              </Question>
              <details className="pf-more">
                <summary>
                  <LuSlidersHorizontal aria-hidden="true" />
                  <span>More preferences<small>Operating system, size, years of use and features</small></span>
                  <LuChevronDown aria-hidden="true" />
                </summary>
                {[
                  ["Operating system", "os", osOptions],
                  ["Phone size", "size", sizeOptions],
                  ["How long will you keep it?", "usageDuration", durationOptions],
                  ["Must-have features", "mustHave", mustHaves],
                ].map(([title, field, options]) => (
                  <div key={field}>
                    <h3>{title}</h3>
                    <Choices options={options} value={profile[field]}
                      onChange={field === "mustHave" ? toggleMustHave : value => updateProfile({ [field]: value })} />
                  </div>
                ))}
              </details>
            </fieldset>
            <aside className="pf-panel">
              <FinderArt />
              <h2>Your preferences</h2>
              <Summary profile={profile} />
              {error && profile.primaryUse && profile.priorities.length > 0 && <p role="alert">{error}</p>}
              <button type="submit" className="pf-submit" disabled={loading}>
                {loading ? "Finding matches..." : "Find my phone"}
                {!loading && <LuArrowRight aria-hidden="true" />}
              </button>
              <p className="pf-note">
                Budget and 5G filter your matches. Check each phone's specs for other features.
              </p>
            </aside>
          </form>
        ))}
      </div>
      <div hidden={guided}><FinderCatalog visible={!guided} /></div>
      <PhoneFinderBrowse />
    </main>
  );
}
