import { catalogImages, catalogPhotoSize, cheapestVariantIndex } from "../../utils/catalogFacts";
// src/components/MobileDetailCard.jsx
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import CompetitorCards from "../ui/CompetitorCards";
import SmartphoneSpecifications, { PhoneJumpMenu } from "../ui/SmartphoneSpecifications";
import {
  FiSmartphone, FiColumns, FiTag, FiHelpCircle, FiFileText, FiImage, FiGrid,
} from "react-icons/fi";
import "../../styles/smartphone-research.css";
import SmartphoneFaqSection from "../ui/SmartphoneFaqSection";
// import RecommendedSmartphones from "../Home/RecommendedSmartphones";
import { useDevice } from "../../hooks/useDevice";
import { cameraFields } from "../../utils/comparisonCamera";
import { buildClientSmartphoneFaqs } from "../../utils/smartphoneFaqs";

import usePageEngagementTracker from "../../hooks/usePageEngagementTracker";
import {
  FaShare,
  FaCamera,
  FaBatteryFull,
  FaExpand,
  FaWifi,
  FaBolt,
  FaCopy,
  FaWhatsapp,
  FaFacebook,
  FaTwitter,
  FaLink,
  FaEnvelope,
} from "react-icons/fa";
import "../../styles/hideScrollbar.css";
import "../../styles/smartphone-detail.css";
import SmartphonePhotos from "../ui/SmartphonePhotos";
import SmartphoneOverview from "../ui/SmartphoneOverview";
import ProductFallback from "../ProductFallback";
import { snapshotProductId } from "../../utils/productSnapshot";
import NotFound from "../Static/NotFound";
import Breadcrumbs from "../Breadcrumbs";
import ProductAiSummary from "../Product/ProductAiSummary";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import SEO from "../SEO";
import { smartphoneMeta } from "../../constants/meta";
import {
  generateSlug,
  extractNameFromSlug,
} from "../../utils/slugGenerator";
import { buildCanonicalComparePath } from "../../utils/compareRoutes";
import {
  createWebPageSchema,
  createProductSchema,
  createBreadcrumbSchema,
} from "../../utils/schemaGenerators";
import useStoreLogos from "../../hooks/useStoreLogos";
import {
  formatSmartphoneBadgeScore,
  resolveSmartphoneBadgeScore,
} from "../../utils/smartphoneBadgeScore";
import { buildDeviceSeoKeywords } from "../../utils/seoKeywordBuilder";
import { toCanonicalPageUrl } from "../../utils/publicUrl";
import SmartphoneNews from "../ui/SmartphoneNews";
import RouteBuyingGuide from "../RouteBuyingGuide";
import "../../styles/smartphone-reading.css";
import { RelatedSmartphones, SmartphoneBrowsing } from "../ui/SmartphoneDiscovery";
import { indexPhones, RECENT_STORAGE_KEY } from "../../utils/smartphoneDiscovery";
import DetailPageNavigator from "../ui/DetailPageNavigator";
import { SMARTPHONE_FEATURE_CATALOG } from "../../utils/smartphonePopularFeatures";

const SMARTPHONE_SEO_SUFFIX = "-price-in-india";
const SMARTPHONE_SEO_SUFFIX_ALIAS = "-price-in-indi";
const MAX_RECENT_ITEMS = 12;
const SITE_ORIGIN = "https://mobilesx.in";
const CURRENT_MONTH_YEAR = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
}).format(new Date());

const normalizeScore100 = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  if (n <= 1) return Math.max(0, Math.min(100, n * 100));
  if (n <= 10) return Math.max(0, Math.min(100, n * 10));
  return Math.max(0, Math.min(100, n));
};

const toAbsoluteUrl = (url) => {
  if (!url) return "";
  if (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(url)) return url;
  if (/^(?:data:|blob:)/i.test(url)) return url;
  if (typeof window === "undefined") return url;
  const origin = window.location.origin;
  if (!origin) return url;
  return url.startsWith("/") ? `${origin}${url}` : `${origin}/${url}`;
};

const formatScoreValue = (value) => {
  if (!Number.isFinite(value)) return null;
  return `${Number(value).toFixed(1)}%`;
};

const formatPrice = (price) => {
  if (price == null || price === "") return "N/A";
  const str = String(price);
  const numericPrice = parseInt(str.replace(/[^0-9]/g, ""), 10) || 0;
  return new Intl.NumberFormat("en-IN").format(numericPrice);
};

const extractNumericPrice = (price) => {
  if (price == null || price === "" || price === "NaN") return 0;
  if (typeof price === "number" && Number.isFinite(price)) return price;
  const numeric = parseInt(String(price).replace(/[^0-9]/g, ""), 10);
  return Number.isFinite(numeric) ? numeric : 0;
};

const getStorePriceList = (variant) =>
  Array.isArray(variant?.store_prices)
    ? variant.store_prices
    : Array.isArray(variant?.storePrices)
      ? variant.storePrices
      : [];

const resolveVariantNumericPrice = (variant) => {
  if (!variant) return 0;
  const storeCandidates = getStorePriceList(variant)
    .map((store) => extractNumericPrice(store?.price))
    .filter((n) => n > 0);
  if (storeCandidates.length > 0) {
    return Math.min(...storeCandidates);
  }

  return extractNumericPrice(
    variant.base_price ??
      variant.basePrice ??
      variant.price ??
      variant.base ??
      variant.numericPrice ??
      null,
  );
};

const resolveDeviceNumericPrice = (device) => {
  if (!device) return 0;

  const variantCandidates = Array.isArray(device.variants)
    ? device.variants
        .map((variant) => resolveVariantNumericPrice(variant))
        .filter((n) => n > 0)
    : [];
  if (variantCandidates.length > 0) {
    return Math.min(...variantCandidates);
  }

  const topLevelStores = Array.isArray(device.store_prices)
    ? device.store_prices
    : Array.isArray(device.storePrices)
      ? device.storePrices
      : [];
  const storeCandidates = topLevelStores
    .map((store) => extractNumericPrice(store?.price))
    .filter((n) => n > 0);
  if (storeCandidates.length > 0) {
    return Math.min(...storeCandidates);
  }

  return extractNumericPrice(
    device.base_price ??
      device.price ??
      device.basePrice ??
      device.numericPrice ??
      null,
  );
};

const normalizeStorePriceRow = (
  store = {},
  fallbackIndex = 0,
  variant = null,
) => {
  const storeName =
    store?.display_store_name ||
    store?.displayStoreName ||
    store?.store ||
    store?.store_name ||
    store?.storeName ||
    `Store ${fallbackIndex + 1}`;
  const rawUrl = store?.url || store?.url_link || store?.link || "";
  const price = store?.price ?? store?.base_price ?? store?.basePrice ?? null;
  const saleStartRaw =
    store?.sale_start_date ||
    store?.saleStartDate ||
    store?.sale_date ||
    store?.saleDate ||
    store?.available_from ||
    store?.availableFrom ||
    null;

  return {
    ...store,
    id:
      store?.id ??
      `${variant?.variant_id ?? variant?.id ?? "store"}-${fallbackIndex}`,
    variant_id: store?.variant_id ?? store?.variantId ?? variant?.variant_id ?? null,
    store: storeName,
    store_name: storeName,
    storeName: storeName,
    display_store_name: storeName,
    price,
    numericPrice: extractNumericPrice(price),
    url: rawUrl,
    cta_label:
      store?.cta_label ||
      store?.ctaLabel ||
      (rawUrl ? "Buy Now" : "Unavailable"),
    availability_status:
      store?.availability_status || store?.availabilityStatus || null,
    sale_start_date: saleStartRaw,
    sale_date: store?.sale_date || store?.saleDate || null,
    logo: store?.logo || store?.store_logo || store?.storeLogo || "",
  };
};

const getRenderableStorePriceRows = (source) => {
  if (!source) return [];

  const rows = getStorePriceList(source)
    .filter(Boolean)
    .map((store, index) => normalizeStorePriceRow(store, index, source))
    .filter((row) => row.store || row.numericPrice > 0 || row.url);

  rows.sort((a, b) => {
    const aPrice = Number(a.numericPrice) || 0;
    const bPrice = Number(b.numericPrice) || 0;
    if (aPrice > 0 && bPrice > 0) return aPrice - bPrice;
    if (aPrice > 0 && bPrice <= 0) return -1;
    if (aPrice <= 0 && bPrice > 0) return 1;
    return String(a.store || "").localeCompare(String(b.store || ""));
  });

  return rows;
};

const HiddenScoreBadge = () => null;

const BaseSpecScoreBadge = ({
  score,
  displayScore = null,
  size = 40,
  showSpecLabel = false,
  zeroFallback = false,
  showValue = true,
  variant = "default",
}) => {
  const normalized = normalizeScore100(score);
  const displayNormalized = normalizeScore100(displayScore);
  const percentageRaw =
    displayNormalized != null
      ? Number(displayNormalized.toFixed(1))
      : normalized != null
        ? Number(normalized.toFixed(1))
        : zeroFallback
          ? 0
          : null;
  const safePercentageRaw =
    !zeroFallback &&
    percentageRaw === 0 &&
    (displayNormalized == null || displayNormalized === 0) &&
    (normalized == null || normalized === 0)
      ? null
      : percentageRaw;
  const percentage = safePercentageRaw != null ? safePercentageRaw : null;
  const label = percentage != null ? `${percentage.toFixed(1)}%` : "--";
  const isGlass = variant === "glass";
  const containerClass = isGlass
    ? "inline-flex flex-col items-center justify-center rounded-xl border border-white/70 bg-white/60 px-2.5 py-1.5 leading-none  backdrop-blur-md ring-1 ring-white/40"
    : "inline-flex flex-col items-center justify-center rounded-md border border-blue-200 bg-blue-50/95 px-1.5 py-1 leading-none";
  const valueClass = isGlass
    ? "text-[11px] font-bold text-slate-700"
    : "text-[11px] font-bold text-blue-700";
  const labelClass = isGlass
    ? `text-[8px] font-semibold uppercase tracking-wide text-slate-500 ${
        showValue ? "mt-0.5" : ""
      }`
    : `text-[8px] font-semibold uppercase tracking-wide text-blue-600 ${
        showValue ? "mt-0.5" : ""
      }`;

  return (
    <div
      className={containerClass}
      style={{ minWidth: `${Math.max(38, Math.round(size))}px` }}
      aria-label={
        showValue
          ? percentage != null
            ? `Overall score ${percentage.toFixed(1)} percent`
            : "Overall score unavailable"
          : showSpecLabel
            ? "Spec score badge"
            : "Score badge"
      }
    >
      {showValue ? <span className={valueClass}>{label}</span> : null}
      {showSpecLabel ? (
        <span className={labelClass}>{showValue ? "Spec" : "Spec Score"}</span>
      ) : null}
    </div>
  );
};

const MobileDetailCard = () => {
  const specsRef = useRef(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState(0);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [activePageSection, setActivePageSection] = useState("detail-overview");
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const variantInitKeyRef = useRef("");
  const recentStoreKeyRef = useRef("");
  const detailFetchKeyRef = useRef("");
  const {
    selectedDevice,
    fetchDevice,
    loading,
    smartphonesLoaded,
    smartphoneCatalogFailed,
    smartphoneDetailLoading,
    smartphone,
    smartphoneAll,
    brands,
    refreshDevices,
  } = useDevice({ resources: ["smartphones", "brands"] });
  const phoneCatalog = useMemo(
    () => indexPhones(smartphoneAll?.length ? smartphoneAll : smartphone || [], resolveDeviceNumericPrice),
    [smartphoneAll, smartphone],
  );
  const { getStoreLogo } = useStoreLogos();
  const navigate = useNavigate();

  const params = useParams();
  const location = useLocation();
  const normalizeSeoSlug = useCallback((slugValue) => {
    const slug = String(slugValue || "")
      .toLowerCase()
      .trim();
    if (!slug) return "";
    if (slug.endsWith(SMARTPHONE_SEO_SUFFIX)) {
      return slug.slice(0, -SMARTPHONE_SEO_SUFFIX.length).replace(/-+$/g, "");
    }
    if (slug.endsWith(SMARTPHONE_SEO_SUFFIX_ALIAS)) {
      return slug
        .slice(0, -SMARTPHONE_SEO_SUFFIX_ALIAS.length)
        .replace(/-+$/g, "");
    }
    return slug;
  }, []);
  const toSeoDetailSlug = useCallback(
    (slugValue) => {
      const base = normalizeSeoSlug(slugValue);
      return base ? `${base}${SMARTPHONE_SEO_SUFFIX}` : "";
    },
    [normalizeSeoSlug],
  );
  const getPreferredDeviceRouteSeed = useCallback((device) => {
    for (const value of [
      device?.name,
      device?.product_name,
      device?.productName,
      device?.basic_info?.product_name,
      device?.model,
      device?.model_number,
      device?.basic_info?.model,
      device?.basic_info?.model_number,
      device?.brand,
    ]) {
      const slug = generateSlug(value || "");
      if (slug) return slug;
    }
    return "";
  }, []);
  const getCanonicalSeoSlugForDevice = useCallback(
    (device) => {
      const seed = getPreferredDeviceRouteSeed(device);
      return seed ? toSeoDetailSlug(seed) : "";
    },
    [getPreferredDeviceRouteSeed, toSeoDetailSlug],
  );
  const query = new URLSearchParams(location.search);
  const model = query.get("model");
  const variantQuery = query.get("variantId") || query.get("variant_id");
  const ramParam = query.get("ram");
  const storageParam = query.get("storage");
  const routeProductId = useMemo(() => {
    const rawId = snapshotProductId(location.pathname) ??
      location.state?.productId ??
      location.state?.product_id ??
      location.state?.id ??
      null;
    const numericId = Number(rawId);
    return Number.isInteger(numericId) && numericId > 0 ? numericId : null;
  }, [location.pathname, location.state]);

  // Extract slug from route params (SEO-friendly slug-based URL)
  const routeSlug = params.slug || null;
  const normalizedRouteSlug = useMemo(
    () =>
      String(routeSlug || "")
        .toLowerCase()
        .trim()
        .replace(/\/+$/g, ""),
    [routeSlug],
  );
  const routeBaseSlug = useMemo(
    () => normalizeSeoSlug(routeSlug),
    [normalizeSeoSlug, routeSlug],
  );
  const canonicalRouteSlug = useMemo(
    () => (routeSlug ? toSeoDetailSlug(routeSlug) : ""),
    [routeSlug, toSeoDetailSlug],
  );
  const hasRecoverableSeoAlias = useMemo(
    () =>
      Boolean(
        routeSlug &&
        canonicalRouteSlug &&
        normalizedRouteSlug.endsWith(SMARTPHONE_SEO_SUFFIX_ALIAS),
      ),
    [canonicalRouteSlug, normalizedRouteSlug, routeSlug],
  );
  const shouldRenderAliasNotFound = Boolean(
    routeSlug &&
    canonicalRouteSlug &&
    normalizedRouteSlug !== canonicalRouteSlug &&
    !hasRecoverableSeoAlias,
  );

  // Convert slug to searchable model name
  const modelFromSlug = routeBaseSlug
    ? extractNameFromSlug(routeBaseSlug)
    : null;
  const searchModel = model || modelFromSlug;

  // Try to find device locally by slug match first
  const findDeviceBySlug = useCallback(
    (slug) => {
      if (!slug) return null;
      const catalog = smartphoneAll?.length ? smartphoneAll : smartphone;
      if (!catalog) return null;
      const searchSlug = generateSlug(normalizeSeoSlug(slug));
      return (Array.isArray(catalog) ? catalog : [catalog]).find((d) =>
        [
          d?.name,
          d?.model,
          d?.product_name,
          d?.productName,
          d?.model_number,
          d?.basic_info?.product_name,
          d?.basic_info?.model,
          d?.basic_info?.model_number,
        ].some((value) => generateSlug(normalizeSeoSlug(value)) === searchSlug),
      );
    },
    [smartphone, smartphoneAll, normalizeSeoSlug],
  );

  useEffect(() => {
    if (!canonicalRouteSlug || shouldRenderAliasNotFound) return;
    const currentPath =
      typeof window !== "undefined"
        ? window.location.pathname
        : location.pathname || "";
    const normalizedCurrentPath =
      currentPath && currentPath.length > 1
        ? currentPath.replace(/\/+$/g, "")
        : currentPath || "/";
    const desiredPath = `/smartphones/${canonicalRouteSlug}`;

    if (normalizedCurrentPath !== desiredPath) {
      navigate(`${desiredPath}${location.search || ""}`, {
        replace: true,
        state: location.state,
      });
    }
  }, [
    canonicalRouteSlug,
    location.pathname,
    location.search,
    location.state,
    navigate,
    shouldRenderAliasNotFound,
  ]);

  // Update URL to match canonical slug-based path if needed
  useEffect(() => {
    if (shouldRenderAliasNotFound) return;
    const mobileDataLocal = selectedDevice?.smartphones?.[0] || selectedDevice;
    if (!mobileDataLocal || !routeSlug) return;

    const requestedSlug = generateSlug(normalizeSeoSlug(routeSlug));
    const selectedMatchesRoute = [
      mobileDataLocal?.name,
      mobileDataLocal?.model,
      mobileDataLocal?.product_name,
      mobileDataLocal?.productName,
      mobileDataLocal?.model_number,
      mobileDataLocal?.basic_info?.product_name,
      mobileDataLocal?.basic_info?.model,
      mobileDataLocal?.basic_info?.model_number,
    ].some((value) => generateSlug(normalizeSeoSlug(value)) === requestedSlug);
    if (!selectedMatchesRoute) return;

    const canonicalSeoSlug = getCanonicalSeoSlugForDevice(mobileDataLocal);
    if (!canonicalSeoSlug) return;

    const desiredPath = `/smartphones/${canonicalSeoSlug}`;
    const nextSearchParams = new URLSearchParams(location.search || "");
    // Strip lookup/share-only params only when we truly need to correct the
    // pathname. If the user requested the canonical path with extra params like
    // `?id=146`, keep the page in place and rely on canonical/noindex tags
    // instead of client-side redirecting.
    [
      "id",
      "model",
      "shared",
      "variantId",
      "variant_id",
      "storeId",
      "store_id",
      "storeName",
      "store",
    ].forEach((key) => nextSearchParams.delete(key));
    const normalizedCurrentPath =
      window.location.pathname && window.location.pathname.length > 1
        ? window.location.pathname.replace(/\/+$/g, "")
        : window.location.pathname || "/";

    if (normalizedCurrentPath !== desiredPath) {
      const nextSearch = nextSearchParams.toString();
      const desiredUrl = `${desiredPath}${nextSearch ? `?${nextSearch}` : ""}`;
      navigate(desiredUrl, { replace: true, state: location.state });
    }
  }, [
    getCanonicalSeoSlugForDevice,
    selectedDevice,
    routeSlug,
    navigate,
    location.search,
    location.state,
    normalizeSeoSlug,
    shouldRenderAliasNotFound,
  ]);

  // Prefer a locally-resolved device (by slug) before falling back to
  // `selectedDevice` which may have been set via other flows.
  const localResolved = routeSlug ? findDeviceBySlug(routeBaseSlug) : null;
  const selectedResolved =
    selectedDevice?.smartphones?.[0] || selectedDevice || null;
  const doesDeviceMatchRoute = useCallback(
    (device) => {
      if (!device || !routeBaseSlug) return false;
      const searchSlug = generateSlug(normalizeSeoSlug(routeBaseSlug));
      return [
        device?.name,
        device?.model,
        device?.product_name,
        device?.productName,
        device?.model_number,
        device?.basic_info?.product_name,
        device?.basic_info?.model,
        device?.basic_info?.model_number,
      ].some((value) => generateSlug(normalizeSeoSlug(value)) === searchSlug);
    },
    [normalizeSeoSlug, routeBaseSlug],
  );
  const selectedResolvedForRoute = useMemo(
    () =>
      routeSlug
        ? doesDeviceMatchRoute(selectedResolved)
          ? selectedResolved
          : null
        : selectedResolved,
    [doesDeviceMatchRoute, routeSlug, selectedResolved],
  );

  const resolvedId = localResolved?.product_id ?? localResolved?.id ?? routeProductId;
  useEffect(() => {
    if (shouldRenderAliasNotFound || !routeSlug) return;
    if (resolvedId == null) return;
    const fetchKey = `${routeSlug}:${resolvedId}`;
    if (detailFetchKeyRef.current === fetchKey) return;
    detailFetchKeyRef.current = fetchKey;
    fetchDevice(resolvedId);
  }, [
    fetchDevice,
    resolvedId,
    routeSlug,
    shouldRenderAliasNotFound,
  ]);
  // Normalize incoming device object into a shape the UI expects.
  const detectAiPhone = (d) => {
    if (!d) return false;
    if (d.is_ai || d.ai_phone || d.isAi || d.ai) return true;
    const candidates = [
      d.features,
      d.tags,
      d.keywords,
      d.ai_features,
      d.performance?.ai_features,
      d.camera?.ai,
      d.camera?.ai_features,
      d.description,
      d.summary,
    ];
    for (const c of candidates) {
      if (!c) continue;
      if (Array.isArray(c) && c.some((x) => /ai/i.test(String(x)))) return true;
      if (typeof c === "string" && /\bai\b/i.test(c)) return true;
    }
    try {
      if (/\bai\b/i.test(JSON.stringify(d.camera || {}))) return true;
    } catch (e) {}
    return false;
  };

  const pickFirstBatteryValue = (...values) => {
    for (const value of values) {
      if (value === 0) return value;
      if (value === null || value === undefined) continue;
      if (typeof value === "string" && value.trim() === "") continue;
      return value;
    }
    return null;
  };

  const getLocalDateOnlyString = (value = new Date()) => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const normalizeDateLikeValue = (value) => {
    if (value == null) return null;
    if (value instanceof Date) {
      const dateOnly = getLocalDateOnlyString(value);
      return dateOnly ? `${dateOnly}T00:00:00` : null;
    }
    if (typeof value === "object") return null;
    const raw = String(value).trim();
    if (!raw) return null;
    const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch)
      return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T00:00:00`;
    const dmyMatch = raw.match(/^(\d{1,2})[\s/-](\d{1,2})[\s/-](\d{4})$/);
    if (dmyMatch) {
      const day = String(Number(dmyMatch[1])).padStart(2, "0");
      const month = String(Number(dmyMatch[2])).padStart(2, "0");
      return `${dmyMatch[3]}-${month}-${day}T00:00:00`;
    }
    const dateOnly = getLocalDateOnlyString(raw);
    return dateOnly ? `${dateOnly}T00:00:00` : null;
  };

  const formatDateForDisplay = (value) => {
    const normalized = normalizeDateLikeValue(value);
    if (!normalized) return "N/A";
    try {
      return new Date(normalized).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch (e) {
      return "N/A";
    }
  };

  const isFutureDateValue = (value) => {
    const normalized = normalizeDateLikeValue(value);
    if (!normalized) return false;
    const parsed = new Date(normalized);
    if (Number.isNaN(parsed.getTime())) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return parsed.getTime() > today.getTime();
  };

  const normalizeLaunchStatus = (value) => {
    if (!value) return null;
    const text = String(value).trim().toLowerCase();
    if (!text) return null;
    if (/rumou?r/.test(text)) return "rumored";
    if (/announce/.test(text)) return "announced";
    if (/(upcoming|coming soon|expected|scheduled)/i.test(text))
      return "upcoming";
    if (/(available|on sale|in stock)/i.test(text)) return "available";
    if (/(released|launched|out now)/i.test(text)) return "released";
    return null;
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
    if (/(on sale|in stock|sale live|live)/i.test(text)) return "on_sale";
    if (/(sale[\s_-]?tbd|sale[\s_-]?ta|tbd)/i.test(text)) return "sale_tbd";
    return null;
  };

  const getCompareLimitForStage = (stage) => {
    if (stage === "rumored") return 0;
    if (stage === "announced") return 2;
    return 4;
  };

  const getCompetitorLimitForStage = (stage) => {
    if (stage === "rumored") return 0;
    if (stage === "upcoming") return 0;
    if (stage === "announced") return 2;
    return 10;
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

    const variants = Array.isArray(device?.variants)
      ? device.variants
      : Array.isArray(device?.variants_json)
        ? device.variants_json
        : [];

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
      ) || String(store.url || store.link || "").trim(),
    );
  };

  const hasSpecScoreMarketSignal = (device) => {
    if (!device || typeof device !== "object") return false;

    if (getSaleStartDateFromDevice(device)) return true;

    if (
      parseMarketPriceValue(
        device.price ??
          device.current_price ??
          device.launch_price ??
          device.starting_price ??
          device.price_in_india ??
          device.expected_price,
      )
    ) {
      return true;
    }

    const stores = Array.isArray(device.storePrices)
      ? device.storePrices
      : Array.isArray(device.store_prices)
        ? device.store_prices
        : [];
    if (stores.some(hasStoreMarketSignal)) return true;

    const variants = Array.isArray(device.variants)
      ? device.variants
      : Array.isArray(device.variants_json)
        ? device.variants_json
        : [];
    return variants.some((variant) => {
      if (!variant || typeof variant !== "object") return false;
      if (
        normalizeDateLikeValue(
          variant.saleStartDate ??
            variant.sale_start_date ??
            variant.saleDate ??
            variant.sale_date,
        )
      ) {
        return true;
      }
      if (
        parseMarketPriceValue(
          variant.price ??
            variant.current_price ??
            variant.launch_price ??
            variant.starting_price ??
            variant.expected_price,
        )
      ) {
        return true;
      }
      const variantStores = Array.isArray(variant.storePrices)
        ? variant.storePrices
        : Array.isArray(variant.store_prices)
          ? variant.store_prices
          : [];
      return variantStores.some(hasStoreMarketSignal);
    });
  };

  const isSpecScoreAllowed = (device = null) =>
    device?.allowSpecScore === true || device?.allow_spec_score === true;

  const getSaleStartDateFromDevice = (device) => {
    if (!device) return null;
    const direct = normalizeDateLikeValue(
      device.availableDate ||
        device.available_date ||
        device.predictedAvailableDate ||
        device.predicted_available_date ||
        device.sale_start_date ||
        device.saleStartDate ||
        device.sale_date ||
        device.saleDate ||
        null,
    );
    if (direct) return new Date(direct);

    const storePrices = Array.isArray(device.storePrices)
      ? device.storePrices
      : Array.isArray(device.store_prices)
        ? device.store_prices
        : [];
    for (const store of storePrices) {
      const storeDate = normalizeDateLikeValue(
        store?.sale_start_date ||
          store?.saleStartDate ||
          store?.sale_date ||
          store?.saleDate ||
          store?.available_from ||
          store?.availableFrom ||
          null,
      );
      if (storeDate) return new Date(storeDate);
    }

    const variants = Array.isArray(device.variants)
      ? device.variants
      : Array.isArray(device.variants_json)
        ? device.variants_json
        : [];
    for (const variant of variants) {
      const variantDate = normalizeDateLikeValue(
        variant?.sale_start_date ||
          variant?.saleStartDate ||
          variant?.sale_date ||
          variant?.saleDate ||
          null,
      );
      if (variantDate) return new Date(variantDate);
      const stores = Array.isArray(variant?.store_prices)
        ? variant.store_prices
        : Array.isArray(variant?.storePrices)
          ? variant.storePrices
          : [];
      for (const store of stores) {
        const storeDate = normalizeDateLikeValue(
          store?.sale_start_date ||
            store?.saleStartDate ||
            store?.sale_date ||
            store?.saleDate ||
            store?.available_from ||
            store?.availableFrom ||
            null,
        );
        if (storeDate) return new Date(storeDate);
      }
    }
    return null;
  };

  const getDeviceLaunchStatus = (device) => {
    if (!device) return null;
    const saleStart = getSaleStartDateFromDevice(device);
    if (saleStart) {
      const today = new Date(`${getLocalDateOnlyString()}T00:00:00`);
      return saleStart.getTime() > today.getTime() ? "upcoming" : "available";
    }
    const hasStoreEntries =
      getDeviceStoreRows(device).some(hasStoreMarketSignal);
    if (!hasStoreEntries) {
      return "upcoming";
    }
    return "available";
  };

  const getBatteryCapacityRaw = (deviceData) => {
    if (!deviceData) return null;
    const batteryData = deviceData?.battery;
    const nested =
      batteryData && typeof batteryData === "object"
        ? pickFirstBatteryValue(
            batteryData.battery_capacity_mah,
            batteryData.battery_capacity,
            batteryData.capacity_mAh,
            batteryData.capacity_mah,
            batteryData.capacity,
            batteryData.battery,
          )
        : null;

    return pickFirstBatteryValue(
      nested,
      typeof batteryData === "string" || typeof batteryData === "number"
        ? batteryData
        : null,
      deviceData?.battery_capacity_mah,
      deviceData?.battery_capacity,
      deviceData?.batteryCapacity,
    );
  };

  const getBatteryCapacityMah = (deviceData) => {
    const raw = getBatteryCapacityRaw(deviceData);
    if (raw === null || raw === undefined) return null;
    if (typeof raw === "number" && Number.isFinite(raw)) return raw;
    const m = String(raw).match(/(\d{3,6})/);
    return m ? parseInt(m[1], 10) : null;
  };

  const parseMegapixelValue = (value) => {
    if (value == null || value === "") return null;
    if (typeof value === "number" && Number.isFinite(value)) return value;
    const str = String(value);
    const mpMatch = str.match(/(\d+(?:\.\d+)?)\s*mp/i);
    if (mpMatch) return Number(mpMatch[1]);
    const numMatch = str.match(/(\d{1,4}(?:\.\d+)?)/);
    return numMatch ? Number(numMatch[1]) : null;
  };

  const getMainCameraMp = (deviceData) => {
    if (!deviceData) return null;
    const camera = deviceData.camera || {};

    const direct = parseMegapixelValue(camera.main_camera_megapixels);
    if (direct) return Math.round(direct);

    const tryObjects = [
      camera.main_camera,
      camera.main,
      camera.primary,
      camera.rear_camera?.main_camera,
      camera.rear_camera?.main,
      camera.rear_camera?.wide,
      camera.rear_camera?.primary,
    ];

    for (const item of tryObjects) {
      if (!item) continue;
      if (typeof item === "object") {
        const nested =
          parseMegapixelValue(item.resolution) ||
          parseMegapixelValue(item.megapixels) ||
          parseMegapixelValue(item.main_camera_megapixels) ||
          parseMegapixelValue(item.sensor);
        if (nested) return Math.round(nested);
      }
      const parsed = parseMegapixelValue(item);
      if (parsed) return Math.round(parsed);
    }

    const rear = camera.rear_camera;
    if (rear && typeof rear === "object" && !Array.isArray(rear)) {
      const candidates = Object.values(rear)
        .map((lens) => {
          if (!lens) return null;
          if (typeof lens === "object") {
            return (
              parseMegapixelValue(lens.resolution) ||
              parseMegapixelValue(lens.megapixels) ||
              parseMegapixelValue(lens.main_camera_megapixels)
            );
          }
          return parseMegapixelValue(lens);
        })
        .filter((v) => Number.isFinite(v));
      if (candidates.length > 0) {
        return Math.round(Math.max(...candidates));
      }
    }

    return null;
  };

  const normalizeSmartphone = (d) => {
    if (!d) return null;
    const out = { ...d };

    out.id = d.product_id ?? d.id ?? d._id ?? null;
    out.brand = d.brand_name ?? d.brand ?? d.manufacturer ?? "";
    out.name = d.name ?? d.model ?? d.title ?? "";
    out.model = d.model ?? d.name ?? out.name;
    out.images = catalogImages(d.images ?? d.photos ?? d.images_urls ?? [], d);
    out.launch_date =
      normalizeDateLikeValue(d.launch_date) ||
      normalizeDateLikeValue(d.launchDate) ||
      normalizeDateLikeValue(d.created_at) ||
      normalizeDateLikeValue(d.createdAt);
    out.launch_status_override =
      d.launch_status_override ||
      d.launchStatusOverride ||
      out.launch_status_override ||
      null;

    // Normalize performance (clone to avoid mutating possibly read-only objects)
    const perfSrc = d.performance || out.performance || {};
    const perf = { ...perfSrc };
    perf.processor = perf.processor || d.processor || d.cpu || "";
    if (!perf.ram) {
      perf.ram = d.performance?.ram || d.ram || "";
      if (!perf.ram && Array.isArray(d.performance?.ram_options)) {
        perf.ram = d.performance.ram_options.join(" / ");
      }
    }
    perf.operating_system =
      perf.operating_system ||
      d.performance?.operating_system ||
      d.performance?.os ||
      "";

    // Normalize storage
    perf.storage =
      perf.storage ||
      d.performance?.storage ||
      d.performance?.ROM_storage ||
      "";
    if (!perf.storage && Array.isArray(d.performance?.storage_options)) {
      perf.storage = d.performance.storage_options.join(" / ");
    }
    out.performance = perf;

    // Normalize variants
    out.variants = (d.variants || d.variant || []).map((v) => ({
      id: v.variant_id ?? v.id ?? v.variantId ?? null,
      variant_id: v.variant_id ?? v.id ?? v.variantId ?? null,
      ram: v.ram ?? v.memory ?? v.RAM ?? "",
      storage: v.storage ?? v.ROM_storage ?? v.storage_options ?? "",
      base_price: v.base_price ?? v.price ?? v.basePrice ?? null,
      store_prices: v.store_prices ?? v.storePrices ?? v.stores ?? [],
      color_name: v.color_name ?? v.color ?? v.colour ?? "",
      color_code: v.color_code ?? v.colorCode ?? v.hex ?? null,
      ...v,
    }));
    out.base_price = d.base_price ?? d.basePrice ?? out.base_price ?? null;
    out.price = d.price ?? out.price ?? null;
    out.numericPrice = d.numericPrice ?? out.numericPrice ?? null;
    out.store_prices =
      d.store_prices ?? d.storePrices ?? out.store_prices ?? [];
    out.storePrices = d.storePrices ?? d.store_prices ?? out.storePrices ?? [];

    // Pick sensible defaults for performance.ram/storage from variants if missing
    if (
      (!out.performance.ram || out.performance.ram === "") &&
      out.variants.length
    ) {
      out.performance.ram = out.variants[0].ram || out.performance.ram;
    }
    if (
      (!out.performance.storage || out.performance.storage === "") &&
      out.variants.length
    ) {
      out.performance.storage =
        out.variants[0].storage || out.performance.storage;
    }

    // Camera main megapixels heuristic
    out.camera = out.camera || {};
    // Try common camera locations (clone camera object before mutating)
    const camSrc = d.camera || out.camera || {};
    const cam = { ...camSrc };
    const parsedMainMp = getMainCameraMp(d);
    if (!cam.main_camera_megapixels && parsedMainMp != null) {
      cam.main_camera_megapixels = parsedMainMp;
    }
    out.camera = cam;

    // Normalize battery capacity in mAh (clone to avoid mutating originals)
    const battSrc = d.battery || out.battery || {};
    const batt = { ...battSrc };
    const capRaw = getBatteryCapacityRaw(d);
    const capMah = getBatteryCapacityMah(d);
    if (capRaw != null) {
      if (!batt.battery_capacity_mah && capMah != null) {
        batt.battery_capacity_mah = capMah;
      }
      if (!batt.capacity) {
        batt.capacity = capRaw;
      }
      if (!batt.battery) {
        batt.battery = d.battery?.battery ?? capRaw;
      }
      if (!batt.battery_capacity && d.battery?.battery_capacity != null) {
        batt.battery_capacity = d.battery.battery_capacity;
      }
    }
    out.battery = batt;

    // Keep other friendly aliases (connectivity/network/ports/audio/sensors)
    out.connectivity = out.connectivity || d.connectivity || {};
    out.network = out.network || d.network || {};
    out.ports = out.ports || d.ports || {};
    out.audio = out.audio || d.audio || {};
    out.multimedia = out.multimedia || d.multimedia || {};
    out.build_design = out.build_design || d.build_design || d.design || {};
    out.sensors = Array.isArray(d.sensors)
      ? d.sensors
      : typeof d.sensors === "string"
        ? [d.sensors]
        : out.sensors || [];

    // Provide UI-friendly JSON shapes for components (follow the provided UI type rules)
    out.display_json =
      d.display_json ||
      d.display ||
      (d.screen || d.screen_size
        ? {
            size: d.display?.size || d.screen_size || d.screen || "",
            resolution: d.display?.resolution || d.resolution || "",
            refresh_rate: d.display?.refresh_rate || d.refresh_rate || "",
            touch_sampling_rate:
              d.display?.touch_sampling_rate || d.touch_sampling_rate || "",
            screen_to_body_ratio:
              d.display?.screen_to_body_ratio || d.screen_to_body_ratio || "",
            panel: d.display?.panel || d.panel || "",
            pixel_density: d.display?.pixel_density || d.pixel_density || "",
            brightness: d.display?.brightness || d.brightness || {},
            color_gamut: d.display?.color_gamut || {},
            color_depth: d.display?.color_depth || "",
            protection: d.display?.protection || "",
            ai_features: d.display?.ai_features || [],
          }
        : d.display_json || {});

    out.performance_json =
      d.performance_json ||
      d.performance ||
      (perf
        ? {
            operating_system: perf.operating_system || perf.os || "",
            processor: perf.processor || perf.cpu || "",
            cpu: perf.cpu || perf.processor || "",
            gpu: perf.gpu || "",
            ram_type: d.ram_type || perf.ram_type || "",
            storage_type: d.storage_type || perf.storage_type || "",
            ram: perf.ram || "",
            storage: perf.storage || "",
            ai_features: d.performance?.ai_features || [],
          }
        : {});

    out.battery_json =
      d.battery_json ||
      d.battery ||
      (batt
        ? {
            capacity: batt.battery_capacity_mah
              ? `${batt.battery_capacity_mah} mAh`
              : batt.capacity || batt.battery || "",
            rated_capacity: batt.rated_capacity || "",
            fast_charging: batt.fast_charging || d.fast_charging || "",
            ai_features: batt.ai_features || [],
          }
        : {});

    out.camera_json =
      d.camera_json ||
      d.camera ||
      (d.camera || cam
        ? {
            rear_camera:
              d.camera?.rear_camera ||
              camSrc?.rear_camera ||
              cam?.rear_camera ||
              d.camera?.rear ||
              cam?.rear ||
              cam,
            front_camera:
              d.camera?.front_camera || d.front_camera || cam?.front || {},
            shooting_modes: d.camera?.shooting_modes || d.shooting_modes || {},
            ai_features: d.camera?.ai_features || d.ai_features || [],
          }
        : {});

    out.multimedia_json = d.multimedia_json || d.multimedia || d.media || {};

    out.connectivity_json =
      d.connectivity_json || out.connectivity || d.connectivity || {};

    out.network_json = d.network_json || out.network || d.network || {};

    out.positioning_json =
      d.positioning_json || d.positioning || out.positioning || {};

    out.variants_json =
      d.variants_json ||
      (Array.isArray(d.variants) && d.variants.length
        ? d.variants.map((v) => ({
            ram: v.ram || v.memory || "",
            storage: v.storage || v.ROM_storage || "",
            base_price: v.base_price ?? v.price ?? null,
            variant_id: v.variant_id ?? v.id ?? v.variantId ?? null,
            store_prices: v.store_prices || v.storePrices || v.stores || [],
            color_name: v.color_name || v.color || v.colour || "",
            color_code: v.color_code || v.colorCode || v.hex || null,
          }))
        : out.variants || []);

    const mergeAi = new Set([
      ...(d.ai_features_json || d.ai_features || []),
      ...(d.performance?.ai_features || []),
      ...(d.camera?.ai_features || []),
      ...(d.multimedia?.ai_features || []),
    ]);
    out.ai_features_json = Array.from(mergeAi).filter(Boolean);

    out.isAiPhone = detectAiPhone(d);

    out.images_json = d.images_json || d.images || out.images || [];

    out.build_design_json = d.build_design_json ||
      d.design ||
      out.build_design || {
        height: d.height || d.dimensions?.height || "",
        width: d.width || d.dimensions?.width || "",
        thickness: d.thickness || d.dimensions?.thickness || [],
        weight: d.weight || "",
        colors: d.colors || out.colors || [],
        water_dust_resistance: d.water_dust_resistance || d.ip_rating || "",
      };

    out.sensors = Array.isArray(d.sensors)
      ? d.sensors
      : typeof d.sensors === "string"
        ? [d.sensors]
        : out.sensors || [];

    out.biometrics = d.biometrics || out.biometrics || {};
    const canShowSpecScore = isSpecScoreAllowed(out);
    if (!canShowSpecScore) {
      out.spec_score_v2_raw = null;
      out.specScoreV2Raw = null;
      out.spec_score = null;
      out.specScore = null;
      out.hook_score = null;
      out.hookScore = null;
      out.Hookss_score = null;
      out.HookssScore = null;
      out.spec_score_v2 = null;
      out.specScoreV2 = null;
      out.spec_score_display = null;
      out.specScoreDisplay = null;
      out.spec_score_v2_display_80_98 = null;
      out.specScoreV2Display8098 = null;
      out.overall_score = null;
      out.overallScore = null;
      out.overall_score_v2 = null;
      out.overallScoreV2 = null;
      out.overall_score_display = null;
      out.overallScoreDisplay = null;
      out.overall_score_v2_display_80_98 = null;
      out.overallScoreV2Display8098 = null;
    }

    return out;
  };

  const mobileData = useMemo(
    () =>
      normalizeSmartphone(
        selectedResolvedForRoute ||
          localResolved ||
          (!routeSlug ? selectedResolved : null),
      ),
    [localResolved, routeSlug, selectedResolved, selectedResolvedForRoute],
  );
  const scoreSourceData = useMemo(() => {
    const candidates = [
      mobileData,
      selectedResolvedForRoute,
      localResolved,
      selectedResolved,
    ].filter(Boolean);

    for (const candidate of candidates) {
      const normalized = normalizeSmartphone(candidate);
      const directRawSpecScore =
        normalized?.spec_score ??
        normalized?.specScore ??
        candidate?.spec_score ??
        candidate?.specScore ??
        null;

      const numeric = Number(directRawSpecScore);
      if (Number.isFinite(numeric) && directRawSpecScore !== "") {
        return normalized;
      }
    }

    return mobileData ?? null;
  }, [localResolved, mobileData, selectedResolved, selectedResolvedForRoute]);
  const resolvedCanonicalRouteSlug = useMemo(
    () =>
      getCanonicalSeoSlugForDevice(
        mobileData ||
          selectedResolvedForRoute ||
          localResolved ||
          selectedResolved,
      ),
    [
      getCanonicalSeoSlugForDevice,
      localResolved,
      mobileData,
      selectedResolved,
      selectedResolvedForRoute,
    ],
  );
  const carouselImages = Array.isArray(mobileData?.images)
    ? mobileData.images.filter(Boolean)
    : [];

  useEffect(() => {
    setGalleryOpen(false);
    setActivePageSection("detail-overview");
  }, [routeSlug]);

  const launchStatus = useMemo(
    () => getDeviceLaunchStatus(mobileData),
    [mobileData],
  );
  const hasMeaningfulSpecContent = (value) => {
    if (value == null || value === false) return false;
    if (typeof value === "string") {
      const text = value.trim();
      if (!text) return false;
      const lower = text.toLowerCase();
      return ![
        "n/a",
        "na",
        "null",
        "undefined",
        "invalid date",
        "{}",
        "[]",
      ].includes(lower);
    }
    if (typeof value === "number") return Number.isFinite(value);
    if (Array.isArray(value)) return value.some(hasMeaningfulSpecContent);
    if (typeof value === "object") {
      return Object.values(value).some(hasMeaningfulSpecContent);
    }
    return Boolean(value);
  };
  const resolveVisibleSpecScore = (device) => {
    if (!device || typeof device !== "object") return null;
    const score = resolveSmartphoneBadgeScore(device);
    return score == null ? null : Number(formatSmartphoneBadgeScore(score));
  };
  const serverPolicy = useMemo(() => {
    const allowCompareRaw =
      mobileData?.allowCompare ?? mobileData?.allow_compare ?? null;
    const allowCompetitorsRaw =
      mobileData?.allowCompetitors ?? mobileData?.allow_competitors ?? null;
    const allowSpecScoreRaw =
      mobileData?.allowSpecScore ?? mobileData?.allow_spec_score ?? null;
    const compareLimitRaw = Number(
      mobileData?.compareLimit ?? mobileData?.compare_limit ?? NaN,
    );
    const competitorLimitRaw = Number(
      mobileData?.competitorLimit ?? mobileData?.competitor_limit ?? NaN,
    );

    return {
      allowCompare:
        typeof allowCompareRaw === "boolean" ? allowCompareRaw : null,
      allowCompetitors:
        typeof allowCompetitorsRaw === "boolean" ? allowCompetitorsRaw : null,
      allowSpecScore:
        typeof allowSpecScoreRaw === "boolean" ? allowSpecScoreRaw : null,
      compareLimit: Number.isFinite(compareLimitRaw) ? compareLimitRaw : null,
      competitorLimit: Number.isFinite(competitorLimitRaw)
        ? competitorLimitRaw
        : null,
    };
  }, [mobileData]);
  const launchDateRaw =
    mobileData?.launch_date ?? mobileData?.launchDate ?? null;
  const launchDateParsed = launchDateRaw ? new Date(launchDateRaw) : null;
  const hasLaunchDate =
    Boolean(launchDateRaw) &&
    !Number.isNaN(launchDateParsed?.getTime?.() ?? Number.NaN);
  const compareLimit = useMemo(() => {
    if (serverPolicy.allowCompare === false) return 0;
    if (Number.isFinite(serverPolicy.compareLimit))
      return serverPolicy.compareLimit;
    return getCompareLimitForStage(launchStatus);
  }, [launchStatus, serverPolicy]);
  const compareDisabled = compareLimit === 0;
  const allowSpecScore = serverPolicy.allowSpecScore === true;
  const SpecScoreBadge = allowSpecScore ? BaseSpecScoreBadge : HiddenScoreBadge;
  const headerSpecScoreValue = useMemo(() => {
    if (!allowSpecScore || !scoreSourceData) return null;
    const resolvedValue = resolveVisibleSpecScore(scoreSourceData);
    if (resolvedValue == null) return null;
    const rawValue = Number(resolvedValue);
    return Number.isFinite(rawValue)
      ? formatSmartphoneBadgeScore(rawValue)
      : null;
  }, [allowSpecScore, scoreSourceData]);
  const pickScore100 = useCallback((...values) => {
    for (const value of values) {
      const normalized = normalizeScore100(value);
      if (normalized != null) return normalized;
    }
    return null;
  }, []);
  const buildScoreSummary = useCallback(
    (deviceData) => {
      if (!deviceData) {
        return {
          overall: null,
          overallDisplay: null,
          sections: [],
        };
      }

      const normalizeScoreSource = (value) =>
        String(value || "")
          .trim()
          .toLowerCase();
      const resolvePersistedScore = (value, source) => {
        const normalized = normalizeScore100(value);
        if (normalized == null) return null;

        const sourceKey = normalizeScoreSource(source);
        if (
          normalized === 0 &&
          (!sourceKey || sourceKey.includes("unavailable"))
        ) {
          return null;
        }
        if (sourceKey.includes("fallback")) return null;

        return normalized;
      };

      const sphereRating =
        deviceData.sphere_rating ||
        deviceData.ratings ||
        deviceData.rating_json ||
        {};
      const specScoreSource =
        deviceData.spec_score_source ?? deviceData.specScoreSource;
      const overallScoreSource =
        deviceData.overall_score_source ?? deviceData.overallScoreSource;
      const persistedSpecScore = pickScore100(
        resolvePersistedScore(deviceData.spec_score, specScoreSource),
        resolvePersistedScore(deviceData.specScore, specScoreSource),
      );
      const persistedOverallScore = pickScore100(
        resolvePersistedScore(deviceData.overall_score, overallScoreSource),
        resolvePersistedScore(deviceData.overallScore, overallScoreSource),
      );

      const sections = [
        {
          key: "performance",
          label: "Performance",
          icon: FaBolt,
          fillColor: "#6d28d9",
          score: pickScore100(
            deviceData.performance?.score,
            deviceData.performance_json?.score,
            sphereRating?.performance?.score,
            sphereRating?.performance,
          ),
        },
        {
          key: "display",
          label: "Display",
          icon: FaExpand,
          fillColor: "#2563eb",
          score: pickScore100(
            deviceData.display?.score,
            deviceData.display_json?.score,
            sphereRating?.display?.score,
            sphereRating?.display,
          ),
        },
        {
          key: "camera",
          label: "Camera",
          icon: FaCamera,
          fillColor: "#0d9488",
          score: pickScore100(
            deviceData.camera?.score,
            deviceData.camera_json?.score,
            sphereRating?.camera?.score,
            sphereRating?.camera,
          ),
        },
        {
          key: "battery",
          label: "Battery",
          icon: FaBatteryFull,
          fillColor: "#059669",
          score: pickScore100(
            deviceData.battery?.score,
            deviceData.battery_json?.score,
            sphereRating?.battery?.score,
            sphereRating?.battery,
          ),
        },
        {
          key: "network",
          label: "Network",
          icon: FaWifi,
          fillColor: "#7c3aed",
          score: pickScore100(
            deviceData.network?.score,
            deviceData.network_json?.score,
            deviceData.connectivity?.score,
            deviceData.connectivity_json?.score,
            sphereRating?.network?.score,
            sphereRating?.connectivity?.score,
            sphereRating?.network,
            sphereRating?.connectivity,
          ),
        },
      ];

      const overall = pickScore100(persistedOverallScore, persistedSpecScore);

      return {
        overall,
        overallDisplay: overall,
        sections,
      };
    },
    [pickScore100],
  );
  const scoreSummary = useMemo(() => {
    if (!scoreSourceData || !allowSpecScore) {
      return {
        overall: null,
        overallDisplay: null,
        sections: [],
      };
    }
    return buildScoreSummary(scoreSourceData);
  }, [scoreSourceData, buildScoreSummary, allowSpecScore]);
  const getSectionScore = useCallback(
    (key) => {
      if (!key || key === "overall") return scoreSummary.overall;
      const matched = scoreSummary.sections.find(
        (section) => section.key === key,
      );
      return matched?.score ?? null;
    },
    [scoreSummary],
  );
  const showInitialLoading = (!smartphonesLoaded || loading || smartphoneDetailLoading) && !mobileData;
  const needsRetry = !mobileData && !showInitialLoading && (smartphoneCatalogFailed || !smartphone?.length);
  const retryProduct = useCallback(() => {
    refreshDevices();
    if (resolvedId && !shouldRenderAliasNotFound) fetchDevice(resolvedId);
  }, [refreshDevices, fetchDevice, resolvedId, shouldRenderAliasNotFound]);
  const retriedSlug = useRef(null);
  useEffect(() => {
    if (!needsRetry || !routeSlug || retriedSlug.current === routeSlug) return;
    const timer = window.setTimeout(() => {
      retriedSlug.current = routeSlug;
      if (navigator.onLine !== false) retryProduct();
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [needsRetry, routeSlug, retryProduct]);

  const variants = useMemo(
    () =>
      mobileData?.variants ?? (mobileData?.variant ? [mobileData.variant] : []),
    [mobileData],
  );
  const variantsSignature = useMemo(
    () =>
      (variants || [])
        .map((v, index) =>
          [
            v?.variant_id ?? v?.id ?? v?.variantId ?? `idx-${index}`,
            v?.ram ?? "",
            v?.storage ?? "",
            v?.base_price ?? "",
            resolveVariantNumericPrice(v),
          ].join("|"),
        )
        .join("::"),
    [variants],
  );

  useEffect(() => {
    if (selectedVariant >= variants.length) setSelectedVariant(0);
  }, [variants.length, selectedVariant]);

  useEffect(() => {
    if (!variants || variants.length === 0) return;
    const productKey = String(
      mobileData?.id ??
        mobileData?.product_id ??
        routeSlug ??
        searchModel ??
        "",
    );
    const initKey = [
      productKey,
      variantQuery ?? "",
      ramParam ?? "",
      storageParam ?? "",
      variantsSignature,
    ].join("::");
    if (variantInitKeyRef.current === initKey) return;
    variantInitKeyRef.current = initKey;

    let nextVariantIndex = -1;

    if (variantQuery) {
      const idx = variants.findIndex(
        (v) =>
          String(v.variant_id ?? v.id ?? v.variantId) === String(variantQuery),
      );
      if (idx >= 0) nextVariantIndex = idx;
    }
    // If ram/storage params provided, prefer matching variant
    if (
      nextVariantIndex < 0 &&
      (ramParam || storageParam) &&
      variants.length > 0
    ) {
      const idx = variants.findIndex((v) => {
        const ramOk = ramParam
          ? String(v.ram).toLowerCase() === String(ramParam).toLowerCase()
          : true;
        const storageOk = storageParam
          ? String(v.storage).toLowerCase() ===
            String(storageParam).toLowerCase()
          : true;
        return ramOk && storageOk;
      });
      if (idx >= 0) nextVariantIndex = idx;
    }

    setSelectedVariant(nextVariantIndex >= 0 ? nextVariantIndex :
      cheapestVariantIndex(variants, resolveVariantNumericPrice));
  }, [
    variants,
    variantsSignature,
    variantQuery,
    ramParam,
    storageParam,
    mobileData?.id,
    mobileData?.product_id,
    routeSlug,
    searchModel,
  ]);

  const currentVariant = variants?.[selectedVariant];
  const currentVariantNumericPrice = resolveVariantNumericPrice(currentVariant);
  const currentDeviceNumericPrice = resolveDeviceNumericPrice(mobileData);
  const resolvedCurrentNumericPrice =
    currentVariantNumericPrice > 0
      ? currentVariantNumericPrice
      : currentDeviceNumericPrice;
  const currentPriceDisplay =
    resolvedCurrentNumericPrice > 0
      ? `₹ ${formatPrice(resolvedCurrentNumericPrice)}`
      : "";
  const currentProductId =
    mobileData?.product_id ?? mobileData?.productId ?? mobileData?.id ?? null;
  const isCompleteUpcomingForCompetitors = useMemo(() => {
    if (launchStatus !== "upcoming") return false;
    if (serverPolicy.allowCompetitors === false) return false;
    if (!mobileData) return false;

    const hasAllowedScore =
      serverPolicy.allowSpecScore === true &&
      resolveVisibleSpecScore(scoreSourceData || mobileData) != null;
    if (!hasAllowedScore) return false;

    const requiredGroups = [
      mobileData.performance,
      mobileData.display,
      mobileData.camera,
      mobileData.battery,
    ];
    const filledRequiredGroups = requiredGroups.filter(
      hasMeaningfulSpecContent,
    ).length;
    const hasVariantOrPrice =
      (Array.isArray(mobileData.variants) && mobileData.variants.length > 0) ||
      resolvedCurrentNumericPrice > 0;

    return filledRequiredGroups >= 3 && hasVariantOrPrice;
  }, [
    launchStatus,
    mobileData,
    resolvedCurrentNumericPrice,
    scoreSourceData,
    serverPolicy.allowCompetitors,
    serverPolicy.allowSpecScore,
  ]);
  const competitorLimit = useMemo(() => {
    if (serverPolicy.allowCompetitors === false) return 0;
    if (Number.isFinite(serverPolicy.competitorLimit))
      return serverPolicy.competitorLimit;
    if (isCompleteUpcomingForCompetitors) return 10;
    return getCompetitorLimitForStage(launchStatus);
  }, [isCompleteUpcomingForCompetitors, launchStatus, serverPolicy]);
  const smartphoneFaqItems = useMemo(() => {
    const apiFaqs = Array.isArray(mobileData?.faqs)
      ? mobileData.faqs.filter(
          (item) =>
            item &&
            String(item.question || "").trim() &&
            String(item.answer || "").trim(),
        )
      : [];

    if (apiFaqs.length > 0) return apiFaqs;

    return buildClientSmartphoneFaqs({
      smartphone: mobileData,
      selectedVariant: currentVariant,
      limit: 15,
    });
  }, [currentVariant, mobileData]);
  // Device-level offers without a variant ID cannot be assigned to one of several choices.
  const offersFor = (variant) => {
    const rows = getRenderableStorePriceRows(variant);
    if (rows.length) return rows;
    const variantId = variant?.variant_id ?? variant?.id;
    return getRenderableStorePriceRows(mobileData).filter(row =>
      variants.length <= 1 || (variantId != null && String(row.variant_id) === String(variantId)),
    );
  };

  useEffect(() => {
    const pid = Number(currentProductId);
    if (!Number.isInteger(pid) || pid <= 0) return;

    try {
      const viewedKey = `viewed_product_${pid}`;
      if (
        typeof sessionStorage !== "undefined" &&
        sessionStorage.getItem(viewedKey)
      ) {
        return;
      }

      fetch(`https://api.mobilesx.in/api/public/product/${pid}/view`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }).catch((err) => console.error("View insert failed", err));

      try {
        if (typeof sessionStorage !== "undefined") {
          sessionStorage.setItem(viewedKey, "true");
        }
      } catch {}
    } catch (err) {
      console.error("Product view tracking error:", err);
    }
  }, [currentProductId]);

  usePageEngagementTracker({
    productId: currentProductId,
    pagePath:
      typeof window !== "undefined" ? window.location.pathname : "/smartphones",
    source: "smartphone-detail",
    enabled: Boolean(currentProductId),
  });

  useEffect(() => {
    if (!currentProductId || !mobileData || typeof window === "undefined") {
      return;
    }

    const entry = {
      id: currentProductId,
      name:
        mobileData?.name || mobileData?.model || mobileData?.brand || "Device",
      brand:
        mobileData?.brand ||
        mobileData?.brand_name ||
        mobileData?.manufacturer ||
        "",
      image:
        mobileData?.images?.[0] ||
        mobileData?.image ||
        mobileData?.image_url ||
        "",
      price: currentPriceDisplay || null,
      segment: mobileData?.category || mobileData?.product_type || "smartphone",
      processor:
        mobileData?.performance?.processor ||
        mobileData?.processor ||
        mobileData?.cpu ||
        "",
      cameraMp: getMainCameraMp(mobileData),
      ram:
        currentVariant?.ram ||
        mobileData?.performance?.ram ||
        mobileData?.ram ||
        "",
      storage:
        currentVariant?.storage ||
        mobileData?.performance?.storage ||
        mobileData?.storage ||
        "",
      visitedAt: Date.now(),
    };

    const entryKey = String(entry.id || "");
    if (recentStoreKeyRef.current === entryKey) return;
    recentStoreKeyRef.current = entryKey;

    try {
      const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
      const parsed = JSON.parse(raw || "[]");
      const list = Array.isArray(parsed) ? parsed : [];
      const next = [
        entry,
        ...list.filter((item) => String(item?.id) !== String(entry.id)),
      ].slice(0, MAX_RECENT_ITEMS);
      window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      setRecentlyViewed(
        next
          .filter((item) => String(item?.id) !== String(entry.id))
          .slice(0, 6),
      );
    } catch {
      // ignore storage errors
    }
  }, [currentProductId, mobileData, currentVariant]);

  const popularComparisonTargets = useMemo(() => {
    const list = Array.isArray(smartphone) ? smartphone : [];
    if (!currentProductId || list.length === 0) return [];
    const currentPrice =
      resolvedCurrentNumericPrice > 0 ? resolvedCurrentNumericPrice : null;

    const normalized = list
      .map((d) => normalizeSmartphone(d))
      .filter(Boolean)
      .filter((d) => String(d.id ?? "") !== String(currentProductId));

    const currentBrand = String(mobileData?.brand || "").toLowerCase();

    return normalized
      .map((d) => {
        const brand = String(d.brand || "").toLowerCase();
        const sameBrand = Boolean(currentBrand && brand === currentBrand);
        const rating = Number(d.rating ?? d.avg_rating ?? 0) || 0;
        const resolvedPrice = resolveDeviceNumericPrice(d);
        const price = resolvedPrice > 0 ? resolvedPrice : null;
        const score = resolveSmartphoneBadgeScore(d);
        let priceFit = 55;
        if (currentPrice && price) {
          const diffRatio =
            Math.abs(currentPrice - price) / Math.max(currentPrice, price);
          priceFit =
            diffRatio <= 0.15
              ? 100
              : diffRatio <= 0.3
                ? 90
                : diffRatio <= 0.5
                  ? 72
                  : Math.max(20, 62 - (diffRatio - 0.5) * 80);
        }
        const ratingScore = rating <= 5 ? rating * 20 : rating;
        const selectionScore =
          priceFit * 0.46 +
          (Number.isFinite(score) ? score : 70) * 0.32 +
          (Number.isFinite(ratingScore) ? ratingScore : 55) * 0.1 +
          (sameBrand ? 12 : 0);
        return { d, sameBrand, rating, price, selectionScore };
      })
      .sort((a, b) => {
        if (b.selectionScore !== a.selectionScore) {
          return b.selectionScore - a.selectionScore;
        }
        if (a.sameBrand !== b.sameBrand) return a.sameBrand ? -1 : 1;
        if (b.rating !== a.rating) return b.rating - a.rating;
        if (a.price == null && b.price != null) return 1;
        if (a.price != null && b.price == null) return -1;
        if (a.price != null && b.price != null) return a.price - b.price;
        return 0;
      })
      .slice(0, 30)
      .map((x) => x.d);
  }, [
    smartphone,
    currentProductId,
    mobileData?.brand,
    resolvedCurrentNumericPrice,
  ]);

  const handlePopularCompare = useCallback(
    (other) => {
      if (compareDisabled) return;
      const otherId =
        other?.id ?? other?.product_id ?? other?.productId ?? null;
      if (!currentProductId || !otherId) return;
      navigate(
        buildCanonicalComparePath({
          leftName:
            mobileData?.name || mobileData?.product_name || mobileData?.model,
          rightName: other?.name || other?.product_name || other?.model,
          leftId: currentProductId,
          rightId: otherId,
          type: "smartphone",
        }),
      );
    },
    [navigate, currentProductId, mobileData, compareDisabled],
  );

  const toNormalCase = (raw) => {
    if (raw == null) return "";
    const ACRONYMS = new Set([
      "MP",
      "FOV",
      "ROM",
      "SIM",
      "5G",
      "4G",
      "LCD",
      "HDR",
      "OIS",
      "RAM",
      "NFC",
      "GPS",
      "USB",
      "AI",
      "OS",
      "GPU",
      "CPU",
      "Hz",
      "FPS",
      "GB",
      "mah",
      "Ghz",
      "cm",
      "gm",
      "IP",
      "5g",
      "K",
      "X",
      "Li-on",
    ]);

    let s = String(raw);
    s = s.replace(/_/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2");

    const parts = s.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);

    const normalized = parts
      .map((w) => {
        const clean = w.replace(/[^a-zA-Z0-9/()-]/g, "");
        const upper = clean.toUpperCase();
        if (ACRONYMS.has(upper)) return upper;
        if (/\d/.test(w) || /\//.test(w) || /[()-]/.test(w)) {
          return w.charAt(0).toUpperCase() + w.slice(1);
        }
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      })
      .join(" ");

    return normalized;
  };

  const formatSpecValue = (value) => {
    if (value == null || value === "") return "Not specified";
    if (Array.isArray(value)) return value.join(", ");
    if (typeof value === "object") {
      const parts = Object.entries(value)
        .map(([k, v]) => {
          if (v == null || v === "") return null;
          if (Array.isArray(v)) return `${toNormalCase(k)}: ${v.join(", ")}`;
          if (typeof v === "object")
            return `${toNormalCase(k)}: ${JSON.stringify(v)}`;
          return `${toNormalCase(k)}: ${String(v)}`;
        })
        .filter(Boolean);
      return parts.length ? parts.join(" | ") : JSON.stringify(value);
    }
    if (value === true) return "Yes";
    if (value === false) return "No";
    return String(value);
  };

  const normalizeSpecToken = (value) =>
    String(value ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

  const isPrimitive = (v) =>
    v == null || (typeof v !== "object" && typeof v !== "function");

  const isLikelyModelCode = (value) => {
    if (!value) return false;
    const s = String(value).trim();
    if (!s || /\s/.test(s)) return false;
    return /^(?:[a-z]{0,3})?[a-z]+[-]?\d+[a-z0-9-]*$/i.test(s);
  };

  const getDisplayProductName = (data) => {
    if (!data) return "";
    const preferred = String(data.name || data.title || "").trim();
    if (preferred) return preferred;

    const model = String(data.model || "").trim();
    if (!model) return "";
    if (isLikelyModelCode(model)) {
      return String(data.brand || data.brand_name || "").trim();
    }
    return model;
  };

  // Build descriptive title for visible heading and meta title (exclude brand)
  const buildDescriptiveTitle = (data, variant) => {
    if (!data) return "";

    const displayName = getDisplayProductName(data);

    const processorRaw =
      variant?.processor || data.performance?.processor || data.processor || "";
    const processor =
      !isPrimitive(processorRaw) || processorRaw === ""
        ? ""
        : formatSpecValue(processorRaw, "processor")
            .replace(/\s+/g, " ")
            .trim();

    // ðŸ‘‰ Format RAM properly (ignore non-primitive inputs)
    const ramRaw = variant?.ram || data.performance?.ram || "";
    const ram =
      !isPrimitive(ramRaw) || ramRaw === ""
        ? ""
        : String(ramRaw).toUpperCase().includes("GB")
          ? `${ramRaw} RAM`
          : `${ramRaw}GB RAM`;

    // ðŸ‘‰ Format Storage properly (ignore non-primitive inputs)
    const storageRaw =
      variant?.storage ||
      data.performance?.storage ||
      data.performance?.ROM_storage ||
      "";
    const storage =
      !isPrimitive(storageRaw) || storageRaw === ""
        ? ""
        : String(storageRaw).toUpperCase().includes("GB")
          ? `${storageRaw} Storage`
          : `${storageRaw}GB Storage`;

    // Camera formatting
    const cameraMPValue = getMainCameraMp(data);
    const cameraRaw = data.camera?.main_camera || data.camera || "";
    const camera = cameraMPValue
      ? `${cameraMPValue}MP Camera`
      : !isPrimitive(cameraRaw) || cameraRaw === ""
        ? ""
        : formatSpecValue(cameraRaw, "camera");

    // ðŸ‘‰ Battery formatting (ignore non-primitive inputs)
    const batteryValue = getBatteryCapacityMah(data);
    const batteryRaw = getBatteryCapacityRaw(data) ?? "";
    const battery = batteryValue
      ? `${batteryValue}mAh Battery`
      : !isPrimitive(batteryRaw) || batteryRaw === ""
        ? ""
        : formatSpecValue(batteryRaw, "battery");

    const primary = displayName;

    const specs = [];

    if (processor) specs.push(processor);

    if (ram || storage) {
      specs.push([ram, storage].filter(Boolean).join(" / "));
    }

    if (camera) specs.push(camera);

    if (battery) specs.push(battery);

    return specs.length ? `${primary} - ${specs.join(" ")}` : primary;
  };

  const buildMetaDescription = (data, variant) => {
    if (!data) return "";

    const brand = data.brand || data.brand_name || data.manufacturer || "";
    const name = getDisplayProductName(data);
    const identity =
      brand && name
        ? name.toLowerCase().includes(brand.toLowerCase())
          ? name
          : `${brand} ${name}`
        : name || brand || "";
    if (!identity) return "";

    const processorRaw =
      variant?.processor || data.performance?.processor || data.processor || "";
    const processor =
      !isPrimitive(processorRaw) || processorRaw === ""
        ? ""
        : getCompactProcessorLabel(processorRaw);

    const ramRaw = variant?.ram || data.performance?.ram || "";
    const ram = normalizeMemoryLabel(ramRaw);

    const storageRaw =
      variant?.storage ||
      data.performance?.storage ||
      data.performance?.ROM_storage ||
      "";
    const storage = normalizeMemoryLabel(storageRaw);

    const cameraValue = getMainCameraMp(data);
    const cameraRaw = data.camera?.main_camera || data.camera || "";
    const camera =
      cameraValue != null
        ? `${cameraValue}MP Camera`
        : !isPrimitive(cameraRaw) || cameraRaw === ""
          ? ""
          : `${formatSpecValue(cameraRaw, "camera")
              .replace(/\s+/g, " ")
              .trim()} Camera`;

    const batteryValue = getBatteryCapacityMah(data);
    const batteryRaw = getBatteryCapacityRaw(data) ?? "";
    const battery =
      batteryValue != null
        ? `${batteryValue}mAh Battery`
        : !isPrimitive(batteryRaw) || batteryRaw === ""
          ? ""
          : `${formatSpecValue(batteryRaw, "battery")
              .replace(/\s+/g, " ")
              .trim()} Battery`;

    const displayRaw = data.display?.size || data.display || "";
    const display =
      !isPrimitive(displayRaw) || displayRaw === ""
        ? ""
        : getCompactDisplayLabel(displayRaw);

    const highlights = [
      processor,
      ram && `${ram} RAM`,
      storage && `${storage} Storage`,
      display && `${display} Display`,
      camera,
      battery,
    ]
      .filter(Boolean)
      .slice(0, 3);

    return smartphoneMeta.description({
      name,
      brand,
      highlights,
      updatedAt:
        data?.updated_at ||
        data?.updatedAt ||
        data?.last_updated ||
        data?.price_updated_at ||
        null,
    });
  };

  const getCompactProcessorLabel = (raw) => {
    const text = String(raw || "")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) return "";

    const dimensity = text.match(/Dimensity\s+\d+\w*(?:[-\s]?Ultra)?/i);
    if (dimensity) return dimensity[0].trim();

    const snapdragon = text.match(
      /Snapdragon\s+[A-Za-z0-9+\-]+(?:\s+Gen\s+\d+)?/i,
    );
    if (snapdragon) return snapdragon[0].trim();

    const tensor = text.match(/Tensor\s+G\d+/i);
    if (tensor) return tensor[0].trim();

    const exynos = text.match(/Exynos\s+\d+/i);
    if (exynos) return exynos[0].trim();

    const apple = text.match(/A\d+\s*Bionic/i);
    if (apple) return apple[0].trim();

    return text.split(" ").slice(0, 4).join(" ");
  };

  const getCompactDisplayLabel = (raw) => {
    const text = String(raw || "")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) return "";
    const match = text.match(/(\d+(?:\.\d+)?)\s*(?:inch|inches|in|")/i);
    if (match) return `${match[1]}"`;
    return text;
  };

  const capitalizeFirst = (raw) => {
    const text = String(raw || "").trim();
    if (!text) return "";
    return text.charAt(0).toUpperCase() + text.slice(1);
  };

  const batteryForShareRaw =
    getBatteryCapacityMah(mobileData) ??
    getBatteryCapacityRaw(mobileData) ??
    mobileData?.specs?.battery ??
    "";
  const batteryForShare = batteryForShareRaw
    ? String(batteryForShareRaw).toLowerCase().includes("mah")
      ? String(batteryForShareRaw)
      : `${batteryForShareRaw}mAh`
    : "";

  // Share functionality
  const currentMainCameraMp = getMainCameraMp(mobileData);
  const currentVariantLabel = [currentVariant?.ram, currentVariant?.storage]
    .filter(Boolean)
    .join(" / ");
  const headerTitle = capitalizeFirst(
    getDisplayProductName(mobileData) ||
      [mobileData?.brand, mobileData?.name].filter(Boolean).join(" "),
  );
  const headerType = toNormalCase(
    mobileData?.product_type || mobileData?.category || "Smartphone",
  );
  const headerProcessor = getCompactProcessorLabel(
    currentVariant?.processor ||
      mobileData?.performance?.processor ||
      mobileData?.processor ||
      mobileData?.cpu ||
      "",
  );
  const headerDisplayRaw =
    mobileData?.display?.size ??
    mobileData?.display_json?.size ??
    mobileData?.specs?.display ??
    (isPrimitive(mobileData?.display) ? mobileData?.display : "");
  const headerDisplay = getCompactDisplayLabel(headerDisplayRaw);
  const headerDescriptor = [
    headerType,
    headerProcessor,
    headerDisplay && `${headerDisplay} Display`,
  ]
    .filter(Boolean)
    .join(" | ");
  const productDisplayName =
    getDisplayProductName(mobileData) ||
    [mobileData?.brand, mobileData?.name].filter(Boolean).join(" ");
  const shareCameraText = currentMainCameraMp
    ? `${currentMainCameraMp}MP Camera`
    : "Main camera details";
  const shareData = {
    title: `${productDisplayName}${
      currentVariantLabel ? ` (${currentVariantLabel})` : ""
    }`,
    text: `Check out ${productDisplayName} - ${
      mobileData?.performance?.processor
    }, ${shareCameraText}, ${batteryForShare} Battery. Price starts at ${
      currentPriceDisplay || "N/A"
    }`,
    url: window.location.href,
  };

  // Generate detailed share content with product information
  const generateShareContent = () => {
    const brand = mobileData?.brand || mobileData?.manufacturer || "Device";
    const model = productDisplayName || "Unknown";
    const processor =
      mobileData?.performance?.processor ||
      mobileData?.processor ||
      mobileData?.cpu ||
      mobileData?.specs?.processor ||
      "Processor info not available";
    const cameraMp = getMainCameraMp(mobileData);
    const camera =
      cameraMp ||
      mobileData?.camera?.main ||
      mobileData?.mainCamera ||
      mobileData?.specs?.camera ||
      "Camera info not available";
    const battery =
      getBatteryCapacityMah(mobileData) ||
      getBatteryCapacityRaw(mobileData) ||
      mobileData?.batteryCapacity ||
      mobileData?.specs?.battery ||
      "Battery info not available";
    const batteryText = String(battery).toLowerCase().includes("mah")
      ? String(battery)
      : `${battery}mAh`;
    const price = currentPriceDisplay || "Price not available";
    const display =
      mobileData?.display?.size ||
      mobileData?.display ||
      mobileData?.specs?.display ||
      "Display info not available";

    return {
      title: `${brand} ${model}${
        currentVariantLabel ? ` (${currentVariantLabel})` : ""
      }`,
      description: `${processor}  ${camera}${
        cameraMp ? "MP" : ""
      } Camera | ${batteryText} Battery | ${display}" Display | Price: ${price}`,
      shortDescription: `${brand} ${model} - ${processor}, ${camera}${
        cameraMp ? "MP" : ""
      }, ${batteryText}, Price: ${price}`,
      fullDetails: `
${brand} ${model}
processor: ${processor}
Camera: ${camera}${cameraMp ? "MP" : ""}
Battery: ${batteryText}
Display: ${display}"
Price: ${price}
      `,
    };
  };

  // compute canonical product URL for sharing/copying
  const slugify = (str = "") =>
    String(str)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const getCanonicalUrl = useMemo(() => {
    const effectiveCanonicalSlug =
      resolvedCanonicalRouteSlug || canonicalRouteSlug;
    if (effectiveCanonicalSlug) {
      return toCanonicalPageUrl(
        `/smartphones/${effectiveCanonicalSlug}`,
        SITE_ORIGIN,
      );
    }
    const path = location?.pathname || "/";
    return toCanonicalPageUrl(path || "/", SITE_ORIGIN);
  }, [canonicalRouteSlug, location.pathname, resolvedCanonicalRouteSlug]);
  const normalizedPathname = useMemo(() => {
    const path = location?.pathname || "/";
    return path && path.length > 1 ? path.replace(/\/+$/g, "") : path || "/";
  }, [location.pathname]);
  const canonicalPathname =
    resolvedCanonicalRouteSlug || canonicalRouteSlug
      ? `/smartphones/${resolvedCanonicalRouteSlug || canonicalRouteSlug}`
      : normalizedPathname;
  const hasDuplicateQueryParams = [
    "id",
    "model",
    "shared",
    "variantId",
    "variant_id",
    "storeId",
    "store_id",
    "storeName",
    "store",
  ].some((key) => query.has(key));
  const seoRobots =
    normalizedPathname !== canonicalPathname || hasDuplicateQueryParams
      ? "noindex, follow"
      : "index, follow, max-image-preview:large";
  const isSharedLink =
    query.get("shared") === "1" || query.get("shared") === "true";

  const copyTextToClipboard = async (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error("copy failed"));
      } catch (e) {
        reject(e);
      }
    });
  };

  const handleShare = async () => {
    try {
      const urlStr = getCanonicalUrl;
      const content = generateShareContent();
      const payload = {
        title: content.title,
        text: content.description,
        url: urlStr,
      };

      if (navigator.share) {
        // Native share (works on HTTPS / localhost when supported)
        try {
          await navigator.share(payload);
          return;
        } catch (err) {
          console.warn("Native share failed:", err);
        }
      }

      // Fallback: copy the share URL to clipboard and open share modal so
      // user has explicit platform choices.
      try {
        await copyTextToClipboard(urlStr);
        alert("Link copied to clipboard â€” paste to share");
        setShowShareMenu(true);
      } catch (err) {
        console.error("Clipboard fallback failed:", err);
        // Last resort: open share modal
        setShowShareMenu(true);
      }
    } catch (e) {
      console.error("Share failed:", e);
      setShowShareMenu(true);
    }
  };

  // copy link functionality removed â€” share-only flow

  const shareToWhatsApp = () => {
    const urlToShare = getCanonicalUrl;
    const content = generateShareContent();
    const message = `${content.fullDetails}\n\nðŸ”— Check it out: ${urlToShare}`;
    const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  const shareToFacebook = () => {
    const urlToShare = getCanonicalUrl;
    // Facebook uses Open Graph tags, so just share the URL with description
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      urlToShare,
    )}`;
    window.open(url, "_blank");
  };

  const shareToTwitter = () => {
    const urlToShare = getCanonicalUrl;
    const content = generateShareContent();
    const tweet = `Check out: ${content.title}\n${content.shortDescription}\n\n#Smartphones #Tech`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      tweet,
    )}&url=${encodeURIComponent(urlToShare)}`;
    window.open(url, "_blank");
  };

  const shareViaEmail = () => {
    const urlToShare = getCanonicalUrl;
    const content = generateShareContent();
    const subject = `Check out: ${content.title}`;
    const body = `${content.fullDetails}\n\nView details: ${urlToShare}`;
    const url = `mailto:?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;
    window.location.href = url;
  };

  // Determine whether a piece of spec data actually contains useful content
  const hasContent = (data) => {
    if (data == null || data === false) return false;
    if (typeof data === "string") {
      const t = data.trim();
      if (!t) return false;
      const lower = t.toLowerCase();
      if (
        lower === "n/a" ||
        lower === "na" ||
        lower === "null" ||
        lower === "undefined" ||
        lower === "invalid date" ||
        t === "{}" ||
        t === "[]"
      ) {
        return false;
      }
      return true;
    }
    if (typeof data === "number") return Number.isFinite(data);
    if (Array.isArray(data)) return data.some((item) => hasContent(item));
    if (typeof data === "object") {
      return Object.values(data).some((value) => hasContent(value));
    }
    return Boolean(data);
  };

  const isScoreKey = (key) => /(^|[_-])score$/i.test(String(key || ""));

  const cameraSpecs = camera => {
    if (!camera || !hasContent(camera)) return null;

    const pickFirstContent = (...values) =>
      values.find((value) => hasContent(value)) ?? null;

    const normalizeCameraMetricLabel = (rawKey) => {
      const key = normalizeSpecToken(rawKey);
      if (["focus", "autofocus"].includes(key)) return "Focus";
      if (["resolution", "megapixels", "maincameramegapixels"].includes(key)) {
        return "Resolution";
      }
      if (key === "aperture") return "Aperture";
      if (key === "sensor") return "Sensor";
      if (["stabilization", "ois", "eis"].includes(key)) return "Stabilization";
      if (key === "zoom") return "Zoom";
      if (key === "rear") return "Rear";
      if (key === "front") return "Front";
      if (["reareis", "rear_eis"].includes(key)) return "Rear EIS";
      if (["timelapse", "time_lapse"].includes(key)) return "Time Lapse";
      if (["slowmotion", "slow_motion"].includes(key)) return "Slow Motion";
      if (["hdrvideo", "hdr_video"].includes(key)) return "HDR Video";
      if (key === "video_recording" || key === "recording") {
        return "Video Recording";
      }
      if (
        key === "photographyfeatures" ||
        key === "photography_features" ||
        key === "rearcameraphotographyfeatures"
      ) {
        return "Photography Features";
      }
      if (key === "ai_features" || key === "aifeatures") return "AI Features";
      if (key === "shootingmodes" || key === "shooting_modes") {
        return "Shooting Modes";
      }
      return toNormalCase(rawKey);
    };

    const formatCameraDisplayValue = (value, key = "") => {
      if (value === false) return "No";
      if (!hasContent(value)) return "";
      if (Array.isArray(value)) {
        return value
          .map((item) => formatCameraDisplayValue(item, key))
          .filter((item) => hasContent(item))
          .join(", ");
      }
      if (typeof value === "object") {
        const parts = Object.entries(value)
          .filter(
            ([nestedKey, nestedValue]) =>
              hasContent(nestedValue) && !isScoreKey(nestedKey),
          )
          .map(([nestedKey, nestedValue]) => {
            const nestedLabel = normalizeCameraMetricLabel(nestedKey);
            const nestedText = formatCameraDisplayValue(nestedValue, nestedKey);
            if (!hasContent(nestedText)) return null;
            return `${nestedLabel}: ${nestedText}`;
          })
          .filter(Boolean);
        return parts.join(" | ");
      }
      const text = String(formatSpecValue(value, key))
        .replace(/\s+/g, " ")
        .trim();
      return hasContent(text) && text !== "Not specified" ? text : "";
    };

    const formatMegapixelDisplay = (value) => {
      const parsed = parseMegapixelValue(value);
      if (parsed != null) return `${parsed} MP`;
      const text = formatCameraDisplayValue(value, "resolution");
      if (!hasContent(text)) return "";
      return /mp\b/i.test(text) ? text : text;
    };

    const pushCameraItem = (items, label, value, key = label) => {
      const text =
        key === "resolution"
          ? formatMegapixelDisplay(value)
          : formatCameraDisplayValue(value, key);
      if (!hasContent(text) || text === "Not specified") return;
      items.push({ label, value: text, key });
    };

    const appendRemainingItems = (source, items, skippedKeys = []) => {
      if (!source || typeof source !== "object" || Array.isArray(source))
        return;
      const skipped = new Set([
        ...skippedKeys,
        "score",
        "camera_score",
        "spec_score",
        "video_recording",
        "recording",
        "features",
        "ai_features",
        "shooting_modes",
        "photography_features",
        "rear_camera_photography_features",
      ]);
      Object.entries(source).forEach(([key, value]) => {
        if (skipped.has(key) || !hasContent(value)) return;
        const text = formatCameraDisplayValue(value, key);
        if (!hasContent(text)) return;
        items.push({
          label: normalizeCameraMetricLabel(key),
          value: text,
          key,
        });
      });
    };

    const dedupeCameraItems = (items = []) => {
      const seen = new Set();
      return items.filter(({ label, value }) => {
        const key = String(label || "").toLowerCase();
        if (!hasContent(value) || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    };

    const buildMainCameraItems = (source, useMainFallback = false) => {
      const items = [];
      if (source && typeof source === "object" && !Array.isArray(source)) {
        const handled = [
          "focus",
          "autofocus",
          "resolution",
          "megapixels",
          "main_camera_megapixels",
          "aperture",
          "sensor",
          "stabilization",
          "ois",
          "eis",
          "zoom",
        ];
        pushCameraItem(
          items,
          "Focus",
          source.focus ?? source.autofocus,
          "focus",
        );
        pushCameraItem(
          items,
          "Resolution",
          source.resolution ??
            source.megapixels ??
            source.main_camera_megapixels,
          "resolution",
        );
        pushCameraItem(items, "Aperture", source.aperture, "aperture");
        pushCameraItem(items, "Sensor", source.sensor, "sensor");
        pushCameraItem(
          items,
          "Stabilization",
          source.stabilization ?? source.ois ?? source.eis,
          "stabilization",
        );
        pushCameraItem(items, "Zoom", source.zoom, "zoom");
        appendRemainingItems(source, items, handled);
      } else if (hasContent(source)) {
        pushCameraItem(items, "Resolution", source, "main_camera");
      }

      if (useMainFallback && !items.length && hasContent(camera.main_camera_megapixels)) {
        pushCameraItem(
          items,
          "Resolution",
          `${camera.main_camera_megapixels} MP`,
          "main_camera_megapixels",
        );
      }

      return dedupeCameraItems(items);
    };

    const buildFrontCameraItems = (source) => {
      const items = [];
      if (source && typeof source === "object" && !Array.isArray(source)) {
        const handled = [
          "resolution",
          "megapixels",
          "focus",
          "autofocus",
          "aperture",
          "sensor",
          "stabilization",
          "ois",
          "eis",
        ];
        pushCameraItem(
          items,
          "Resolution",
          source.resolution ??
            source.megapixels ??
            source.main_camera_megapixels,
          "resolution",
        );
        pushCameraItem(
          items,
          "Focus",
          source.focus ?? source.autofocus,
          "focus",
        );
        pushCameraItem(items, "Aperture", source.aperture, "aperture");
        pushCameraItem(items, "Sensor", source.sensor, "sensor");
        pushCameraItem(
          items,
          "Stabilization",
          source.stabilization ?? source.ois ?? source.eis,
          "stabilization",
        );
        appendRemainingItems(source, items, handled);
      } else if (hasContent(source)) {
        pushCameraItem(items, "Resolution", source, "front_camera");
      }

      return dedupeCameraItems(items);
    };

    const buildVideoItems = (source) => {
      const items = [];
      if (source && typeof source === "object" && !Array.isArray(source)) {
        const handled = [
          "rear",
          "back",
          "main",
          "front",
          "rear_eis",
          "eis",
          "time_lapse",
          "timelapse",
          "slow_motion",
          "hdr_video",
          "hdr",
        ];
        pushCameraItem(
          items,
          "Rear",
          source.rear ?? source.back ?? source.main,
          "rear",
        );
        pushCameraItem(items, "Front", source.front, "front");
        pushCameraItem(
          items,
          "Rear EIS",
          source.rear_eis ?? source.eis,
          "rear_eis",
        );
        pushCameraItem(
          items,
          "Time Lapse",
          source.time_lapse ?? source.timelapse,
          "time_lapse",
        );
        pushCameraItem(items, "Slow Motion", source.slow_motion, "slow_motion");
        pushCameraItem(
          items,
          "HDR Video",
          source.hdr_video ?? source.hdr,
          "hdr_video",
        );
        appendRemainingItems(source, items, handled);
      } else if (hasContent(source)) {
        pushCameraItem(items, "Details", source, "video_recording");
      }

      return dedupeCameraItems(items);
    };

    const buildFeatureSummary = (source) => {
      const values = [];
      const seen = new Set();

      const push = (entry) => {
        if (!hasContent(entry)) return;
        if (Array.isArray(entry)) {
          entry.forEach(push);
          return;
        }
        if (typeof entry === "object") {
          const entries = Object.entries(entry);
          const primitiveValues = entries
            .map(([, nestedValue]) => nestedValue)
            .filter((nestedValue) => {
              if (!hasContent(nestedValue)) return false;
              if (Array.isArray(nestedValue)) return true;
              if (typeof nestedValue === "object") return true;
              const text = String(nestedValue).trim().toLowerCase();
              return !["true", "false", "null", "undefined", ""].includes(text);
            });

          if (primitiveValues.length > 0) {
            primitiveValues.forEach(push);
            return;
          }

          entries.forEach(([key, nestedValue]) => {
            if (typeof nestedValue === "boolean") {
              if (nestedValue) push(normalizeCameraMetricLabel(key));
              return;
            }
            if (!hasContent(nestedValue)) {
              push(normalizeCameraMetricLabel(key));
              return;
            }
            push(nestedValue);
          });
          return;
        }

        const text = String(entry)
          .replace(/_/g, " ")
          .replace(/\s+/g, " ")
          .trim();
        if (
          !text ||
          ["true", "false", "null", "undefined"].includes(text.toLowerCase())
        ) {
          return;
        }
        const key = text.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        values.push(text);
      };

      push(source);
      return values.join(", ");
    };

    const mainCameraSource = pickFirstContent(
      camera.rear_camera?.main_camera,
      camera.rear_camera?.main,
      camera.rear_camera?.wide,
      camera.rear_camera?.primary,
      camera.main_camera,
      camera.main,
      camera.primary,
      camera.rear_camera?.resolution ? camera.rear_camera : null,
    );
    const frontCameraSource = pickFirstContent(
      camera.front_camera,
      camera.front,
      camera.frontCamera,
      camera.front_camera_megapixels ? { resolution: camera.front_camera_megapixels } : null,
    );
    const videoRecordingSource = pickFirstContent(
      camera.video_recording,
      camera.recording,
      camera.rear_camera?.video_recording,
      camera.front_camera?.video_recording,
    );
    const photographySource = pickFirstContent(
      camera.rear_camera_photography_features,
      camera.photography_features,
      camera.features,
      camera.ai_features,
      camera.shooting_modes,
      camera.rear_camera?.photography_features,
      camera.rear_camera?.ai_features,
      camera.front_camera?.ai_features,
    );
    // Some catalogue records put multiple named lenses in a single rear array.
    const rear = camera.rear_camera ?? camera.rear;
    const lenses = Array.isArray(rear) ? rear : rear?.cameras ?? rear?.lenses;
    const mainCameraItems = buildMainCameraItems(mainCameraSource, true);
    const frontCameraItems = buildFrontCameraItems(frontCameraSource);
    const videoRecordingItems = buildVideoItems(videoRecordingSource);
    const photographySummary = buildFeatureSummary(photographySource);

    const groups = [];
    if (Array.isArray(lenses) && lenses.length) {
      const items = cameraFields([{ cameras: lenses }])
        .filter(row => !/score|sphere rating/i.test(row.label))
        .map(row => ({
          label: [row.group, row.label].filter(Boolean).join(" "),
          value: row.label === "Resolution" && /^\d+(?:\.\d+)?$/.test(row.values[0])
            ? row.values[0] + " MP" : row.values[0],
        }));
      if (items.length) groups.push({ title: "Rear", items });
    }
    if (!groups.length && mainCameraItems.length) {
      groups.push({
        key: "main",
        title: "Main Camera",
        layout: "tiles",
        columns: "sm:grid-cols-2",
        items: mainCameraItems,
      });
    }
    for (const [role, name] of [["ultrawide", "Ultra wide"], ["telephoto", "Telephoto"], ["macro", "Macro"], ["depth", "Depth"], ["periscope", "Periscope"]]) {
      const lens = rear?.[role] || rear?.[role + "_camera"] || camera[role + "_camera"] ||
        (role === "ultrawide" && (rear?.ultra_wide || rear?.ultra_wide_camera));
      if (!hasContent(lens)) continue;
      const items = buildMainCameraItems(lens);
      if (items.length) groups.push({ title: name, items });
    }
    if (frontCameraItems.length) {
      groups.push({
        key: "front",
        title: "Front Camera",
        layout: frontCameraItems.length === 1 ? "inline" : "tiles",
        columns: "sm:grid-cols-2",
        items: frontCameraItems,
      });
    }
    if (videoRecordingItems.length) {
      groups.push({
        key: "video",
        title: "Video Recording",
        layout: "tiles",
        columns: "sm:grid-cols-2 lg:grid-cols-3",
        items: videoRecordingItems,
      });
    }
    if (photographySummary) {
      groups.push({
        key: "photo",
        title: "Photography Features",
        layout: "text",
        value: photographySummary,
      });
    }

    if (!groups.length) return camera;

    const cameraTableData = {};
    groups.forEach((group) => {
      if (group.layout === "text") {
        cameraTableData[group.title] = group.value;
        return;
      }

      group.items.forEach((item) => {
        const label = `${group.title} ${item.label}`;
        cameraTableData[label] = item.value;
      });
    });

    return cameraTableData;
  };

  const specRows = data => Object.entries(data || {}).filter(([key, value]) =>
    (value === false || hasContent(value)) && key !== "sphere_rating" &&
    !/ai[_-]?features?/i.test(key) && !isScoreKey(key),
  );

  const toSectionTableData = (raw, fallbackKey) => {
    if (!hasContent(raw)) return null;
    if (Array.isArray(raw)) return { [fallbackKey]: raw };
    if (typeof raw === "object") return raw;
    return { [fallbackKey]: raw };
  };

  const buildSpecifications = () => {
    const displayData = mobileData.display || mobileData.display_json;
    const performanceData =
      mobileData.performance || mobileData.performance_json || {};
    const cameraData = mobileData.camera || mobileData.camera_json;
    const batteryData = mobileData.battery || mobileData.battery_json || {};
    const connectivityData = toSectionTableData(
      mobileData.connectivity || mobileData.connectivity_json,
      "connectivity",
    );
    const networkData = toSectionTableData(
      mobileData.network || mobileData.network_json,
      "network",
    );
    const audioData = toSectionTableData(mobileData.audio || mobileData.multimedia?.audio || mobileData.multimedia_json?.audio, "audio");
    const sensorsData = toSectionTableData(mobileData.sensors || mobileData.sensors_json, "sensors");
    const buildData =
      mobileData.build_design || mobileData.build_design_json;
    const generalData = {
      Launch: formatDateForDisplay(
        mobileData.launch_date || mobileData.launchDate,
      ),
      "Launch Country":
        mobileData.launch_country || mobileData.country || "India",
      "Listed price": overviewPrice ? `₹${formatPrice(overviewPrice)}` : "N/A",
      RAM: currentVariant?.ram ?? performanceData.ram,
      Storage: currentVariant?.storage ?? performanceData.storage,
      Colors: mobileData.colors?.length ? mobileData.colors : buildData?.colors,
      "SIM Type": mobileData.network?.sim_type || mobileData.sim,
      Weight: buildData?.weight ? (/^[\d.]+$/.test(buildData.weight) ? buildData.weight + " g" : buildData.weight) : null,
    };
    const processorData = {
      Processor:
        performanceData?.processor || mobileData.processor || "N/A",
      Chipset: performanceData?.chipset || mobileData.chipset || "N/A",
      CPU: performanceData.cpu,
      "CPU Clock":
        performanceData?.cpu_clock_speed ||
        performanceData?.cpu_clock ||
        "N/A",
      "Fabrication process": performanceData.process_node || performanceData.fabrication,
      "RAM type": performanceData.ram_type,
      "Storage type": performanceData.storage_type,
      GPU: performanceData?.gpu || mobileData.gpu || "N/A",
    };
    const osData = {
      "Operating System":
        performanceData?.operating_system || performanceData?.os || formatOsHeadline() ||
        "N/A",
      Version:
        performanceData?.os_version ||
        performanceData?.version ||
        mobileData.os_version ||
        "N/A",
      "Custom UI": mobileData.ui,
      Updates:
        performanceData?.update_policy ||
        mobileData.software?.update_policy ||
        mobileData.updates ||
        "N/A",
    };
    const fullSpecHighlightFormatter = new Intl.ListFormat("en", {
      style: "long",
      type: "conjunction",
    });
    const fullSpecHighlights = [
      typeof performanceData.chipset === "string" && performanceData.chipset || headerProcessor,
      headerDisplay ? `a ${headerDisplay} display` : null,
      currentMainCameraMp ? `a ${currentMainCameraMp} MP camera` : null,
      batteryLabel ? `a ${batteryLabel} battery` : null,
    ]
      .filter(Boolean);
    const summary = [mobileData.summary, mobileData.description].find(value =>
      typeof value === "string" && value.length > 30 && !/[<>]/.test(value),
    );
    const fullSpecIntroText = summary || (fullSpecHighlights.length
      ? `The ${headerTitle} features ${fullSpecHighlightFormatter.format(fullSpecHighlights)}.`
      : "");
    const groups = [
      ["general", "General", generalData],
      ["display", "Display", displayData?.display_json || displayData],
      ["performance", "Performance", processorData],
      ["camera", "Cameras", cameraSpecs(cameraData)],
      ["battery", "Battery & charging", batteryData],
      ["body", "Design & build", buildData],
      ["os", "Software", osData],
      ["network", "Network", networkData],
      ["connectivity", "Connectivity", connectivityData],
      ["audio", "Audio", audioData],
      ["sensors", "Sensors", sensorsData],
    ].map(([id, title, raw]) => ({
      id, title, rows: specRows(toSectionTableData(raw, title)),
    })).filter(group => group.rows.length);
    return { groups, description: fullSpecIntroText };
  };

  const canonicalUrl = getCanonicalUrl;

  // compute SEO meta values
  const metaName = getDisplayProductName(mobileData) || mobileData?.name || "";
  const metaBrand = mobileData?.brand || mobileData?.brand_name || "";
  const metaRam = currentVariant?.ram || mobileData?.performance?.ram || "";
  const metaStorage =
    currentVariant?.storage ||
    mobileData?.performance?.ROM_storage ||
    mobileData?.performance?.storage ||
    "";
  const descriptiveTitle = buildDescriptiveTitle(mobileData, currentVariant);
  const titleWithBrand =
    metaBrand && descriptiveTitle
      ? descriptiveTitle.toLowerCase().includes(metaBrand.toLowerCase())
        ? descriptiveTitle
        : `${metaBrand} ${descriptiveTitle}`
      : descriptiveTitle;
  const metaUpdatedAt =
    mobileData?.updated_at ||
    mobileData?.updatedAt ||
    mobileData?.last_updated ||
    mobileData?.price_updated_at ||
    null;
  const metaTitleBase = smartphoneMeta.title({
    name: metaName,
    brand: metaBrand,
    updatedAt: metaUpdatedAt,
  });
  const metaVariantTag = [currentVariant?.ram, currentVariant?.storage]
    .filter(Boolean)
    .join(" / ");
  const metaTitle = metaTitleBase;

  const normalizeMemoryLabel = (raw) => {
    const text = String(raw || "")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) return "";

    const cleaned = text
      .replace(/\b(RAM|Storage)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleaned) return "";
    return cleaned.toUpperCase().includes("GB") ? cleaned : `${cleaned}GB`;
  };

  const metaDescription =
    buildMetaDescription(mobileData, currentVariant) ||
    smartphoneMeta.description({
      name: metaName,
      brand: metaBrand,
      updatedAt: metaUpdatedAt,
      highlights: [
        headerProcessor,
        normalizeMemoryLabel(metaRam) && `${normalizeMemoryLabel(metaRam)} RAM`,
        normalizeMemoryLabel(metaStorage) &&
          `${normalizeMemoryLabel(metaStorage)} Storage`,
        currentMainCameraMp && `${currentMainCameraMp}MP Camera`,
        batteryForShare && `${batteryForShare} Battery`,
      ]
        .filter(Boolean)
        .slice(0, 3),
    });
  const primaryImage = Array.isArray(mobileData?.images)
    ? mobileData.images[0]
    : null;
  const ogImage = toAbsoluteUrl(primaryImage);
  const [ogImageWidth, ogImageHeight] = catalogPhotoSize(ogImage);
  const ogImageAlt =
    [metaBrand, metaName].filter(Boolean).join(" ").trim() || metaTitle;
  const pageSchema = useMemo(() => {
    const name = metaTitle || metaName || metaTitleBase || "";
    if (!name) return null;

    const schemas = [
      createWebPageSchema({
        name,
        description: metaDescription,
        url: canonicalUrl,
      }),
      createProductSchema({
        name: titleWithBrand || metaName || name,
        description: metaDescription,
        image: ogImage,
        imageWidth: ogImageWidth,
        imageHeight: ogImageHeight,
        imageAlt: ogImageAlt,
        url: canonicalUrl,
        brand: metaBrand || undefined,
        price:
          Number.isFinite(resolvedCurrentNumericPrice) &&
          resolvedCurrentNumericPrice > 0
            ? resolvedCurrentNumericPrice
            : undefined,
        priceCurrency: "INR",
        availability: null,
      }),
      createBreadcrumbSchema([
        { label: "Home", url: "/" },
        { label: "Smartphones", url: "/smartphones" },
        ...(metaBrand
          ? [
              {
                label: metaBrand,
                url: `/smartphones/brand/${generateSlug(metaBrand)}`,
              },
            ]
          : []),
        { label: metaName || name, url: canonicalUrl },
      ]),
    ];

    return schemas;
  }, [
    metaName,
    metaTitleBase,
    metaTitle,
    metaDescription,
    canonicalUrl,
    titleWithBrand,
    metaBrand,
    ogImage,
    ogImageWidth,
    ogImageHeight,
    ogImageAlt,
    resolvedCurrentNumericPrice,
  ]);
  const metaKeywords = useMemo(
    () =>
      buildDeviceSeoKeywords({
        device: mobileData,
        productName: titleWithBrand || metaName || metaTitleBase || "",
        brand: metaBrand,
        category: "smartphones",
        currentYear: new Date().getFullYear(),
        baseTerms: [
          "smartphones",
          "mobile price comparison india",
          "compare smartphone specs",
          metaVariantTag ? `${metaVariantTag}` : "",
          metaRam ? `${metaRam} RAM phone` : "",
          metaStorage ? `${metaStorage} storage phone` : "",
        ],
        maxKeywords: 45,
      }),
    [
      mobileData,
      titleWithBrand,
      metaName,
      metaTitleBase,
      metaBrand,
      metaVariantTag,
      metaRam,
      metaStorage,
    ],
  );

  const compareTarget = popularComparisonTargets[0] || null;
  const seoInternalLinks = useMemo(() => {
    const links = [];
    const pushLink = (href, label) => {
      const cleanHref = String(href || "").trim();
      const cleanLabel = String(label || "")
        .replace(/\s+/g, " ")
        .trim();
      if (!cleanHref || !cleanLabel) return;
      links.push({ href: cleanHref, label: cleanLabel });
    };

    const shortProductName =
      metaName || mobileData?.name || mobileData?.model || headerTitle || "";
    const brandSlug = metaBrand ? generateSlug(metaBrand) : "";

    pushLink("/smartphones", "Browse all smartphones");

    if (metaBrand && brandSlug) {
      pushLink(
        `/smartphones/brand/${brandSlug}`,
        `More ${metaBrand} smartphones`,
      );
    }

    const matchingFeatures = SMARTPHONE_FEATURE_CATALOG.filter((feature) => {
      try {
        return feature?.id && feature?.match?.(mobileData);
      } catch {
        return false;
      }
    }).slice(0, 2);

    matchingFeatures.forEach((feature) => {
      pushLink(
        `/smartphones/feature/${feature.id}`,
        `${feature.name} smartphones`,
      );
    });

    pushLink("/smartphones/filter/new", "Latest smartphone launches");
    pushLink(
      launchStatus === "upcoming"
        ? "/smartphones/upcoming"
        : "/trending/smartphones",
      launchStatus === "upcoming"
        ? "Upcoming smartphones"
        : "Trending smartphones in India",
    );

    const otherId =
      compareTarget?.id ??
      compareTarget?.product_id ??
      compareTarget?.productId ??
      null;
    const otherName = compareTarget?.name || compareTarget?.model || "";

    if (!compareDisabled && currentProductId && otherId && otherName) {
      pushLink(
        buildCanonicalComparePath({
          leftName:
            mobileData?.name || mobileData?.product_name || mobileData?.model,
          rightName: otherName,
          leftId: currentProductId,
          rightId: otherId,
          type: "smartphone",
        }),
        `Compare ${shortProductName || "this phone"} with ${otherName}`,
      );
    } else {
      pushLink("/compare", "Compare smartphones side by side");
    }

    pushLink("/news", "Smartphone news and launch updates");

    const seen = new Set();
    return links
      .filter((link) => {
        const key = link.href.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 8);
  }, [
    compareDisabled,
    compareTarget,
    currentProductId,
    headerTitle,
    launchStatus,
    metaBrand,
    metaName,
    mobileData,
  ]);

  const detailPageSections = useMemo(
    () =>
      [
        { id: "detail-overview", label: "Overview", Icon: FiSmartphone },
        { id: "detail-store-prices", label: "Prices", Icon: FiTag },
        { id: "spec-specifications", label: "Specs", Icon: FiGrid },
        carouselImages.length ? { id: "detail-photos", label: "Photos", Icon: FiImage } : null,
        competitorLimit > 0
          ? { id: "detail-competitors", label: "Competitors", Icon: FiColumns }
          : null,
        { id: "detail-news", label: "News", Icon: FiFileText },
        smartphoneFaqItems.length > 0
          ? { id: "detail-faqs", label: "FAQs", Icon: FiHelpCircle }
          : null,
      ].filter(Boolean),
    [carouselImages.length, competitorLimit, smartphoneFaqItems.length],
  );

  const scrollToDetailSection = useCallback((sectionId) => {
    if (sectionId === "detail-photos") {
      setGalleryOpen(true);
      return;
    }
    const target = document.getElementById(sectionId);
    if (!target) return;

    setActivePageSection(sectionId.startsWith("spec-") ? "spec-specifications" : sectionId);
    const rootStyle = getComputedStyle(document.documentElement);
    const targetTop = target.getBoundingClientRect().top;
    // The mobile header stays visible. The desktop header hides on downward jumps.
    const navigatorHeight =
      parseFloat(rootStyle.getPropertyValue("--detail-page-nav-height")) || 58;
    const visibleHeader = parseFloat(rootStyle.getPropertyValue("--site-sticky-header-offset")) || 0;
    const distance = targetTop - visibleHeader - navigatorHeight - 12;
    const headerOffset = window.innerWidth < 1024
      ? parseFloat(rootStyle.getPropertyValue("--mobile-header-height")) || visibleHeader
      : distance < -8
        ? parseFloat(rootStyle.getPropertyValue("--desktop-header-height")) || visibleHeader
        : distance > 14 ? 0 : visibleHeader;
    const top = targetTop + window.scrollY - headerOffset - navigatorHeight - 12;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: Math.max(0, top), behavior: reducedMotion ? "instant" : "smooth" });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || showInitialLoading) return;

    // Photos opens the viewer and shares its position with the overview.
    const observed = detailPageSections
      .filter(section => section.id !== "detail-photos")
      .map((section) => document.getElementById(section.id))
      .filter(Boolean);
    if (!observed.length) return;

    // Use the start of each section. A tall overview includes the price block,
    // so several sections can be visible simultaneously on the first screen.
    let frame;
    const update = () => {
      frame = null;
      const style = getComputedStyle(document.documentElement);
      const marker = (parseFloat(style.getPropertyValue("--site-sticky-header-offset")) || 0)
        + (parseFloat(style.getPropertyValue("--detail-page-nav-height")) || 48) + 48;
      const section = window.scrollY > 1 && observed.findLast(node =>
        node.getBoundingClientRect().top <= marker,
      );
      setActivePageSection(section?.id || "detail-overview");
    };
    const schedule = () => {
      if (frame == null) frame = window.requestAnimationFrame(update);
    };
    const headerChanges = new MutationObserver(schedule);
    headerChanges.observe(document.documentElement, { attributeFilter: ["style"] });
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      headerChanges.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame != null) window.cancelAnimationFrame(frame);
    };
  }, [detailPageSections, showInitialLoading, currentProductId]);

  if (showInitialLoading) return <ProductFallback />;

  if (needsRetry) {
    return <ProductFallback retry={retryProduct} />;
  }

  if (!mobileData) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <div className="rounded-lg bg-white p-8 text-center ">
          <div className="text-gray-400 text-6xl mb-4">ðŸ“±</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            Device Not Found
          </h3>
          <p className="text-gray-600 text-sm">
            The requested mobile device could not be found.
          </p>
        </div>
      </div>
    );
  }

  const normalizePointText = (value) => {
    if (!hasContent(value)) return null;
    const text = String(formatSpecValue(value, "")).replace(/\s+/g, " ").trim();
    return hasContent(text) ? text : null;
  };

  const formatOsHeadline = () => {
    const os = normalizePointText(
      mobileData?.performance?.operating_system ||
        mobileData?.performance?.os ||
        "",
    );
    const ui = normalizePointText(mobileData?.ui);
    if (os && ui && !os.toLowerCase().includes(ui.toLowerCase())) {
      return `${os} (${ui})`;
    }
    return os || ui || null;
  };

  const formattedHeroLaunchDate = hasLaunchDate
    ? launchDateParsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "";

  const options = variants.map(variant => {
    const stores = offersFor(variant);
    return {
      id: variant.variant_id ?? variant.id,
      ram: variant.ram,
      storage: variant.storage,
      color: variant.color_name,
      amount: stores[0]?.numericPrice || resolveVariantNumericPrice(variant),
      stores,
    };
  });
  const selectedOption = options[selectedVariant];
  const stores = selectedOption?.stores ?? offersFor(null);
  const offers = stores.map(store => ({
    ...store,
    url: toAbsoluteUrl(store.url),
    logo: toAbsoluteUrl(store.logo || getStoreLogo(store.storeName)),
  }));
  const overviewPrice = selectedOption?.amount ||
    (options.length <= 1 ? resolvedCurrentNumericPrice : 0);
  const capacity = getBatteryCapacityMah(mobileData);
  const batteryLabel = capacity ? capacity.toLocaleString("en-IN") + " mAh" : "";

  if (shouldRenderAliasNotFound) {
    return <NotFound />;
  }

  const specifications = buildSpecifications();
  return (
    <div className="hooks-product-detail mx-phone-detail mx-device-page m-0 w-full text-slate-950">
      <SEO
        title={metaTitle}
        description={metaDescription}
        keywords={metaKeywords}
        image={ogImage}
        imageWidth={ogImageWidth}
        imageHeight={ogImageHeight}
        imageAlt={ogImageAlt}
        url={canonicalUrl}
        robots={seoRobots}
        ogType="product"
        schema={pageSchema}
      />
      {isSharedLink && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-4 p-3 bg-yellow-50 border-l-4 border-yellow-400 text-yellow-800 rounded">
            Shared link detected â€” showing the shared product details.
          </div>
        </div>
      )}
      {/* Share Menu Modal */}
      {showShareMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[24px] border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-slate-900">
                Share Device
              </h3>
              <button
                aria-label="Close share menu"
                onClick={() => setShowShareMenu(false)}
                className="text-slate-400 transition-colors hover:text-slate-600"
              >
                ×
              </button>
            </div>
            <div className="space-y-3">
              <button
                onClick={shareToWhatsApp}
                className="w-full flex items-center gap-3 rounded-xl border border-green-100 bg-green-50 p-3 font-medium text-green-700 transition-colors hover:bg-green-100"
              >
                <FaWhatsapp className="text-xl" />
                Share on WhatsApp
              </button>
              <button
                onClick={shareToFacebook}
                className="w-full flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                <FaFacebook className="text-xl text-blue-600" />
                Share on Facebook
              </button>
              <button
                onClick={shareToTwitter}
                className="w-full flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                <FaTwitter className="text-xl text-sky-500" />
                Share on Twitter
              </button>
              <button
                onClick={shareViaEmail}
                className="w-full flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                <FaEnvelope className="text-xl" />
                Share via Email
              </button>
              {/* Copy link removed â€” share-only option provided above */}
            </div>
            <button
              onClick={() => setShowShareMenu(false)}
              className="mt-4 w-full py-2 font-medium text-slate-600 transition-colors hover:text-slate-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <main className="min-h-screen bg-white">
        <section id="detail-overview" className="w-full">
          <div className="mx-phone-crumbs">
            <Breadcrumbs variant="plain" />
          </div>
          <div className="mx-device-wrap">
            <SmartphoneOverview
              phone={mobileData}
              title={headerTitle}
              score={headerSpecScoreValue}
              upcoming={launchStatus === "upcoming"}
              launchDate={formattedHeroLaunchDate}
              amount={overviewPrice}
              options={options}
              selected={selectedVariant}
              onChange={setSelectedVariant}
              offers={offers}
              compareDisabled={compareDisabled}
              onCompare={() => compareTarget ? handlePopularCompare(compareTarget) : navigate("/compare")}
              onShare={handleShare}
              specs={{
                processor: headerProcessor,
                display: headerDisplay,
                megapixels: currentMainCameraMp,
                battery: batteryLabel,
                os: formatOsHeadline(),
                jump: id => specsRef.current?.jump(id),
              }}
            >
              <SmartphonePhotos
                key={currentProductId ?? routeSlug}
                images={carouselImages}
                name={headerTitle}
                isAiPhone={mobileData?.isAiPhone}
                expanded={galleryOpen}
                onExpand={setGalleryOpen}
              />
            </SmartphoneOverview>
          </div>
        </section>

        <DetailPageNavigator
          sections={detailPageSections}
          activeId={activePageSection}
          onNavigate={scrollToDetailSection}
          className="mx-phone-nav"
        >
          <PhoneJumpMenu sections={detailPageSections} groups={specifications.groups}
            activeId={activePageSection} onNavigate={scrollToDetailSection}
            onSpec={id => specsRef.current?.jump(id)} />
        </DetailPageNavigator>

        <SmartphoneSpecifications key={currentProductId ?? routeSlug} ref={specsRef}
          {...specifications} onNavigate={scrollToDetailSection} />

        {competitorLimit > 0 && (
          <section id="detail-competitors" className="mx-device-wrap">
            <CompetitorCards
              key={currentProductId}
              productName={headerTitle}
              productId={currentProductId}
              currentVariantIndex={selectedVariant}
              compareDisabled={compareDisabled}
              compareLimit={compareLimit}
              phoneIndex={phoneCatalog}
              fallbackCompetitors={popularComparisonTargets}
              catalog={smartphoneAll?.length ? smartphoneAll : smartphone}
              currentDevice={mobileData}
              currentVariant={selectedOption}
              currentBrand={mobileData?.brand || mobileData?.brand_name || ""}
              currentPrice={overviewPrice}
              maxCards={competitorLimit}
            />
          </section>
        )}

        {currentProductId && mobileData ? (
          <RelatedSmartphones
            key={currentProductId}
            phones={phoneCatalog}
            device={mobileData}
            price={resolvedCurrentNumericPrice}
            productName={headerTitle}
            selectedPrice={overviewPrice}
            selectedVariant={selectedOption}
            variantIndex={selectedVariant}
            compareLimit={compareLimit}
          />
        ) : null}

        <RouteBuyingGuide phoneLinks />

        <SmartphoneNews
          productId={currentProductId}
          productName={mobileData?.name || mobileData?.model}
          phones={phoneCatalog}
        />

        <SmartphoneFaqSection key={currentProductId} items={smartphoneFaqItems} />

        <SmartphoneBrowsing
          phones={phoneCatalog}
          brands={brands}
          recentlyViewed={recentlyViewed}
        />
      </main>
    </div>
  );
};

export default MobileDetailCard;
