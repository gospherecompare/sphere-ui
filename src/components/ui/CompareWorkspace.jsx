import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ProductImage } from "../Home/HomeProducts";
import { MOBILE_OPEN_ASSISTANT_EVENT } from "../../utils/mobileNavigation";
import "../../styles/compare-picker.css";
import {
  FiArrowRight, FiCheck, FiGrid, FiMonitor, FiPlus, FiRefreshCcw, FiSearch,
  FiShare2, FiSmartphone, FiTv, FiWifi, FiX, FiChevronDown, FiSliders, FiTrendingUp, FiMessageCircle,
} from "react-icons/fi";

const categoryIcons = { all: FiGrid, smartphone: FiSmartphone, tv: FiTv, laptop: FiMonitor, networking: FiWifi };

export function CompareHeader({ count, limit, title, results, loading, picker, onShare, onClear }) {
  const [adding, setAdding] = useState(false);
  return (
    <header className="mx-compare-heading" data-results={results} data-count={count}>
      <button className="mx-compare-chat" type="button"
        onClick={() => window.dispatchEvent(new CustomEvent(MOBILE_OPEN_ASSISTANT_EVENT))}>
        <FiMessageCircle aria-hidden="true" /> Ask MX
      </button>
      <nav aria-label="Breadcrumb">
        <Link to="/">Home</Link><span aria-hidden="true">/</span>
        {count ? <button type="button" className="text-blue-700" onClick={onClear}>Compare</button> : <span aria-current="page">Compare</span>}
      </nav>
      <div>
        <h1>{title.split(" vs ").map((name, i) => (
          <React.Fragment key={i}>
            {i > 0 && " "}
            <span className="mx-heading-model">
              {i > 0 && <span className="mx-heading-vs">vs </span>}{name}
            </span>
          </React.Fragment>
        ))}</h1>
        {count > 0 && (
          <div className="mx-compare-actions">
            {count >= 2 && <button type="button" onClick={onShare}><FiShare2 />Share</button>}
            <button type="button" onClick={onClear}><FiRefreshCcw />Clear all</button>
            {results && count < limit && (
              <button type="button" onClick={() => setAdding(true)} aria-expanded={adding} className="mx-compare-add">
                <FiPlus />Add {picker.phone ? "phone" : "device"}
              </button>
            )}
          </div>
        )}
      </div>
      {!count && !loading && <p>Choose up to {limit} devices of the same type to compare prices, features and specifications.</p>}
      {adding && results && count < limit && (
        <section className="mx-result-search" aria-label="Add to comparison">
          <DeviceSearch picker={picker} index={count} onClose={() => setAdding(false)} />
        </section>
      )}
    </header>
  );
}

function CategoryOptions({ picker }) {
  return (
    <div className="mx-category-options" role="group" aria-label="Device type">
      {picker.categories.map(({ id, label }) => {
        const Icon = categoryIcons[id] || FiGrid;
        return (
          <button type="button" key={id} onClick={() => picker.onCategory(id)} aria-pressed={id === picker.category}>
            <Icon />{id === "all" ? "All devices" : id === "smartphone" ? "Phones" : label}
          </button>
        );
      })}
    </div>
  );
}

function DeviceSearch({ index, picker, onClose }) {
  const [open, setOpen] = useState(Boolean(onClose));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const container = useRef(null);
  const input = useRef(null);
  const listId = React.useId();
  const { query, onQuery, items, total, loading, listRef, filters } = picker;
  const activeFilters = filters.filter((filter) => filter.value !== filter.options[0].id).length;
  const noun = { smartphone: "phone", tv: "TV", laptop: "laptop" }[picker.category] || "device";
  const close = () => {
    setOpen(false);
    setFiltersOpen(false);
    setHighlight(-1);
    picker.onReset();
    onClose?.();
  };
  const choose = (product) => {
    close();
    picker.onPick(product.item);
  };

  useEffect(() => {
    if (!open) return;
    const box = container.current;
    const fit = () => {
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop || 0;
      const height = viewport?.height ?? window.innerHeight;
      const dock = document.querySelector(".hooks-mobile-dock");
      const bottom = Math.min(top + height, dock?.offsetHeight ? dock.getBoundingClientRect().top : Infinity) - 10;
      const bounds = box.getBoundingClientRect();
      const panel = box.querySelector(".mx-device-dropdown");
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-sticky-header-offset")) || 0;
      const available = bottom - Math.max(top, header) - bounds.height - 6;
      box.style.setProperty("--picker-height", Math.max(120, available) + "px");
      const hidden = bounds.bottom + (panel?.offsetHeight || 0) - bottom;
      const scrollRoom = bounds.top - Math.max(top, header) - 6;
      if (hidden > 0 && scrollRoom > 0) {
        window.scrollBy({ top: Math.min(hidden, scrollRoom), behavior: "instant" });
      }
    };
    fit();
    const viewport = window.visualViewport || window;
    viewport.addEventListener("resize", fit);
    return () => viewport.removeEventListener("resize", fit);
  }, [open, filtersOpen]);

  const onKeyDown = (event) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.target !== input.current || !items.length) return;
    if (event.key === "Enter" && open) {
      event.preventDefault();
      const product = items[highlight] || items[0];
      if (highlight >= 0 || query.trim()) choose(product);
      return;
    }
    if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    setOpen(true);
    const next = Math.max(0, Math.min(items.length - 1, highlight + (event.key === "ArrowUp" ? -1 : 1)));
    setHighlight(next);
    document.getElementById(listId + "-" + next)?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className="mx-device-search" ref={container} data-open={open} onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}>
      <label className="mx-slot-input">
        <FiSearch aria-hidden="true" />
        <input autoComplete="off" autoFocus={Boolean(onClose)} ref={input} role="combobox"
          aria-autocomplete="list" aria-expanded={open} aria-controls={open ? listId : undefined}
          aria-activedescendant={open && items[highlight] ? listId + "-" + highlight : undefined}
          aria-label={"Search for " + noun + " " + (index + 1)}
          placeholder={index < 2 || onClose ? "Search " + noun + " or brand" : "Add " + noun + " (optional)"}
          value={open ? query : ""} onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
          onChange={(event) => { setOpen(true); onQuery(event.target.value); setHighlight(-1); }} />
        {!open && <FiPlus aria-hidden="true" />}
      </label>
      {open && (
        <>
          <button type="button" className="mx-field-close" aria-label={query ? "Clear search" : "Close search"}
            onClick={() => {
              if (!query) return close();
              onQuery("");
              setHighlight(-1);
              input.current.focus();
            }}><FiX /></button>
          <div className="mx-device-dropdown">
            <div className="mx-search-tools">
              <span role="status">{query.trim() || activeFilters
                ? total + (total === 1 ? " match" : " matches")
                : <><FiTrendingUp aria-hidden="true" />Suggested models</>}</span>
              <button type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>
                <FiSliders />Filters{activeFilters ? " (" + activeFilters + ")" : ""}
              </button>
            </div>
            {filtersOpen && (
              <div className="mx-search-filters">
                {filters.map(({ label, value, options, onChange }) => (
                  <select key={label} aria-label={label} value={value}
                    onChange={(event) => { setHighlight(-1); onChange(event.target.value); }}>
                    {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                  </select>
                ))}
                <button type="button" onClick={() => { picker.onReset(); setHighlight(-1); input.current.focus(); }}>Reset</button>
              </div>
            )}
            <div ref={listRef} className="mx-search-results">
              <div role="listbox" id={listId} aria-label="Matching models">
                {items.map((product, i) => (
                  <button type="button" role="option" aria-selected={i === highlight} id={listId + "-" + i}
                    tabIndex={-1} key={product.id} onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(product)}>
                    <span className="mx-match-photo"><ProductImage item={product} size={144} eager={i < 4} /></span>
                    <span className="mx-match-text">
                      <strong>{product.name}</strong>
                      <span className="mx-match-meta">
                        {product.price && <b>{product.price}</b>}
                        {product.detail && <small>{product.detail}</small>}
                      </span>
                    </span>
                    <span className="mx-match-add" aria-hidden="true"><FiPlus /></span>
                  </button>
                ))}
              </div>
              {picker.onMore && (
                <button type="button" className="mx-search-more" onClick={() => { picker.onMore(); input.current.focus({ preventScroll: true }); }}>
                  Show more <FiChevronDown />
                </button>
              )}
              {!items.length && (
                <div className="mx-search-empty" role="status">
                  {loading ? "Loading devices…" : !picker.hasCatalogue ? "Catalogue unavailable. Please try again later." : (
                    <>No matching models<button type="button" onClick={() => { picker.onReset(); input.current.focus(); }}>Clear search and filters</button></>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ProductSlot({ index, card, picker, onRemove }) {
  if (!card) return <DeviceSearch index={index} picker={picker} />;
  return (
    <article className="mx-device-slot">
      <ProductImage item={card} size={180} />
      <div><strong>{card.name}</strong>{card.variant}<b>{card.price}</b></div>
      <button type="button" onClick={() => onRemove(card.id)} aria-label={"Remove " + card.name}><FiX /></button>
    </article>
  );
}

export function CompareBuilder({ cards, picker, onCompare, onRemove, canCompare }) {
  const category = picker.categories.find(({ id }) => id === picker.category);
  const suggestions = picker.suggestions;
  return (
    <section aria-label="Choose devices" className="mx-builder">
      <div className="mx-builder-controls">
        {!cards.length ? <CategoryOptions picker={picker} /> : <strong>{category?.label || "Selected devices"}</strong>}
        <span aria-live="polite">{cards.length} of {picker.limit} selected</span>
      </div>
      <div className="mx-compare-slots" style={{ "--slot-count": picker.limit }}>
        {Array.from({ length: picker.limit }, (_, index) => (
          <ProductSlot key={index} index={index} card={cards[index]} picker={picker} onRemove={onRemove} />
        ))}
      </div>
      <div className="mx-builder-bottom">
        <span>{canCompare ? <FiCheck /> : null}
          {canCompare ? "Ready to compare" : cards.length ? "Add one more to compare" : "Choose at least two models"}
        </span>
        <button type="button" className="mx-compare-add" disabled={!canCompare} onClick={onCompare}>
          Compare{canCompare && " (" + cards.length + ")"} <FiArrowRight />
        </button>
      </div>
      {picker.remaining > 0 && suggestions.length > 0 && (
        <div className="mx-quick-picks">
          <h2>Suggested {picker.phone ? "phones" : picker.category === "tv" ? "TVs" : "devices"}</h2>
          <div>
            {suggestions.map((product) => (
              <button key={product.id} type="button" onClick={() => picker.onPick(product.item)}
                aria-label={"Add " + product.name + " to comparison"}>
                <ProductImage item={product} size={156} />
                <span><strong>{product.name}</strong><b>{product.price}</b></span>
                <span className="mx-pick-plus"><FiPlus /></span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function CompareMatchups({ pairs }) {
  if (!pairs.length) return null;
  return (
    <section className="mx-matchups">
      <div>
        <h2>Popular phone comparisons</h2>
        <Link to="/popular-comparisons">View all <FiArrowRight /></Link>
      </div>
      <div className="mx-matchup-grid">
        {pairs.map(({ path, phones }) => (
          <Link key={path} to={path} aria-label={`Compare ${phones[0].name} with ${phones[1].name}`}>
            {phones.map((phone, index) => (
              <React.Fragment key={phone.id}>
                {index > 0 && <span aria-hidden="true">VS</span>}
                <div>
                  <ProductImage item={phone} size={180} />
                  <strong>{phone.name}</strong>
                </div>
              </React.Fragment>
            ))}
            <b>Compare specs <FiArrowRight /></b>
          </Link>
        ))}
      </div>
    </section>
  );
}
