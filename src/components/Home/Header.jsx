import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useDevice } from "../../hooks/useDevice";
import { buildApiUrl } from "../../utils/apiUrl";
import { createProductPath } from "../../utils/slugGenerator";
import { parseSearchIntent } from "../../utils/searchQuery";
import { brandSearchTarget } from "../../utils/phoneBrowse";
import {
  buildPublicSmartphoneBrandPath as buildSmartphoneBrandPath,
} from "../../utils/smartphoneListingRoutes";
import { toCanonicalPagePath } from "../../utils/publicUrl";
import { isPublishedProduct } from "../../utils/publishedProducts";
import {
  MOBILE_OPEN_EXPLORE_EVENT,
  MOBILE_OPEN_ASSISTANT_EVENT,
  MOBILE_OPEN_SEARCH_EVENT,
} from "../../utils/mobileNavigation";
import "./header-redesign.css";
import HeaderNavigation from "./HeaderNavigation";
import HeaderSearch from "./HeaderSearch";
import "./navigation.css";

const SEARCH_SUGGESTION_LIMIT = 5;
const MOBILE_HEADER_SHOW_TOP_OFFSET = 80;
const MOBILE_HEADER_SHOW_BOTTOM_OFFSET = 160;
const MOBILE_HEADER_HIDE_SCROLL_DELTA = 12;
const MOBILE_HEADER_SHOW_SCROLL_DELTA = 6;
const DESKTOP_HEADER_SHOW_TOP_OFFSET = 110;
const DESKTOP_HEADER_HIDE_SCROLL_DELTA = 14;
const DESKTOP_HEADER_SHOW_SCROLL_DELTA = 8;
const SEARCH_RECENTS_STORAGE_KEY = "mobilesx-search-recents";
const SEARCH_RESULT_CATEGORIES = [
  "All",
  "Smartphones",
  "Laptops",
  "Brands",
  "News",
  "TVs",
  "Networking",
];
const TRENDING_SEARCHES = [
  "iPhone 17", "Samsung Galaxy", "OnePlus Nord", "Pixel 10",
];

const phoneBrands = ["Apple", "Samsung", "OnePlus", "Motorola", "Vivo", "Oppo", "Realme", "Redmi"];

export default function Header() {
  const [surface, setSurface] = useState("");
  const isMenuOpen = surface === "drawer";
  const activeDesktopMenu = surface === "explore";
  const isSearchOpen = surface === "search";
  const [searchQuery, setSearchQuery] = useState("");
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const saved = JSON.parse(
        window.localStorage.getItem(SEARCH_RECENTS_STORAGE_KEY) || "null",
      );
      return Array.isArray(saved) && saved.length
        ? saved.filter((item) => typeof item === "string").slice(0, 5)
        : [];
    } catch {
      return [];
    }
  });
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const [activeSearchCategory, setActiveSearchCategory] = useState("All");
  const [isMobileHeaderVisible, setIsMobileHeaderVisible] = useState(true);
  const [isDesktopHeaderVisible, setIsDesktopHeaderVisible] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = (() => {
    const path = String(location.pathname || "").toLowerCase();
    if (!path || path === "/") return "/";
    return path.replace(/\/+$/g, "");
  })();
  const isLocalDevHost =
    typeof window !== "undefined" &&
    /^(localhost|127\.0\.0\.1|::1)$/.test(window.location.hostname || "");
  const mobileHeaderRef = useRef(null);
  const headerRef = useRef(null);
  const mobileHeaderLastScrollYRef = useRef(0);
  const mobileHeaderTickingRef = useRef(false);
  const desktopHeaderLastScrollYRef = useRef(0);
  const desktopHeaderTickingRef = useRef(false);
  const deviceCtx = useDevice({ resources: ["brands"] });
  const brands = (deviceCtx && deviceCtx.brands) || [];
  const rememberSearchTerm = (value) => {
    const term = String(value || "")
      .trim()
      .replace(/\s+/g, " ");
    if (!term) return;
    setRecentSearches((current) =>
      [
        term,
        ...current.filter(
          (item) => String(item).toLowerCase() !== term.toLowerCase(),
        ),
      ].slice(0, 5),
    );
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SEARCH_RECENTS_STORAGE_KEY,
        JSON.stringify(recentSearches),
      );
    } catch {
      // Search remains usable when browser storage is unavailable.
    }
  }, [recentSearches]);

  const isSmartphoneDetailRoute = /^\/smartphones\/[^/]+$/i.test(currentPath);

  useEffect(() => {
    setSurface("");
    setIsMobileHeaderVisible(true);
    setIsDesktopHeaderVisible(true);
    if (typeof window !== "undefined") {
      const currentY = Math.max(0, window.scrollY || 0);
      mobileHeaderLastScrollYRef.current = currentY;
      desktopHeaderLastScrollYRef.current = currentY;
    }
  }, [location.key]);
  useEffect(() => {
    if (isMenuOpen || isSearchOpen) {
      setIsMobileHeaderVisible(true);
    }
    if (isSearchOpen || activeDesktopMenu) {
      setIsDesktopHeaderVisible(true);
    }
  }, [activeDesktopMenu, isMenuOpen, isSearchOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const updateMobileHeaderVisibility = () => {
      mobileHeaderTickingRef.current = false;

      const width = window.innerWidth || 0;
      const currentY = Math.max(0, window.scrollY || window.pageYOffset || 0);

      if (
        width >= 1024 ||
        isSmartphoneDetailRoute ||
        isMenuOpen ||
        isSearchOpen
      ) {
        setIsMobileHeaderVisible(true);
        mobileHeaderLastScrollYRef.current = currentY;
        return;
      }

      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      const nearTop = currentY <= MOBILE_HEADER_SHOW_TOP_OFFSET;
      const nearBottom =
        maxScroll - currentY <= MOBILE_HEADER_SHOW_BOTTOM_OFFSET;
      const delta = currentY - mobileHeaderLastScrollYRef.current;

      if (nearTop || nearBottom) {
        setIsMobileHeaderVisible(true);
        mobileHeaderLastScrollYRef.current = currentY;
        return;
      }

      if (delta > MOBILE_HEADER_HIDE_SCROLL_DELTA) {
        setIsMobileHeaderVisible(false);
        mobileHeaderLastScrollYRef.current = currentY;
        return;
      }

      if (delta < -MOBILE_HEADER_SHOW_SCROLL_DELTA) {
        setIsMobileHeaderVisible(true);
        mobileHeaderLastScrollYRef.current = currentY;
      }
    };

    const onScroll = () => {
      if (mobileHeaderTickingRef.current) return;
      mobileHeaderTickingRef.current = true;
      window.requestAnimationFrame(updateMobileHeaderVisibility);
    };

    const onResize = () => {
      setIsMobileHeaderVisible(true);
      mobileHeaderLastScrollYRef.current = Math.max(0, window.scrollY || 0);
    };

    mobileHeaderLastScrollYRef.current = Math.max(0, window.scrollY || 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      mobileHeaderTickingRef.current = false;
    };
  }, [isMenuOpen, isSearchOpen, isSmartphoneDetailRoute]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const updateDesktopHeaderVisibility = () => {
      desktopHeaderTickingRef.current = false;

      const width = window.innerWidth || 0;
      const currentY = Math.max(0, window.scrollY || window.pageYOffset || 0);

      if (
        width < 1024 ||
        !isSmartphoneDetailRoute ||
        isSearchOpen ||
        Boolean(activeDesktopMenu)
      ) {
        setIsDesktopHeaderVisible(true);
        desktopHeaderLastScrollYRef.current = currentY;
        return;
      }

      const nearTop = currentY <= DESKTOP_HEADER_SHOW_TOP_OFFSET;
      const delta = currentY - desktopHeaderLastScrollYRef.current;

      if (nearTop) {
        setIsDesktopHeaderVisible(true);
        desktopHeaderLastScrollYRef.current = currentY;
        return;
      }

      if (delta > DESKTOP_HEADER_HIDE_SCROLL_DELTA) {
        setIsDesktopHeaderVisible(false);
        desktopHeaderLastScrollYRef.current = currentY;
        return;
      }

      if (delta < -DESKTOP_HEADER_SHOW_SCROLL_DELTA) {
        setIsDesktopHeaderVisible(true);
        desktopHeaderLastScrollYRef.current = currentY;
      }
    };

    const onScroll = () => {
      if (desktopHeaderTickingRef.current) return;
      desktopHeaderTickingRef.current = true;
      window.requestAnimationFrame(updateDesktopHeaderVisibility);
    };

    const onResize = () => {
      setIsDesktopHeaderVisible(true);
      desktopHeaderLastScrollYRef.current = Math.max(0, window.scrollY || 0);
    };

    desktopHeaderLastScrollYRef.current = Math.max(0, window.scrollY || 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      desktopHeaderTickingRef.current = false;
    };
  }, [activeDesktopMenu, isSearchOpen, isSmartphoneDetailRoute]);

  // Keep the mobile header height in sync for sticky offsets.
  useEffect(() => {
    const updateMobileHeaderHeight = () => {
      if (typeof window === "undefined") return;

      const width = window.innerWidth;
      const isMobile = width < 1024;
      const measuredMobile = Math.ceil(
        mobileHeaderRef.current?.getBoundingClientRect().height || 0,
      );
      const measuredDesktop = Math.ceil(
        headerRef.current?.getBoundingClientRect().height || 0,
      );

      if (isMobile) {
        if (measuredMobile > 0) {
          document.documentElement.style.setProperty(
            "--mobile-header-height",
            `${measuredMobile}px`,
          );
        }
        document.documentElement.style.setProperty(
          "--mobile-listing-controls-top",
          `${measuredMobile}px`,
        );
        document.documentElement.style.setProperty(
          "--desktop-header-height",
          "0px",
        );
        return;
      }

      document.documentElement.style.setProperty(
        "--mobile-header-height",
        "0px",
      );
      document.documentElement.style.setProperty(
        "--mobile-listing-controls-top",
        "0px",
      );
      document.documentElement.style.setProperty(
        "--desktop-header-height",
        `${measuredDesktop}px`,
      );
    };

    updateMobileHeaderHeight();
    window.addEventListener("resize", updateMobileHeaderHeight);

    let resizeObserver = null;
    if (typeof ResizeObserver !== "undefined" && mobileHeaderRef.current) {
      resizeObserver = new ResizeObserver(updateMobileHeaderHeight);
      resizeObserver.observe(mobileHeaderRef.current);
      if (headerRef.current) {
        resizeObserver.observe(headerRef.current);
      }
    }

    return () => {
      window.removeEventListener("resize", updateMobileHeaderHeight);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const updateListingControlsOffset = () => {
      const isMobile = window.innerWidth < 1024;
      const measuredMobile = Math.ceil(
        mobileHeaderRef.current?.getBoundingClientRect().height || 52,
      );

      document.documentElement.style.setProperty(
        "--mobile-listing-controls-top",
        isMobile && isMobileHeaderVisible ? `${measuredMobile}px` : "0px",
      );
    };

    updateListingControlsOffset();
    window.addEventListener("resize", updateListingControlsOffset);

    return () => {
      window.removeEventListener("resize", updateListingControlsOffset);
    };
  }, [isMobileHeaderVisible]);

  // Publish the currently visible header height so page-level sticky controls
  // can move to the viewport top when the header hides and settle below it
  // when the header returns.
  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const updateVisibleHeaderOffset = () => {
      const isDesktop = window.innerWidth >= 1024;
      const measuredHeight = Math.ceil(
        (isDesktop
          ? headerRef.current
          : mobileHeaderRef.current
        )?.getBoundingClientRect().height || 0,
      );
      const isVisible = isDesktop
        ? isDesktopHeaderVisible
        : isMobileHeaderVisible;

      document.documentElement.style.setProperty(
        "--site-sticky-header-offset",
        isVisible && measuredHeight > 0 ? `${measuredHeight}px` : "0px",
      );
    };

    updateVisibleHeaderOffset();
    window.addEventListener("resize", updateVisibleHeaderOffset);

    const transitionTimer = window.setTimeout(updateVisibleHeaderOffset, 320);

    return () => {
      window.removeEventListener("resize", updateVisibleHeaderOffset);
      window.clearTimeout(transitionTimer);
    };
  }, [isDesktopHeaderVisible, isMobileHeaderVisible]);

  // Debounce / abort helpers for live suggestions
  const debounceRef = useRef(null);
  const abortRef = useRef(null);

  const close = () => setSurface("");
  const search = () => setSurface("search");
  const ask = (prompt = "") => {
    if (prompt) rememberSearchTerm(prompt);
    close();
    window.dispatchEvent(new CustomEvent(MOBILE_OPEN_ASSISTANT_EVENT, {
      detail: { prompt: prompt.trim().slice(0, 300) },
    }));
  };

  useEffect(() => {
    if (!surface) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [surface]);

  useEffect(() => {
    if (!isSearchOpen) return;
    return () => {
      clearTimeout(debounceRef.current);
      abortRef.current?.abort();
      setSearchQuery("");
      setSearchSuggestions([]);
      setSelectedSuggestionIndex(-1);
      setActiveSearchCategory("All");
      setSearchError(false);
      setIsSearching(false);
    };
  }, [isSearchOpen]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const explore = () => setSurface(desktop.matches ? "explore" : "drawer");
    const resize = () => setSurface((open) => open === "search" ? open : "");
    const shortcut = (e) => {
      if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey ||
          e.key !== "/" || document.querySelector("dialog[open]") ||
          e.target.isContentEditable || e.target.closest?.("input, textarea, select, [role=textbox]")) return;
      e.preventDefault();
      search();
    };
    desktop.addEventListener("change", resize);
    window.addEventListener("keydown", shortcut);
    window.addEventListener(MOBILE_OPEN_SEARCH_EVENT, search);
    window.addEventListener(MOBILE_OPEN_EXPLORE_EVENT, explore);
    return () => {
      desktop.removeEventListener("change", resize);
      window.removeEventListener("keydown", shortcut);
      window.removeEventListener(MOBILE_OPEN_SEARCH_EVENT, search);
      window.removeEventListener(MOBILE_OPEN_EXPLORE_EVENT, explore);
    };
  }, []);

  const mapProductTypeToRoute = (ptype) => {
    if (!ptype) return "smartphones"; // default
    const t = String(ptype).toLowerCase().trim();
    if (
      t.includes("television") ||
      t === "tv" ||
      t === "tvs" ||
      t.includes("appliance") ||
      t.includes("home") ||
      t === "appliance"
    ) {
      return "tvs";
    }
    if (t.includes("laptop") || t.includes("notebook")) return "laptops";
    if (t.includes("phone") || t.includes("smart") || t === "smartphone")
      return "smartphones";
    if (t.includes("network") || t === "networking") return "networking";
    // Default to smartphones if can't determine
    return "smartphones";
  };

  const getCatalogBasePath = (ptype) => `/${mapProductTypeToRoute(ptype)}`;

  const buildCatalogPath = (ptype, params = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      const text = String(value == null ? "" : value).trim();
      if (text) queryParams.set(key, text);
    });
    const query = queryParams.toString();
    const basePath = getCatalogBasePath(ptype);
    return `${basePath}${query ? `?${query}` : ""}`;
  };

  const buildBrandListingPath = (brandName, ptype) => {
    const category = mapProductTypeToRoute(ptype);
    if (category === "smartphones") {
      return buildSmartphoneBrandPath(brandName);
    }
    return buildCatalogPath(ptype, { brand: brandName });
  };

  const buildKeywordSearchPath = (query, ptype) => {
    const intent = parseSearchIntent(query);
    return buildCatalogPath(intent.productType || ptype, {
      q: intent.query,
      maxPrice: intent.maxPrice,
    });
  };

  const resolveProductSuggestionPath = (item) => {
    const directPath = readFirstText(
      item?.route_path,
      item?.routePath,
      item?.canonical_path,
      item?.canonicalPath,
      item?.path,
      item?.href,
    );

    if (directPath && isLikelyProductDetailPath(directPath)) {
      return toCanonicalPagePath(directPath);
    }

    const category = mapProductTypeToRoute(
      item?.product_type || item?.productType,
    );
    const productKey = readFirstText(
      item?.name,
      item?.product_name,
      item?.productName,
      item?.model,
      item?.model_number,
      item?.modelNumber,
    );

    return createProductPath(category, productKey);
  };

  const getSuggestionPriceLabel = (suggestion) => {
    const rawPrice =
      suggestion?.min_price ??
      suggestion?.minPrice ??
      suggestion?.starting_price ??
      suggestion?.startingPrice ??
      suggestion?.price ??
      suggestion?.price_min ??
      suggestion?.priceMin;
    const numericPrice =
      typeof rawPrice === "number"
        ? rawPrice
        : Number(String(rawPrice || "").replace(/[^\d.]/g, ""));
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) return "";
    return `From ₹${new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 0,
    }).format(numericPrice)}`;
  };

  const getSuggestionVariantTypes = (sugg) => {
    const raw = sugg?.variant_types || sugg?.variantTypes;
    if (Array.isArray(raw)) {
      return raw
        .map((x) => String(x || "").trim())
        .filter(Boolean)
        .slice(0, 3);
    }
    return [];
  };

  const getSuggestionFeatures = (sugg) => {
    const raw = sugg?.key_features || sugg?.keyFeatures;
    if (Array.isArray(raw)) {
      return raw
        .map((x) => String(x || "").trim())
        .filter(Boolean)
        .slice(0, 3);
    }
    return [];
  };

  const normalizeText = (value) =>
    String(value || "")
      .toLowerCase()
      .trim();

  const readFirstText = (...values) => {
    for (const value of values) {
      if (value === null || value === undefined) continue;
      const text = String(value).trim();
      if (text) return text;
    }
    return "";
  };

  const isLikelyProductDetailPath = (value) => {
    const normalized = String(value || "")
      .trim()
      .replace(/\/+$/g, "")
      .toLowerCase();

    if (!normalized.startsWith("/")) return false;

    return [
      /^\/smartphones\/[^/]+$/i,
      /^\/smartphone\/[^/]+$/i,
      /^\/tvs\/[^/]+$/i,
      /^\/appliances\/[^/]+$/i,
      /^\/networking\/[^/]+$/i,
      /^\/devices\/(?:smartphones|mobiles|tvs|appliances|networking)\/[^/]+$/i,
    ].some((pattern) => pattern.test(normalized));
  };

  const mergeSuggestions = (apiResults) => {
    const merged = new Map();

    const buildKey = (item) => {
      const baseType = normalizeText(item.type || "product");
      const rawId = item.id ?? item.product_id ?? item.productId ?? "";
      if (baseType === "product" && String(rawId).trim()) {
        return `${baseType}|${normalizeText(item.product_type)}|${String(rawId).trim()}`;
      }
      const normalizedName = normalizeText(item.name);
      const normalizedBrand = normalizeText(item.brand_name || item.brand);
      const normalizedProductType = normalizeText(item.product_type);
      return [
        baseType,
        normalizedProductType,
        normalizedName,
        normalizedBrand,
        String(rawId).trim(),
      ].join("|");
    };

    const upsert = (item) => {
      if (!item || !item.name) return;
      const key = buildKey(item);
      const existing = merged.get(key);

      if (!existing) {
        merged.set(key, { ...item, variant_types: getSuggestionVariantTypes(item), key_features: getSuggestionFeatures(item) });
        return;
      }

      const existingPrice = existing.min_price ?? existing.minPrice ?? null;
      const incomingPrice = item.min_price ?? item.minPrice ?? null;
      const existingVariants = getSuggestionVariantTypes(existing);
      const incomingVariants = getSuggestionVariantTypes(item);
      const existingFeatures = getSuggestionFeatures(existing);
      const incomingFeatures = getSuggestionFeatures(item);

      merged.set(key, {
        ...existing,
        ...item,
        id: existing.id ?? item.id ?? null,
        product_type: existing.product_type || item.product_type,
        brand_name: existing.brand_name || item.brand_name || null,
        image_url:
          existing.image_url ||
          existing.image ||
          item.image_url ||
          item.image ||
          null,
        min_price: existingPrice ?? incomingPrice,
        variant_types:
          existingVariants.length > 0 ? existingVariants : incomingVariants,
        key_features:
          existingFeatures.length > 0 ? existingFeatures : incomingFeatures,
      });
    };

    apiResults.forEach(upsert);
    return Array.from(merged.values());
  };

  const getSuggestionMatchRank = (item, query) => {
    const normalizedQuery = normalizeText(query);
    if (!normalizedQuery) return Number.MAX_SAFE_INTEGER;

    const name = normalizeText(item?.name);
    const model = normalizeText(item?.model);
    const brand = normalizeText(item?.brand_name || item?.brand);
    const searchableText = normalizeText(
      item?.searchable_text ||
        [name, model, brand, item?.product_type].filter(Boolean).join(" "),
    );
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);

    const containsAllTokens =
      tokens.length > 0 &&
      tokens.every((token) => searchableText.includes(token));
    const nameTokens = name.split(/\s+/).filter(Boolean);
    const modelTokens = model.split(/\s+/).filter(Boolean);

    if (name === normalizedQuery) return 0;
    if (model && model === normalizedQuery) return 1;
    if (name.startsWith(normalizedQuery)) return 2;
    if (model && model.startsWith(normalizedQuery)) return 3;
    if (brand === normalizedQuery) return 4;
    if (brand.startsWith(normalizedQuery)) return 5;
    if (
      nameTokens.some((token) => token.startsWith(normalizedQuery)) ||
      modelTokens.some((token) => token.startsWith(normalizedQuery))
    ) {
      return 6;
    }
    if (containsAllTokens) return 7;
    if (name.includes(normalizedQuery)) return 8;
    if (model && model.includes(normalizedQuery)) return 9;
    if (brand.includes(normalizedQuery)) return 10;
    if (searchableText.includes(normalizedQuery)) return 11;
    return Number.MAX_SAFE_INTEGER;
  };

  const sortSuggestionsByRelevance = (items, query) =>
    [...(items || [])].sort((a, b) => {
      const rankA = getSuggestionMatchRank(a, query);
      const rankB = getSuggestionMatchRank(b, query);
      if (rankA !== rankB) return rankA - rankB;

      const nameA = normalizeText(a?.name);
      const nameB = normalizeText(b?.name);
      if (nameA.length !== nameB.length) return nameA.length - nameB.length;

      return nameA.localeCompare(nameB);
    });

  // Fetch suggestions from server (debounced)
  const handleSearchInputChange = (value) => {
    setSearchQuery(value);
    setActiveSearchCategory("All");
    setSelectedSuggestionIndex(-1);
    setSearchError(false);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (abortRef.current) {
      try {
        abortRef.current.abort();
      } catch {
        // Ignore abort races between quick keystrokes.
      }
    }

    const trimmedValue = String(value || "").trim();
    if (!trimmedValue || trimmedValue.length < 2) {
      setIsSearching(false);
      setSearchSuggestions([]);

      return;
    }

    setSearchSuggestions([]);

    setIsSearching(true);
    debounceRef.current = setTimeout(async () => {
      const q = trimmedValue;
      const qLower = q.toLowerCase();
      const intent = parseSearchIntent(q);
      const controller = new AbortController();
      abortRef.current = controller;
      setIsSearching(true);

      try {
        const url = new URL(buildApiUrl("/search"));
        url.searchParams.set("q", intent.query);
        url.searchParams.set("limit", String(SEARCH_SUGGESTION_LIMIT));
        const r = await fetch(url, {
          signal: controller.signal,
        });
        if (!r.ok) throw new Error(`Search failed: ${r.status}`);
        const json = await r.json();
        if (controller.signal.aborted) return;
        if (!Array.isArray(json?.results)) {
          throw new Error("Search returned an invalid response");
        }
        const apiResults = json.results
          .filter((item) => isPublishedProduct(item))
          .filter((item) => {
            if (normalizeText(item?.type) === "brand") return true;
            const productType = normalizeText(
              item?.product_type || item?.productType || item?.category,
            );
            if (
              intent.productType === "tv" &&
              !/tv|television/.test(productType)
            ) {
              return false;
            }
            if (
              intent.productType === "laptop" &&
              !/laptop|notebook/.test(productType)
            ) {
              return false;
            }
            if (
              intent.productType === "networking" &&
              !/network|router|wifi|wi-fi/.test(productType)
            ) {
              return false;
            }
            if (
              intent.productType === "smartphone" &&
              !/phone|mobile|smart/.test(productType)
            ) {
              return false;
            }
            if (intent.maxPrice === null) return true;
            const price = Number(
              item?.min_price ??
                item?.minPrice ??
                item?.starting_price ??
                item?.startingPrice ??
                item?.price,
            );
            return Number.isFinite(price) && price <= intent.maxPrice;
          });

        // The API can return five matches per category. Limit after filtering.
        setSearchSuggestions(sortSuggestionsByRelevance(mergeSuggestions(apiResults), qLower));
        setSearchError(false);
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error("Search suggestions error:", err);
        setSearchSuggestions([]);
        setSearchError(true);
      } finally {
        if (!controller.signal.aborted) setIsSearching(false);
      }
    }, 250);
  };

  const trackSearchInterest = (payload) => {
    if (isLocalDevHost) return;
    try {
      const body = JSON.stringify({
        ...payload,
        event_id:
          payload?.event_id ||
          (typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : undefined),
      });

      fetch(buildApiUrl("/public/search-interest"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        credentials: "omit",
        keepalive: true,
      }).catch(() => {});
    } catch {
      // analytics should never block navigation
    }
  };

  const handleSuggestionClick = (item) => {
    if (!item) return;
    rememberSearchTerm(searchQuery || item.name || item.model);
    // Navigate FIRST before closing anything
    if (item.type === "product") {
      const path = resolveProductSuggestionPath(item);
      // Navigate directly to the canonical detail path so crawlers do not
      // discover duplicate query-string variants for the same product.
      navigate(path, {
        state: {
          productId: item.product_id ?? item.productId ?? item.id ?? null,
          source: "header-search",
        },
      });
      if (!isLocalDevHost) {
        Promise.resolve().then(() =>
          trackSearchInterest({
            query: String(item.name || item.model || searchQuery || "").trim(),
            product_id: item.id,
            source: "suggestion",
          }),
        );
      }
    } else if (item.type === "brand") {
      navigate(
        item.brandPath || buildBrandListingPath(
          item.name,
          item.category || item.product_type || item.productType,
        ),
      );
      if (!isLocalDevHost) {
        Promise.resolve().then(() =>
          trackSearchInterest({
            query: String(item.name || searchQuery || "").trim(),
            source: "brand-suggestion",
          }),
        );
      }
    } else if (/news|article|guide|story/.test(normalizeText(item.type))) {
      const articlePath = readFirstText(
        item.route_path,
        item.routePath,
        item.canonical_path,
        item.canonicalPath,
        item.path,
        item.href,
      );
      navigate(
        articlePath && articlePath.startsWith("/")
          ? toCanonicalPagePath(articlePath)
          : buildKeywordSearchPath(item.name || item),
      );
      if (!isLocalDevHost) {
        Promise.resolve().then(() =>
          trackSearchInterest({
            query: String(item.name || searchQuery || "").trim(),
            source: "search-suggestion",
          }),
        );
      }
    } else {
      navigate(
        buildKeywordSearchPath(
          item.name || item,
          item.product_type || item.productType,
        ),
      );
      if (!isLocalDevHost) {
        Promise.resolve().then(() =>
          trackSearchInterest({
            query: String(item.name || searchQuery || "").trim(),
            source: "search-suggestion",
          }),
        );
      }
    }
    close();
  };

  const desktopBrandMenuItems = phoneBrands.map((label) => {
    const brand = brands.find((entry) => normalizeText(entry.name) === normalizeText(label));
    return {
      label, href: buildBrandListingPath(label, "smartphones"),
      logo: brand?.logo_url || brand?.logo || brand?.image_url,
    };
  });

  const getSuggestionBrandAndModel = (suggestion) => {
    const rawName = readFirstText(
      suggestion?.name,
      suggestion?.model,
      suggestion?.product_name,
      suggestion?.productName,
      suggestion?.model_name,
      suggestion?.modelName,
    );
    const explicitBrand = readFirstText(
      suggestion?.brand,
      suggestion?.brand_name,
      suggestion?.brandName,
      suggestion?.manufacturer,
    );
    const knownBrands = [
      ...(Array.isArray(brands)
        ? brands.map((item) =>
            typeof item === "string"
              ? item
              : readFirstText(item?.name, item?.brand, item?.brand_name),
          )
        : []),
      "Samsung",
      "Apple",
      "Xiaomi",
      "Redmi",
      "POCO",
      "Motorola",
      "OnePlus",
      "vivo",
      "OPPO",
      "realme",
      "Nothing",
      "Google",
      "ASUS",
      "Nokia",
      "Tecno",
      "Infinix",
      "iQOO",
    ]
      .filter(Boolean)
      .sort((a, b) => String(b).length - String(a).length);
    const brand =
      explicitBrand ||
      knownBrands.find((candidate) =>
        String(rawName || "")
          .toLowerCase()
          .startsWith(`${String(candidate).toLowerCase()} `),
      ) ||
      "";

    if (brand && rawName) {
      const normalizedBrand = String(brand).trim();
      const normalizedName = String(rawName).trim();
      if (
        normalizedName.toLowerCase().startsWith(normalizedBrand.toLowerCase())
      ) {
        const model = normalizedName.slice(normalizedBrand.length).trim();
        return {
          brand: normalizedBrand,
          model: model || normalizedName,
        };
      }
    }

    return {
      brand: brand || "",
      model: rawName || "",
    };
  };

  const getBrandAliases = (name) => {
    const normalizedName = normalizeText(name);
    if (normalizedName === "apple") return ["iphone", "ip"];
    if (normalizedName === "samsung") return ["galaxy"];
    if (normalizedName === "xiaomi") return ["mi", "redmi", "poco"];
    if (normalizedName === "oneplus") return ["one plus"];
    return [];
  };

  const brandNameMatchesQuery = (name, query) => {
    const queryKey = normalizeText(query).replace(/[^a-z0-9]/g, "");
    if (queryKey.length < 2) return false;
    const brandKey = normalizeText(name).replace(/[^a-z0-9]/g, "");
    return (
      brandKey.includes(queryKey) ||
      queryKey.includes(brandKey) ||
      queryKey.startsWith(brandKey) ||
      getBrandAliases(name).some((alias) => {
        const aliasKey = normalizeText(alias).replace(/[^a-z0-9]/g, "");
        return aliasKey.startsWith(queryKey) || queryKey.startsWith(aliasKey);
      })
    );
  };

  const getSearchBrandSuggestions = (query, items = searchSuggestions) => {
    const apiBrands = items.filter(
      (item) => normalizeText(item?.type) === "brand",
    );
    const matchedProductBrands = items
      .filter((item) => normalizeText(item?.type) !== "brand")
      .map((item) => getSuggestionBrandAndModel(item).brand)
      .filter(Boolean);
    const catalogNames = desktopBrandMenuItems.map((item) => item.label);
    const matchingCatalogNames = query.trim()
      ? catalogNames.filter((name) => brandNameMatchesQuery(name, query))
      : catalogNames;
    const candidateNames = [
      ...apiBrands.map((item) => readFirstText(item.name, item.brand_name)),
      ...matchedProductBrands,
      ...matchingCatalogNames,
    ].filter(Boolean);
    const uniqueNames = Array.from(
      new Map(
        candidateNames.map((name) => [normalizeText(name), name]),
      ).values(),
    );

    const intent = parseSearchIntent(query);
    return uniqueNames.map((name) => {
      const apiResult = apiBrands.find(
        (item) =>
          normalizeText(item.name || item.brand_name) === normalizeText(name),
      );
      const brandRecord = brands.find(
        (item) => normalizeText(item?.name) === normalizeText(name),
      );
      const preferred = mapProductTypeToRoute(
        intent.productType || apiResult?.product_type || apiResult?.category,
      );
      const target = brandSearchTarget(name, preferred);
      if (!target) return null;
      const logo = readFirstText(
        brandRecord?.logo_url,
        brandRecord?.logo,
        brandRecord?.image_url,
        brandRecord?.image,
        apiResult?.logo_url,
        apiResult?.logo,
        apiResult?.image_url,
      );
      return {
        ...(apiResult || {}),
        id: apiResult?.id || `header-brand-${normalizeText(name)}`,
        name,
        brand: name,
        brand_name: name,
        type: "brand",
        category: target.category,
        product_type: target.category,
        brandPath: target.path,
        image: logo || apiResult?.image || null,
      };
    }).filter(Boolean).slice(0, 6);
  };

  const getContextualSearchTerms = (query, items = searchSuggestions) => {
    const cleanQuery = String(query || "")
      .trim()
      .replace(/\s+/g, " ");
    if (!cleanQuery) return TRENDING_SEARCHES.slice(0, 5);

    const products = items.filter(
      (item) => normalizeText(item?.type) !== "brand",
    );
    const matchingBrand = desktopBrandMenuItems.find((item) =>
      brandNameMatchesQuery(item.label, cleanQuery),
    );
    if (matchingBrand?.label.toLowerCase() === "apple") {
      const modelTerms = products
        .map((item) => getSuggestionBrandAndModel(item).model)
        .filter((term) => term && normalizeText(term) !== "apple");
      if (modelTerms.length) {
        return [
          "Latest iPhone models",
          "Apple phones",
          ...Array.from(new Set(modelTerms)).slice(1, 4),
        ].slice(0, 5);
      }
    }

    if (matchingBrand) {
      const brandName = matchingBrand.label;
      const series = products
        .map((item) => getSuggestionBrandAndModel(item).model)
        .map((model) => model.match(/\b([A-Z])\s?\d{2,}\b/i)?.[1])
        .find(Boolean);
      return [
        `${brandName} phones`,
        `${brandName} upcoming phones`,
        `${brandName} under ₹20,000`,
        `${brandName} 5G phones`,
        series
          ? `${brandName} ${series.toUpperCase()} series`
          : `${brandName} latest phones`,
      ];
    }

    const productTerms = products
      .map((item) => getSuggestionBrandAndModel(item).model)
      .filter(Boolean);
    if (productTerms.length) return Array.from(new Set(productTerms)).slice(0, 5);

    const base =
      parseSearchIntent(cleanQuery).query.replace(
        /\s+(phones?|mobiles?)$/i,
        "",
      ) || cleanQuery;
    return [
      `${base} phones`,
      `${base} upcoming phones`,
      `${base} under ₹20,000`,
      `${base} 5G phones`,
      `${base} latest models`,
    ];
  };

  const getResultsForSearchCategory = (category, query = searchQuery) => {
    if (category === "Brands") return getSearchBrandSuggestions(query);
    if (category === "All") {
      return searchSuggestions.filter(
        (item) => normalizeText(item?.type) !== "brand",
      );
    }
    return searchSuggestions.filter((item) => {
      const itemType = normalizeText(item?.type);
      const productType = normalizeText(
        item?.product_type || item?.productType || item?.category,
      );
      if (category === "News") {
        return /news|article|guide|story/.test(`${itemType} ${productType}`);
      }
      if (category === "TVs") {
        return /tv|television/.test(`${itemType} ${productType}`);
      }
      if (category === "Laptops") {
        return /laptop|notebook/.test(`${itemType} ${productType}`);
      }
      if (category === "Networking") {
        return /network|router|wifi|wi-fi/.test(`${itemType} ${productType}`);
      }
      if (category === "Smartphones") {
        return (
          /phone|smartphone|mobile/.test(`${itemType} ${productType}`) ||
          (!productType && itemType === "product")
        );
      }
      return true;
    });
  };

  const text = searchQuery.trim();
  const categories = text.length < 2 ? [] : SEARCH_RESULT_CATEGORIES.filter(
    (category) => category === "All" || getResultsForSearchCategory(category, text).length,
  );
  const results = text.length < 2 ? [] : getResultsForSearchCategory(activeSearchCategory, text)
    .slice(0, SEARCH_SUGGESTION_LIMIT);

  const handleSearchKeyDown = (event) => {
    if (!results.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === "ArrowDown" ? 1 : -1;
    setSelectedSuggestionIndex((index) => index < 0 && direction === -1
      ? results.length - 1
      : (index + direction + results.length) % results.length);
  };

  // Handle search
  const handleSearch = (e) => {
    e.preventDefault();
    const query = String(searchQuery || "").trim();
    if (query) {
      const activeSuggestion = results[selectedSuggestionIndex] ||
        (["Brands", "News"].includes(activeSearchCategory) ? results[0] : null);

      if (activeSuggestion) {
        handleSuggestionClick(activeSuggestion);
        return;
      }

      rememberSearchTerm(query);
      const resultType = results[0]?.product_type;
      trackSearchInterest({
        query,
        product_type: resultType || parseSearchIntent(query).productType,
        event_type: "search_submitted",
        source: "global-search",
      });
      navigate(buildKeywordSearchPath(query, resultType));
      close();
    }
  };

  return (
    <>
      {activeDesktopMenu && <div aria-hidden="true" className="mx-nav-shade" />}
      <header ref={headerRef} className="mx-nav"
        data-desktop-visible={isDesktopHeaderVisible} data-mobile-visible={isMobileHeaderVisible}>
        <HeaderNavigation brands={desktopBrandMenuItems} mobileRef={mobileHeaderRef}
          mega={activeDesktopMenu} drawer={isMenuOpen} onMenu={setSurface}
          close={close} search={search} ask={() => ask()} />
      </header>
      <div aria-hidden="true" className="mx-nav-offset" />
      {isSearchOpen && (
        <HeaderSearch query={searchQuery} change={handleSearchInputChange} recent={recentSearches}
          clear={() => setRecentSearches([])} submit={handleSearch} close={close} ask={ask}
          loading={isSearching} error={searchError} results={results} select={handleSuggestionClick}
          selected={selectedSuggestionIndex} highlight={setSelectedSuggestionIndex}
          categories={categories} category={activeSearchCategory}
          filter={(category) => { setSelectedSuggestionIndex(-1); setActiveSearchCategory(category); }}
          price={getSuggestionPriceLabel} onKeyDown={handleSearchKeyDown}
          brandMatches={text.length >= 2 ? getSearchBrandSuggestions(text).slice(0, 3) : []}
          related={text && ["All", "Smartphones"].includes(activeSearchCategory) ? getContextualSearchTerms(text).filter((term) => normalizeText(term) !== normalizeText(text)) : []}
          trending={TRENDING_SEARCHES} />
      )}
    </>
  );
}
