import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchPhoneMatches } from "../../utils/phoneFinder";
import { buildCanonicalComparePathFromDevices } from "../../utils/compareRoutes";
import { createSmartphoneDetailPath } from "../../utils/slugGenerator";
import { createWebApplicationSchema } from "../../utils/schemaGenerators";
import { PHONE_FINDER_SEO } from "../../utils/phoneFinderSeo";
import SEO from "../SEO";
import {
  FaArrowRight,
  FaBatteryFull,
  FaCamera,
  FaCheck,
  FaGamepad,
  FaMobileAlt,
  FaRobot,
  FaShieldAlt,
  FaStar,
  FaBolt,
  FaMicrochip,
  FaFilter,
  FaSlidersH,
} from "react-icons/fa";

const budgets = [
  [10000, 15000, "₹10K - ₹15K"],
  [15000, 20000, "₹15K - ₹20K"],
  [20000, 30000, "₹20K - ₹30K"],
  [30000, 40000, "₹30K - ₹40K"],
  [40000, 50000, "₹40K - ₹50K"],
  [50000, 75000, "₹50K - ₹75K"],
  [75000, 100000, "₹75K - ₹1L"],
  [100000, 250000, "₹1L+"],
];

const primaryUses = [
  ["camera", "Camera & photography", FaCamera],
  ["gaming", "Gaming", FaGamepad],
  ["battery", "Battery & heavy usage", FaBatteryFull],
  ["performance", "Performance & multitasking", FaMicrochip],
  ["entertainment", "Movies & entertainment", FaMobileAlt],
  ["work", "Work & business", FaShieldAlt],
  ["ai", "AI features", FaRobot],
  ["balanced", "Balanced / everything", FaStar],
];

const priorities = [
  ["camera", "Camera", FaCamera],
  ["performance", "Performance", FaMicrochip],
  ["battery", "Battery", FaBatteryFull],
  ["display", "Display", FaMobileAlt],
  ["gaming", "Gaming", FaGamepad],
  ["ai", "AI", FaRobot],
  ["software", "Software", FaShieldAlt],
  ["design", "Design", FaMobileAlt],
  ["charging", "Fast charging", FaBolt],
  ["durability", "Durability", FaShieldAlt],
  ["value", "Value for money", FaStar],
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
  applicationCategory: "UtilitiesApplication",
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

function ChoicePill({ selected, onClick, children, icon: Icon, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      disabled={disabled}
      className={[
        "group flex min-h-[44px] min-w-0 cursor-pointer items-center gap-1.5 border px-2 py-2.5 text-left transition-colors active:scale-[0.99] disabled:cursor-default disabled:opacity-55",
        selected
          ? "border-blue-500 bg-blue-50 text-[#0f172a]"
          : "border-[#e2e8f0] bg-white text-[#475569] enabled:hover:border-blue-200 enabled:hover:bg-slate-50",
      ].join(" ")}
    >
      {Icon && (
        <span
          className={`grid h-7 w-7 shrink-0 place-items-center transition sm:h-8 sm:w-8 ${
            selected
              ? "bg-blue-600 text-white"
              : "bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600"
          }`}
        >
          {selected ? <FaCheck aria-hidden="true" className="text-xs" /> : <Icon aria-hidden="true" className="text-xs" />}
        </span>
      )}
      <span className="min-w-0 flex-1 text-xs font-bold leading-4 [overflow-wrap:anywhere] sm:text-[13px] sm:leading-5">
        {children}
      </span>
      {selected && !Icon && (
        <span className="grid h-4 w-4 shrink-0 place-items-center bg-blue-600 text-white">
          <FaCheck aria-hidden="true" className="text-[9px]" />
        </span>
      )}
    </button>
  );
}

function Section({ number, title, hint, children }) {
  const id = `finder-question-${number}`;
  return (
    <section aria-labelledby={id} className="border-b border-slate-100 pb-5 sm:pb-6">
      <div className="mb-3 flex items-center gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center bg-blue-50 text-[11px] font-black text-blue-700 ring-1 ring-blue-100">
          {number}
        </span>
        <h3 id={id} className="text-sm font-extrabold tracking-tight text-[#0f172a] sm:text-base">
          {title}
        </h3>
        {hint && <span className="shrink-0 text-[11px] font-semibold text-slate-500">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

function Choices({ options, value, onChange, limit, columns = "grid-cols-2" }) {
  const multiple = Array.isArray(value);
  return (
    <div className={`grid gap-2 ${columns}`}>
      {options.map(([key, label, Icon]) => {
        const selected = multiple ? value.includes(key) : value === key;
        return (
          <ChoicePill
            key={key}
            icon={Icon}
            selected={selected}
            disabled={multiple && limit != null && value.length >= limit && !selected}
            onClick={() => onChange(key)}
          >
            {label}
          </ChoicePill>
        );
      })}
    </div>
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

export default function PhoneFinderPage() {
  const [profile, setProfile] = useState(initialProfile);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const resultsRef = useRef(null);

  useEffect(() => {
    if (!results) return;
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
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
      setError(
        "Choose a primary use and at least one priority before finding your phone.",
      );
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

  const cards = results || [];
  const topMatch = cards[0];

  return (
    <main className="hooks-smartphone-finder-page min-h-screen bg-white font-[Space_Grotesk] text-[#0f172a]">
      <SEO
        title={PHONE_FINDER_SEO.title}
        description={PHONE_FINDER_SEO.description}
        url={PHONE_FINDER_SEO.canonicalPath}
        schema={phoneFinderSchema}
      />
      <section className="relative isolate overflow-hidden border-b border-slate-200 bg-white">
        <div className="relative mx-auto w-full max-w-[1280px] px-3 pb-6 pt-3 sm:px-6 sm:pb-10 sm:pt-4 lg:px-8">
          <div className="grid items-center gap-4 xl:grid-cols-[minmax(0,1fr)_320px] lg:gap-7">
            <div className="min-w-0">
              <div className="mb-2 inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-blue-700">
                <span className="h-2.5 w-2.5 bg-blue-600 ring-4 ring-blue-100" />
                Personalised smartphone finder
              </div>

              <h1 className="max-w-4xl font-[Space_Grotesk] text-[2rem] font-bold leading-[1.04] tracking-[-0.045em] text-[#0f172a] sm:text-5xl lg:text-6xl">
                Find the right <span className="text-blue-600">smartphone</span> for you
              </h1>

              <p className="mt-2 max-w-3xl text-[13px] leading-5 text-[#64748b] sm:mt-3 sm:text-base sm:leading-6">
                Set your budget, choose how you use your phone, and select the
                features that matter. Get ranked matches with clear reasons,
                scores and trade-offs.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700">
                  <FaFilter className="text-blue-600" />
                  Smart filters
                </span>
                <span className="inline-flex items-center gap-2 border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700">
                  <FaStar className="text-blue-600" />
                  MobilesX scoring
                </span>
                <span className="inline-flex items-center gap-2 border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700">
                  <FaRobot className="text-blue-600" />
                  Clear explanations
                </span>
              </div>
            </div>

            <div aria-hidden="true" className="hidden xl:block">
              <div className="relative mx-auto h-44 w-full max-w-[280px]">
                <div className="absolute inset-6 rounded-full bg-blue-400/15 blur-3xl" />
                <div className="absolute left-1/2 top-1/2 h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-200/80" />
                <div className="absolute left-1/2 top-1/2 h-24 w-56 -translate-x-1/2 -translate-y-1/2 rotate-[-12deg] rounded-full border border-indigo-200/70" />
                <div className="absolute left-[28%] top-2 h-36 w-[74px] -rotate-12 rounded-[21px] bg-slate-950 p-1.5">
                  <div className="relative h-full w-full overflow-hidden rounded-[16px] bg-gradient-to-br from-blue-500 via-indigo-600 to-slate-900">
                    <span className="absolute left-2 top-2 h-7 w-7 rounded-lg bg-slate-950/60" />
                  </div>
                </div>
                <div className="absolute left-[47%] top-0 h-40 w-[80px] rotate-6 rounded-[22px] bg-slate-950 p-1.5">
                  <div className="relative h-full w-full overflow-hidden rounded-[17px] bg-gradient-to-br from-cyan-300 via-blue-500 to-indigo-700">
                    <span className="absolute left-1/2 top-2 h-2 w-2 -translate-x-1/2 rounded-full bg-slate-950/80" />
                  </div>
                </div>
                <span className="absolute left-1 top-5 grid h-10 w-10 place-items-center bg-white/85 text-blue-600 ring-1 ring-blue-100 backdrop-blur">
                  <FaRobot />
                </span>
                <span className="absolute right-1 top-7 grid h-10 w-10 place-items-center bg-white/85 text-blue-600 ring-1 ring-blue-100 backdrop-blur">
                  <FaBolt />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-4 px-3 py-4 sm:px-6 sm:py-7 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] lg:gap-6 lg:px-8 lg:py-8">
        <form
          onSubmit={submitFinder}
          className="min-w-0 border border-slate-200 bg-white"
        >
          <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4 lg:sticky lg:top-[70px] lg:z-10">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-700">
                  Build your profile
                </div>
                <h2 className="mt-1 text-xl font-black tracking-tight text-slate-950 sm:text-2xl">
                  Tell us what <span className="text-blue-600">matters</span>
                </h2>
              </div>
              <span className="grid h-10 w-10 place-items-center bg-blue-50 text-blue-600">
                <FaSlidersH />
              </span>
            </div>
          </div>

          <fieldset disabled={loading} className="min-w-0 space-y-5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6">
            <Section number="1" title="What's your budget?">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {budgets.map(([min, max, label]) => (
                  <ChoicePill
                    key={`${min}-${max}`}
                    selected={profile.minBudget === min && profile.maxBudget === max}
                    onClick={() => updateProfile({ minBudget: min, maxBudget: max })}
                  >
                    {label}
                  </ChoicePill>
                ))}
              </div>
            </Section>

            <Section number="2" title="What will you mainly use your phone for?">
              <Choices
                options={primaryUses}
                value={profile.primaryUse}
                onChange={(primaryUse) => updateProfile({ primaryUse })}
                columns="grid-cols-1 min-[380px]:grid-cols-2"
              />
            </Section>

            <Section number="3" title="What are your top priorities?" hint="Choose up to 3">
              <Choices
                options={priorities}
                value={profile.priorities}
                onChange={togglePriority}
                limit={3}
                columns="grid-cols-2 sm:grid-cols-3"
              />
            </Section>

            <Section number="4" title="Which operating system do you prefer?">
              <Choices
                options={osOptions}
                value={profile.os}
                onChange={(os) => updateProfile({ os })}
                columns="grid-cols-[1fr_1fr_1.3fr] sm:grid-cols-3"
              />
            </Section>

            <Section number="5" title="How long do you want to keep the phone?">
              <Choices
                options={durationOptions}
                value={profile.usageDuration}
                onChange={(usageDuration) => updateProfile({ usageDuration })}
              />
            </Section>

            <Section number="6" title="What size do you prefer?">
              <Choices
                options={sizeOptions}
                value={profile.size}
                onChange={(size) => updateProfile({ size })}
                columns="grid-cols-2 sm:grid-cols-4"
              />
            </Section>

            <Section number="7" title="Any must-have features?" hint="Optional">
              <Choices
                options={mustHaves}
                value={profile.mustHave}
                onChange={toggleMustHave}
                columns="grid-cols-2 sm:grid-cols-3"
              />
            </Section>

            {error ? (
              <div role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 bg-blue-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? "Finding your best matches..." : "Find my phone"}
              {!loading ? <FaArrowRight className="text-xs" /> : null}
            </button>

            <p className="text-center text-xs leading-5 text-slate-500">
              Budget and 5G filter the results. Check each phone’s specifications
              for your other must-have features.
            </p>
          </fieldset>
        </form>

        <section
          ref={resultsRef}
          tabIndex={-1}
          aria-label="Phone recommendations"
          aria-busy={loading}
          className={`min-w-0 scroll-mt-28 space-y-4 outline-none lg:self-start ${topMatch ? "" : "lg:sticky lg:top-24"}`}
        >
          {topMatch ? (
            <>
              <article className="overflow-hidden border border-slate-200 bg-white">
                <div className="border-b border-slate-100 bg-transparent px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-blue-700">
                      <span className="grid h-6 w-6 place-items-center bg-blue-600 text-white">
                        <FaStar className="text-[9px]" />
                      </span>
                      Best match
                    </div>
                    <span className="border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-black text-blue-700">
                      {getScore(topMatch.matchScore)}% match
                    </span>
                  </div>
                </div>

                <div className="grid gap-4 p-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:p-5 lg:grid-cols-[180px_minmax(0,1fr)]">
                  <Link
                    to={getPhoneDetailPath(topMatch)}
                    state={getPhoneDetailState(topMatch)}
                    aria-label={`View ${topMatch.name}`}
                    className="flex min-h-[150px] items-center justify-center bg-slate-50 no-underline transition hover:bg-blue-50 sm:min-h-[190px]"
                  >
                    {getPhoneImage(topMatch) ? (
                      <img
                        src={getPhoneImage(topMatch)}
                        alt={topMatch.name}
                        className="h-44 w-full object-contain p-3 sm:h-52 sm:p-4"
                        loading="eager"
                      />
                    ) : (
                      <div className="grid h-24 w-16 place-items-center bg-slate-900 text-white">
                        <FaMobileAlt />
                      </div>
                    )}
                  </Link>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                          Recommended for you
                        </span>
                        <Link
                          to={getPhoneDetailPath(topMatch)}
                          state={getPhoneDetailState(topMatch)}
                          className="mt-1 block text-2xl font-black tracking-tight text-slate-950 no-underline hover:text-blue-700 sm:text-3xl"
                        >
                          {topMatch.name}
                        </Link>
                        {topMatch.price || topMatch.minPrice ? (
                          <div className="mt-2 text-lg font-black text-slate-900">
                            {formatPrice(topMatch.price || topMatch.minPrice)}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {(topMatch.reasons || []).slice(0, 4).map((reason) => (
                        <div
                          key={reason}
                          className="flex items-start gap-2 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-700"
                        >
                          <FaCheck className="mt-0.5 shrink-0 text-xs text-emerald-600" />
                          <span>{reason}</span>
                        </div>
                      ))}
                    </div>

                    {topMatch.tradeoffs?.length ? (
                      <div className="mt-3 border border-amber-100 bg-amber-50 px-3 py-2.5 text-sm font-semibold text-amber-800">
                        {topMatch.tradeoffs[0]}
                      </div>
                    ) : null}

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        to={getPhoneDetailPath(topMatch)}
                        state={getPhoneDetailState(topMatch)}
                        className="inline-flex min-h-10 items-center justify-center gap-2 bg-blue-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-blue-700"
                      >
                        View phone
                        <FaArrowRight className="text-[9px]" />
                      </Link>
                      <Link
                        to={buildCanonicalComparePathFromDevices({ devices: cards.slice(0, 2) })}
                        className="inline-flex min-h-10 items-center justify-center gap-2 bg-white px-4 py-2 text-xs font-extrabold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
                      >
                        {cards.length > 1 ? "Compare top 2" : "Compare phones"}
                      </Link>
                    </div>
                  </div>
                </div>
              </article>

              {cards.length > 1 ? (
                <div>
                  <div className="mb-3 flex items-center justify-between gap-3 px-1">
                    <h3 className="text-lg font-black tracking-tight text-slate-950">
                      More matches
                    </h3>
                    <span className="text-xs font-semibold text-slate-400">
                      Ranked alternatives
                    </span>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    {cards.slice(1).map((phone) => (
                      <Link
                        key={phone.id || phone.name}
                        to={getPhoneDetailPath(phone)}
                        state={getPhoneDetailState(phone)}
                        aria-label={`View ${phone.name}`}
                        className="block border border-slate-200 bg-white p-3.5 no-underline transition hover:border-blue-300 hover:bg-blue-50/40"
                      >
                        <div className="flex items-center gap-3">
                          <div className="grid h-16 w-14 shrink-0 place-items-center overflow-hidden bg-slate-50">
                            {getPhoneImage(phone) ? (
                              <img
                                src={getPhoneImage(phone)}
                                alt={phone.name}
                                className="h-full w-full object-contain p-2"
                                loading="lazy"
                              />
                            ) : (
                              <FaMobileAlt className="text-slate-400" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-black text-slate-950">
                              {phone.name}
                            </div>
                            <div className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
                              {phone.reasons?.[0] || "Matches your profile"}
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <div className="text-sm font-black text-blue-700">
                              {getScore(phone.matchScore)}%
                            </div>
                            <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              match
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <div className="grid min-h-[280px] place-items-center border border-slate-200 bg-white p-6 text-center sm:min-h-[420px] sm:p-8 lg:min-h-[520px]">
              <div className="max-w-md">
                <div className="mx-auto grid h-16 w-16 place-items-center bg-blue-50 text-blue-600">
                  <FaMobileAlt className="text-xl" />
                </div>
                <h3 className="mt-5 text-xl font-black tracking-tight text-slate-950">
                  {results ? "No matching phones found" : "Your recommendations will appear here"}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {results
                    ? "Try another budget or change your requirements."
                    : "Pick your budget, primary use and top priorities to see ranked matches from the smartphone catalogue."}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
