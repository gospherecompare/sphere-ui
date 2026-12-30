import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowLeft, FiArrowRight, FiArrowUpRight, FiClock, FiSearch, FiSmartphone, FiTrendingUp, FiX,
} from "react-icons/fi";
import { HiOutlineChatBubbleOvalLeftEllipsis } from "react-icons/hi2";
import HeaderDialog from "./HeaderDialog";
import { formatSearchDetails } from "../../utils/searchQuery";

const shortcuts = [
  ["iPhone 17 Pro Max", "iphone-17-pro-max.webp", "apple"],
  ["Galaxy S26 Ultra", "galaxy-s26-ultra.webp", "galaxy"],
  ["Pixel 10", "pixel-10.png", "pixel"],
];

function Thumbnail({ item }) {
  const src = item.image || item.image_url || item.product_image || item.imageUrl;
  return (
    <span className="mx-nav-thumb">
      <FiSmartphone />
      {src && <img src={src} alt="" onError={(event) => { event.currentTarget.hidden = true; }} />}
    </span>
  );
}

export default function HeaderSearch({
  query, change, recent, clear, submit, close, ask, loading, error,
  results, select, selected, highlight, categories, category, filter,
  price, brandMatches, related, trending, onKeyDown,
}) {
  const input = useRef(null);
  const active = results[selected];
  const text = query.trim();
  const fill = (term) => {
    change(term);
    input.current?.focus();
  };
  useEffect(() => {
    if (selected >= 0) document.getElementById("mx-result-" + selected)?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  return (
    <HeaderDialog name="search" label="Search MobilesX" onDismiss={close}>
      <div className="mx-nav-search-inner">
        <form onSubmit={submit} role="search">
          <button type="button" className="mx-nav-back" onClick={close} aria-label="Back"><FiArrowLeft /></button>
          <FiSearch />
          <input ref={input} value={query} onChange={(event) => change(event.target.value)}
            autoComplete="off" maxLength={160} type="text" inputMode="search" enterKeyHint="search"
            placeholder="Search phones, brands, TVs…" aria-label="Search phones, brands, TVs and more"
            role="combobox" aria-expanded={Boolean(text)} aria-autocomplete="list"
            aria-controls={text ? "mx-nav-results" : undefined}
            aria-activedescendant={active ? "mx-result-" + selected : undefined} onKeyDown={onKeyDown} />
          {query && <button type="button" className="mx-nav-clear" onClick={() => fill("")} aria-label="Clear search"><FiX /></button>}
          <button className="mx-nav-submit" type="submit" aria-label="Submit search" disabled={!text}>
            <span>Search</span><FiArrowRight />
          </button>
          <button className="mx-nav-dismiss" type="button" aria-label="Close search" onClick={close}><FiX /></button>
        </form>
        <div className="mx-nav-results-body">
          {text ? (
            <>
              {categories.length > 1 && <div className="mx-nav-tabs" role="group" aria-label="Filter results">
                {categories.map((tab) => (
                  <button key={tab} type="button" aria-pressed={category === tab} onClick={() => filter(tab)}>{tab}</button>
                ))}
              </div>}
              <div id="mx-nav-results" role="listbox" aria-label="Search results" aria-busy={loading}>
                {results.map((item, index) => {
                  const name = item.name || item.model;
                  const info = formatSearchDetails(item);
                  return (
                    <button key={[item.type, item.product_type, item.id || name].join("-")} type="button" role="option"
                      aria-selected={selected === index} id={"mx-result-" + index}
                      onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => highlight(index)}
                      onClick={() => select(item)}>
                      <Thumbnail item={item} />
                      <span className="mx-nav-result-text"><b>{name}</b>
                        <small>{item.type === "brand"
                          ? (item.category === "tvs" ? "Browse TVs" : "Browse phones")
                          : info || item.product_type || item.type}</small>
                      </span>
                      <strong>{price(item)}</strong><FiArrowUpRight />
                    </button>
                  );
                })}
              </div>
              {!results.length && <p className="mx-nav-state" role="status">
                {loading ? "Searching…" : text.length < 2 ? "Type another character to see matches." :
                  error ? "Suggestions are unavailable. Press Search to browse the catalog." :
                  "No matches here. Try another model or category."}
              </p>}
              {category === "All" && brandMatches.length > 0 && (
                <div className="mx-nav-terms">
                  <h2>Brands</h2>
                  {brandMatches.map((brand) => <button key={brand.id} onClick={() => select(brand)}>{brand.name}<FiArrowUpRight /></button>)}
                </div>
              )}
              {text.length >= 2 && !loading && related.length > 0 && (
                <div className="mx-nav-terms">
                  <h2>Related searches</h2>
                  {related.slice(0, 3).map((term) => <button key={term} onClick={() => fill(term)}>{term}</button>)}
                </div>
              )}
            </>
          ) : (
            <>
              {recent.length > 0 && (
                <div className="mx-nav-terms">
                  <h2><FiClock /> Recent searches <button onClick={clear}>Clear all</button></h2>
                  {recent.map((term) => <button key={term} onClick={() => fill(term)}>{term}<FiArrowUpRight /></button>)}
                </div>
              )}
              <div className="mx-nav-terms">
                <h2><FiTrendingUp /> Popular searches</h2>
                {trending.map((term) => <button key={term} onClick={() => fill(term)}>{term}</button>)}
              </div>
              <h2>Explore phones</h2>
              <div className="mx-nav-models">
                {shortcuts.map(([label, file, model]) => (
                  <button key={label} onClick={() => fill(label)}>
                    <span className={"mx-nav-model " + model}><img alt="" src={"/home/" + file} /></span>
                    <span>{label}</span><FiArrowUpRight />
                  </button>
                ))}
              </div>
              <div className="mx-nav-browse">
                <Link to="/smartphones" onClick={close}>All phones</Link>
                <Link to="/tvs" onClick={close}>Smart TVs</Link>
                <Link to="/compare" onClick={close}>Compare devices</Link>
              </div>
            </>
          )}
        </div>
        <button className="mx-nav-search-ask" onClick={() => ask(text)}>
          <HiOutlineChatBubbleOvalLeftEllipsis aria-hidden="true" /><span>{text ? "Ask MobilesX about “" + text + "”" : "Need help choosing? Ask MobilesX"}</span><FiArrowRight />
        </button>
      </div>
    </HeaderDialog>
  );
}
