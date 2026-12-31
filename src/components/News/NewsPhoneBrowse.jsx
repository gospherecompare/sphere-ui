import React, { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa";
import { FiArrowRight } from "react-icons/fi";
import { LuLayoutGrid, LuWallet } from "react-icons/lu";
import { buildSmartphoneFilterPath } from "../../utils/smartphoneListingRoutes";
import { phoneBrands, priceBucketLabel } from "../../utils/phoneBrowse";
import PhoneSectionHeading from "../ui/PhoneSectionHeading";
import "./news-phone-browse.css";

export function PhoneBrowseHeading({ id, category, to, control }) {
  const byPrice = category === "Price";
  return <PhoneSectionHeading id={id} title="Phones by" accent={byPrice ? "budget" : "brand"}
    to={to} action={byPrice ? "All phones" : "All brands"}>{control}</PhoneSectionHeading>;
}

const getBrandShortLabel = (name = "") =>
  String(name || "Brand")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

const BrowseHeading = ({ id, category, to, action, children, compact }) => {
  if (compact) {
    const byPrice = category === "Price";
    const Icon = byPrice ? LuWallet : LuLayoutGrid;
    return (
      <div className="mx-browse-heading">
        <h2 id={id}>
          <Icon aria-hidden="true" />
          {byPrice ? "Phones by budget" : "Phones by brand"}
        </h2>
        <Link to={to}>
          {byPrice ? "All phones" : "All brands"}
          <FiArrowRight aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <h2
          id={id}
          className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl"
        >
          Browse by <span className="text-blue-600">{category}</span>
        </h2>
        <p className="mt-3 hidden text-xs text-slate-500 sm:block">{children}</p>
      </div>
      <Link
        to={to}
        className="hidden items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 sm:inline-flex"
      >
        {action}
        <FaArrowRight className="text-xs" aria-hidden="true" />
      </Link>
    </div>
  );
};

const PHONE_PRICE_TILES = [
  {
    label: "Under ₹15,000",
    filter: "under-15000",
    theme:
      "border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-emerald-100/80",
    colors: ["#a7f3d0", "#dbeafe"],
  },
  {
    label: "Under ₹25,000",
    filter: "under-25000",
    theme:
      "border-blue-100 bg-gradient-to-br from-blue-50 via-white to-blue-100/80",
    colors: ["#fdba74", "#d9f99d"],
  },
  {
    label: "Under ₹50,000",
    filter: "under-50000",
    theme:
      "border-amber-100 bg-gradient-to-br from-amber-50 via-white to-amber-100/80",
    colors: ["#93c5fd", "#c4b5fd"],
  },
  {
    label: "Above ₹50,000",
    filter: "above-50000",
    theme:
      "border-rose-100 bg-gradient-to-br from-rose-50 via-white to-rose-100/80",
    colors: ["#fed7aa", "#cbd5e1"],
  },
  {
    label: "Any Price Range",
    filter: "",
    theme:
      "border-violet-100 bg-gradient-to-br from-violet-50 via-white to-violet-100/80",
    colors: ["#334155", "#f5d0a9"],
  },
];

const PricePhones = ({ colors: [backColor, frontColor] }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 150 160"
    className="pointer-events-none absolute -bottom-1 -right-1 z-0 h-[88px] w-[48%] max-w-[112px] drop-shadow-[0_7px_7px_rgba(15,23,42,0.12)] transition-transform duration-200 group-hover:scale-105 sm:h-[116px] sm:w-[52%] sm:max-w-[145px]"
    fill="none"
  >
    <g transform="rotate(-9 54 88)">
      <rect x="24" y="23" width="58" height="116" rx="12" fill="#111827" />
      <rect
        x="27"
        y="26"
        width="52"
        height="110"
        rx="10"
        fill={backColor}
      />
      <path d="M29 99 76 49v84H29V99Z" fill="#fff" fillOpacity=".22" />
      <rect x="31" y="31" width="21" height="21" rx="7" fill="#111827" />
      <circle cx="38" cy="38" r="3.4" fill="#dbeafe" />
      <circle cx="46" cy="38" r="3.4" fill="#dbeafe" />
      <circle cx="38" cy="46" r="3.4" fill="#dbeafe" />
      <rect
        x="45"
        y="131"
        width="16"
        height="2"
        rx="1"
        fill="#fff"
        fillOpacity=".75"
      />
    </g>
    <g transform="rotate(8 96 87)">
      <rect x="70" y="20" width="58" height="120" rx="13" fill="#111827" />
      <rect
        x="73"
        y="23"
        width="52"
        height="114"
        rx="10"
        fill={frontColor}
      />
      <path d="M75 100 122 43v90H75v-33Z" fill="#fff" fillOpacity=".28" />
      <path d="M77 82 124 32v11L77 100V82Z" fill="#fff" fillOpacity=".42" />
      <rect
        x="92"
        y="27"
        width="14"
        height="3"
        rx="1.5"
        fill="#111827"
        fillOpacity=".65"
      />
      <circle cx="112" cy="28.5" r="1.5" fill="#111827" fillOpacity=".55" />
      <rect
        x="91"
        y="132"
        width="16"
        height="2"
        rx="1"
        fill="#111827"
        fillOpacity=".4"
      />
    </g>
  </svg>
);

const PriceTile = ({ tile, compact }) => {
  const { label, filter, theme, colors } = tile;
  const count = priceBucketLabel(filter);
  const path = buildSmartphoneFilterPath(filter);
  if (compact) {
    const [prefix, ...amount] = label.split(" ");
    return (
      <Link
        to={path}
        className="mx-price-link"
        aria-label={`${label}, ${count || "browse phones"}`}
      >
        <span className="mx-price-prefix">{prefix}</span>
        <strong>{amount.join(" ")}</strong>
        <span className="mx-price-count">
          {count || "Browse phones"} <FiArrowRight aria-hidden="true" />
        </span>
        <span className="mx-price-art" aria-hidden="true" />
      </Link>
    );
  }

  return (
    <Link
      to={path}
      aria-label={`Explore smartphones: ${label}`}
      className={`group relative isolate grid min-h-[150px] min-w-0 grid-cols-[minmax(3.85rem,1.2fr)_minmax(0,0.85fr)] gap-x-1.5 items-start overflow-hidden rounded-[18px] border p-3.5 text-slate-900 no-underline transition-all duration-200 hover:-translate-y-0.5 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:min-h-[176px] sm:p-4 ${theme}`}
    >
      <span className="relative z-10 block min-w-0 text-sm font-black leading-snug tracking-tight sm:text-base">
        {label}
      </span>
      <span className="relative z-10 mt-1 block min-w-0 break-words text-[10px] leading-3 text-slate-500 sm:text-xs sm:leading-4">
        {count}
      </span>
      <span className="absolute bottom-3 left-3.5 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-slate-800 transition-transform group-hover:translate-x-0.5 sm:bottom-4 sm:left-4 sm:h-9 sm:w-9">
        <FaArrowRight className="text-xs" />
      </span>
      <PricePhones colors={colors} />
    </Link>
  );
};

const BrowseByPrice = ({ compact, heading, tiles, allPhones }) => {
  const Heading = heading;
  return (
    <section aria-labelledby="news-price-title">
      <Heading
        compact={compact}
        id="news-price-title"
        category="Price"
        to={allPhones}
        action="View all"
      >
        Find smartphones that fit your budget.
      </Heading>
      <div className={compact
        ? "mx-price-links"
        : "hooks-news-price-grid grid grid-cols-2 gap-3 px-1 py-3 sm:grid-cols-3 sm:p-5 lg:grid-cols-6 lg:gap-4"
      }>
        {tiles.map((tile) => (
          <PriceTile key={tile.label} tile={tile} compact={compact} />
        ))}
      </div>
    </section>
  );
};

const BrandRailCard = ({ brand, compact }) => {
  const [logoState, setLogoState] = useState(null);
  const status = logoState?.src === brand.logo ? logoState?.status : null;
  const showLogo = Boolean(brand.logo) && status !== "failed";
  const shortLabel = getBrandShortLabel(brand?.name);

  return (
    <Link
      to={brand.path}
      className={compact ? "mx-brand-link" : "hooks-news-brand-card"}
      title={compact ? undefined : brand.name}
    >
      <span
        aria-hidden="true"
        className={compact ? "mx-brand-mark" : "hooks-news-brand-card__logo"}
        data-brand={brand.name.toLowerCase()}
      >
        {(!showLogo || (compact && status !== "ready")) && <span>{shortLabel}</span>}
        {showLogo && (
          <img
            src={brand.logo}
            alt=""
            loading="lazy"
            onLoad={() => setLogoState({ src: brand.logo, status: "ready" })}
            onError={() => setLogoState({ src: brand.logo, status: "failed" })}
          />
        )}
      </span>
      <strong>{brand?.name || "Brand"}</strong>
      {compact && (
        <span className="mx-brand-count">
          {brand.count} {brand.count === 1 ? "phone" : "phones"}
        </span>
      )}
    </Link>
  );
};

const BrandRail = ({ children }) => {
  const railRef = useRef(null);
  const [isRailDragging, setIsRailDragging] = useState(false);
  const dragStateRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    scrollLeft: 0,
  });

  const stopRailDrag = () => {
    dragStateRef.current.active = false;
    setIsRailDragging(false);
  };

  const handleRailMouseDown = (event) => {
    const rail = railRef.current;
    if (!rail) return;

    event.preventDefault();
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: event.pageX,
      scrollLeft: rail.scrollLeft,
    };
    setIsRailDragging(true);
  };

  const handleRailMouseMove = (event) => {
    if (!dragStateRef.current.active) return;

    const rail = railRef.current;
    if (!rail) return;

    const deltaX = event.pageX - dragStateRef.current.startX;
    if (Math.abs(deltaX) > 6) {
      dragStateRef.current.moved = true;
      event.preventDefault();
    }

    rail.scrollLeft = dragStateRef.current.scrollLeft - deltaX;
  };

  const handleRailClickCapture = (event) => {
    if (!dragStateRef.current.moved) return;

    event.preventDefault();
    event.stopPropagation();
    dragStateRef.current.moved = false;
  };

  return (
    <div className="relative">
      <div
        ref={railRef}
        onMouseDown={handleRailMouseDown}
        onMouseMove={handleRailMouseMove}
        onMouseUp={stopRailDrag}
        onMouseLeave={stopRailDrag}
        onClickCapture={handleRailClickCapture}
        onDragStart={(event) => event.preventDefault()}
        className={`hooks-news-brand-grid grid auto-cols-[132px] grid-flow-col snap-x snap-mandatory gap-2 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:auto-cols-[148px] sm:snap-none sm:gap-3.5 sm:p-5 sm:select-none xl:grid-flow-row xl:grid-cols-10 xl:auto-cols-auto ${
          isRailDragging ? "sm:cursor-grabbing" : "sm:cursor-grab"
        }`}
      >
        {children}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-4 right-0 top-0 w-10 bg-gradient-to-l from-white to-transparent sm:hidden"
      />
    </div>
  );
};

const BrandRailSection = ({ brands = [], compact, heading, expandable }) => {
  const [expanded, setExpanded] = useState(false);
  const gridId = useId();
  const Heading = heading;
  if (!brands.length) return null;
  const cards = (expanded ? brands : brands.slice(0, 9)).map((brand) => (
    <BrandRailCard key={brand.path} brand={brand} compact={compact} />
  ));

  return (
    <section id="brands" aria-labelledby="news-brand-title">
      <Heading
        compact={compact}
        id="news-brand-title"
        category="Brand"
        to={expandable ? null : "/smartphones"}
        control={expandable && brands.length > 9 && (
          <button type="button" aria-controls={gridId} aria-expanded={expanded}
            onClick={() => setExpanded(value => !value)}>
            {expanded ? "Show fewer" : "All brands (" + brands.length + ")"}
            <FiArrowRight aria-hidden="true" />
          </button>
        )}
        action="View all brands"
      >
        Explore smartphones from popular brands.
      </Heading>
      {compact ? (
        <div id={gridId} className="mx-brand-links" style={{ "--brands": Math.min(brands.length, 9) }}>{cards}</div>
      ) : (
        <BrandRail>{cards}</BrandRail>
      )}
    </section>
  );
};

const NewsPhoneBrowse = ({ brands, className = "", compact = false, heading = BrowseHeading,
  tiles = PHONE_PRICE_TILES, currentPath = "" }) => {
  const allPhones = currentPath === "/smartphones" ? null : "/smartphones";
  const visibleBrands = phoneBrands(brands || []).filter(brand => brand.path !== currentPath);
  return (
    <div className={`w-full bg-white ${className}`}>
      <div className={compact ? "hooks-news-phone-browse mx-news-browse" : "hooks-news-phone-browse mx-auto max-w-5xl space-y-4 px-3 pt-5 sm:space-y-5 sm:px-5 sm:pt-7 xl:px-0"}>
        <BrowseByPrice compact={compact} heading={heading} tiles={tiles} allPhones={allPhones} />
        <BrandRailSection key={currentPath} compact={compact} heading={heading} brands={visibleBrands}
          expandable={Boolean(currentPath)} />
      </div>
    </div>
  );
};

export default NewsPhoneBrowse;
