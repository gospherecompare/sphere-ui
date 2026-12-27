import { trackFeatureClick, trackProductView } from "../../utils/deferredAnalytics";
import React, { useState, useEffect, useMemo } from "react";
import {
  FaStar,
  FaBatteryFull,
  FaMemory,
  FaSyncAlt,
  FaWifi,
  FaRobot,
  FaFilter,
  FaTimes,
  FaSearch,
  FaMoneyBill,
  FaShoppingBag,
  FaMobileAlt,
  FaCheck,
  FaChevronDown,
  FaChevronRight,
} from "react-icons/fa";
import { useDevice } from "../../hooks/useDevice";
import { useNavigate, useLocation } from "react-router-dom";
import { buildApiUrl, CATALOG_API_BASE_URL } from "../../utils/apiUrl";
import { readPreloadedApiResponse } from "../../utils/preloadedApi";
import LatestNewsRouteSection from "../ui/LatestNewsRouteSection";
import { normalizeSmartphoneCollection } from "../../store/deviceSlice";
import {
  MAX_PRICE, readListing, listingUrl, listingSeo, matchesVariant, priceLabel,
  normalizeMemoryFilterLabel, extractMemoryFilterLabels, brandLabel,
} from "../../utils/smartphoneListingState";
// BannerSlot disabled until completed.
import useStoreLogos from "../../hooks/useStoreLogos";
import Breadcrumbs from "../Breadcrumbs";
import SEO from "../SEO";
import ProductDiscoverySections from "../ui/ProductDiscoverySections";
import PopularMobileComparisonsStrip from "../ui/PopularMobileComparisonsStrip";
import MobilePhoneHighlights from "../ui/MobilePhoneHighlights";
import { createSmartphoneDetailPath } from "../../utils/slugGenerator";
import {
  createCollectionSchema,
  createItemListSchema,
} from "../../utils/schemaGenerators";
import { buildListSeoKeywords } from "../../utils/seoKeywordBuilder";
import {
  normalizeSeoTitle,
} from "../../utils/seoTitle";
import {
  computePopularSmartphoneFeatures,
  getBatteryMah, getFastChargeWatt, getWirelessChargeWatt, hasWirelessCharging,
  getMaxRearCameraMp, getRefreshRateHz,
  getNetworkGeneration,
  SMARTPHONE_FEATURE_CATALOG,
} from "../../utils/smartphonePopularFeatures";
import {
  getSmartphoneFeatureRouteMeta,
  normalizeSmartphoneListingSlug,
} from "../../utils/smartphoneListingRoutes";
import { buildCanonicalComparePathFromDevices } from "../../utils/compareRoutes";
import { toCanonicalPagePath } from "../../utils/publicUrl";
import { fetchPublicJson } from "../../utils/publicJsonRequest";
import { FiArrowRight, FiArrowUp, FiSliders, FiSearch, FiX, FiChevronLeft, FiChevronRight, FiCrosshair } from "react-icons/fi";
import { PhoneCard, PhoneFilters, PhoneToolbar, CompareTray } from "./SmartphoneResults";

const featureLabel = feature => ({
  "high-camera": "50 MP+ camera", "long-battery": "6000 mAh+", "fast-charging": "65W+ charging",
  "high-ram": "12 GB+ RAM", "ip-rating": "IP rated", "high-refresh-rate": "120 Hz+",
}[feature.id] || feature.name);

const ROUTE_FEED_CACHE_KEY = "hooks_smartphone_route_feed_v1";
const SMARTPHONES_PER_PAGE = 20;
const SMARTPHONE_MOBILE_SORT_OPTIONS = [
  {
    value: "featured",
    label: "Featured",
    description: "Recommended phones first",
  },
  {
    value: "price-low",
    label: "Price low to high",
    description: "Budget-friendly phones first",
  },
  {
    value: "price-high",
    label: "Price high to low",
    description: "Premium phones first",
  },
  {
    value: "rating",
    label: "Highest rated",
    description: "Top-rated phones first",
  },
  {
    value: "newest",
    label: "Newest first",
    description: "Recent phone launches first",
  },
];

const compareMemoryFilterLabels = (a, b) => {
  const parse = (value) => {
    const label = normalizeMemoryFilterLabel(value);
    const match = label.match(/(\d+(?:\.\d+)?)\s*(TB|GB|MB)/i);
    if (!match) return 0;
    const amount = Number(match[1]);
    const unit = match[2].toUpperCase();
    if (unit === "TB") return amount * 1024;
    if (unit === "MB") return amount / 1024;
    return amount;
  };

  return parse(a) - parse(b);
};

const PriceInput = ({ value, onChange, ...props }) => {
  // Allow a partially typed amount while the other end of the range is set.
  const [draft, setDraft] = useState(null);
  return (
    <input
      {...props}
      type="number"
      inputMode="numeric"
      value={draft ?? value}
      onChange={({ target }) => {
        setDraft(target.value);
        if (target.value && target.validity.valid) onChange(target.valueAsNumber);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
    />
  );
};

const SidebarFilter = ({ section }) => {
  const [expanded, setExpanded] = useState(true);
  const panelId = React.useId();
  return (
    <section className="mxp-filter-group">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-2 text-left"
        onClick={() => setExpanded((open) => !open)}
        aria-expanded={expanded}
        aria-controls={panelId}
      >
        <span className="flex min-w-0 items-center gap-2">
          <strong className="truncate text-sm font-bold">{section.title}</strong>
          {section.badge > 0 && (
            <span className="text-xs font-bold text-blue-700">{section.badge}</span>
          )}
        </span>
        <FaChevronDown
          aria-hidden="true"
          className={`shrink-0 text-sm transition-transform ${expanded ? "rotate-180" : ""}`}
        />
      </button>
      <div id={panelId} hidden={!expanded}>
        {section.content}
      </div>
    </section>
  );
};

const ProductPhotos = ({ name, images, onClose }) => {
  const dialog = React.useRef(null);
  const [index, setIndex] = useState(0);
  const move = (step) =>
    setIndex((current) => (current + step + images.length) % images.length);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={`${name} image gallery`}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current.close();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") move(-1);
        if (event.key === "ArrowRight") move(1);
      }}
      className="fixed inset-0 m-auto h-dvh max-h-[940px] w-full max-w-[1440px] bg-white text-slate-800 backdrop:bg-slate-950/70 sm:h-[90vh] sm:w-[calc(100%-2.5rem)] sm:rounded-lg"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-4 py-2 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold sm:text-base">{name}</h2>
            <p className="text-xs text-slate-500" aria-live="polite">
              Product Images | {index + 1} of {images.length}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialog.current.close()}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-slate-200 text-slate-500 hover:bg-slate-50"
            aria-label="Close image gallery"
          >
            <FaTimes />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center px-8 py-4 sm:px-14 sm:py-6">
            <img
              src={images[index]}
              alt={`${name}, view ${index + 1}`}
              className="h-full w-full object-contain"
            />
            {images.length > 1 && [-1, 1].map((step) => (
              <button
                key={step}
                type="button"
                aria-label={step === 1 ? "Next image" : "Previous image"}
                onClick={() => move(step)}
                className={`absolute grid h-10 w-10 place-items-center rounded-full bg-white/90 shadow-sm ring-1 ring-slate-200 hover:text-blue-700 ${step === 1 ? "right-2 sm:right-5" : "left-2 rotate-180 sm:left-5"}`}
              >
                <FaChevronRight />
              </button>
            ))}
          </div>
          <div className={`${images.length === 1 ? "hidden" : "flex"} gap-2 overflow-auto border-slate-200 bg-slate-50 p-3 lg:flex lg:w-[190px] lg:flex-col lg:border-l`}>
            <span className="hidden text-xs font-medium lg:block">
              Product Images ({images.length})
            </span>
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                aria-label={`View image ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                onClick={() => setIndex(i)}
                className="h-16 w-[72px] shrink-0 border border-slate-200 bg-white p-1 aria-current:border-blue-700"
              >
                <img src={src} alt="" loading="lazy" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
};

const API_ASSET_ORIGIN = "https://api.mobilesx.in";
const SITE_ORIGIN = "https://mobilesx.in";

const Smartphones = ({ onlyUpcoming = false } = {}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const deviceContext = useDevice({
    resources: ["brands"],
  });
  const pathname = onlyUpcoming ? "/smartphones/upcoming" : location.pathname.replace(/\/+$/, "").toLowerCase();
  const listing = useMemo(() =>
    readListing(pathname, location.search) || readListing("/smartphones", location.search),
    [pathname, location.search]);
  const { feed: listFilter, searchQuery, sortBy } = listing;
  const endpoint = {
    new: "/public/new/smartphones",
    trending: "/public/trending/smartphones?limit=120",
    upcoming: "/public/upcoming/smartphones",
  }[listFilter] || "/smartphones";
  // A paged response in the shared store cannot answer catalogue-wide filters.
  const url = buildApiUrl(endpoint, CATALOG_API_BASE_URL);
  const [response, setResponse] = useState(() => ({ url, data: readPreloadedApiResponse(url) }));
  const data = response.url === url ? response.data : null;
  const feedFailed = response.url === url && response.failed;
  const loading = !data && !feedFailed;
  const [attempt, setAttempt] = useState(0);
  const retryFeed = () => {
    setResponse({ url, data: null });
    setAttempt(previous => previous + 1);
  };
  useEffect(() => {
    if (data) return;
    const cached = readPreloadedApiResponse(url);
    if (cached) {
      setResponse({ url, data: cached });
      return;
    }
    const controller = new AbortController();
    fetchPublicJson(url, { signal: controller.signal })
      .then(result => {
        if (!controller.signal.aborted) setResponse({ url, data: result });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResponse({ url, failed: true });
      });
    return () => controller.abort();
  }, [url, data, attempt]);

  const smartphonesForList = useMemo(() => {
    if (!data) return [];
    const rows = normalizeSmartphoneCollection(data, [listFilter || "smartphones", "smartphones"]);
    const seen = new Set();
    return rows.filter(row => {
      const key = createSmartphoneDetailPath(row.name || row.product_name || row.model);
      if (key === "/smartphones" || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [listFilter, data]);

  const filters = useMemo(() => {
    const labels = new Map(smartphonesForList.map(row => [normalizeSmartphoneListingSlug(row.brand), row.brand]));
    return {
      ...listing.filters,
      brand: listing.filters.brand.map(value => labels.get(value) || brandLabel(value)),
    };
  }, [listing, smartphonesForList]);
  const normalizedFeature = filters.additionalFeatures[0] || "";
  const normalizedBrandSlug = filters.brand.length === 1 ? normalizeSmartphoneListingSlug(filters.brand[0]) : "";
  const updateListing = (patch, replace = false) => {
    const next = listingUrl({ ...listing, filters, ...patch }, location.search, import.meta.env.MX_PHONE_COUNTS);
    if (next !== location.pathname + location.search)
      navigate(next, { replace, preventScrollReset: true, state: { smartphoneFilterChange: true } });
  };
  const setSearchQuery = value => updateListing({ searchQuery: value }, true);
  const setSortBy = value => updateListing({ sortBy: value });

  const [popularFeatureOrder, setPopularFeatureOrder] = useState([]);

  const phonesForFeatureList = smartphonesForList;

  useEffect(() => {
    let cancelled = false;
    const controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;

    (async () => {
      try {
        const data = await fetchPublicJson(
          "https://api.mobilesx.in/api/public/popular-features?deviceType=smartphone&days=7&limit=16",
          { signal: controller?.signal },
        );
        const order = Array.isArray(data?.results)
          ? data.results
              .map((r) => r.feature_id || r.featureId || r.id)
              .filter(Boolean)
          : [];
        if (!cancelled) {
          setPopularFeatureOrder(order);
        }
      } catch {
        // ignore popularity fetch errors
      }
    })();

    return () => {
      cancelled = true;
      try {
        controller?.abort?.();
      } catch {
        // ignore
      }
    };
  }, []);

  const popularFeatures = useMemo(() => {
    let base = computePopularSmartphoneFeatures(phonesForFeatureList, {
      limit: 0,
    });

    // Reorder by real user clicks (last 7 days) when available
    if (popularFeatureOrder && popularFeatureOrder.length) {
      const byId = new Map(base.map((f) => [f.id, f]));
      const ordered = [];
      for (const id of popularFeatureOrder) {
        if (!byId.has(id)) continue;
        ordered.push(byId.get(id));
        byId.delete(id);
      }
      ordered.push(...byId.values());
      base = ordered;
    }

    // Ensure current selection is visible even if it has 0 matching devices
    if (normalizedFeature && !base.some((f) => f.id === normalizedFeature)) {
      const def = SMARTPHONE_FEATURE_CATALOG.find(
        (f) => f.id === normalizedFeature,
      );
      if (def) base = [{ ...def, count: 0 }, ...base];
    }

    return base.slice(0, 16);
  }, [phonesForFeatureList, normalizedFeature, popularFeatureOrder]);

  const usesDedicatedRouteFeed = Boolean(listFilter);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!usesDedicatedRouteFeed) return;
    try {
      window.localStorage.setItem(
        ROUTE_FEED_CACHE_KEY,
        JSON.stringify(smartphonesForList || []),
      );
    } catch {
      // ignore cache failures
    }
  }, [usesDedicatedRouteFeed, smartphonesForList]);


  const { getLogo, getStore, getStoreLogo } = useStoreLogos();

  // Helper function to extract numeric price
  const extractNumericPrice = (price) => {
    if (!price || price === "NaN") return 0;
    const numeric = Number(String(price).replace(/[^0-9.]/g, ""));
    return isNaN(numeric) ? 0 : numeric;
  };

  const getLocalDateOnlyString = (value = new Date()) => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const normalizeDateOnlyString = (value) => {
    if (!value) return null;
    if (value instanceof Date) return getLocalDateOnlyString(value);
    const raw = String(value).trim();
    if (!raw) return null;
    const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    const dmyMatch = raw.match(/^(\d{1,2})[\s/-](\d{1,2})[\s/-](\d{4})$/);
    if (dmyMatch) {
      const day = String(Number(dmyMatch[1])).padStart(2, "0");
      const month = String(Number(dmyMatch[2])).padStart(2, "0");
      return `${dmyMatch[3]}-${month}-${day}`;
    }
    return getLocalDateOnlyString(raw);
  };

  const parseDateValue = (value) => {
    const dateOnly = normalizeDateOnlyString(value);
    if (!dateOnly) return null;
    const [year, month, day] = dateOnly.split("-").map(Number);
    const parsed = new Date(year, month - 1, day);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };

  const isFutureDateValue = (value) => {
    const dateOnly = normalizeDateOnlyString(value);
    const today = getLocalDateOnlyString();
    return Boolean(dateOnly && today && dateOnly > today);
  };

  const normalizeSaleStatus = (value) => {
    if (!value) return null;
    const text = String(value).trim().toLowerCase();
    if (!text) return null;
    if (/(sale[\s_-]?scheduled|upcoming|coming soon|expected)/i.test(text))
      return "sale_scheduled";
    if (/(sale[\s_-]?started|started)/i.test(text)) return "sale_started";
    if (/(store[\s_-]?pending|store[\s_-]?listing[\s_-]?pending)/i.test(text))
      return "store_pending";
    if (/(out[\s_-]?of[\s_-]?stock|sold[\s_-]?out)/i.test(text))
      return "out_of_stock";
    if (/(on sale|in stock|sale live|live)/i.test(text)) return "on_sale";
    if (/sale[\s_-]?live/i.test(text)) return "sale_live";
    if (/(sale[\s_-]?tbd|sale[\s_-]?ta|tbd)/i.test(text)) return "sale_tbd";
    return null;
  };

  const parseMarketPriceValue = (value) => {
    if (value == null || value === "") return null;
    const normalized = Number(String(value).replace(/[^0-9.]/g, ""));
    return Number.isFinite(normalized) && normalized > 0 ? normalized : null;
  };

  const hasStoreMarketSignal = (store) => {
    if (!store || typeof store !== "object") return false;
    return Boolean(
      parseMarketPriceValue(
        store.price ??
          store.current_price ??
          store.sale_price ??
          store.offer_price ??
          store.mrp,
      ) ||
      store.url ||
      store.store ||
      store.store_name ||
      store.storeName ||
      store.display_store_name ||
      store.sale_start_date ||
      store.saleStartDate ||
      store.sale_date ||
      store.saleDate ||
      store.available_from ||
      store.availableFrom,
    );
  };

  const getDeviceStoreRows = (device) => {
    const rows = [];

    if (Array.isArray(device?.storePrices)) rows.push(...device.storePrices);
    else if (Array.isArray(device?.store_prices))
      rows.push(...device.store_prices);

    if (device?.variant) return rows.filter(Boolean);
    const variants = Array.isArray(device?.variants) ? device.variants : [];
    variants.forEach((variant) => {
      if (Array.isArray(variant?.storePrices))
        rows.push(...variant.storePrices);
      else if (Array.isArray(variant?.store_prices))
        rows.push(...variant.store_prices);
    });

    return rows.filter(Boolean);
  };

  const hasLiveStoreSignal = (store) => {
    if (!store || typeof store !== "object") return false;
    if (
      isFutureDateValue(
        store.sale_start_date ||
          store.saleStartDate ||
          store.sale_date ||
          store.saleDate ||
          store.available_from ||
          store.availableFrom,
      )
    ) {
      return false;
    }

    const availabilityText = String(
      store?.availability_status ??
        store?.availabilityStatus ??
        store?.sale_status ??
        store?.saleStatus ??
        store?.cta_label ??
        store?.ctaLabel ??
        "",
    )
      .trim()
      .toLowerCase();

    if (store?.is_live === true || store?.isLive === true) return true;
    if (
      /(live|on sale|in stock|available|buy now|shop now)/i.test(
        availabilityText,
      )
    )
      return true;

    return Boolean(
      parseMarketPriceValue(
        store.price ??
          store.current_price ??
          store.sale_price ??
          store.offer_price ??
          store.mrp,
      ) ||
      String(
        store.url ||
          store.link ||
          store.affiliate_link ||
          store.affiliateUrl ||
          "",
      ).trim(),
    );
  };

  const isSpecScoreAllowed = (device = null) =>
    device?.allowSpecScore === true || device?.allow_spec_score === true;

  const toNumberOrNull = (value) => {
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  };

  const resolveDevicePolicy = (device) => {
    const stage = resolveLaunchStage(device);
    const allowCompareRaw =
      device?.allowCompare ?? device?.allow_compare ?? null;
    const allowCompare =
      typeof allowCompareRaw === "boolean" ? allowCompareRaw : false;
    const compareLimitRaw = toNumberOrNull(
      device?.compareLimit ?? device?.compare_limit,
    );
    const allowSpecScoreRaw =
      device?.allowSpecScore ?? device?.allow_spec_score ?? null;
    const competitorLimitRaw = toNumberOrNull(
      device?.competitorLimit ?? device?.competitor_limit,
    );

    return {
      stage,
      allowCompare,
      compareLimit: Number.isFinite(compareLimitRaw) ? compareLimitRaw : 0,
      competitorLimit: Number.isFinite(competitorLimitRaw)
        ? competitorLimitRaw
        : 0,
      allowSpecScore: allowSpecScoreRaw === true,
    };
  };

  const resolveSaleStartDate = (device) => {
    if (!device) return null;
    const direct =
      device.availableDate ||
      device.available_date ||
      device.predictedAvailableDate ||
      device.predicted_available_date ||
      device.saleStartDate ||
      device.sale_start_date ||
      device.saleDate ||
      device.sale_date ||
      null;
    const directDate = parseDateValue(direct);
    if (directDate) return directDate;

    const storePrices = Array.isArray(device.storePrices)
      ? device.storePrices
      : Array.isArray(device.store_prices)
        ? device.store_prices
        : [];
    const dates = storePrices
      .map((store) =>
        parseDateValue(
          store?.sale_start_date ||
            store?.saleStartDate ||
            store?.sale_date ||
            store?.saleDate ||
            store?.available_from ||
            store?.availableFrom ||
            null,
        ),
      )
      .filter(Boolean);
    if (dates.length) return dates.sort((a, b) => a - b)[0];

    const variants = Array.isArray(device.variants) ? device.variants : [];
    for (const variant of variants) {
      const variantDate = parseDateValue(
        variant?.sale_start_date ||
          variant?.saleStartDate ||
          variant?.sale_date ||
          variant?.saleDate ||
          null,
      );
      if (variantDate) return variantDate;
      const stores = Array.isArray(variant?.store_prices)
        ? variant.store_prices
        : Array.isArray(variant?.storePrices)
          ? variant.storePrices
          : [];
      for (const store of stores) {
        const storeDate = parseDateValue(
          store?.sale_start_date ||
            store?.saleStartDate ||
            store?.sale_date ||
            store?.saleDate ||
            store?.available_from ||
            store?.availableFrom ||
            null,
        );
        if (storeDate) return storeDate;
      }
    }
    return null;
  };

  const resolveLaunchStage = (device) => {
    if (!device) return null;
    const saleStartDate = resolveSaleStartDate(device);
    if (isFutureDateValue(saleStartDate)) return "upcoming";
    const hasStoreEntries =
      getDeviceStoreRows(device).some(hasStoreMarketSignal);
    if (!hasStoreEntries) return "upcoming";
    return "available";
  };

  const resolveSaleStage = (device) => {
    if (!device) return "sale_tbd";
    return (
      normalizeSaleStatus(
        device.saleStatusOverride || device.sale_status_override,
      ) ||
      normalizeSaleStatus(device.saleStatus || device.sale_status) ||
      normalizeSaleStatus(device.saleStatusText || device.sale_status_text) ||
      normalizeSaleStatus(
        device.availabilityStatus || device.availability_status,
      ) ||
      "sale_tbd"
    );
  };

  const resolveStoreStage = (device) => {
    if (!device) return "none";
    const storeRows = getDeviceStoreRows(device);
    if (isFutureDateValue(resolveSaleStartDate(device))) {
      return storeRows.some(hasStoreMarketSignal) ? "scheduled" : "none";
    }
    const explicitStage = String(
      device.storeStage ||
        device.store_stage ||
        device.storeStageOverride ||
        "",
    )
      .trim()
      .toLowerCase();
    if (explicitStage === "live") return "live";
    if (explicitStage === "listed" || explicitStage === "store_pending") {
      return "listed";
    }
    if (explicitStage === "none") return "none";
    if (storeRows.some(hasLiveStoreSignal)) return "live";
    if (storeRows.some(hasStoreMarketSignal)) return "listed";
    return "none";
  };

  const formatLaunchDate = (date) =>
    date
      ? date.toLocaleDateString("en-US", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "";

  const resolveLaunchDateLabel = (device) => {
    const typeText = String(
      device?.launchDateType ||
        device?.launch_date_type ||
        device?.launchStatus ||
        device?.launch_status ||
        "",
    ).toLowerCase();
    if (/confirm|official|announc/.test(typeText)) return "Launch date";
    if (/rumou?r|estimate|expect|predict/.test(typeText))
      return "Expected launch";
    return "Launch date";
  };

  const resolveUpcomingExpectedPriceMeta = (device) => {
    const numeric = extractNumericPrice(
      device?.expected_price ||
        device?.expectedPrice ||
        device?.manual_expected_price ||
        device?.manualExpectedPrice,
    );
    const source = String(
      device?.expected_price_source || device?.expectedPriceSource || "",
    )
      .trim()
      .toLowerCase();
    return { numeric, source };
  };

  const getRenderType = (device) => {
    const backendRenderType = String(
      device?.render_type || device?.renderType || "",
    )
      .trim()
      .toLowerCase();

    const saleStartDate = resolveSaleStartDate(device);
    if (isFutureDateValue(saleStartDate)) return "upcoming";
    if (backendRenderType === "released" || backendRenderType === "available") return "available";
    if (backendRenderType === "upcoming") return "upcoming";
    const storeRows = getDeviceStoreRows(device);
    const hasStoreEntries = storeRows.some(hasStoreMarketSignal);
    if (!hasStoreEntries) return "upcoming";
    if (saleStartDate) return "available";
    if (backendRenderType === "available") return "available";

    const launchStage = resolveLaunchStage(device);
    if (
      launchStage === "upcoming" ||
      launchStage === "rumored" ||
      launchStage === "announced"
    ) {
      return "upcoming";
    }
    const saleStage = resolveSaleStage(device);
    const storeStage = resolveStoreStage(device);

    if (
      storeStage === "live" ||
      saleStage === "on_sale" ||
      saleStage === "sale_live" ||
      saleStage === "out_of_stock" ||
      storeStage === "listed"
    ) {
      return "available";
    }

    return "available";
  };

  const getCompareLimitForDevices = (devices = []) =>
    (Array.isArray(devices) ? devices : []).reduce((limit, device) => {
      const policy = resolveDevicePolicy(device);
      const deviceLimit = Number.isFinite(policy.compareLimit)
        ? policy.compareLimit
        : limit;
      return Math.min(limit, deviceLimit);
    }, 4);

  const normalizeAssetUrl = (value) => {
    const raw = String(value || "").trim();
    if (!raw) return null;
    if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
    if (raw.startsWith("//")) return `https:${raw}`;
    if (raw.startsWith("/")) return `${API_ASSET_ORIGIN}${raw}`;
    if (/^(uploads|assets|images)\//i.test(raw)) {
      return `${API_ASSET_ORIGIN}/${raw.replace(/^\/+/, "")}`;
    }
    return raw;
  };

  const sortStoreRows = (stores = []) =>
    [...stores].sort(
      (a, b) => extractNumericPrice(a?.price) - extractNumericPrice(b?.price),
    );

  const getAvailabilityState = (stores) => {
    const normalizedStores = (Array.isArray(stores) ? stores : []).map(
      (store) => {
        return {
          ...store,
          cta_label: store?.cta_label || "Buy Now",
        };
      },
    );

    if (normalizedStores.length === 0) {
      return { stores: [], hiddenCount: 0, mode: "none" };
    }

    const hasStoreUrl = (value) => Boolean(String(value || "").trim());
    const liveStores = sortStoreRows(
      normalizedStores.filter((store) => hasStoreUrl(store?.url)),
    );
    if (liveStores.length > 0) {
      return {
        stores: liveStores,
        hiddenCount: Math.max(liveStores.length - 3, 0),
        mode: "live",
      };
    }

    return {
      stores: sortStoreRows(normalizedStores),
      hiddenCount: Math.max(normalizedStores.length - 3, 0),
      mode: "fallback",
    };
  };

  // Map API response to device format
  const mapApiToDevice = (apiDevice, idx) => {
    function toString(v) {
      if (v == null) return "";
      if (typeof v === "string") return v.trim();
      if (typeof v === "number" || typeof v === "boolean") return String(v);
      if (typeof v === "object") {
        const common = [
          "name",
          "title",
          "model",
          "label",
          "value",
          "processor",
          "chipset",
          "cpu",
          "gpu",
          "display",
          "brand",
          "size",
          "display_size",
          "displaySize",
          "type",
          "display_type",
          "displayType",
          "resolution",
          "display_resolution",
          "refresh_rate",
          "refreshRate",
          "hz",
          "rate",
          "ram",
          "storage",
          "battery",
          "capacity",
        ];
        for (const k of common) {
          if (v[k] == null) continue;
          if (k === "refresh_rate" || k === "refreshRate" || k === "hz") {
            const raw = v[k];
            const text =
              typeof raw === "number" || typeof raw === "boolean"
                ? String(raw)
                : String(raw || "").trim();
            return text ? (/hz/i.test(text) ? text : `${text} Hz`) : "";
          }
          return String(v[k]).trim();
        }
        const scalarValues = Object.values(v)
          .filter(
            (val) =>
              typeof val === "string" ||
              typeof val === "number" ||
              typeof val === "boolean",
          )
          .map((val) => String(val).trim())
          .filter(Boolean);
        if (scalarValues.length) return scalarValues.join(" ");
        return "";
      }
      return "";
    }
    const toNumber = (v) => {
      if (v == null || v === "") return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };
    // pick: choose first non-null, non-empty value
    const pick = (...vals) =>
      vals.find((v) => v != null && String(v).trim() !== "");
    const profileDisplay = {};

    // If this device already looks normalized (from Redux), return as-is to avoid double-normalization
    if (
      apiDevice &&
      apiDevice.productType === "smartphone" &&
      apiDevice.specs &&
      typeof apiDevice.specs === "object"
    ) {
      return { ...apiDevice };
    }
    // Images
    const images = apiDevice.images || [];

    // Normalize `variants` array: prefer `variant_id` as `id` so downstream
    // code can rely on `v.id` existing (API sometimes uses `variant_id`).
    const variants = Array.isArray(apiDevice.variants)
      ? apiDevice.variants.map((v) => ({
          ...v,
          id: v.id ?? v.variant_id ?? v.variantId,
        }))
      : [];

    // Aggregate store prices from variants -> store_prices
    let storePrices = [];
    if (variants.length > 0) {
      storePrices = variants.flatMap((v) => {
        const variantBase = v.base_price || v.basePrice || v.base;
        const prices = Array.isArray(v.store_prices)
          ? v.store_prices.map((sp) => {
              const storeName =
                sp.store_name || sp.store || sp.storeName || sp.storeName;
              return {
                ...sp,
                id: sp.id,
                variant_id: v.id,
                store: storeName,
                store_name: storeName,
                storeName: storeName,
                display_store_name:
                  sp.display_store_name || sp.displayStoreName || storeName,
                storeObj: getStore ? getStore(storeName) : null,
                // do not persist logo here â€” resolve at render time via getLogo()
                price: sp.price,
                url: sp.url || sp.url_link || sp.link,
                last_updated: sp.last_updated || sp.lastUpdated,
                cta_label: sp.cta_label || sp.ctaLabel || null,
                availability_status:
                  sp.availability_status || sp.availabilityStatus || null,
                sale_start_date:
                  sp.sale_start_date ||
                  sp.saleStartDate ||
                  sp.sale_date ||
                  null,
                sale_date: sp.sale_date || sp.saleDate || null,
                logo: normalizeAssetUrl(
                  sp.logo || sp.store_logo || sp.storeLogo || null,
                ),
              };
            })
          : [];
        // include variant base price if no store prices present for this variant
        if (prices.length === 0 && variantBase) {
          return [
            {
              id: `v-${v.id || "unknown"}`,
              variant_id: v.id,
              store: "Variant",
              price: variantBase,
            },
          ];
        }
        return prices;
      });
    }

    // If still empty, try top-level store_prices or variants fallback
    if (storePrices.length === 0) {
      if (Array.isArray(apiDevice.store_prices)) {
        storePrices = apiDevice.store_prices.map((sp) => {
          const storeName =
            sp.store_name || sp.store || sp.storeName || "Store";
          return {
            ...sp,
            id: sp.id,
            store: storeName,
            store_name: storeName,
            storeName: storeName,
            display_store_name:
              sp.display_store_name || sp.displayStoreName || storeName,
            storeObj: getStore ? getStore(storeName) : null,
            // resolve logo at render time via getLogo(storeName)
            price: sp.price,
            url: sp.url || sp.url_link || sp.link,
            cta_label: sp.cta_label || sp.ctaLabel || null,
            availability_status:
              sp.availability_status || sp.availabilityStatus || null,
            sale_start_date:
              sp.sale_start_date || sp.saleStartDate || sp.sale_date || null,
            sale_date: sp.sale_date || sp.saleDate || null,
            logo: normalizeAssetUrl(
              sp.logo || sp.store_logo || sp.storeLogo || null,
            ),
          };
        });
      }
    }

    // Compute numeric price as lowest available store price or variant/base price
    // Prefer variant base_price over store prices
    const variantBaseCandidates = variants.length
      ? variants
          .map((v) =>
            extractNumericPrice(v.base_price || v.basePrice || v.base),
          )
          .filter((n) => n > 0)
      : [];

    let numericPrice = 0;
    if (variantBaseCandidates.length > 0) {
      numericPrice = Math.min(...variantBaseCandidates);
    } else {
      const candidatePrices = storePrices
        .map((p) => extractNumericPrice(p.price))
        .filter((n) => n > 0);
      numericPrice = candidatePrices.length ? Math.min(...candidatePrices) : 0;
    }
    const serverBestPriceRaw = pick(
      toString(apiDevice.best_price),
      toString(apiDevice.bestPrice),
      toString(apiDevice.lowest_price),
      toString(apiDevice.lowestPrice),
      "",
    );
    const serverBestPriceNumeric = extractNumericPrice(serverBestPriceRaw);
    if (serverBestPriceNumeric > 0) {
      numericPrice = serverBestPriceNumeric;
    }
    const expectedPriceRaw = pick(
      apiDevice.expected_price,
      apiDevice.expectedPrice,
      apiDevice.manual_expected_price,
      apiDevice.manualExpectedPrice,
      "",
    );
    const expectedPriceNumeric = extractNumericPrice(expectedPriceRaw);
    const expectedPriceSource = pick(
      toString(apiDevice.expected_price_source),
      toString(apiDevice.expectedPriceSource),
      "",
    );
    const expectedPriceBasis = pick(
      toString(apiDevice.expected_price_basis),
      toString(apiDevice.expectedPriceBasis),
      "",
    );
    const expectedPriceConfidence = pick(
      toString(apiDevice.expected_price_confidence),
      toString(apiDevice.expectedPriceConfidence),
      "",
    );
    const originalPriceNumeric = extractNumericPrice(
      apiDevice.original_price || apiDevice.originalPrice,
    );
    const startingPriceNumeric = extractNumericPrice(
      apiDevice.starting_price || apiDevice.startingPrice,
    );
    const priceSource = pick(
      toString(apiDevice.price_source),
      toString(apiDevice.priceSource),
      "",
    );

    const numericBattery = getBatteryMah(apiDevice);
    const batteryRaw = numericBattery ? numericBattery + " mAh" : profileDisplay.battery;

    const formatHz = (val) => {
      if (val == null) return "";
      const raw =
        typeof val === "number" || typeof val === "boolean"
          ? String(val)
          : String(val || "").trim();
      if (!raw) return "";
      return /hz/i.test(raw) ? raw : `${raw} Hz`;
    };

    // Refresh rate
    const refreshRate = formatHz(
      apiDevice.display?.refresh_rate?.maximum_hz ||
        apiDevice.display?.refresh_rate ||
        apiDevice.display?.refreshRate ||
        profileDisplay.refresh_rate ||
        "",
    );

    // Network support (5G / 4G) â€” keep this human-readable for filters/UI
    const networkSupport = getNetworkGeneration(apiDevice);

    // Camera count and details - prefer structured `camera.rear_camera` if present
    const cam = apiDevice.camera || apiDevice.cameras || {};
    let cameraCount = 0;
    const cameraDetails = [];
    if (cam.rear_camera && typeof cam.rear_camera === "object") {
      const rear = cam.rear_camera;
      if (rear.main) {
        cameraCount += 1;
        cameraDetails.push(
          `${rear.main?.resolution || rear.main?.megapixels || ""}`.trim(),
        );
      }
      if (rear.ultra_wide) {
        cameraCount += 1;
        cameraDetails.push(
          `${rear.ultra_wide?.resolution || rear.ultra_wide?.megapixels || ""}`.trim(),
        );
      }
      if (rear.periscope_telephoto) {
        cameraCount += 1;
        cameraDetails.push(
          `${rear.periscope_telephoto?.zoom ? `${rear.periscope_telephoto.zoom} ` : ""}${rear.periscope_telephoto?.resolution || rear.periscope_telephoto?.megapixels || ""}`.trim(),
        );
      }
    } else {
      const cameraFields = [
        "main_camera_megapixels",
        "telephoto_camera_megapixels",
        "ultrawide_camera_megapixels",
        "front_camera_megapixels",
        "main_camera",
        "front_camera",
      ];
      cameraCount = cameraFields.reduce(
        (acc, k) =>
          cam && (cam[k] || cam[k.replace(/_megapixels$/, "")]) ? acc + 1 : acc,
        0,
      );
    }

    // Rear camera specific resolutions (safe extraction)
    const rearMainRes =
      cam?.rear_camera?.main?.resolution ||
      cam?.rear_camera?.main?.megapixels ||
      "";
    const periscopeZoom =
      cam?.rear_camera?.periscope_telephoto?.zoom ||
      cam?.periscope_telephoto?.zoom ||
      "";
    // Use only rear main resolution for the concise camera display
    const rearCameraResolution = [rearMainRes].filter(Boolean).join(" + ");
    if (!cameraCount) {
      const topCount =
        parseInt(
          apiDevice.camera_count ||
            apiDevice.cameraCount ||
            apiDevice.number_of_cameras ||
            apiDevice.cameras_count ||
            0,
          10,
        ) || 0;
      cameraCount = topCount;
    }

    // Storage and RAM options from variants or performance
    const variantStorages = variants.length
      ? [...new Set(variants.map((v) => v.storage).filter(Boolean))]
      : [];
    const storageStr =
      variantStorages.length > 0
        ? variantStorages.join(" / ")
        : apiDevice.performance?.ROM_storage ||
          apiDevice.performance?.rom ||
          apiDevice.performance?.storage ||
          profileDisplay.storage ||
          "";

    const variantRams = variants.length
      ? [...new Set(variants.map((v) => v.ram).filter(Boolean))]
      : [];
    const ramStr =
      variantRams.length > 0
        ? variantRams.join(" / ")
        : apiDevice.performance?.ram || profileDisplay.ram || "";

    // build safe display string
    const displayStr =
      typeof apiDevice.display === "string"
        ? apiDevice.display
        : `${apiDevice.display?.size || profileDisplay.display_size || ""} ${apiDevice.display?.type || ""}`.trim();

    const processorCandidate = pick(
      toString(apiDevice.processor),
      toString(apiDevice.cpu),
      toString(apiDevice.performance?.processor),
      toString(apiDevice.performance?.chipset),
      toString(apiDevice.performance?.cpu?.name),
      profileDisplay.processor,
    );

    const ramCandidate = pick(
      toString(ramStr),
      toString(apiDevice.performance?.ram),
    );

    const storageCandidate = pick(
      toString(storageStr),
      toString(apiDevice.performance?.ROM_storage),
      toString(apiDevice.performance?.rom),
      toString(apiDevice.performance?.storage),
    );

    // Prefer structured rear_camera details (keep `resolution` field),
    // fall back to common flat camera fields or string shapes.
    let cameraCandidate = "";
    let frontStr = "";
    if (Array.isArray(cameraDetails) && cameraDetails.length > 0) {
      const front = cam.front_camera || cam.front || cam.frontCamera || null;
      if (front) {
        const fRes = front?.resolution || front?.megapixels || "";
        frontStr = `${fRes || ""}`.trim();
      }
      cameraCandidate = frontStr
        ? `${cameraDetails.join(" | ")} | Front: ${frontStr}`
        : cameraDetails.join(" | ");
    } else {
      cameraCandidate = pick(
        typeof cam === "string"
          ? toString(cam)
          : toString(cam.main_camera_megapixels) ||
              toString(cam.main_camera) ||
              toString(cam.primary),
        profileDisplay.main_camera,
      );
    }

    // Detect if this device advertises AI capabilities in common fields
    const detectAiPhone = () => {
      if (
        apiDevice.is_ai ||
        apiDevice.ai_phone ||
        apiDevice.isAi ||
        apiDevice.ai
      )
        return true;
      const candidates = [
        apiDevice.features,
        apiDevice.tags,
        apiDevice.keywords,
        apiDevice.ai_features,
        apiDevice.performance?.ai_features,
        apiDevice.camera?.ai,
        apiDevice.camera?.ai_features,
        apiDevice.description,
        apiDevice.summary,
      ];
      for (const c of candidates) {
        if (!c) continue;
        if (Array.isArray(c) && c.some((x) => /ai/i.test(String(x))))
          return true;
        if (typeof c === "string" && /\bai\b/i.test(c)) return true;
      }
      try {
        if (/\bai\b/i.test(JSON.stringify(cam || {}))) return true;
      } catch { /* Ignore non-serializable camera details. */ }
      return false;
    };
    const isAiPhone = detectAiPhone();

    const specScoreRaw = toNumber(
      apiDevice.spec_score ?? apiDevice.specScore ?? null,
    );
    const overallScoreRaw = toNumber(
      apiDevice.overall_score ?? apiDevice.overallScore ?? null,
    );
    const hookScoreRaw = toNumber(
      apiDevice.hook_score ??
        apiDevice.hookScore ??
        apiDevice.Hookss_score ??
        apiDevice.HookssScore ??
        null,
    );
    const overallScoreDisplay = toNumber(
      apiDevice.spec_score_v2_display_80_98 ??
        apiDevice.specScoreV2Display8098 ??
        apiDevice.overall_score_v2_display_80_98 ??
        apiDevice.overallScoreV2Display8098 ??
        apiDevice.spec_score_display ??
        apiDevice.specScoreDisplay ??
        apiDevice.overall_score_display ??
        apiDevice.overallScoreDisplay,
    );

    const baseDevice = {
      id: pick(
        apiDevice.id,
        apiDevice.product_id,
        apiDevice.productId,
        idx + 1,
      ),
      productId: pick(
        apiDevice.id,
        apiDevice.product_id,
        apiDevice.productId,
        idx + 1,
      ),
      productType: "smartphone",
      name: pick(toString(apiDevice.name), toString(apiDevice.model), "") || "",
      model: toString(apiDevice.model) || "",
      description: pick(
        toString(apiDevice.description),
        toString(apiDevice.summary),
        "",
      ),
      summary: pick(
        toString(apiDevice.summary),
        toString(apiDevice.description),
        "",
      ),
      brand: pick(
        toString(apiDevice.brand_name),
        toString(apiDevice.brand),
        "",
      ),
      brandLogo: normalizeAssetUrl(
        pick(
          toString(apiDevice.brand_logo),
          toString(apiDevice.brandLogo),
          toString(apiDevice.brand_image),
          toString(apiDevice.brandImage),
          toString(apiDevice.brand_logo_url),
          toString(apiDevice.brandLogoUrl),
          toString(apiDevice.logo_url),
          toString(apiDevice.logo),
          toString(apiDevice.brand?.logo),
          "",
        ),
      ),
      brandLogoUrl: normalizeAssetUrl(
        pick(
          toString(apiDevice.brand_logo_url),
          toString(apiDevice.brandLogoUrl),
          toString(apiDevice.brand_logo),
          toString(apiDevice.brandLogo),
          toString(apiDevice.brand_image),
          toString(apiDevice.brandImage),
          toString(apiDevice.logo_url),
          toString(apiDevice.logo),
          toString(apiDevice.brand?.logo),
          "",
        ),
      ),
      brandWebsite: pick(
        toString(apiDevice.brand_website),
        toString(apiDevice.brandWebsite),
        toString(apiDevice.brand_url),
        toString(apiDevice.brandUrl),
        "",
      ),
      launchStatus: pick(
        toString(apiDevice.launch_status),
        toString(apiDevice.launchStatus),
        "",
      ),
      launchStatusOverride: pick(
        toString(apiDevice.launch_status_override),
        toString(apiDevice.launchStatusOverride),
        "",
      ),
      saleStatusOverride: pick(
        toString(apiDevice.sale_status_override),
        toString(apiDevice.saleStatusOverride),
        "",
      ),
      saleStatus: pick(
        toString(apiDevice.sale_status),
        toString(apiDevice.saleStatus),
        "",
      ),
      saleStatusText: pick(
        toString(apiDevice.sale_status_text),
        toString(apiDevice.saleStatusText),
        "",
      ),
      trendBadge: pick(
        toString(apiDevice.trend_badge),
        toString(apiDevice.trendBadge),
        toString(apiDevice.trend_label),
        toString(apiDevice.trendLabel),
        "",
      ),
      availabilityStatus: pick(
        toString(apiDevice.availability_status),
        toString(apiDevice.availabilityStatus),
        "",
      ),
      storeStage: pick(
        toString(apiDevice.store_stage),
        toString(apiDevice.storeStage),
        "",
      ),
      storeStageOverride: pick(
        toString(apiDevice.store_stage_override),
        toString(apiDevice.storeStageOverride),
        "",
      ),
      render_type: pick(
        toString(apiDevice.render_type),
        toString(apiDevice.renderType),
        "",
      ),
      renderType: pick(
        toString(apiDevice.renderType),
        toString(apiDevice.render_type),
        "",
      ),
      display_status: pick(
        toString(apiDevice.display_status),
        toString(apiDevice.displayStatus),
        "",
      ),
      displayStatus: pick(
        toString(apiDevice.displayStatus),
        toString(apiDevice.display_status),
        "",
      ),
      launchDateType: pick(
        toString(apiDevice.launch_date_type),
        toString(apiDevice.launchDateType),
        "",
      ),
      priceConfidence: pick(
        toString(apiDevice.price_confidence),
        toString(apiDevice.priceConfidence),
        "",
      ),
      original_price: originalPriceNumeric > 0 ? originalPriceNumeric : "",
      originalPrice: originalPriceNumeric > 0 ? originalPriceNumeric : "",
      starting_price: startingPriceNumeric > 0 ? startingPriceNumeric : "",
      startingPrice: startingPriceNumeric > 0 ? startingPriceNumeric : "",
      price_source: priceSource,
      priceSource: priceSource,
      expected_price: expectedPriceNumeric > 0 ? expectedPriceNumeric : "",
      expectedPrice: expectedPriceNumeric > 0 ? expectedPriceNumeric : "",
      expected_price_source: expectedPriceSource,
      expectedPriceSource: expectedPriceSource,
      expected_price_basis: expectedPriceBasis,
      expectedPriceBasis: expectedPriceBasis,
      expected_price_confidence: expectedPriceConfidence,
      expectedPriceConfidence: expectedPriceConfidence,
      price_is_expected:
        apiDevice.price_is_expected === true ||
        apiDevice.priceIsExpected === true ||
        expectedPriceNumeric > 0,
      priceIsExpected:
        apiDevice.priceIsExpected === true ||
        apiDevice.price_is_expected === true ||
        expectedPriceNumeric > 0,
      price_is_estimated:
        apiDevice.price_is_estimated === true ||
        apiDevice.priceIsEstimated === true ||
        expectedPriceSource === "algorithm",
      priceIsEstimated:
        apiDevice.priceIsEstimated === true ||
        apiDevice.price_is_estimated === true ||
        expectedPriceSource === "algorithm",
      specConfidence: pick(
        toString(apiDevice.spec_confidence),
        toString(apiDevice.specConfidence),
        "",
      ),
      allowCompare:
        typeof apiDevice.allow_compare === "boolean"
          ? apiDevice.allow_compare
          : typeof apiDevice.allowCompare === "boolean"
            ? apiDevice.allowCompare
            : null,
      allowCompetitors:
        typeof apiDevice.allow_competitors === "boolean"
          ? apiDevice.allow_competitors
          : typeof apiDevice.allowCompetitors === "boolean"
            ? apiDevice.allowCompetitors
            : null,
      compareLimit: toNumber(
        apiDevice.compare_limit ?? apiDevice.compareLimit ?? null,
      ),
      competitorLimit: toNumber(
        apiDevice.competitor_limit ?? apiDevice.competitorLimit ?? null,
      ),
      allowSpecScore:
        typeof apiDevice.allow_spec_score === "boolean"
          ? apiDevice.allow_spec_score
          : typeof apiDevice.allowSpecScore === "boolean"
            ? apiDevice.allowSpecScore
            : null,
      saleStartDate: pick(
        toString(apiDevice.available_date),
        toString(apiDevice.availableDate),
        toString(apiDevice.predicted_available_date),
        toString(apiDevice.predictedAvailableDate),
        toString(apiDevice.sale_start_date),
        toString(apiDevice.saleStartDate),
        toString(apiDevice.sale_date),
        toString(apiDevice.saleDate),
        toString(apiDevice.first_sale_date),
        toString(apiDevice.firstSaleDate),
        "",
      ),
      availableDate: pick(
        toString(apiDevice.available_date),
        toString(apiDevice.availableDate),
        toString(apiDevice.sale_start_date),
        toString(apiDevice.saleStartDate),
        toString(apiDevice.predicted_available_date),
        toString(apiDevice.predictedAvailableDate),
        "",
      ),
      predictedAvailableDate: pick(
        toString(apiDevice.predicted_available_date),
        toString(apiDevice.predictedAvailableDate),
        "",
      ),
      availableDateLabel: pick(
        toString(apiDevice.available_date_label),
        toString(apiDevice.availableDateLabel),
        "",
      ),
      spec_score: specScoreRaw,
      ranking_score: toNumber(
        apiDevice.ranking_score ?? apiDevice.rankingScore ?? null,
      ),
      ranking_score_source: pick(
        toString(apiDevice.ranking_score_source),
        toString(apiDevice.rankingScoreSource),
        "",
      ),
      hook_score: hookScoreRaw,
      hookScore: hookScoreRaw,
      spec_score_v2_raw: toNumber(
        apiDevice.spec_score_v2_raw ?? apiDevice.specScoreV2Raw ?? null,
      ),
      spec_score_v2: toNumber(
        apiDevice.spec_score_v2 ?? apiDevice.specScoreV2 ?? null,
      ),
      spec_score_source: pick(
        toString(apiDevice.spec_score_source),
        toString(apiDevice.specScoreSource),
        "",
      ),
      spec_score_v2_source: pick(
        toString(apiDevice.spec_score_v2_source),
        toString(apiDevice.specScoreV2Source),
        "",
      ),
      overall_score: overallScoreRaw,
      overall_score_display:
        overallScoreDisplay != null ? overallScoreDisplay : overallScoreRaw,
      price: numericPrice > 0 ? `₹ ${numericPrice.toLocaleString()}` : "",
      numericPrice: numericPrice,
      rating: parseFloat(apiDevice.rating) || 0,
      reviews:
        apiDevice.reviews && typeof apiDevice.reviews === "number"
          ? `${apiDevice.reviews} reviews`
          : apiDevice.reviews || "",
      image: images[0] || "",
      images: images,
      bestPrice:
        serverBestPriceNumeric > 0
          ? `₹ ${serverBestPriceNumeric.toLocaleString()}`
          : numericPrice > 0
            ? `₹ ${numericPrice.toLocaleString()}`
            : "",
      bestPriceValue:
        serverBestPriceNumeric > 0
          ? serverBestPriceNumeric
          : numericPrice > 0
            ? numericPrice
            : null,
      specs: {
        display: pick(toString(displayStr), toString(apiDevice.display), ""),
        processor: pick(processorCandidate, toString(apiDevice.processor), ""),
        ram: pick(ramCandidate, toString(apiDevice.performance?.ram), ""),
        storage: pick(
          storageCandidate,
          toString(apiDevice.performance?.storage),
          "",
        ),
        camera: pick(cameraCandidate, toString(cameraCandidate), ""),
        rearCameraResolution: pick(rearCameraResolution, ""),
        isAiPhone: isAiPhone,
        periscopeZoom: pick(periscopeZoom, ""),
        frontCameraResolution: pick(frontStr, ""),
        battery: pick(
          toString(batteryRaw),
          numericBattery > 0 ? `${numericBattery} mAh` : null,
          "",
        ),
        os: pick(
          toString(apiDevice.performance?.operating_system),
          toString(apiDevice.performance?.operatingSystem),
          toString(apiDevice.performance?.os),
          "",
        ),
        refreshRate: pick(toString(refreshRate), ""),
        network: pick(toString(networkSupport), ""),
        cameraCount: cameraCount || 0,
      },
      numericBattery: numericBattery,
      // preserve raw nested fields so feature-filtering can inspect original shapes
      battery: apiDevice.battery ?? apiDevice.battery_raw ?? null,
      camera: apiDevice.camera ?? apiDevice.cameras ?? null,
      performance: apiDevice.performance ?? apiDevice.perf ?? null,
      connectivity:
        apiDevice.connectivity ??
        apiDevice.connectivity_network ??
        apiDevice.connectivityNetwork ??
        null,
      network:
        apiDevice.network ??
        apiDevice.connectivity ??
        apiDevice.connectivity_network ??
        null,
      build_design: apiDevice.build_design ?? apiDevice.design ?? null,
      sensors: apiDevice.sensors ?? apiDevice.sensor ?? null,
      display: apiDevice.display ?? null,
      category: apiDevice.category ?? apiDevice.product_type ?? null,
      launchDate: pick(toString(apiDevice.launch_date), ""),
      createdAt: pick(
        toString(apiDevice.created_at),
        toString(apiDevice.createdAt),
        "",
      ),
      storePrices: storePrices,
      variants: variants,
    };
    baseDevice.launchStatus = resolveLaunchStage(baseDevice);
    baseDevice.saleStatus = resolveSaleStage(baseDevice);
    baseDevice.storeStatus = resolveStoreStage(baseDevice);
    if (!isSpecScoreAllowed(baseDevice)) {
      baseDevice.allowSpecScore = false;
      baseDevice.spec_score_v2_raw = null;
      baseDevice.spec_score_v2 = null;
      baseDevice.spec_score = null;
      baseDevice.hook_score = null;
      baseDevice.hookScore = null;
      baseDevice.overall_score = null;
      baseDevice.overall_score_display = null;
    }
    return baseDevice;
  };

  const devices = smartphonesForList.map((source, index) => ({
    ...mapApiToDevice(source, index),
    source,
  }));

  // Aggregate all variants across smartphones (supports variants array or singular variant)
  const allVariants = devices.flatMap((device) =>
    Array.isArray(device?.variants) ? device.variants : [],
  );
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState({});

  const getSmartphoneProductKey = (device) =>
    String(
      device?.productId ??
        device?.product_id ??
        device?.baseId ??
        device?.variantProductKey ??
        device?.id ??
        device?.model ??
        "",
    );

  const getVariantIdentity = (variant, variantIndex = 0) =>
    String(
      variant?.variant_id ??
        variant?.id ??
        variant?.variantId ??
        `variant-${variantIndex}`,
    );

  const resolveVariantCardData = (device, variant, variantIndex = 0) => {
    const rawVariantStorePrices = Array.isArray(variant?.store_prices)
      ? variant.store_prices
      : Array.isArray(variant?.storePrices)
        ? variant.storePrices
        : [];
    const mappedVariantStores = rawVariantStorePrices.map((sp) => {
      const storeName = sp.store_name || sp.store || sp.storeName || "Store";
      return {
        ...sp,
        id: sp.id,
        store: storeName,
        store_name: storeName,
        storeName: storeName,
        display_store_name:
          sp.display_store_name || sp.displayStoreName || storeName,
        storeObj: getStore ? getStore(storeName) : null,
        price: sp.price,
        url: sp.url || sp.url_link || sp.link,
        cta_label: sp.cta_label || sp.ctaLabel || null,
        availability_status:
          sp.availability_status || sp.availabilityStatus || null,
        sale_start_date:
          sp.sale_start_date || sp.saleStartDate || sp.sale_date || null,
        sale_date: sp.sale_date || sp.saleDate || null,
        logo: normalizeAssetUrl(
          sp.logo || sp.store_logo || sp.storeLogo || null,
        ),
      };
    });

    const variantBaseNumeric = extractNumericPrice(
      variant?.base_price || variant?.basePrice || variant?.base,
    );
    const variantStoreNumericPrices = mappedVariantStores
      .map((p) => extractNumericPrice(p.price))
      .filter((n) => n > 0);
    const lowestVariantStorePrice =
      variantStoreNumericPrices.length > 0
        ? Math.min(...variantStoreNumericPrices)
        : 0;
    let resolvedNumericPrice = 0;
    if (lowestVariantStorePrice > 0)
      resolvedNumericPrice = lowestVariantStorePrice;
    else if (variantBaseNumeric > 0) resolvedNumericPrice = variantBaseNumeric;
    else if (device.variants.length === 1 && device.numericPrice > 0)
      resolvedNumericPrice = device.numericPrice;

    const priceDisplay =
      resolvedNumericPrice > 0
        ? `₹ ${resolvedNumericPrice.toLocaleString()}`
        : "";
    const variantRam = variant?.ram || variant?.RAM || "";
    const variantStorage =
      variant?.storage ||
      variant?.storage_capacity ||
      variant?.ROM ||
      variant?.rom ||
      "";
    const variantId = getVariantIdentity(variant, variantIndex);
    const variantLabel =
      [variantRam, variantStorage].filter(Boolean).join(" / ") ||
      `Variant ${variantIndex + 1}`;
    const variantSaleStartDate =
      variant?.sale_start_date ||
      variant?.saleStartDate ||
      variant?.sale_date ||
      variant?.saleDate ||
      variant?.first_sale_date ||
      variant?.firstSaleDate ||
      device.saleStartDate ||
      null;
    return {
      variant,
      variantId,
      variantIndex,
      label: variantLabel,
      ram: variantRam,
      storage: variantStorage,
      storePrices: mappedVariantStores,
      price: priceDisplay,
      numericPrice: resolvedNumericPrice,
      saleStartDate: variantSaleStartDate,
    };
  };

  const getDefaultVariantOption = (options) => {
    if (!options.length) return null;
    const pricedOptions = options.filter((option) => option.numericPrice > 0);
    if (!pricedOptions.length) return options[0];
    return pricedOptions.reduce((best, option) =>
      option.numericPrice < best.numericPrice ? option : best,
    );
  };

  // Build one product card and let the card switch RAM/storage dynamically.
  const variantCards = devices.map(device => ({
    ...device,
    id: device.id + "-product",
    variantProductKey: getSmartphoneProductKey(device),
    variantOptions: (device.variants || []).map((variant, index) =>
      resolveVariantCardData(device, variant, index)),
  }));

  function selectMatchingVariant(device, range = filters.priceRange) {
    if (!device.variantOptions.length) {
      return matchesVariant({ ...device.specs, numericPrice: device.numericPrice }, filters, range)
        ? device : null;
    }
    const variantOptions = device.variantOptions.filter(option => matchesVariant(option, filters, range));
    if (!variantOptions.length) return null;
    const productKey = device.variantProductKey;
    const selectedVariantId = selectedVariantByProduct[productKey];
    const selectedOption =
      variantOptions.find(
        (option) => String(option.variantId) === String(selectedVariantId),
      ) || getDefaultVariantOption(variantOptions);

    return {
      ...device,
      variantIndex: selectedOption?.variantIndex ?? 0,
      selectedVariantIndex: selectedOption?.variantIndex ?? 0,
      selectedVariantId: selectedOption?.variantId ?? null,
      variant: selectedOption?.variant ?? null,
      variantOptions,
      specs: {
        ...device.specs,
        ram: selectedOption.ram || (device.variants.length === 1 ? device.specs.ram : ""),
        storage: selectedOption.storage || (device.variants.length === 1 ? device.specs.storage : ""),
      },
      storePrices: selectedOption?.storePrices || [],
      price: selectedOption.price,
      numericPrice: selectedOption.numericPrice,
      saleStartDate: selectedOption?.saleStartDate || device.saleStartDate,
      cardTitle: device.name || device.model || "Unnamed",
    };
  }

  // Unique filter lists derived from all variants
  const uniqueRams = [
    ...new Set(
      allVariants.flatMap((v) => extractMemoryFilterLabels(v?.ram, "GB")),
    ),
  ];
  const uniqueStorage = [
    ...new Set(
      allVariants.flatMap((v) => extractMemoryFilterLabels(v?.storage, "GB")),
    ),
  ];
  // Sort ram and storage options (numeric-aware)
  uniqueRams.sort(compareMemoryFilterLabels);
  const parseStorageValue = (s) => {
    if (!s) return 0;
    const str = normalizeMemoryFilterLabel(s, "GB").toUpperCase();
    if (str.includes("TB")) return parseFloat(str) * 1024;
    return parseInt(str.replace(/[^0-9]/g, "")) || 0;
  };
  uniqueStorage.sort((a, b) => parseStorageValue(a) - parseStorageValue(b));

  const MIN_PRICE = 0;
  // Helper functions for individual options
  const extractIndividualRamOptions = (devices) => {
    const allRamValues = devices.flatMap((device) => {
      const ram = device.specs.ram;
      if (!ram) return [];
      return extractMemoryFilterLabels(ram, "GB");
    });

    // Remove duplicates and sort by numeric value
    const uniqueRams = [...new Set(allRamValues)].sort(
      compareMemoryFilterLabels,
    );

    return uniqueRams.length > 0
      ? uniqueRams
      : ["4 GB", "6 GB", "8 GB", "12 GB", "16 GB"];
  };

  const extractIndividualStorageOptions = (devices) => {
    const allStorageValues = devices.flatMap((device) => {
      const storage = device.specs.storage;
      if (!storage) return [];
      return extractMemoryFilterLabels(storage, "GB");
    });

    // Remove duplicates and sort by numeric value
    const uniqueStorages = [...new Set(allStorageValues)].sort((a, b) => {
      // Handle TB values by converting to GB for comparison
      const getValueInGB = (str) => {
        if (str.includes("TB")) {
          return parseInt(str) * 1024;
        }
        return parseInt(str);
      };
      return getValueInGB(a) - getValueInGB(b);
    });

    return uniqueStorages.length > 0
      ? uniqueStorages
      : ["64 GB", "128 GB", "256 GB", "512 GB", "1 TB"];
  };

  // Get individual options (use variant-derived unique lists)
  const ramOptions =
    uniqueRams.length > 0 ? uniqueRams : extractIndividualRamOptions(devices);
  const storageOptions =
    uniqueStorage.length > 0
      ? uniqueStorage
      : extractIndividualStorageOptions(devices);

  const BATTERY_FEATURES = [
    {
      id: "5000mah-plus",
      label: "5000 mAh+ Battery",
      type: "capacity",
      min: 5000,
      icon: FaBatteryFull,
    },
    {
      id: "6000mah-plus",
      label: "6000 mAh+ Battery",
      type: "capacity",
      min: 6000,
      icon: FaBatteryFull,
    },
    {
      id: "7000mah-plus",
      label: "7000 mAh+ Battery",
      type: "capacity",
      min: 7000,
      icon: FaBatteryFull,
    },
    {
      id: "fast-charge-33w-plus",
      label: "33W+ Fast Charging",
      type: "fastCharge",
      min: 33,
      icon: FaBatteryFull,
    },
    {
      id: "fast-charge-65w-plus",
      label: "65W+ Fast Charging",
      type: "fastCharge",
      min: 65,
      icon: FaBatteryFull,
    },
    {
      id: "wireless-charging",
      label: "Wireless Charging",
      type: "wireless",
      icon: FaBatteryFull,
    },
  ];

  const matchesBatteryFeature = (device, feature) => {
    if (!feature) return false;
    if (feature.type === "capacity") {
      const capacity = getBatteryMah(device) || 0;
      return capacity >= feature.min;
    }
    if (feature.type === "fastCharge") {
      const watts = getFastChargeWatt(device) || 0;
      return watts >= feature.min;
    }
    if (feature.type === "wireless") {
      return hasWirelessCharging(device);
    }
    return false;
  };

  const getProcessorBrand = (processorStr = "") => {
    const p = String(processorStr).toLowerCase();
    if (!p) return "Other";
    if (p.includes("snapdragon")) return "Snapdragon";
    if (p.includes("mediatek") || p.includes("dimensity")) return "MediaTek";
    if (p.includes("apple") || p.includes("a-series") || /\ba\d{1,2}\b/.test(p))
      return "Apple";
    if (p.includes("exynos")) return "Exynos";
    if (p.includes("kirin")) return "Kirin";
    return "Other";
  };

  const getProcessorOptions = (devices) => {
    const all = devices.map((d) => getProcessorBrand(d.specs.processor));
    return [...new Set(all)].filter(Boolean);
  };

  const getRefreshRateOptions = devices => {
    const rates = new Set(devices.map(getRefreshRateHz).filter(Boolean));
    return [...rates].sort((a, b) => b - a).map(rate => rate + "Hz");
  };

  const parseCameraMpForFilter = (value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    const text = String(value || "").trim();
    if (!text) return null;
    const mpMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:mp|megapixel)/i);
    const plainMatch = text.match(/^(\d+(?:\.\d+)?)$/);
    const match = mpMatch || plainMatch;
    if (!match) return null;
    const parsed = Number(match[1]);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  };

  const maxCameraMp = (...values) => {
    const numbers = values
      .flat()
      .map((value) => parseCameraMpForFilter(value))
      .filter((value) => Number.isFinite(value) && value > 0);
    return numbers.length ? Math.max(...numbers) : null;
  };

  const lensCameraMp = (lens) => {
    if (!lens) return null;
    if (typeof lens !== "object") return parseCameraMpForFilter(lens);
    return maxCameraMp(
      lens.resolution,
      lens.resolution_mp,
      lens.megapixels,
      lens.mp,
      lens.res,
    );
  };

  const resolveRearCameraMpForFilter = device =>
    getMaxRearCameraMp(device) || parseCameraMpForFilter(device?.specs?.rearCameraResolution);

  const resolveFrontCameraMpForFilter = (device) => {
    const cam = device?.camera || {};
    const front = cam?.front_camera || cam?.frontCamera || cam?.front || null;
    return maxCameraMp(
      device?.specs?.frontCameraResolution,
      lensCameraMp(front),
      lensCameraMp(cam.selfie),
      lensCameraMp(cam.selfie_camera),
      cam.front_camera_megapixels,
      cam.selfie_camera_megapixels,
      cam.front_camera,
      cam.front,
    );
  };

  const getCameraMpOptions = (devices, resolver) => {
    const labels = devices
      .map((device) => resolver(device))
      .filter((mp) => Number.isFinite(mp) && mp > 0)
      .map((mp) => `${Math.round(mp)} MP+`);
    const unique = [...new Set(labels)];
    unique.sort(
      (a, b) => parseCameraMpForFilter(b) - parseCameraMpForFilter(a),
    );
    return unique;
  };

  const processorOptions = getProcessorOptions(devices);
  const refreshRateOptions = getRefreshRateOptions(devices);
  const displayOptions = (() => {
    const values = devices
      .map((device) => {
        const raw = device?.display || device?.specs?.display || {};
        if (raw && typeof raw === "object") {
          return (
            raw.panel || raw.panel_type || raw.type || raw.display_type || raw.technology || ""
          );
        }
        return raw;
      })
      .map((value) => String(value || "").trim())
      .filter(Boolean);
    const unique = [...new Set(values)];
    return unique.sort((a, b) => a.localeCompare(b));
  })();

  const rearCameraOptions = getCameraMpOptions(
    devices,
    resolveRearCameraMpForFilter,
  );
  const frontCameraOptions = getCameraMpOptions(
    devices,
    resolveFrontCameraMpForFilter,
  );
  const networkOptions = (() => {
    const raw = devices
      .map((d) => String(d?.specs?.network || "").trim())
      .filter(Boolean)
      .map((s) => {
        const upper = s.toUpperCase();
        if (upper.includes("5G")) return "5G";
        if (upper.includes("4G")) return "4G";
        return "";
      })
      .filter(Boolean);

    const set = new Set(raw);
    const out = [];
    if (set.has("5G")) out.push("5G");
    if (set.has("4G")) out.push("4G");
    return out.length > 0 ? out : ["5G", "4G"];
  })();

  const [brandFilterQuery, setBrandFilterQuery] = useState("");
  const [ramFilterQuery, setRamFilterQuery] = useState("");
  const [storageFilterQuery, setStorageFilterQuery] = useState("");
  const [batteryFilterQuery, setBatteryFilterQuery] = useState("");
  const [processorFilterQuery, setProcessorFilterQuery] = useState("");
  const [networkFilterQuery, setNetworkFilterQuery] = useState("");
  const [refreshRateFilterQuery, setRefreshRateFilterQuery] = useState("");
  const [displayFilterQuery, setDisplayFilterQuery] = useState("");
  const [additionalFeatureQuery, setAdditionalFeatureQuery] = useState("");
  const [rearCameraFilterQuery, setRearCameraFilterQuery] = useState("");
  const [frontCameraFilterQuery, setFrontCameraFilterQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [view, setView] = useState("grid");
  const [showHeroDescription, setShowHeroDescription] = useState(false);
  const [compareItems, setCompareItems] = useState([]);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [likedItems, setLikedItems] = useState(() => {
    try {
      const stored = localStorage.getItem("likedSmartphones");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [currentPage, setCurrentPage] = useState(1);
  const compareLimit = useMemo(
    () => getCompareLimitForDevices(compareItems),
    [compareItems],
  );

  // Like/Unlike handler
  const handleLikeToggle = (device, e) => {
    e.stopPropagation();
    const deviceId = device._id || device.id || device.model;
    setLikedItems((prevLiked) => {
      const isCurrentlyLiked = prevLiked.includes(deviceId);
      const updated = isCurrentlyLiked
        ? prevLiked.filter((id) => id !== deviceId)
        : [...prevLiked, deviceId];
      try {
        localStorage.setItem("likedSmartphones", JSON.stringify(updated));
      } catch {
        // Handle localStorage quota exceeded
      }
      return updated;
    });
  };

  // Check if device is liked
  const isDeviceLiked = (device) => {
    const deviceId = device._id || device.id || device.model;
    return likedItems.includes(deviceId);
  };

  const currentBrandObj = normalizedBrandSlug
    ? (deviceContext.brands || []).find(item =>
        normalizeSmartphoneListingSlug(item.slug || item.name) === normalizedBrandSlug)
      || { name: filters.brand[0] }
    : null;

  // Extract unique brands from devices
  const brands = useMemo(
    () => [...new Set(devices.map((d) => d.brand).filter(Boolean))],
    [devices],
  );
  const filteredBrandOptions = useMemo(() => {
    const q = String(brandFilterQuery || "")
      .trim()
      .toLowerCase();
    if (!q) return brands;
    return brands.filter((brand) =>
      String(brand || "")
        .toLowerCase()
        .includes(q),
    );
  }, [brands, brandFilterQuery]);
  const filteredRamOptions = useMemo(() => {
    const q = String(ramFilterQuery || "")
      .trim()
      .toLowerCase();
    if (!q) return ramOptions;
    return ramOptions.filter((ram) => String(ram).toLowerCase().includes(q));
  }, [ramOptions, ramFilterQuery]);
  const filteredStorageOptions = useMemo(() => {
    const q = String(storageFilterQuery || "")
      .trim()
      .toLowerCase();
    if (!q) return storageOptions;
    return storageOptions.filter((storage) =>
      String(storage).toLowerCase().includes(q),
    );
  }, [storageOptions, storageFilterQuery]);
  const filteredBatteryFeatures = useMemo(() => {
    const q = String(batteryFilterQuery || "")
      .trim()
      .toLowerCase();
    if (!q) return BATTERY_FEATURES;
    return BATTERY_FEATURES.filter((feature) =>
      `${feature.label} ${feature.id}`.toLowerCase().includes(q),
    );
  }, [batteryFilterQuery]);
  const filteredProcessorOptions = useMemo(() => {
    const q = String(processorFilterQuery || "")
      .trim()
      .toLowerCase();
    if (!q) return processorOptions;
    return processorOptions.filter((processor) =>
      String(processor).toLowerCase().includes(q),
    );
  }, [processorOptions, processorFilterQuery]);
  const filteredNetworkOptions = useMemo(() => {
    const q = String(networkFilterQuery || "")
      .trim()
      .toLowerCase();
    if (!q) return networkOptions;
    return networkOptions.filter((network) =>
      String(network).toLowerCase().includes(q),
    );
  }, [networkOptions, networkFilterQuery]);
  const filteredRefreshRateOptions = useMemo(() => {
    const q = String(refreshRateFilterQuery || "")
      .trim()
      .toLowerCase();
    if (!q) return refreshRateOptions;
    return refreshRateOptions.filter((rate) =>
      String(rate).toLowerCase().includes(q),
    );
  }, [refreshRateOptions, refreshRateFilterQuery]);
  const filteredDisplayOptions = useMemo(() => {
    const q = String(displayFilterQuery || "")
      .trim()
      .toLowerCase();
    if (!q) return displayOptions;
    return displayOptions.filter((value) =>
      String(value).toLowerCase().includes(q),
    );
  }, [displayOptions, displayFilterQuery]);

  const additionalFeatureOptions = useMemo(() => {
    const ordered = new Set(popularFeatures.map(feature => feature.id));
    const list = [...popularFeatures, ...SMARTPHONE_FEATURE_CATALOG.filter(feature => !ordered.has(feature.id))];
    const q = String(additionalFeatureQuery || "")
      .trim()
      .toLowerCase();
    return q
      ? list.filter((feature) =>
          `${feature.name} ${feature.description || ""}`
            .toLowerCase()
            .includes(q),
        )
      : list;
  }, [additionalFeatureQuery, popularFeatures]);
  const filteredRearCameraOptions = useMemo(() => {
    const q = String(rearCameraFilterQuery || "")
      .trim()
      .toLowerCase();
    if (!q) return rearCameraOptions;
    return rearCameraOptions.filter((camera) =>
      String(camera).toLowerCase().includes(q),
    );
  }, [rearCameraOptions, rearCameraFilterQuery]);
  const filteredFrontCameraOptions = useMemo(() => {
    const q = String(frontCameraFilterQuery || "")
      .trim()
      .toLowerCase();
    if (!q) return frontCameraOptions;
    return frontCameraOptions.filter((camera) =>
      String(camera).toLowerCase().includes(q),
    );
  }, [frontCameraOptions, frontCameraFilterQuery]);

  const {
    selectDeviceById,
    selectDeviceByModel,
    addToHistory,
  } = deviceContext || {};
  const isNewFilterPath = listFilter === "new";
  const isUpcomingFilterPath = listFilter === "upcoming";
  const currentYear = new Date().getFullYear();
  const budget = priceLabel(filters.priceRange);
  const shouldShowAllMatches = pathname.startsWith("/smartphones/filter/") && Boolean(budget) && !listFilter;
  const currentFeatureMeta = getSmartphoneFeatureRouteMeta(normalizedFeature);
  const handleView = (device, e, store) => {
    if (e && e.stopPropagation) e.stopPropagation();
    const identifier = device.model || device.id;
    const variantId = device.variant?.variant_id ?? device.variant?.id ?? null;
    const storeId = store?.id ?? null;

    // record a product view for trending metrics (best-effort)
    try {
      const rawPid =
        device.product_id ?? device.productId ?? device.id ?? identifier;
      const pid = Number(rawPid);
      if (Number.isInteger(pid) && pid > 0) {
        trackProductView(pid);
      }
    } catch { /* A failed view event should never block navigation. */ }

    if (device.model) {
      selectDeviceByModel?.(device.model);
    } else {
      selectDeviceById?.(device.id);
    }

    addToHistory?.({ id: device.id, model: device.model, variantId, storeId });

    // Generate clean SEO URL (avoid variant/store query params in detail URLs)
    navigate(createSmartphoneDetailPath(device.name || device.model));
  };

  const getCompareProductId = (device) => {
    if (!device) return null;
    return (
      device.productId ??
      device.product_id ??
      device.baseId ??
      device.model ??
      null
    );
  };

  const getCompareVariantIndex = (device) => {
    if (!device) return 0;

    const direct = Number(device.variantIndex ?? device.selectedVariantIndex);
    if (Number.isInteger(direct) && direct >= 0) return direct;

    const vars = Array.isArray(device.variants) ? device.variants : [];
    const selectedVariant = device.variant ?? null;
    if (!selectedVariant || vars.length === 0) return 0;

    const selectedVariantId =
      selectedVariant.variant_id ??
      selectedVariant.id ??
      selectedVariant.variantId ??
      null;
    if (selectedVariantId == null) return 0;

    const idx = vars.findIndex(
      (v) =>
        String(v?.id ?? v?.variant_id ?? v?.variantId) ===
        String(selectedVariantId),
    );
    return idx >= 0 ? idx : 0;
  };

  const getCompareDeviceKey = (device) => {
    if (!device) return null;
    const variant = device.variant ?? {};
    const variantId =
      variant.variant_id ?? variant.id ?? variant.variantId ?? null;
    if (variantId != null) return `variant:${variantId}`;

    const productId = getCompareProductId(device);
    if (productId != null)
      return `product:${productId}:variant:${getCompareVariantIndex(device)}`;

    const fallback = device.id ?? device.model ?? null;
    return fallback != null ? `fallback:${fallback}` : null;
  };

  const handleCompareToggle = (device, e) => {
    if (e) e.stopPropagation();
    const compareKey = getCompareDeviceKey(device);
    if (compareKey == null) return;

    setCompareItems((prev) => {
      const isAlreadyAdded = prev.some(
        (item) => getCompareDeviceKey(item) === compareKey,
      );

      if (isAlreadyAdded) {
        return prev.filter((item) => getCompareDeviceKey(item) !== compareKey);
      } else {
        const policy = resolveDevicePolicy(device);
        const deviceLimit = Number.isFinite(policy.compareLimit)
          ? policy.compareLimit
          : getCompareLimitForDevices(prev);
        if (deviceLimit === 0) return prev;
        const currentLimit = getCompareLimitForDevices(prev);
        const nextLimit = Math.min(currentLimit, deviceLimit);
        if (prev.length >= nextLimit) return prev;
        return [...prev, device];
      }
    });
  };

  const isCompareSelected = (device) => {
    const compareKey = getCompareDeviceKey(device);
    if (compareKey == null) return false;

    return compareItems.some(
      (item) => getCompareDeviceKey(item) === compareKey,
    );
  };

  const handleCompareNavigate = (e) => {
    if (e) e.stopPropagation();
    if (compareItems.length === 0) return;

    const comparePath = buildCanonicalComparePathFromDevices({
      devices: compareItems,
      type: "smartphone",
      getName: (device) => device?.name || device?.model || "",
      getId: getCompareProductId,
      getVariantIndex: getCompareVariantIndex,
    });

    navigate(comparePath, {
      state: { initialProducts: compareItems },
    });
  };

  const handleFilterChange = (key, value) => {
    if (key === "additionalFeatures" && !filters.additionalFeatures.includes(value)) {
      trackFeatureClick("smartphone", value);
    }
    if (key === "network" && filters.additionalFeatures.includes("5g")) {
      const additionalFeatures = filters.additionalFeatures.filter(id => id !== "5g");
      const network = value === "5G" ? [] : ["5G", value];
      updateListing({ filters: { ...filters, network, additionalFeatures } });
      return;
    }
    const current = filters[key];
    const next = current.includes(value) ? current.filter(item => item !== value) : [...current, value];
    updateListing({ filters: { ...filters, [key]: next } });
  };

  const updatePriceRange = (min, max, replace = true) => {
    updateListing({ filters: { ...filters, priceRange: { min, max } } }, replace);
  };

  // Apply product attributes first so brand and price counts can exclude their own group.
  const matchesAttributes = (device, skipDisplay = false) => {
    if (searchQuery) {
      const text = [device.name, device.brand, device.model].join(" ").toLowerCase();
      if (!searchQuery.trim().toLowerCase().split(/\s+/).every(word => text.includes(word))) return false;
    }
    if (filters.battery && filters.battery.length > 0) {
      // Capacity, charging power and wireless support are independent requirements.
      const matchesBattery = filters.battery.every((featureId) => {
        const feature = BATTERY_FEATURES.find(
          (item) => item.id === featureId,
        );
        return matchesBatteryFeature(device, feature);
      });
      if (!matchesBattery) return false;
    }

    // Processor filter (brand match)
    if (filters.processor && filters.processor.length > 0) {
      const brand = getProcessorBrand(device.specs.processor || "");
      const hasMatch =
        filters.processor.includes(brand) ||
        filters.processor.some((p) =>
          (device.specs.processor || "")
            .toLowerCase()
            .includes(p.toLowerCase()),
        );
      if (!hasMatch) return false;
    }

    // Network support filter (5G/4G)
    if (filters.network && filters.network.length > 0) {
      const net = String(
        device.specs.network || "",
      ).toLowerCase();
      const hasNet = filters.network.some((n) =>
        net.includes(n.toLowerCase()),
      );
      if (!hasNet) return false;
    }

    // Display panel/type filter
    if (!skipDisplay && filters.display.length > 0) {
      const raw = device?.display || device?.specs?.display || {};
      const displayText =
        raw && typeof raw === "object"
          ? [raw.panel, raw.panel_type, raw.type, raw.display_type, raw.technology]
              .filter(Boolean)
              .join(" ")
              .toLowerCase()
          : String(raw || "").toLowerCase();
      const hasDisplay = filters.display.some((value) =>
        displayText.includes(String(value).toLowerCase()),
      );
      if (!hasDisplay) return false;
    }

    // Additional feature filters use the existing feature catalog matchers.
    if (filters.additionalFeatures && filters.additionalFeatures.length > 0) {
      const hasAllFeatures = filters.additionalFeatures.every((featureId) => {
        const feature = SMARTPHONE_FEATURE_CATALOG.find(
          (item) => item.id === featureId,
        );
        if (!feature || typeof feature.match !== "function") return false;
        try {
          return Boolean(feature.match(device.source));
        } catch {
          return false;
        }
      });
      if (!hasAllFeatures) return false;
    }

    // Refresh rate filter
    if (filters.refreshRate && filters.refreshRate.length > 0) {
      const rr = getRefreshRateHz(device) + "Hz";
      const hasRR = filters.refreshRate.includes(rr);
      if (!hasRR) return false;
    }

    // Rear camera filter (by main/highest MP capability)
    if (filters.rearCamera && filters.rearCamera.length > 0) {
      const rearMp = resolveRearCameraMpForFilter(device) || 0;
      const hasRearCameraMatch = filters.rearCamera.some((selected) => {
        const threshold = parseCameraMpForFilter(selected) || 0;
        return threshold > 0 && rearMp >= threshold;
      });
      if (!hasRearCameraMatch) return false;
    }

    // Front/selfie camera filter (by MP capability)
    if (filters.frontCamera && filters.frontCamera.length > 0) {
      const frontMp = resolveFrontCameraMpForFilter(device) || 0;
      const hasFrontCameraMatch = filters.frontCamera.some((selected) => {
        const threshold = parseCameraMpForFilter(selected) || 0;
        return threshold > 0 && frontMp >= threshold;
      });
      if (!hasFrontCameraMatch) return false;
    }

    return true;
  };
  const candidates = variantCards.filter(device => matchesAttributes(device));
  const matchesBrand = device => !filters.brand.length || filters.brand.includes(device.brand);
  const pricedCandidates = candidates.map(device => selectMatchingVariant(device)).filter(Boolean);
  const filteredVariants = pricedCandidates.filter(matchesBrand);
  const brandCounts = new Map();
  for (const device of pricedCandidates)
    brandCounts.set(device.brand, (brandCounts.get(device.brand) || 0) + 1);

  const parseFirstInt = (val) => {
    if (val === null || val === undefined) return null;
    const m = String(val).match(/(\d{1,6})/);
    return m ? parseInt(m[1], 10) : null;
  };

  const getMaxRamGb = (card) => {
    // for variant cards, prefer the specific variant RAM
    const vram = parseFirstInt(card?.variant?.ram ?? card?.ram ?? null);
    if (vram) return vram;
    const arr = Array.isArray(card?.variants) ? card.variants : [];
    const maxFromVariants = arr.reduce((acc, v) => {
      const n = parseFirstInt(v?.ram) || 0;
      return Math.max(acc, n);
    }, 0);
    return maxFromVariants || parseFirstInt(card?.specs?.ram) || null;
  };

  const getIpRatingScore = (card) => {
    const bd = card?.build_design || card?.design || {};
    const raw =
      (bd && typeof bd === "object" && bd.water_dust_resistance) ||
      card?.water_dust_resistance ||
      "";
    const m = String(raw).match(/\bip(\d{2})\b/i);
    return m ? parseInt(m[1], 10) : null;
  };

  const getAiFeatureCount = (card) => {
    const buckets = [
      card?.ai_features,
      card?.battery?.ai_features,
      card?.camera?.ai_camera_features,
      card?.performance?.ai_features,
      card?.camera?.ai_features,
      card?.connectivity?.ai_features,
      card?.multimedia?.ai_features,
    ];
    let count = 0;
    for (const b of buckets) {
      if (!b) continue;
      if (Array.isArray(b)) count += b.length;
      else if (typeof b === "string" && b.trim()) count += 1;
    }
    return count || null;
  };

  const getFeatureSortValue = (card, featureId) => {
    switch (featureId) {
      case "long-battery":
        return getBatteryMah(card);
      case "fast-charging":
        return getFastChargeWatt(card);
      case "wireless-charging":
        return getWirelessChargeWatt(card);
      case "high-camera":
      case "high-mp-camera":
        return resolveRearCameraMpForFilter(card);
      case "high-ram":
        return getMaxRamGb(card);
      case "high-refresh-rate":
        return getRefreshRateHz(card);
      case "ip-rating":
        return getIpRatingScore(card);
      case "ai-features":
        return getAiFeatureCount(card);
      default:
        return null;
    }
  };

  const sortedVariants = [...filteredVariants].sort((a, b) => {
    // If user is browsing by a popular feature and hasn't chosen an explicit sort,
    // auto-rank by the feature value (high -> low) so higher-capability devices come first.
    if (!listFilter && sortBy === "featured" && normalizedFeature) {
      const av = getFeatureSortValue(a, normalizedFeature);
      const bv = getFeatureSortValue(b, normalizedFeature);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (bv !== av) return bv - av;
      // Tie-breaker: cheaper first, then name
      if (a.numericPrice !== b.numericPrice)
        return a.numericPrice - b.numericPrice;
      return String(a.name || "").localeCompare(String(b.name || ""));
    }
    switch (sortBy) {
      case "price-low":
        return (a.numericPrice || Infinity) - (b.numericPrice || Infinity);
      case "price-high":
        return b.numericPrice - a.numericPrice;
      case "rating":
        return b.rating - a.rating;
      case "newest":
        return new Date(b.launchDate) - new Date(a.launchDate);
      default:
        return 0;
    }
  });
  const emptyFeed = !loading && !feedFailed && !smartphonesForList.length;
  const totalResults = sortedVariants.length;
  const {
    title: seoTitle, description: seoDescription, heading: heroTitleText, intro: heroSubtitleText,
  } = listingSeo({ ...listing, filters }, deviceContext.brands || [], new Date(), loading || feedFailed ? undefined : totalResults);
  useEffect(() => {
    setShowHeroDescription(false);
  }, [heroTitleText]);

  const totalPages = Math.max(1, Math.ceil(totalResults / SMARTPHONES_PER_PAGE));
  const currentPageSafe = Math.min(currentPage, totalPages);
  const paginatedVariants = useMemo(() => {
    const startIndex = (currentPageSafe - 1) * SMARTPHONES_PER_PAGE;
    return sortedVariants.slice(startIndex, startIndex + SMARTPHONES_PER_PAGE);
  }, [currentPageSafe, sortedVariants]);
  const visibleVariants =
    shouldShowAllMatches
      ? sortedVariants
      : paginatedVariants;
  const visibleResultsStart = sortedVariants.length
    ? shouldShowAllMatches
      ? 1
      : (currentPageSafe - 1) * SMARTPHONES_PER_PAGE + 1
    : 0;
  const visibleResultsEnd = visibleVariants.length
    ? Math.min(totalResults, visibleResultsStart + visibleVariants.length - 1)
    : 0;
  const featuredDiscoveryProduct = useMemo(
    () =>
      visibleVariants.find((device) => {
        const productId = Number(
          device?.productId ?? device?.product_id ?? device?.baseId ?? NaN,
        );
        return Number.isInteger(productId) && productId > 0;
      }) || null,
    [visibleVariants],
  );
  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    filters,
    searchQuery,
    sortBy,
    normalizedBrandSlug,
    normalizedFeature,
    pathname,
  ]);

  const handlePageChange = (nextPage) => {
    const targetPage = Math.max(1, Math.min(totalPages, nextPage));
    if (targetPage === currentPageSafe) return;
    setCurrentPage(targetPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  const seoKeywords = useMemo(
    () =>
      buildListSeoKeywords({
        devices: sortedVariants,
        category: "smartphones",
        currentYear,
        baseTerms: [
          "smartphones",
          "mobile price comparison india",
          "compare smartphone specs",
        ],
        contextTerms: [
          isNewFilterPath ? "latest smartphones" : "",
          budget ? `best smartphones ${budget}` : "",
          currentBrandObj?.name ? `${currentBrandObj.name} smartphones` : "",
          currentFeatureMeta?.name
            ? `${currentFeatureMeta.name} smartphones`
            : "",
          currentFeatureMeta?.name
            ? `smartphones with ${currentFeatureMeta.name}`
            : "",
        ],
      }),
    [
      currentYear,
      isNewFilterPath,
      budget,
      currentBrandObj?.name,
      currentFeatureMeta?.name,
      sortedVariants,
    ],
  );

  const clearFilters = () => {
    const cleared = readListing("/smartphones");
    updateListing({ ...cleared, feed: listFilter });
    setBrandFilterQuery("");
    setRamFilterQuery("");
    setStorageFilterQuery("");
    setBatteryFilterQuery("");
    setProcessorFilterQuery("");
    setNetworkFilterQuery("");
    setRefreshRateFilterQuery("");
    setDisplayFilterQuery("");
    setAdditionalFeatureQuery("");
    setRearCameraFilterQuery("");
    setFrontCameraFilterQuery("");
  };

  const renderFilterSearchInput = ({
    value,
    onChange,
    placeholder,
    clearLabel,
    showInSidebar = false,
  }) => (
    <div className={`relative ${showInSidebar || value ? "" : "catalog-option-search"}`}>
      <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={placeholder}
        placeholder={placeholder}
        className="h-11 w-full rounded-xl border border-blue-200 bg-transparent pl-10 pr-10 text-sm font-medium text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          aria-label={clearLabel}
        >
          <FaTimes className="text-[11px]" />
        </button>
      ) : null}
    </div>
  );

  const renderFilterOptionList = ({
    items,
    emptyText,
    isSelected,
    onChange,
    getLabel = (item) => item,
    getKey = (item) => getLabel(item),
    getMeta = null,
    maxHeightClass = "max-h-52",
  }) => (
    <div
      className={"mxp-choices " + maxHeightClass}
    >
      {items.map((item) => {
        const selected = isSelected(item);
        const label = getLabel(item);
        const meta = typeof getMeta === "function" ? getMeta(item) : null;
        return (
          <label
            key={getKey(item)}
            className={`group flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
              selected
                ? "border-blue-300 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-slate-50"
            }`}
          >
            <span className="flex min-w-0 items-center gap-3">
              <span
                className={`grid h-4.5 w-4.5 shrink-0 place-items-center rounded-md border text-[9px] transition ${
                  selected
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-300 bg-white text-transparent group-hover:border-blue-300"
                }`}
              >
                {selected && <FaCheck className="h-2 w-2" aria-hidden="true" />}
              </span>
              <input
                type="checkbox"
                checked={selected}
                disabled={!selected && meta === 0}
                onChange={() => onChange(item)}
                className="sr-only"
              />
              <span className="min-w-0 truncate text-[13px] font-bold">
                {label}
              </span>
            </span>
            {meta !== null && meta !== undefined ? (
              <span
                className={`shrink-0 text-[10px] font-bold ${
                  selected ? "text-blue-500" : "text-slate-400"
                }`}
              >
                {meta}
              </span>
            ) : null}
          </label>
        );
      })}
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-400 md:col-span-2 xl:col-span-3">
          {emptyText}
        </div>
      ) : null}
    </div>
  );

  const selectedFilters = () => {
    const labels = {
      ram: value => value + " RAM",
      storage: value => value + " Storage",
      battery: value => BATTERY_FEATURES.find(entry => entry.id === value)?.label,
      rearCamera: value => "Rear " + value,
      frontCamera: value => "Front " + value,
      additionalFeatures: value => getSmartphoneFeatureRouteMeta(value)?.name,
    };
    const chips = Object.entries(filters).flatMap(([group, values]) =>
      Array.isArray(values) ? values.map(value => ({
        key: group + "-" + value, group, value, label: labels[group]?.(value) || value,
      })) : [],
    );
    if (budget) chips.push({ key: "price", group: "price", label: budget });

    if (searchQuery) chips.push({ key: "query", group: "search", label: searchQuery });
    return chips;
  };

  const renderFilterSections = (renderBlock) => (
    <>
      {renderBlock({
        title: "Search & Brands",
        subtitle: "Find a model or manufacturer",
        badge: filters.brand.length,
        icon: FaSearch,
        children: (
          <div>
            <div>
              {renderFilterSearchInput({
                showInSidebar: true,
                value: brandFilterQuery,
                onChange: setBrandFilterQuery,
                placeholder: "Search brands",
                clearLabel: "Clear brand search",
              })}
              {renderFilterOptionList({
                items: filteredBrandOptions,
                emptyText: "No brands found",
                isSelected: (brand) => filters.brand.includes(brand),
                onChange: (brand) => handleFilterChange("brand", brand),
                getMeta: (brand) =>
                  brandCounts.get(brand) || 0,
                maxHeightClass: "max-h-60",
              })}
            </div>
          </div>
        ),
      })}

      {renderBlock({
        title: "Price Range",
        subtitle: "Set your preferred budget",
        badge:
          filters.priceRange.min > MIN_PRICE ||
          filters.priceRange.max < MAX_PRICE
            ? 1
            : 0,
        icon: FaMoneyBill,
        children: renderPriceRangeControl(),
      })}

      {renderBlock({
        title: "Memory (RAM)",
        subtitle: "Multitasking performance",
        badge: filters.ram.length,
        icon: FaMemory,
        children: (
          <>
            {renderFilterSearchInput({
              value: ramFilterQuery,
              onChange: setRamFilterQuery,
              placeholder: "Search RAM",
              clearLabel: "Clear RAM search",
            })}
            {renderFilterOptionList({
              items: filteredRamOptions,
              emptyText: "No RAM options found",
              isSelected: (ram) =>
                filters.ram.some(
                  (value) => normalizeMemoryFilterLabel(value, "GB") === ram,
                ),
              onChange: (ram) => handleFilterChange("ram", ram),
            })}
          </>
        ),
      })}

      {renderBlock({
        title: "Storage Capacity",
        subtitle: "Apps, media and files",
        badge: filters.storage.length,
        icon: FaShoppingBag,
        children: (
          <>
            {renderFilterSearchInput({
              value: storageFilterQuery,
              onChange: setStorageFilterQuery,
              placeholder: "Search storage",
              clearLabel: "Clear storage search",
            })}
            {renderFilterOptionList({
              items: filteredStorageOptions,
              emptyText: "No storage options found",
              isSelected: (storage) =>
                filters.storage.some(
                  (value) =>
                    normalizeMemoryFilterLabel(value, "GB") === storage,
                ),
              onChange: (storage) => handleFilterChange("storage", storage),
            })}
          </>
        ),
      })}

      {renderBlock({
        title: "Battery Features",
        subtitle: "Capacity and charging",
        badge: filters.battery.length,
        icon: FaBatteryFull,
        children: (
          <>
            {renderFilterSearchInput({
              value: batteryFilterQuery,
              onChange: setBatteryFilterQuery,
              placeholder: "Search battery features",
              clearLabel: "Clear battery search",
            })}
            {renderFilterOptionList({
              items: filteredBatteryFeatures,
              emptyText: "No battery options found",
              isSelected: (item) => filters.battery.includes(item.id),
              onChange: (item) => handleFilterChange("battery", item.id),
              getLabel: (item) => item.label,
              getKey: (item) => item.id,
            })}
          </>
        ),
      })}

      {processorOptions.length > 0
        ? renderBlock({
            title: "Processor",
            subtitle: "Chipset family",
            badge: filters.processor.length,
            icon: FaRobot,
            children: (
              <>
                {renderFilterSearchInput({
                  value: processorFilterQuery,
                  onChange: setProcessorFilterQuery,
                  placeholder: "Search processor",
                  clearLabel: "Clear processor search",
                })}
                {renderFilterOptionList({
                  items: filteredProcessorOptions,
                  emptyText: "No processor options found",
                  isSelected: (processor) =>
                    filters.processor.includes(processor),
                  onChange: (processor) =>
                    handleFilterChange("processor", processor),
                })}
              </>
            ),
          })
        : null}

      {networkOptions.length > 0
        ? renderBlock({
            title: "Network",
            subtitle: "Cellular connectivity",
            badge: filters.network.length + Number(filters.additionalFeatures.includes("5g")),
            icon: FaWifi,
            children: (
              <>
                {renderFilterSearchInput({
                  value: networkFilterQuery,
                  onChange: setNetworkFilterQuery,
                  placeholder: "Search network",
                  clearLabel: "Clear network search",
                })}
                {renderFilterOptionList({
                  items: filteredNetworkOptions,
                  emptyText: "No network options found",
                  isSelected: (network) => filters.network.includes(network) ||
                    (network === "5G" && filters.additionalFeatures.includes("5g")),
                  onChange: (network) => handleFilterChange("network", network),
                })}
              </>
            ),
          })
        : null}

      {refreshRateOptions.length > 0
        ? renderBlock({
            title: "Refresh Rate",
            subtitle: "Display smoothness",
            badge: filters.refreshRate.length,
            icon: FaSyncAlt,
            children: (
              <>
                {renderFilterSearchInput({
                  value: refreshRateFilterQuery,
                  onChange: setRefreshRateFilterQuery,
                  placeholder: "Search refresh rate",
                  clearLabel: "Clear refresh rate search",
                })}
                {renderFilterOptionList({
                  items: filteredRefreshRateOptions,
                  emptyText: "No refresh rate options found",
                  isSelected: (rate) => filters.refreshRate.includes(rate),
                  onChange: (rate) => handleFilterChange("refreshRate", rate),
                })}
              </>
            ),
          })
        : null}

      {displayOptions.length > 0
        ? renderBlock({
            title: "Display",
            subtitle: "Panel and display technology",
            badge: filters.display.length,
            icon: FaMobileAlt,
            children: (
              <>
                {renderFilterSearchInput({
                  value: displayFilterQuery,
                  onChange: setDisplayFilterQuery,
                  placeholder: "Search display",
                  clearLabel: "Clear display search",
                })}
                {renderFilterOptionList({
                  items: filteredDisplayOptions,
                  emptyText: "No display options found",
                  isSelected: (value) => filters.display.includes(value),
                  onChange: (value) => handleFilterChange("display", value),
                  getLabel: (value) => value,
                  getMeta: (value) =>
                    variantCards.filter((device) => {
                      if (!matchesBrand(device) || !matchesAttributes(device, true) || !selectMatchingVariant(device)) return false;
                      const raw =
                        device?.display || device?.specs?.display || {};
                      const displayText =
                        raw && typeof raw === "object"
                          ? [
                              raw.panel,
                              raw.panel_type,
                              raw.type,
                              raw.display_type,
                              raw.technology,
                            ]
                              .filter(Boolean)
                              .join(" ")
                              .toLowerCase()
                          : String(raw || "").toLowerCase();
                      return displayText.includes(String(value).toLowerCase());
                    }).length,
                })}
              </>
            ),
          })
        : null}

      {SMARTPHONE_FEATURE_CATALOG.length > 0
        ? renderBlock({
            title: "Additional Features",
            subtitle: "Extra hardware and software capabilities",
            badge: filters.additionalFeatures.length,
            icon: FaStar,
            children: (
              <>
                {renderFilterSearchInput({
                  value: additionalFeatureQuery,
                  onChange: setAdditionalFeatureQuery,
                  placeholder: "Search features",
                  clearLabel: "Clear feature search",
                })}
                {renderFilterOptionList({
                  items: additionalFeatureOptions,
                  emptyText: "No additional features found",
                  isSelected: (feature) =>
                    filters.additionalFeatures.includes(feature.id),
                  onChange: (feature) =>
                    handleFilterChange("additionalFeatures", feature.id),
                  getLabel: featureLabel,
                  getKey: (feature) => feature.id,
                  getMeta: (feature) => {
                    try {
                      return pricedCandidates.filter(device => matchesBrand(device) && feature.match?.(device.source) &&
                        (feature.id !== "high-ram" || !device.variantOptions.length ||
                          device.variantOptions.some(option => matchesVariant(option, {
                            ...filters, additionalFeatures: ["high-ram"],
                          }))))
                        .length;
                    } catch {
                      return 0;
                    }
                  },
                })}
              </>
            ),
          })
        : null}

      {rearCameraOptions.length > 0 || frontCameraOptions.length > 0
        ? renderBlock({
            title: "Camera",
            subtitle: "Rear and selfie resolution",
            badge: filters.rearCamera.length + filters.frontCamera.length,
            icon: FaMobileAlt,
            children: (
              <div className="space-y-5">
                {rearCameraOptions.length > 0 ? (
                  <div>
                    <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                      Rear camera
                    </label>
                    {renderFilterSearchInput({
                      value: rearCameraFilterQuery,
                      onChange: setRearCameraFilterQuery,
                      placeholder: "Search rear camera",
                      clearLabel: "Clear rear camera search",
                    })}
                    {renderFilterOptionList({
                      items: filteredRearCameraOptions,
                      emptyText: "No rear camera options found",
                      isSelected: (camera) =>
                        filters.rearCamera.includes(camera),
                      onChange: (camera) =>
                        handleFilterChange("rearCamera", camera),
                    })}
                  </div>
                ) : null}
                {frontCameraOptions.length > 0 ? (
                  <div>
                    <label className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                      Front camera
                    </label>
                    {renderFilterSearchInput({
                      value: frontCameraFilterQuery,
                      onChange: setFrontCameraFilterQuery,
                      placeholder: "Search front camera",
                      clearLabel: "Clear front camera search",
                    })}
                    {renderFilterOptionList({
                      items: filteredFrontCameraOptions,
                      emptyText: "No front camera options found",
                      isSelected: (camera) =>
                        filters.frontCamera.includes(camera),
                      onChange: (camera) =>
                        handleFilterChange("frontCamera", camera),
                    })}
                  </div>
                ) : null}
              </div>
            ),
          })
        : null}
    </>
  );

  const buildCatalogFilterSections = () => {
    const collected = [];
    renderFilterSections(
      ({ title, badge = 0, icon: Icon = FaFilter, children }) => {
        collected.push({
          id: title,
          title,
          badge,
          icon: Icon,
          content: children,
        });
        return null;
      },
    );
    const sectionOrder = [
      "Price Range",
      "Search & Brands",
      "Additional Features",
      "Memory (RAM)",
      "Storage Capacity",
      "Battery Features",
      "Processor",
      "Network",
      "Refresh Rate",
      "Display",
      "Camera",
    ];
    const displayTitle = title => ({
      "Price Range": "Price", "Additional Features": "Features", "Search & Brands": "Brand",
      "Memory (RAM)": "RAM", "Storage Capacity": "Storage", "Battery Features": "Battery",
    })[title] || title;

    return collected
      .sort(
        (left, right) =>
          sectionOrder.indexOf(left.title) - sectionOrder.indexOf(right.title),
      )
      .map((section) => ({
        ...section,
        title: displayTitle(section.title),
      }));
  };

  const renderPriceRangeControl = () => {
    const priceMin = Number(filters.priceRange?.min ?? MIN_PRICE);
    const priceMax = Number(filters.priceRange?.max ?? MAX_PRICE);
    const minPercent = Math.max(
      0,
      Math.min(100, ((priceMin || 0) / (MAX_PRICE || 1)) * 100),
    );
    const rangePercent = Math.max(
      0,
      Math.min(100, ((priceMax - priceMin) / (MAX_PRICE || 1)) * 100),
    );
    const priceBands = [
      { label: "₹10,000 & below", min: 0, max: 10000 },
      { label: "₹10,001 - ₹20,000", min: 10001, max: 20000 },
      { label: "₹20,001 - ₹30,000", min: 20001, max: 30000 },
      { label: "₹30,001 - ₹40,000", min: 30001, max: 40000 },
      { label: "₹40,001 - ₹60,000", min: 40001, max: 60000 },
      { label: "₹60,001 - ₹1,00,000", min: 60001, max: 100000 },
      { label: "Above ₹1,00,000", min: 100001, max: MAX_PRICE },
    ];
    // An indexed budget (e.g. 0–20,000) spans several of the shortcut bands.
    // Keep its exact limits checked when landing directly or restoring history.
    if (budget && !priceBands.some(band => band.min === priceMin && band.max === priceMax)) {
      priceBands.unshift({ label: budget, min: priceMin, max: priceMax });
    }
    const countInPriceBand = (min, max) =>
      candidates.filter(device => matchesBrand(device) && selectMatchingVariant(device, { min, max })).length;

    return (
      <div className="mxp-budget">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <span aria-hidden="true">₹</span>
          <PriceInput
            min={MIN_PRICE}
            max={priceMax}
            value={priceMin}
            onChange={(min) => updatePriceRange(min, priceMax)}
            aria-label="Minimum price"
            className="h-8 w-20 rounded-md border border-slate-200 bg-white px-2 text-center text-xs text-slate-700 outline-none focus:border-blue-500"
          />
          <span>-</span>
          <span aria-hidden="true">₹</span>
          <PriceInput
            min={priceMin}
            max={MAX_PRICE}
            value={priceMax}
            onChange={(max) => updatePriceRange(priceMin, max)}
            aria-label="Maximum price"
            className="h-8 min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2 text-center text-xs text-slate-700 outline-none focus:border-blue-500"
          />
        </div>

        <div className="relative h-8 px-1">
          <div className="absolute left-1 right-1 top-1/2 h-1 -translate-y-1/2 rounded-full bg-slate-200" />
          <div
            className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-blue-600"
            style={{ left: `${minPercent}%`, width: `${rangePercent}%` }}
          />
          <input
            type="range"
            min={MIN_PRICE}
            max={MAX_PRICE}
            value={priceMin}
            onChange={(event) =>
              updatePriceRange(Math.min(event.target.valueAsNumber, priceMax), priceMax)
            }
            aria-label="Minimum price slider"
            className="pointer-events-none absolute inset-x-0 top-1/2 h-6 w-full -translate-y-1/2 appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:cursor-pointer [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:cursor-pointer"
          />
          <input
            type="range"
            min={MIN_PRICE}
            max={MAX_PRICE}
            value={priceMax}
            onChange={(event) =>
              updatePriceRange(priceMin, Math.max(event.target.valueAsNumber, priceMin))
            }
            aria-label="Maximum price slider"
            className="pointer-events-none absolute inset-x-0 top-1/2 h-6 w-full -translate-y-1/2 appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:cursor-pointer [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:cursor-pointer"
          />
        </div>

        {/* Separate radio groups for the sidebar and the filter sheet. */}
        <form className="space-y-1.5 pt-1" onSubmit={(event) => event.preventDefault()}>
          {priceBands.map((band) => {
            const isSelected =
              priceMin === band.min && priceMax === band.max;
            const count = countInPriceBand(band.min, band.max);
            return (
              <label
                key={band.label}
                className={`flex min-h-7 cursor-pointer items-center gap-2 text-[13px] ${
                  count === 0 ? "text-slate-400" : "text-slate-800"
                }`}
              >
                <input
                  type="radio"
                  name="smartphone-price-band"
                  checked={isSelected}
                  disabled={!isSelected && count === 0}
                  onChange={() => updatePriceRange(band.min, band.max, false)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                    isSelected ? "border-blue-600" : "border-slate-400"
                  }`}
                >
                  {isSelected ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">{band.label}</span>
                <span className="shrink-0 text-xs text-slate-400">({count})</span>
              </label>
            );
          })}
        </form>
        {priceMin !== MIN_PRICE || priceMax !== MAX_PRICE ? (
          <button
            type="button"
            onClick={() => updatePriceRange(MIN_PRICE, MAX_PRICE, false)}
            className="text-xs font-bold text-blue-700 hover:underline"
          >
            Reset range
          </button>
        ) : null}
      </div>
    );
  };

  const siteOrigin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://mobilesx.in";

  const toAbsoluteUrl = (value) => {
    const raw = normalizeAssetUrl(value);
    if (!raw) return "";
    if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
    if (raw.startsWith("//")) return `https:${raw}`;
    return raw.startsWith("/") ? `${siteOrigin}${raw}` : `${siteOrigin}/${raw}`;
  };

  const getListingProductImage = (device) => {
    if (!device || typeof device !== "object") return "";
    const directImages = [
      ...(Array.isArray(device.images) ? device.images : []),
      device.image,
      device.image_url,
      device.imageUrl,
      device.thumbnail,
      device.thumbnail_url,
      device.thumbnailUrl,
      device.primary_image,
      device.primaryImage,
      device.product_image,
      device.productImage,
    ];
    const direct = directImages.find(Boolean);
    if (direct) return direct;

    const variant = Array.isArray(device.variants)
      ? device.variants.find((entry) => {
          if (!entry || typeof entry !== "object") return false;
          return (
            (Array.isArray(entry.images) && entry.images.find(Boolean)) ||
            entry.image ||
            entry.image_url ||
            entry.imageUrl
          );
        })
      : null;
    if (!variant) return "";
    return (
      (Array.isArray(variant.images) && variant.images.find(Boolean)) ||
      variant.image ||
      variant.image_url ||
      variant.imageUrl ||
      ""
    );
  };

  const listOgImage = useMemo(() => {
    const sourceRows = visibleVariants.length
      ? visibleVariants
      : sortedVariants;
    const firstWithImage = sourceRows.find((device) =>
      Boolean(getListingProductImage(device)),
    );
    const raw = getListingProductImage(firstWithImage);
    const abs = toAbsoluteUrl(raw);
    return abs || `${SITE_ORIGIN}/mobilex-favicon.svg`;
  }, [visibleVariants, sortedVariants, siteOrigin]);

  const listOgImageMeta = listOgImage
    ? {
        url: listOgImage,
        width: 1200,
        height: 630,
        alt: `${normalizeSeoTitle(seoTitle)
          .replace(/\s*Hooks$/i, "")
          .trim()} preview image`,
      }
    : null;
  const normalizedSeoTitle = normalizeSeoTitle(seoTitle);
  const listRobots = listing.refined
    ? "noindex, follow, max-image-preview:large"
    : "index, follow, max-image-preview:large";

  const listSchemaUrl = SITE_ORIGIN + toCanonicalPagePath(pathname);

  const listSchemaItems = useMemo(() => {
    const items = visibleVariants.map((device) => {
      const name = String(
        device?.name || device?.model || device?.title || "",
      ).trim();
      if (!name) return null;
      const imageRaw = Array.isArray(device?.images)
        ? device.images.find(Boolean)
        : device?.image;
      const image = normalizeAssetUrl(imageRaw) || undefined;
      return {
        name,
        url: SITE_ORIGIN + createSmartphoneDetailPath(name),
        image,
      };
    });
    return items.filter(Boolean);
  }, [visibleVariants]);

  const listSchema = useMemo(() => {
    const collectionSchema = createCollectionSchema({
      name: normalizedSeoTitle,
      description: seoDescription,
      url: listSchemaUrl,
      image: listOgImageMeta || undefined,
    });
    const itemListSchema = createItemListSchema({
      name: normalizedSeoTitle,
      url: listSchemaUrl,
      items: listSchemaItems,
    });
    return [collectionSchema, itemListSchema];
  }, [
    normalizedSeoTitle,
    seoDescription,
    listSchemaUrl,
    listOgImageMeta,
    listSchemaItems,
  ]);

  const catalogFilterSections = buildCatalogFilterSections();
  const searchInput = renderFilterSearchInput({
    showInSidebar: true, value: searchQuery, onChange: setSearchQuery,
    placeholder: "Search phones or brands", clearLabel: "Clear smartphone search",
  });
  const chips = selectedFilters();
  const selected = chips.length > 0 && (
    <div className="mxp-picked-filters" role="group" aria-label="Applied filters">
      {chips.map(chip => (
        <button type="button" key={chip.key} aria-label={"Remove " + chip.label}
          onClick={() => {
            if (chip.group === "price") updatePriceRange(MIN_PRICE, MAX_PRICE, false);
            else if (chip.group === "search") setSearchQuery("");
            else handleFilterChange(chip.group, chip.value);
          }}>{chip.label}<FiX /></button>
      ))}
      <button type="button" onClick={clearFilters}>Clear all</button>
    </div>
  );
  const quickFeatures = ["5g", "amoled", "high-refresh-rate", "long-battery"]
    .map(id => SMARTPHONE_FEATURE_CATALOG.find(item => item.id === id))
    .filter(feature => feature && (filters.additionalFeatures.includes(feature.id) ||
      filteredVariants.some(device => feature.match(device.source))));
  const intro = heroSubtitleText.replace(heroTitleText + " (" + totalResults +
    (totalResults === 1 ? " model). " : " models). "), "").replace(heroTitleText + ". ", "")
    .replace("Explore " + heroTitleText + ". ", "").replace(/^\d+ models? listed\. /, "");
  const renderPhone = (device, index) => {
    const policy = resolveDevicePolicy(device);
    const upcoming = isUpcomingFilterPath || getRenderType(device) === "upcoming";
    const launch = parseDateValue(device.launchDate) || resolveSaleStartDate(device);
    const date = (upcoming || isNewFilterPath || view === "list") && launch && !Number.isNaN(launch.getTime())
      ? (upcoming ? resolveLaunchDateLabel(device) : "Launched") + " " + formatLaunchDate(launch) : "";
    const offers = getAvailabilityState(device.storePrices || []).stores
      .filter(row => row.url || extractNumericPrice(row.price) > 0)
      .map(row => {
        const store = row.display_store_name || row.store || row.store_name || row.storeName || "Store";
        return { ...row, store, price: extractNumericPrice(row.price),
          logo: normalizeAssetUrl(row.logo || getStoreLogo?.(store) || getLogo?.(store)) };
      });
    const checked = isCompareSelected(device);
    return (
      <PhoneCard key={device.variantProductKey} index={index} device={device} policy={policy}
        upcoming={upcoming} date={date} offers={offers}
        expectedPrice={upcoming ? resolveUpcomingExpectedPriceMeta(device).numeric : 0}
        camera={resolveRearCameraMpForFilter(device)} selfie={resolveFrontCameraMpForFilter(device)}
        saved={isDeviceLiked(device)} save={handleLikeToggle} visit={handleView}
        openGallery={setPhotoPreview} selected={checked} compare={handleCompareToggle}
        disabled={!checked && compareItems.length >= Math.min(compareLimit, policy.compareLimit)}
        variantChange={id => setSelectedVariantByProduct(prev => ({...prev, [device.variantProductKey]: id}))}
      />
    );
  };

  return (
    <main className="hooks-smartphones-page mxp" data-page-label={heroTitleText}>
      <SEO
        title={seoTitle}
        description={seoDescription}
        keywords={seoKeywords}
        image={listOgImageMeta}
        url={listSchemaUrl}
        robots={listRobots}
        replacePrerenderSchema={listing.refined}
        schema={listSchema}
      />
      <div className="mxp-wrap">
        <div className="mxp-path"><Breadcrumbs variant="plain" /></div>
        <header className="mxp-intro">
          <div>
            <div className="mxp-heading">
              <h1>{heroTitleText}</h1>
              {!loading && !feedFailed && <span aria-live="polite">{totalResults} {totalResults === 1 ? "phone" : "phones"}</span>}
            </div>
            <p>{intro.length > 170 && !showHeroDescription ? intro.slice(0, 150).replace(/\s+\S*$/, "") + "…" : intro}
              {intro.length > 170 && <button type="button" aria-expanded={showHeroDescription}
                onClick={() => setShowHeroDescription(value => !value)}>{showHeroDescription ? "Show less" : "Read more"}</button>}
            </p>
          </div>
          <a href="/phonefinder" className="mxp-finder"><FiCrosshair />Phone Finder<FiArrowRight /></a>
        </header>
        <div className="mxp-layout">
          {!feedFailed && <aside className="mxp-sidebar" aria-label="Smartphone filters">
            <header>
              <h2><FiSliders />Filters</h2>
              <button type="button" disabled={!chips.length && sortBy === "featured"} onClick={clearFilters}>Reset all</button>
            </header>
            <div className="mxp-options">
              {searchInput}
              {catalogFilterSections.map(section => <SidebarFilter key={section.id} section={section} />)}
            </div>
          </aside>}
          <div className="mxp-results" aria-label="Smartphone results">
            {!feedFailed && !emptyFeed && (
              <PhoneToolbar features={quickFeatures} featureLabel={featureLabel} filters={filters} change={id => handleFilterChange("additionalFeatures", id)}
                view={view} setView={setView} count={chips.length} selected={selected}
                openFilters={section => setShowFilters(section || "Price Range")}
                sort={sortBy} sorts={SMARTPHONE_MOBILE_SORT_OPTIONS} setSort={setSortBy} />
            )}
            {loading || totalResults > 0 ? (
              <div className={"mxp-cards mxp-" + view} aria-busy={loading}>
                {loading ? Array.from({length: 6}, (_, i) => (
                  <div className="mxp-placeholder" aria-hidden="true" key={i}><div /><span /><span /></div>
                )) : visibleVariants.map(renderPhone)}
              </div>
            ) : (
              <div className="mxp-empty">
                <FiSearch />
                <h2>{feedFailed ? "Unable to load smartphones" : emptyFeed && isUpcomingFilterPath
                  ? "No upcoming phones listed yet" : "No smartphones found"}</h2>
                <p>{feedFailed ? "Try again to reload these results with your filters."
                  : emptyFeed ? "Browse recent launches while you wait for new announcements."
                  : "Try a wider price range or remove a filter."}</p>
                <button type="button" className="mxp-primary" onClick={feedFailed ? retryFeed : emptyFeed
                  ? () => navigate("/smartphones/filter/new") : clearFilters}>
                  {feedFailed ? "Retry" : emptyFeed ? "See latest phones" : "Clear filters"}
                </button>
              </div>
            )}
            {totalResults > 0 && (
              <footer className="mxp-pagination">
                <span>{shouldShowAllMatches ? `Showing all ${totalResults} options`
                  : `Showing ${visibleResultsStart}-${visibleResultsEnd} of ${totalResults} options`}</span>
                {!shouldShowAllMatches && totalPages > 1 && (
                  <nav aria-label="Phone result pages">
                    <button type="button" aria-label="Previous page" disabled={currentPageSafe === 1}
                      onClick={() => handlePageChange(currentPageSafe - 1)}><FiChevronLeft /></button>
                    {Array.from({length: totalPages}, (_, i) => i + 1)
                      .filter(page => Math.abs(currentPageSafe - page) <= 2 || page === 1 || page === totalPages)
                      .map((page, index, pages) => (
                        <React.Fragment key={page}>
                          {page - pages[index - 1] > 1 && <span>…</span>}
                          <button type="button" aria-current={page === currentPageSafe ? "page" : undefined}
                            onClick={() => handlePageChange(page)}>{page}</button>
                        </React.Fragment>
                      ))}
                    <button type="button" aria-label="Next page" disabled={currentPageSafe === totalPages}
                      onClick={() => handlePageChange(currentPageSafe + 1)}><FiChevronRight /></button>
                  </nav>
                )}
                <button type="button" onClick={() => window.scrollTo({top: 0, behavior: "smooth"})}>Back to top <FiArrowUp /></button>
              </footer>
            )}
          </div>
        </div>

        {showFilters && <PhoneFilters sections={catalogFilterSections} start={showFilters}
          close={() => setShowFilters(false)} clear={clearFilters} total={totalResults}
          selected={selected} search={searchInput} />}
        {photoPreview && <ProductPhotos {...photoPreview} onClose={() => setPhotoPreview(null)} />}
        {compareItems.length > 0 && <CompareTray items={compareItems} toggle={handleCompareToggle} limit={compareLimit}
          clear={() => setCompareItems([])} go={handleCompareNavigate} />}
        {!isUpcomingFilterPath && sortedVariants.length > 1 && (
          <PopularMobileComparisonsStrip devices={sortedVariants} className="mt-8" />
        )}
        <LatestNewsRouteSection className="mt-6" />
        <MobilePhoneHighlights devices={devices} className="mt-6"
          context={isUpcomingFilterPath ? "upcoming" : isNewFilterPath ? "latest" : "default"} />
        {!isUpcomingFilterPath && featuredDiscoveryProduct && (
          <div className="mt-8 pb-12">
            <ProductDiscoverySections productId={featuredDiscoveryProduct.productId} currentBrand={currentBrandObj?.name || ""}
              brandCatalog={deviceContext?.brands} entityType="smartphones" layout="latestPhones" />
          </div>
        )}
      </div>
    </main>
  );
};

export default Smartphones;
