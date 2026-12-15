import React, { useMemo, useState } from "react";
import {
  FaBolt,
  FaCalendarAlt,
  FaChevronDown,
  FaCreditCard,
  FaExchangeAlt,
  FaGift,
  FaPercent,
  FaShieldAlt,
} from "react-icons/fa";
import {
  SiCanva,
  SiGoogle,
  SiHdfcbank,
  SiIcicibank,
  SiMotorola,
  SiVivo,
} from "react-icons/si";
import { getSampleProductOfferCampaign } from "../../constants/sampleProductOffers";

const BRAND_MARKS = {
  motorola: { Icon: SiMotorola, label: "Motorola", color: "#111827" },
  vivo: { Icon: SiVivo, label: "vivo", color: "#0872ce" },
  sbi: { text: "SBI", label: "SBI Card", color: "#1765ae" },
  hdfc: { Icon: SiHdfcbank, label: "HDFC Bank", color: "#0757a6" },
  idfc: { text: "IDFC", label: "IDFC FIRST Bank", color: "#c42430" },
  kotak: { text: "kotak", label: "Kotak Bank", color: "#ed1c24" },
  icici: { Icon: SiIcicibank, label: "ICICI Bank", color: "#ed6c25" },
  google: { Icon: SiGoogle, label: "Google", color: "#4285f4" },
  canva: { Icon: SiCanva, label: "Canva", color: "#00a9a5" },
  jio: { text: "Jio", label: "Jio", color: "#0753a5" },
  vshield: { Icon: FaShieldAlt, label: "V-Shield", color: "#1264f7" },
  watch: { text: "GT 2", label: "Watch GT 2", color: "#334155" },
};

const FILTERS = [
  { id: "all", label: "All Offers", Icon: null },
  { id: "bank", label: "Bank Offers", Icon: FaCreditCard },
  { id: "upi", label: "UPI Offers", Icon: FaBolt },
  { id: "exchange", label: "Exchange", Icon: FaExchangeAlt },
  { id: "emi", label: "No-Cost EMI", Icon: FaCalendarAlt },
  { id: "benefits", label: "Other Benefits", Icon: FaGift },
];

const getIndiaDate = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return value.year + "-" + value.month + "-" + value.day;
};

const getExpiry = (offer, today, verifiedOn) => {
  if (offer.endsOn && today > offer.endsOn) {
    return { state: "expired" };
  }
  if (verifiedOn && today > verifiedOn) {
    return { state: "stale" };
  }
  if (!offer.endsOn) return { state: "unknown" };
  if (today === offer.endsOn) return { state: "urgent" };
  const daysRemaining =
    (Date.parse(offer.endsOn + "T00:00:00Z") -
      Date.parse(today + "T00:00:00Z")) /
    86400000;
  return { state: daysRemaining <= 3 ? "urgent" : "active" };
};

const getOfferCategories = (offer) =>
  Array.isArray(offer.categories) ? offer.categories : [offer.category];

const BrandMark = ({ name }) => {
  const mark = BRAND_MARKS[name];
  if (!mark) return null;
  const Icon = mark.Icon;
  return (
    <span
      aria-label={mark.label}
      title={mark.label}
      role="img"
      className="inline-flex h-[1.375rem] w-[1.375rem] min-w-[1.375rem] shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-white px-0 sm:h-8 sm:w-8 sm:min-w-8 sm:rounded-lg"
    >
      {Icon ? (
        <Icon aria-hidden="true" className="text-sm sm:text-base" style={{ color: mark.color }} />
      ) : (
        <span aria-hidden="true" className="text-[8px] font-black tracking-tight" style={{ color: mark.color }}>
          {mark.text}
        </span>
      )}
    </span>
  );
};

const OfferRow = ({ offer, today, verifiedOn }) => {
  const expiry = getExpiry(offer, today, verifiedOn);
  const logos = offer.logos || [];
  const visibleLogos = logos.length > 2 ? logos.slice(0, 1) : logos;
  const remainingLogos = logos.length - visibleLogos.length;

  return (
    <article
      className={
        "product-offer-row relative grid min-w-0 grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-2 gap-y-1 rounded-xl bg-slate-50/70 px-2 py-1.5 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:gap-3 sm:px-3.5 sm:py-2.5 md:grid-cols-[4.5rem_14rem_minmax(0,1fr)] " +
        (expiry.state === "expired"
          ? "opacity-65"
          : "")
      }
    >
      <div className="flex min-h-10 items-center justify-center gap-0.5 sm:min-h-12 sm:gap-1">
        {visibleLogos.map((logo) => <BrandMark key={logo} name={logo} />)}
        {remainingLogos > 0 ? (
          <span
            aria-label={`${remainingLogos} more participating brands`}
            title={`${remainingLogos} more participating brands`}
            role="img"
            className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 px-1 text-[8px] font-bold text-slate-600 sm:h-6 sm:min-w-6 sm:text-[9px]"
          >
            +{remainingLogos}
          </span>
        ) : null}
      </div>

      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-1.5">
          <h3 className="truncate text-[12px] font-extrabold leading-4 text-slate-900 sm:text-sm sm:leading-5">
            {offer.title}
          </h3>
          {offer.featured ? (
            <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-amber-900">
              Best offer
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-[13px] font-extrabold leading-4 text-emerald-600 sm:text-sm sm:leading-5">
          {offer.value}
        </p>
      </div>
      <div className="col-start-2 min-w-0 md:col-start-auto md:border-l md:border-slate-200 md:pl-4">
        <p className="mt-0.5 line-clamp-2 text-[11px] leading-[1.4] text-slate-600 sm:mt-1 sm:text-xs sm:leading-4 md:mt-0">
          {offer.description}
        </p>
        <details className="mt-0.5 text-[10px] leading-4 text-slate-600 md:mt-1">
          <summary className="inline-flex min-h-6 w-fit cursor-pointer items-center font-bold text-blue-700">
            Offer terms
          </summary>
          <p className="mt-1">{offer.terms}</p>
        </details>
      </div>
    </article>
  );
};

const ProductOffersPreview = ({ productName = "" }) => {
  const campaign = getSampleProductOfferCampaign(productName);
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [showAll, setShowAll] = useState(false);
  const today = getIndiaDate();

  const activeOffers = useMemo(
    () =>
      campaign?.offers.filter((offer) => {
        const state = getExpiry(offer, today, campaign.verifiedOn).state;
        return state !== "expired" && state !== "stale";
      }) || [],
    [campaign, today],
  );
  const expiredOffers = useMemo(
    () =>
      campaign?.offers.filter(
        (offer) => getExpiry(offer, today, campaign.verifiedOn).state === "expired",
      ) || [],
    [campaign, today],
  );
  const needsRecheck = useMemo(
    () =>
      campaign?.offers.filter(
        (offer) => getExpiry(offer, today, campaign.verifiedOn).state === "stale",
      ) || [],
    [campaign, today],
  );
  const filteredOffers = useMemo(
    () =>
      selectedFilter === "all"
        ? activeOffers
        : activeOffers.filter((offer) => getOfferCategories(offer).includes(selectedFilter)),
    [activeOffers, selectedFilter],
  );

  if (!campaign) return null;

  const visibleOffers = showAll ? filteredOffers : filteredOffers.slice(0, 4);
  const hasMoreOffers = filteredOffers.length > 4;
  const getFilterCount = (filterId) =>
    filterId === "all"
      ? activeOffers.length
      : activeOffers.filter((offer) => getOfferCategories(offer).includes(filterId)).length;

  return (
    <section
      aria-labelledby={"product-offers-" + campaign.id}
      className="product-offers-preview !shadow-none mx-auto mt-2 w-full max-w-5xl px-3 sm:mt-5 sm:px-0"
    >
      <div className="!shadow-none overflow-hidden rounded-2xl bg-white">
        <header className="relative overflow-hidden border-b border-slate-200 bg-white px-3.5 py-4 sm:px-5">
          <div className="relative flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2
                id={"product-offers-" + campaign.id}
                className="truncate text-base font-black tracking-tight text-slate-950 sm:text-lg"
              >
                Offers &amp; discounts
              </h2>
              <span className="mt-1.5 block h-0.5 w-10 rounded-full bg-blue-600" aria-hidden="true" />
              <p className="mt-1 text-xs leading-5 text-slate-600 sm:text-sm">
                Bank, UPI, exchange, EMI and benefit offers for {campaign.product}.
              </p>
            </div>
            <div className="relative hidden h-12 w-24 shrink-0 sm:block" aria-hidden="true">
              <span className="absolute right-7 top-1 flex h-8 w-12 -rotate-12 items-center justify-center rounded-md border border-blue-300 bg-white text-blue-700">
                <FaCreditCard className="text-lg" />
              </span>
              <span className="absolute right-0 top-3 flex h-8 w-9 rotate-12 items-center justify-center rounded-md border border-blue-200 bg-white text-xl font-black text-blue-700">
                <FaPercent />
              </span>
            </div>
          </div>
        </header>

        <div className="bg-white p-2.5 sm:p-3">
          <nav
            aria-label="Filter offers by type"
            className="mb-2 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {FILTERS.map(({ id, label, Icon }) => {
              const count = getFilterCount(id);
              const selected = selectedFilter === id;
              const disabled = id !== "all" && count === 0;
              const classes = selected
                ? "border-blue-600 bg-blue-600 text-white"
                : disabled
                  ? "cursor-not-allowed border-slate-200 bg-white text-slate-400"
                  : "border-[#d8e1f4] bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700";

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSelectedFilter(id);
                    setShowAll(false);
                  }}
                  disabled={disabled}
                  aria-pressed={selected}
                  className={"inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition sm:px-3 sm:text-[11px] " + classes}
                >
                  {Icon ? <Icon aria-hidden="true" className="text-[11px]" /> : null}
                  {label}
                  {id === "all" ? " (" + count + ")" : null}
                </button>
              );
            })}
          </nav>

          <div className="space-y-1.5">
            {visibleOffers.map((offer) => (
              <OfferRow
                key={offer.id}
                offer={offer}
                today={today}
                verifiedOn={campaign.verifiedOn}
              />
            ))}
          </div>

          {visibleOffers.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-xs text-slate-600">
              No offers are available in this category.
            </p>
          ) : null}

          {hasMoreOffers ? (
            <button
              type="button"
              onClick={() => setShowAll((current) => !current)}
              className="mt-2.5 flex min-h-8 w-full items-center justify-center gap-2 rounded-full border-0 bg-transparent px-4 text-[11px] font-extrabold text-blue-700 transition hover:bg-blue-50"
              aria-expanded={showAll}
            >
              {showAll ? "Show fewer offers" : "View all offers (" + filteredOffers.length + ")"}
              <FaChevronDown aria-hidden="true" className={"text-[10px] transition-transform " + (showAll ? "rotate-180" : "")} />
            </button>
          ) : null}

          {expiredOffers.length ? (
            <details className="mt-2 border-t border-slate-200 pt-2">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-1 py-1 text-[11px] font-bold text-slate-600">
                <span>{expiredOffers.length} expired offer{expiredOffers.length === 1 ? "" : "s"}</span>
                <FaChevronDown aria-hidden="true" className="text-[10px]" />
              </summary>
              <div className="mt-2 space-y-1.5">
                {expiredOffers.map((offer) => (
                  <OfferRow
                    key={offer.id}
                    offer={offer}
                    today={today}
                    verifiedOn={campaign.verifiedOn}
                  />
                ))}
              </div>
            </details>
          ) : null}

          {needsRecheck.length ? (
            <details className="mt-2 border-t border-slate-200 pt-2">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-1 py-1 text-[11px] font-bold text-amber-800">
                <span>{needsRecheck.length} offer{needsRecheck.length === 1 ? " needs" : "s need"} rechecking</span>
                <FaChevronDown aria-hidden="true" className="text-[10px]" />
              </summary>
              <div className="mt-2 space-y-1.5">
                {needsRecheck.map((offer) => (
                  <OfferRow
                    key={offer.id}
                    offer={offer}
                    today={today}
                    verifiedOn={campaign.verifiedOn}
                  />
                ))}
              </div>
            </details>
          ) : null}
        </div>

      </div>
    </section>
  );
};

export default ProductOffersPreview;
