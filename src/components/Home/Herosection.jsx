import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaBolt,
  FaChartLine,
  FaExchangeAlt,
  FaSearch,
  FaShieldAlt,
} from "react-icons/fa";
import { useHomeData } from "./HomeDataContext";
import { ProductVisual, ScoreBadge } from "./HomeUi";
import SmartDeviceArt from "./SmartDeviceArt";
import { formatCompact, formatPrice } from "./homeData";
import { buildApiUrl } from "../../utils/apiUrl";
import { isPublishedProduct } from "../../utils/publishedProducts";
import { parseSearchIntent } from "../../utils/searchQuery";
import { createProductPath } from "../../utils/slugGenerator";
import { trackSearchInterest } from "../../utils/trackSearchInterest";

const HeroSection = () => {
  const navigate = useNavigate();
  const { heroProduct, categoryCounts, loading, error } = useHomeData();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searchStatus, setSearchStatus] = useState("idle");
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchRetry, setSearchRetry] = useState(0);
  const searchRequestRef = useRef(null);

  useEffect(() => {
    const value = query.trim();
    setSelectedSuggestionIndex(-1);
    if (searchRequestRef.current) searchRequestRef.current.abort();
    if (value.length < 2) {
      setSuggestions([]);
      setSearchStatus(value ? "short" : "idle");
      return undefined;
    }

    const controller = new AbortController();
    searchRequestRef.current = controller;
    setSearchStatus("loading");
    const timer = window.setTimeout(async () => {
      const intent = parseSearchIntent(value);
      try {
        const url = new URL(buildApiUrl("/search"), window.location.origin);
        url.searchParams.set("q", intent.query);
        url.searchParams.set("limit", "8");
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Search failed (${response.status})`);
        const payload = await response.json();
        if (!Array.isArray(payload?.results)) {
          throw new Error("Search returned an invalid response");
        }

        const rows = payload.results
          .filter((item) => item?.type !== "brand" && isPublishedProduct(item))
          .filter((item) => {
            const type = String(item?.product_type || item?.category || "")
              .toLowerCase();
            if (intent.productType === "tv" && !/tv|television/.test(type)) return false;
            if (intent.productType === "laptop" && !/laptop|notebook/.test(type)) return false;
            if (intent.productType === "networking" && !/network|router|wifi|wi-fi/.test(type)) return false;
            if (intent.productType === "smartphone" && !/phone|mobile|smart/.test(type)) return false;
            if (intent.maxPrice == null) return true;
            const price = Number(item?.min_price ?? item?.starting_price ?? item?.price);
            return Number.isFinite(price) && price <= intent.maxPrice;
          })
          .slice(0, 5)
          .map((item) => {
            const name = String(item?.name || item?.product_name || item?.model || "").trim();
            const type = item?.product_type || item?.category || "smartphone";
            const brand = item?.brand_name || item?.brand || "";
            const routeCategory = /tv|television/i.test(type)
              ? "tvs"
              : /laptop|notebook/i.test(type)
                ? "laptops"
                : /network|router|wifi/i.test(type)
                  ? "networking"
                  : "smartphones";
            return {
              ...item,
              id: item?.product_id ?? item?.productId ?? item?.id,
              name,
              brand,
              type,
              path:
                item?.canonical_path ||
                item?.route_path ||
                createProductPath(routeCategory, name, brand),
            };
          })
          .filter((item) => item.name);
        if (!controller.signal.aborted) {
          setSuggestions(rows);
          setSearchStatus("loaded");
        }
      } catch (searchError) {
        if (searchError?.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setSearchStatus("error");
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, searchRetry]);

  const buildSearchResultsPath = (value) => {
    const intent = parseSearchIntent(value);
    const type = intent.productType || "smartphone";
    const base =
      type === "tv"
        ? "/tech/tvs"
        : type === "laptop"
          ? "/laptops"
          : type === "networking"
            ? "/networking"
            : "/smartphones/directory/all-models/list";
    const params = new URLSearchParams();
    if (intent.query) params.set("q", intent.query);
    if (intent.maxPrice != null) params.set("maxPrice", String(intent.maxPrice));
    const searchParams = params.toString();
    return `${base}${searchParams ? `?${searchParams}` : ""}`;
  };

  const chooseSuggestion = (product) => {
    if (!product) return;
    trackSearchInterest({
      query: query.trim() || product.name,
      product_id: product.id,
      product_type: product.type,
      event_type: "product_selected",
      source: "home-search-suggestion",
    });
    setSearchFocused(false);
    navigate(product.path);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const value = query.trim();
    if (!value) return;
    const selected =
      selectedSuggestionIndex >= 0
        ? suggestions[selectedSuggestionIndex]
        : null;
    if (selected) {
      chooseSuggestion(selected);
      return;
    }
    trackSearchInterest({
      query: value,
      event_type: "search_submitted",
      source: "home-search",
    });
    setSearchFocused(false);
    navigate(buildSearchResultsPath(value));
  };

  return (
    <section className="home-v2-hero" aria-labelledby="home-v2-title">
      <div className="hooks-container home-v2-hero__layout">
        <div className="home-v2-hero__content">
          <div className="home-v2-live-pill">
            <span /> Live device guide
          </div>
          <h1 id="home-v2-title">
            Find your next device.
            <span>Compare it clearly.</span>
          </h1>
          <p className="home-v2-hero__lead">
            Live prices, key specifications and useful comparisons in one place.
          </p>

          <form
            className="home-v2-search"
            onSubmit={submitSearch}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setSearchFocused(false);
              }
            }}
            role="search"
          >
            <FaSearch aria-hidden="true" />
            <input
              id="home-product-search"
              type="search"
              value={query}
              autoComplete="off"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={searchFocused && Boolean(query.trim())}
              aria-controls="home-product-search-results"
              aria-activedescendant={
                selectedSuggestionIndex >= 0
                  ? `home-product-search-option-${selectedSuggestionIndex}`
                  : undefined
              }
              onFocus={() => setSearchFocused(true)}
              onChange={(event) => {
                setQuery(event.target.value);
                setSearchFocused(true);
                setSelectedSuggestionIndex(-1);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setSearchFocused(false);
                  setSelectedSuggestionIndex(-1);
                  return;
                }
                if (!suggestions.length) return;
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setSelectedSuggestionIndex((current) =>
                    current < 0 ? 0 : (current + 1) % suggestions.length,
                  );
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setSelectedSuggestionIndex((current) =>
                    current <= 0 ? suggestions.length - 1 : current - 1,
                  );
                }
              }}
              placeholder="Search phones, TVs, laptops, routers or brands"
              aria-label="Search products"
            />
            <button type="submit" aria-label="Submit product search">Search</button>
            {searchFocused && query.trim() ? (
              <div
                className="home-v2-search__suggestions"
                id="home-product-search-panel"
                aria-live="polite"
              >
                {searchStatus === "loading" ? (
                  <p className="home-v2-search__status" role="status">
                    Searching products…
                  </p>
                ) : null}
                {searchStatus === "short" ? (
                  <p className="home-v2-search__status">
                    Type at least two characters to see suggestions.
                  </p>
                ) : null}
                {searchStatus === "error" ? (
                  <div className="home-v2-search__status">
                    <span>Search suggestions are unavailable. Press Enter to browse results.</span>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => setSearchRetry((current) => current + 1)}
                    >
                      Retry
                    </button>
                  </div>
                ) : null}
                {searchStatus === "loaded" && suggestions.length === 0 ? (
                  <p className="home-v2-search__status">
                    {(() => {
                      const intent = parseSearchIntent(query);
                      if (!intent.query && intent.productType) {
                        const category = {
                          smartphone: "smartphones",
                          tv: "TVs",
                          laptop: "laptops",
                          networking: "networking products",
                        }[intent.productType];
                        return `Press Enter to browse ${category}.`;
                      }
                      if (!intent.query && intent.maxPrice != null) {
                        return "Press Enter to browse products within your budget.";
                      }
                      return "No matching products. Press Enter to search the catalogue.";
                    })()}
                  </p>
                ) : null}
                <div
                  id="home-product-search-results"
                  role="listbox"
                  aria-label="Product suggestions"
                >
                  {suggestions.map((product, index) => (
                    <button
                      id={`home-product-search-option-${index}`}
                      key={`${product.type}-${product.id}`}
                      type="button"
                      role="option"
                      aria-selected={selectedSuggestionIndex === index}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setSelectedSuggestionIndex(index)}
                      onClick={() => chooseSuggestion(product)}
                    >
                      <span>{product.name}</span>
                      <small>{product.brand || product.spec || "Product"}</small>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </form>

          <div className="home-v2-hero__actions">
            <Link to="/smartphones/directory/all-models/list" className="home-v2-primary-action">
              Explore smartphones <FaArrowRight aria-hidden="true" />
            </Link>
            <Link to="/tech/compare" className="home-v2-secondary-action">
              <FaExchangeAlt aria-hidden="true" /> Build a comparison
            </Link>
          </div>

          <div className="home-v2-hero__metrics" aria-label="Live catalogue summary">
            <span>
              <b>{formatCompact(categoryCounts.smartphones)}</b>
              <small>smartphones</small>
            </span>
            <span>
              <b>{formatCompact(categoryCounts.brands)}</b>
              <small>active brands</small>
            </span>
            <span>
              <b>{formatCompact(categoryCounts.comparisons)}</b>
              <small>popular matchups</small>
            </span>
          </div>
          {error ? <p className="home-v2-feed-note">{error}</p> : null}
        </div>

        <div className="home-v2-hero__stage">
          <SmartDeviceArt
            variant="ecosystem"
            caption="Phone · Watch · Audio · Computing"
            className="home-v2-hero__device-art"
          />
          <div className="home-v2-stage-orbit home-v2-stage-orbit--one" />
          <div className="home-v2-stage-orbit home-v2-stage-orbit--two" />
          <div className="home-v2-stage-card">
            <div className="home-v2-stage-card__header">
              <span><FaBolt aria-hidden="true" /> Trending right now</span>
              <ScoreBadge score={heroProduct?.score} />
            </div>
            {heroProduct ? (
              <>
                <Link to={heroProduct.path} className="home-v2-stage-card__visual-link">
                  <ProductVisual product={heroProduct} className="is-hero" />
                </Link>
                <div className="home-v2-stage-card__details">
                  <p>{heroProduct.brand || "Featured smartphone"}</p>
                  <h2>{heroProduct.name}</h2>
                  <div className="home-v2-stage-card__specs">
                    <span><FaChartLine aria-hidden="true" /> {heroProduct.spec || "Full specification profile"}</span>
                    <span><FaShieldAlt aria-hidden="true" /> {heroProduct.secondarySpec || "Price and feature tracking"}</span>
                  </div>
                  <div className="home-v2-stage-card__footer">
                    <strong>{formatPrice(heroProduct.price)}</strong>
                    <Link to={heroProduct.path}>View product <FaArrowRight aria-hidden="true" /></Link>
                  </div>
                </div>
              </>
            ) : (
              <div className="home-v2-hero-empty">
                <span className={loading ? "is-loading" : ""} />
                <h2>{loading ? "Loading live products" : "Product feed unavailable"}</h2>
                <p>Browse the complete smartphone catalogue while the live feed refreshes.</p>
                <Link to="/smartphones/directory/all-models/list">Open smartphones</Link>
              </div>
            )}
          </div>

          <div className="home-v2-floating-card home-v2-floating-card--compare">
            <FaExchangeAlt aria-hidden="true" />
            <span><b>Compare clearly</b><small>Differences highlighted</small></span>
          </div>
          <div className="home-v2-floating-card home-v2-floating-card--price">
            <FaChartLine aria-hidden="true" />
            <span><b>Live price view</b><small>Store-ready context</small></span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
