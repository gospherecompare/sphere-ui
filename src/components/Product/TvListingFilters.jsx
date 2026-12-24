import React, { useId, useState } from "react";
import { FaChevronDown, FaSearch, FaSortAmountDown, FaStar } from "react-icons/fa";
import { TV_MIN_PRICE, TV_MAX_PRICE, TV_PRICE_STEP } from "../../utils/tvPriceRanges";

const priceSteps = [TV_MIN_PRICE, 20_000, 50_000, 100_000, 200_000, 300_000, TV_MAX_PRICE];
const formatPrice = (amount) => `₹${amount.toLocaleString("en-IN")}`;
const pricePosition = (price) => `${100 * (price - TV_MIN_PRICE) / (TV_MAX_PRICE - TV_MIN_PRICE)}%`;

function PriceField({ value, min, max, label, onChange }) {
  const [draft, setDraft] = useState(null);
  return (
    <input
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={draft ?? value}
      aria-label={label}
      onChange={({ target }) => {
        setDraft(target.value);
        if (target.value && target.validity.valid) onChange(target.valueAsNumber);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
      className="h-10 min-w-0 w-full border border-slate-200 bg-white px-2 text-center text-xs"
    />
  );
}

export function TvPriceRange({ range: { min, max }, devices, onChange }) {
  const group = useId();
  return (
    <div className="tv-budget space-y-3">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto_minmax(0,1fr)] items-center gap-1.5 text-xs">
        <span>₹</span>
        <PriceField label="Minimum TV price" value={min} min={TV_MIN_PRICE} max={max} onChange={(value) => onChange(value, max)} />
        <span>–</span>
        <span>₹</span>
        <PriceField label="Maximum TV price" value={max} min={min} max={TV_MAX_PRICE} onChange={(value) => onChange(min, value)} />
      </div>
      <div className="relative flex h-8 items-center">
        <div className="h-1 w-full rounded-full bg-slate-200" />
        <div
          className="absolute h-1 rounded-full bg-blue-600"
          style={{ left: pricePosition(min), right: `calc(100% - ${pricePosition(max)})` }}
        />
        <input
          type="range"
          min={TV_MIN_PRICE}
          max={TV_MAX_PRICE}
          step={TV_PRICE_STEP}
          value={min}
          onChange={({ target }) => onChange(Math.min(target.valueAsNumber, max), max)}
          aria-label="Minimum TV price slider"
          className="pointer-events-none absolute w-full appearance-none bg-transparent"
          style={{ zIndex: min === TV_MAX_PRICE ? 1 : 0 }}
        />
        <input
          type="range"
          min={TV_MIN_PRICE}
          max={TV_MAX_PRICE}
          step={TV_PRICE_STEP}
          value={max}
          onChange={({ target }) => onChange(min, Math.max(target.valueAsNumber, min))}
          aria-label="Maximum TV price slider"
          className="pointer-events-none absolute w-full appearance-none bg-transparent"
        />
      </div>
      <div className="flex justify-between text-[10px] font-semibold text-slate-400">
        <span>{formatPrice(TV_MIN_PRICE)}</span>
        <span>{formatPrice(TV_MAX_PRICE)}</span>
      </div>
      <div className="divide-y divide-slate-100">
        {priceSteps.slice(1).map((upper, index) => {
          const lower = priceSteps[index];
          const label = lower === TV_MIN_PRICE
            ? `${formatPrice(upper)} & below`
            : upper === TV_MAX_PRICE
              ? `${formatPrice(lower)} & above`
              : `${formatPrice(lower)} – ${formatPrice(upper)}`;
          const count = devices.filter(({ numericPrice }) =>
            numericPrice >= lower && numericPrice <= upper,
          ).length;
          return (
            <label
              key={lower}
              className={`flex min-h-9 cursor-pointer items-center gap-2 text-[13px] ${count ? "text-slate-800" : "text-slate-400"}`}
            >
              <input
                type="radio"
                name={group}
                checked={min === lower && max === upper}
                onChange={() => onChange(lower, upper)}
                className="h-[18px] w-[18px] shrink-0 cursor-pointer appearance-none rounded-full border border-slate-300 bg-slate-200 checked:border-[5px] checked:border-blue-600 checked:bg-white"
              />
              <span className="flex-1">{label}</span>
              <span className="text-xs tabular-nums text-slate-400">({count})</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

const sidebarOrder = [
  "Price Range", "Additional Features", "Search & Brands", "Screen Size",
  "Resolution", "Display Type", "Refresh Rate", "Release Year",
];
const sidebarTitles = { "Price Range": "Price", "Additional Features": "Featured Searches" };

function FilterGroup({ section }) {
  const [expanded, setExpanded] = useState(Boolean(sidebarTitles[section.id]));
  const panelId = useId();
  return (
    <section>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded((open) => !open)}
        className="flex w-full items-center gap-2 text-left"
      >
        <strong className="text-sm">{sidebarTitles[section.id] || section.title}</strong>
        {section.badge > 0 && <span className="text-xs font-bold text-blue-700">{section.badge}</span>}
        <FaChevronDown aria-hidden="true" className={`ml-auto text-sm transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      <div id={panelId} hidden={!expanded} className={section.id === "Price Range" ? "" : "tv-filter-options"}>
        {expanded && section.content}
      </div>
    </section>
  );
}

export function TvFilterSidebar({ sections, onReset, onSearch, onFeatures, feature, sortBy, onSort, sortOptions }) {
  const ordered = [...sections].sort((a, b) => sidebarOrder.indexOf(a.id) - sidebarOrder.indexOf(b.id));
  return (
    <aside className="hidden w-[300px] shrink-0 lg:block" aria-label="TV filters">
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <h2 className="text-lg font-black tracking-tight text-slate-950">Filter By</h2>
        <div className="flex items-center gap-1 text-blue-700">
          <button type="button" onClick={onSearch} className="grid h-8 w-8 place-items-center text-xs hover:bg-blue-50" aria-label="Search TVs and brands" title="Search TVs and brands">
            <FaSearch />
          </button>
          <button type="button" onClick={onFeatures} className={`grid h-8 w-8 place-items-center text-xs hover:bg-blue-50 ${feature ? "bg-blue-100" : ""}`} aria-label="Popular TV features" title="Popular TV features">
            <FaStar />
          </button>
          <label className="relative grid h-8 w-8 place-items-center text-sm hover:bg-blue-50 focus-within:ring-2">
            <FaSortAmountDown aria-hidden="true" />
            <select
              value={sortBy}
              onChange={(event) => onSort(event.target.value)}
              aria-label="Sort TVs"
              title="Sort TVs"
              className="absolute inset-0 w-full cursor-pointer opacity-0"
            >
              {sortOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <button type="button" onClick={onReset} className="px-2 py-1.5 text-xs font-bold hover:bg-blue-50">Reset All</button>
        </div>
      </div>
      <div className="product-filter-ui smartphone-sidebar-filter-content">
        <div className="flex flex-col gap-3">
          {ordered.map((section) => <FilterGroup key={section.id} section={section} />)}
        </div>
      </div>
    </aside>
  );
}
