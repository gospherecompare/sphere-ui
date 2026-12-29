// src/components/compare.jsx
import React, { useState, useMemo, useEffect, useRef } from "react";
import "../styles/hideScrollbar.css";
import "../styles/compare-studio.css";
import useDevice from "../hooks/useDevice";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { PHONE_FINDER_PATH } from "../utils/phoneFinderSeo";
import { comparisonDevice, comparisonDisplay, comparisonNetwork, comparisonPrice as getCardPrice, matchComparisonDevices, selectionPath } from "../utils/compareDevices";
import { cameraFields } from "../utils/comparisonCamera";
import { phoneMeasurements } from "../utils/comparisonBody";
import { comparisonBattery } from "../utils/comparisonBattery";
import { comparisonProcessor, cpuClusters } from "../utils/comparisonProcessor";
import SEO from "./SEO";
import NewsPhoneBrowse from "./News/NewsPhoneBrowse";
import {
  CompareBuilder,
  CompareHeader,
  CompareMatchups,
} from "./ui/CompareWorkspace";
import { ComparisonTable, SpecList } from "./ui/ComparisonTable";
import {
  createWebApplicationSchema,
  createItemListSchema,
} from "../utils/schemaGenerators";
import { buildListSeoKeywords } from "../utils/seoKeywordBuilder";
import { getComparisonMetadata } from "../utils/seoTitle";
import { toCanonicalPageUrl } from "../utils/publicUrl";
import { readPreloadedApiResponse } from "../utils/preloadedApi";
import { buildCanonicalComparePathFromDevices, preferredComparisonPath, toCanonicalCompareSlug } from "../utils/compareRoutes";
import { compareRoutes, comparisonPreferences, restoreComparisonOptions, selectedComparisonSlug } from "../utils/compareResultUrl";
import { siteComparisonPath } from "../utils/publicUrl";
import { createProductPath } from "../utils/slugGenerator";
import { API_BASE_URL as API_BASE, CATALOG_API_BASE_URL } from "../utils/apiUrl";

const SECTION_SPEC_ORDER = Object.freeze({
  overview: [
    "launchdate",
    "releasedate",
    "body",
    "height",
    "width",
    "thickness",
    "dimensions",
    "weight",
    "iprating",
  ],
  display: [
    "displaytype",
    "screensize",
    "displaysize",
    "resolution",
    "refreshrate",
    "peakbrightness",
    "brightness",
    "protection",
  ],
  performance: [
    "chipset",
    "processor",
    "cpumodel",
    "cpucores",
    "maxclockspeed",
    "cpuconfiguration",
    "cpuarchitecture",
    "processnode",
    "cpu",
    "gpu",
    "gpudetails",
    "ram",
    "ramtype",
    "ramboost",
    "memory",
    "storage",
    "storagetype",
    "storageoptions",
    "os",
    "operatingsystem",
  ],
  camera: [
    "maincamera",
    "rearcamera",
    "ultrawide",
    "ultrawidecamera",
    "telephoto",
    "periscope",
    "frontcamera",
    "videorecording",
  ],
  battery: [
    "capacity",
    "batterycapacity",
    "chargingpower",
    "chargingtechnology",
    "wiredcharging",
    "fastcharging",
    "charging",
    "wirelesscharging",
    "reversecharging",
    "reversewirelesscharging",
    "chargerinbox",
    "batterytype",
    "talktime",
    "videoplayback",
    "batteryfeatures",
    "aifeatures",
  ],
  network: ["networksupport", "5g", "5gsupport", "dual5g", "5gbands", "4gbands", "3gbands", "2gbands",
    "sim", "dualsim", "simslots", "simtype", "volte", "wifi", "bluetooth", "nfc", "usb"],
  audio: ["speakers", "audiojack", "microphone", "dolbyatmos"],
  build_design: [
    "protection",
    "durability",
    "waterdustresistance",
    "designfeatures",
    "materials",
  ],
  features: ["aifeatures", "sensors", "specialfeatures", "features"],
});

const MAX_DEVICES = 4;
const MIN_DEVICES = 2;
const SITE_ORIGIN = "https://mobilesx.in";
const COMPARE_PAGE_RESOLVE_ENDPOINT = `${CATALOG_API_BASE_URL}/public/compare-pages/resolve`;

const parseDateOnly = (value) => {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const d = new Date(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T00:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  parsed.setHours(0, 0, 0, 0);
  return parsed;
};

const resolveSaleStartDate = (device) => {
  if (!device) return null;
  const direct = parseDateOnly(
    device.sale_start_date ||
      device.saleStartDate ||
      device.sale_date ||
      device.saleDate ||
      null,
  );
  if (direct) return direct;

  const storePrices = Array.isArray(device.storePrices)
    ? device.storePrices
    : Array.isArray(device.store_prices)
      ? device.store_prices
      : [];
  for (const store of storePrices) {
    const storeDate = parseDateOnly(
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

  const variants = Array.isArray(device.variants)
    ? device.variants
    : Array.isArray(device.variants_json)
      ? device.variants_json
      : [];
  for (const variant of variants) {
    const variantDate = parseDateOnly(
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
      const storeDate = parseDateOnly(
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

const collectStoreRows = (device) => {
  const rows = [];
  if (Array.isArray(device?.store_prices)) rows.push(...device.store_prices);
  if (Array.isArray(device?.storePrices)) rows.push(...device.storePrices);
  const variants = Array.isArray(device?.variants)
    ? device.variants
    : Array.isArray(device?.variants_json)
      ? device.variants_json
      : [];
  for (const variant of variants) {
    if (Array.isArray(variant?.store_prices))
      rows.push(...variant.store_prices);
    if (Array.isArray(variant?.storePrices)) rows.push(...variant.storePrices);
  }
  return rows.filter(Boolean);
};

const hasStoreEntrySignal = (store) =>
  Boolean(
    store?.price ||
    store?.url ||
    store?.store ||
    store?.store_name ||
    store?.storeName ||
    store?.display_store_name ||
    store?.sale_start_date ||
    store?.saleStartDate,
  );

const resolveLaunchStage = (device) => {
  if (!device) return null;
  const saleStart = resolveSaleStartDate(device);
  if (saleStart) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return saleStart > today ? "upcoming" : "available";
  }

  if (!collectStoreRows(device).some(hasStoreEntrySignal)) return "upcoming";

  return "available";
};

const getCompareLimitForStage = (stage) => {
  if (stage === "upcoming") return 0;
  if (stage === "rumored") return 0;
  if (stage === "announced") return 2;
  return MAX_DEVICES;
};

const resolveComparePolicy = (device) => {
  const allowCompareRaw = device?.allowCompare ?? device?.allow_compare ?? null;
  const compareLimitRaw = Number(
    device?.compareLimit ?? device?.compare_limit ?? NaN,
  );
  const stage = resolveLaunchStage(device);
  const allowCompare =
    typeof allowCompareRaw === "boolean"
      ? allowCompareRaw
      : stage !== "rumored" && stage !== "upcoming";
  const fallbackLimit = getCompareLimitForStage(stage);
  const compareLimit = Number.isFinite(compareLimitRaw)
    ? compareLimitRaw
    : fallbackLimit;

  return {
    allowCompare,
    compareLimit: allowCompare ? compareLimit : 0,
  };
};

const getCompareLimitForDevices = (devices = []) => {
  return (Array.isArray(devices) ? devices : []).reduce((limit, device) => {
    const policy = resolveComparePolicy(device);
    const deviceLimit = Number.isFinite(policy.compareLimit)
      ? policy.compareLimit
      : limit;
    return Math.min(limit, deviceLimit);
  }, MAX_DEVICES);
};

const normalizeVariantIndex = (value) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
};

const isDigitsOnly = (value = "") => /^\d+$/.test(String(value || "").trim());

const dedupeCompareEntries = (entries = []) => {
  const seen = new Set();
  const output = [];
  for (const entry of entries) {
    const baseId = String(entry?.baseId || "").trim();
    if (!baseId) continue;
    const variantIndex = normalizeVariantIndex(entry?.variantIndex ?? 0);
    const key = `${baseId}:${variantIndex}`;
    if (seen.has(key)) continue;
    seen.add(key);
    output.push({ baseId, variantIndex });
  }
  return output;
};

const parseCompareDevicesParam = (value = "") => {
  if (!value) return [];
  const parts = String(value)
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const entries = parts.map((part) => {
    const [baseIdRaw, variantRaw] = part.split(":");
    const baseId = String(baseIdRaw || "").trim();
    if (!baseId) return null;
    return {
      baseId,
      variantIndex: normalizeVariantIndex(variantRaw ?? 0),
    };
  });

  return dedupeCompareEntries(entries.filter(Boolean));
};

const decodeRouteSegment = (value = "") => {
  try {
    return decodeURIComponent(String(value || ""));
  } catch {
    return String(value || "");
  }
};

const toCompareSlug = (value = "") =>
  decodeRouteSegment(value)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/-price-in-india$/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const sortCompareEntries = (left, right) => {
  const leftId = String(left?.baseId || "");
  const rightId = String(right?.baseId || "");

  if (isDigitsOnly(leftId) && isDigitsOnly(rightId)) {
    const diff = Number(leftId) - Number(rightId);
    if (diff !== 0) return diff;
  } else {
    const diff = leftId.localeCompare(rightId);
    if (diff !== 0) return diff;
  }

  return (
    normalizeVariantIndex(left?.variantIndex) -
    normalizeVariantIndex(right?.variantIndex)
  );
};

const getResolvedProductId = (device) =>
  device?.productId ||
  device?.product_id ||
  device?.id ||
  device?.smartphoneId ||
  device?.model ||
  null;

const getResolvedProductType = (device) =>
  device?.productType || device?.deviceType || device?.product_type || null;

const SEARCH_SORT_OPTIONS = [
  { id: "popularity", label: "Popularity" },
  { id: "priceAsc", label: "Price: Low to High" },
  { id: "priceDesc", label: "Price: High to Low" },
  { id: "nameAsc", label: "Name" },
];

const SEARCH_PRICE_RANGE_OPTIONS = [
  { id: "all", label: "Any price" },
  { id: "0-20000", label: "Under ₹20,000" },
  { id: "20000-40000", label: "₹20,000 to ₹40,000" },
  { id: "40000-70000", label: "₹40,000 to ₹70,000" },
  { id: "70000+", label: "Above ₹70,000" },
];

const PRODUCT_TYPE_LABELS = Object.freeze({
  smartphone: "Smartphones",
  laptop: "Laptops",
  tv: "TVs",
  tablet: "Tablets",
  audio: "Audio",
  networking: "Networking",
});

const formatProductTypeLabel = (value) => {
  const normalized = String(value || "")
    .trim()
    .toLowerCase();
  if (!normalized) return "All categories";
  return (
    PRODUCT_TYPE_LABELS[normalized] ||
    normalized.replace(/[_-]+/g, " ").replace(/^./, (ch) => ch.toUpperCase())
  );
};

const getDeviceLaunchYear = (device) => {
  const direct =
    parseDateOnly(
      device?.launch_date ||
        device?.launchDate ||
        device?.release_date ||
        device?.releaseDate ||
        null,
    ) || null;
  if (direct) return direct.getFullYear();

  const fallbackText = String(
    device?.launch_date ||
      device?.launchDate ||
      device?.release_date ||
      device?.releaseDate ||
      "",
  ).trim();
  const yearMatch = fallbackText.match(/\b(20\d{2})\b/);
  return yearMatch ? Number(yearMatch[1]) : null;
};

const matchesPriceRange = (price, rangeId) => {
  if (rangeId === "all") return true;
  if (!Number.isFinite(price) || price <= 0) return false;
  if (rangeId === "0-20000") return price < 20000;
  if (rangeId === "20000-40000") return price >= 20000 && price < 40000;
  if (rangeId === "40000-70000") return price >= 40000 && price < 70000;
  if (rangeId === "70000+") return price >= 70000;
  return true;
};

const bodyFields = new Set(["body", "height", "width", "thickness", "dimensions", "weight"]);
const SPEC_LABEL_OVERRIDES = Object.freeze({
  "5g": "5G",
  "2g_bands": "2G Bands",
  "3g_bands": "3G Bands",
  "4g_bands": "4G Bands",
  "5g_bands": "5G Bands",
  "5g_support": "5G Support",
  dual_5g: "Dual 5G",
  dual_sim: "Dual SIM",
  sim: "SIM",
  sim_slots: "SIM Slots",
  sim_type: "SIM Type",
  volte: "VoLTE",
  otg: "OTG",
  usb_version: "USB Version",
  ai_features: "AI Features",
  bluetooth: "Bluetooth",
  cpu: "CPU details",
  cpu_model: "CPU model",
  cpu_cores: "CPU cores",
  cpu_configuration: "CPU core layout",
  cpu_architecture: "CPU architecture",
  charging_power: "Charging power",
  charging_technology: "Charging technology",
  charger_in_box: "Charger included",
  wireless_charging: "Wireless charging",
  reverse_charging: "Reverse charging",
  reverse_wireless_charging: "Reverse wireless charging",
  battery_type: "Battery type",
  talk_time: "Talk time",
  video_playback: "Video playback",
  battery_features: "Battery features",
  max_clock_speed: "Top listed speed",
  process_node: "Chip process",
  gpu: "Graphics (GPU)",
  gpu_details: "GPU details",
  ram: "RAM",
  ram_type: "RAM type",
  ram_boost: "RAM boost",
  ip_rating: "IP Rating",
  nfc: "NFC",
  os: "OS",
  usb: "USB",
  water_dust_resistance: "Water/Dust Resistance",
  wifi: "Wi-Fi",
  wi_fi: "Wi-Fi",
});

// A different published URL must never inherit the last comparison.
const MobileCompare = () => {
  const { compareSlug } = useParams();
  const { search, hash } = useLocation();
  const params = new URLSearchParams(search);
  const selection = params.get("devices") || params.get("add") ||
    new URLSearchParams(comparisonPreferences(search, hash).slice(1)).get("order") || "";
  const slug = selectedComparisonSlug(compareSlug, search);
  return <ComparePage key={JSON.stringify([slug, selection])} normalizedCompareSlug={slug} />;
};

const ComparePage = ({ normalizedCompareSlug }) => {
  const [selectedDevices, setSelectedDevices] = useState([]);
  const [comparedDevices, setComparedDevices] = useState([]);
  const [variantSelection, setVariantSelection] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [searchSort, setSearchSort] = useState("popularity");
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState("all");
  const [catalogBrandFilter, setCatalogBrandFilter] = useState("all");
  const [catalogPriceFilter, setCatalogPriceFilter] = useState("all");
  const [catalogReleaseYearFilter, setCatalogReleaseYearFilter] =
    useState("all");
  const [catalogVisibleCount, setCatalogVisibleCount] = useState(12);
  const [isComparing, setIsComparing] = useState(false);
  const [popularPairs, setPopularPairs] = useState([]);
  const [sharedDescription, setSharedDescription] = useState("");
  const [trendSignalsByProductId, setTrendSignalsByProductId] = useState({});
  const [compareSignalsByProductId, setCompareSignalsByProductId] = useState(
    {},
  );
  const [signalsFetched, setSignalsFetched] = useState(false);
  const [activeQuickFilter, setActiveQuickFilter] = useState("all");
  const [hideCommonSpecs, setHideCommonSpecs] = useState(false);
  const searchResultsRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();
  const publishedRoute = compareRoutes.isPublished(preferredComparisonPath(location.pathname));
  const {
    devices: catalogDevices,
    brands = [],
    loading: phonesLoading,
    networkingLoading,
    laptopsLoading,
    homeAppliancesLoading,
    getDevice,
  } = useDevice({
    resources: publishedRoute
      ? ["smartphones", "brands"]
      : ["smartphones", "networking", "laptops", "tvs", "brands"],
  });
  const availableDevices = useMemo(
    () => catalogDevices.map(comparisonDevice).filter((device) => device.name),
    [catalogDevices],
  );
  const publishedCompareEndpoint = normalizedCompareSlug && publishedRoute
    ? `${COMPARE_PAGE_RESOLVE_ENDPOINT}?slug=${encodeURIComponent(
        normalizedCompareSlug,
      )}`
    : "";
  const [publishedComparePage, setPublishedComparePage] = useState(() => {
    const preloaded = publishedCompareEndpoint
      ? readPreloadedApiResponse(publishedCompareEndpoint)
      : null;
    return preloaded?.page || null;
  });
  const [publishedCompareLoading, setPublishedCompareLoading] = useState(() =>
    Boolean(
      publishedCompareEndpoint &&
      !readPreloadedApiResponse(publishedCompareEndpoint),
    ),
  );
  const loading = phonesLoading || (!publishedRoute && (networkingLoading || laptopsLoading || homeAppliancesLoading));

  const activeDevices = isComparing ? comparedDevices : selectedDevices;

  const maxDevices = useMemo(() => {
    const typeSource = isComparing ? comparedDevices : selectedDevices;
    const compareType = getResolvedProductType(typeSource?.[0]);
    if (compareType !== "smartphone") return MAX_DEVICES;
    return getCompareLimitForDevices(typeSource);
  }, [isComparing, comparedDevices, selectedDevices]);
  const usedSlots = isComparing
    ? comparedDevices.length + selectedDevices.length
    : selectedDevices.length;
  const visibleRemainingSlots = Math.max(0, maxDevices - activeDevices.length);
  const catalogLockedType = getResolvedProductType(
    (isComparing && comparedDevices.length > 0
      ? comparedDevices
      : selectedDevices)?.[0],
  );
  const activeDeviceIdSet = useMemo(
    () =>
      new Set(
        activeDevices
          .map((device) => getResolvedProductId(device) ?? device?.id)
          .filter((value) => value != null)
          .map((value) => String(value)),
      ),
    [activeDevices],
  );

  const startComparison = () => {
    if (activeDevices.length < MIN_DEVICES) return;

    if (!isComparing) navigate(resultPath);

    resetCatalogFilters();
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  useEffect(() => {
    if (selectedDevices.length > maxDevices) {
      setSelectedDevices((prev) => prev.slice(0, maxDevices));
    }
    if (comparedDevices.length > maxDevices) {
      setComparedDevices((prev) => prev.slice(0, maxDevices));
    }
  }, [maxDevices, selectedDevices.length, comparedDevices.length]);


  const toCompareSelectedEntry = (base, variantIndex = 0) => {
    if (!base) return null;
    const deviceObj = comparisonDevice(base);
    const resolvedProductId =
      deviceObj.productId ?? deviceObj.product_id ?? deviceObj.id ?? null;
    if (resolvedProductId == null) return null;

    const resolvedType =
      deviceObj.productType ||
      deviceObj.deviceType ||
      deviceObj.product_type ||
      null;
    const resolvedName =
      deviceObj.name || deviceObj.model || deviceObj.title || null;

    return {
      ...deviceObj,
      id: `${resolvedProductId}`,
      productId: resolvedProductId,
      baseId: resolvedProductId,
      productType: resolvedType,
      name: resolvedName,
      selectedVariantIndex: deviceObj.variants?.[normalizeVariantIndex(variantIndex)]
        ? normalizeVariantIndex(variantIndex) : 0,
    };
  };

  useEffect(() => {
    if (!publishedCompareEndpoint) {
      setPublishedComparePage(null);
      setPublishedCompareLoading(false);
      return;
    }

    const preloaded = readPreloadedApiResponse(publishedCompareEndpoint);
    if (preloaded?.page) {
      setPublishedComparePage(preloaded.page);
      setPublishedCompareLoading(false);
      return;
    }

    let cancelled = false;
    const run = async () => {
      setPublishedCompareLoading(true);
      try {
        const response = await fetch(publishedCompareEndpoint);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!cancelled) {
          const page = data?.page;
          setPublishedComparePage(page?.route_path
            ? { ...page, route_path: siteComparisonPath(page.route_path) }
            : page || null);
        }
      } catch {
        if (!cancelled) {
          setPublishedComparePage(null);
        }
      } finally {
        if (!cancelled) {
          setPublishedCompareLoading(false);
        }
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [publishedCompareEndpoint]);

  const baseRouteEntries = useMemo(() => {
    if (
      publishedComparePage?.items &&
      Array.isArray(publishedComparePage.items) &&
      publishedComparePage.items.length >= 2
    ) {
      return dedupeCompareEntries(
        publishedComparePage.items.map((item) => ({
          baseId: String(item?.product_id || "").trim(),
          variantIndex: 0,
        })),
      );
    }

    if (
      !normalizedCompareSlug ||
      !Array.isArray(availableDevices) ||
      availableDevices.length === 0
    ) {
      return [];
    }

    let matchedDevices = [];

    const legacyVsMatch = normalizedCompareSlug.match(/^(.+)-vs-(.+)$/i);
    const nameParts = legacyVsMatch
      ? [legacyVsMatch[1], legacyVsMatch[2]]
      : normalizedCompareSlug.endsWith("-comparison")
        ? normalizedCompareSlug
            .replace(/-comparison$/i, "")
            .split("-and-")
            .filter(Boolean)
        : [];

    if (nameParts.length < 2 || nameParts.length > MAX_DEVICES) return [];

    const getDeviceSlug = (device) =>
      toCompareSlug(device?.name || device?.model || device?.title || "");

    for (const part of nameParts) {
      const normalizedSlug = toCompareSlug(part);
      const qualified = part.match(/^(.+)-id-(\d+)$/);
      const match = qualified
        ? availableDevices.find((device) => String(getResolvedProductId(device)) === qualified[2] &&
            (qualified[1] === "device" || toCanonicalCompareSlug(device.name).replaceAll("-and-", "-") === qualified[1]))
        : availableDevices.find((device) => toCanonicalCompareSlug(device.name) === part)
          || availableDevices.find((device) => getDeviceSlug(device) === normalizedSlug);
      if (!match) {
        matchedDevices = [];
        break;
      }
      matchedDevices.push(match);
    }

    const uniqueIds = new Set();
    const normalizedMatches = matchedDevices.filter((device) => {
      const resolvedId = String(getResolvedProductId(device) || "").trim();
      if (!resolvedId || uniqueIds.has(resolvedId)) return false;
      uniqueIds.add(resolvedId);
      return true;
    });

    if (normalizedMatches.length !== nameParts.length) return [];

    const expectedType = String(
      getResolvedProductType(normalizedMatches[0]) || "",
    ).trim();
    if (
      !expectedType ||
      normalizedMatches.some(
        (device) =>
          String(getResolvedProductType(device) || "").trim() !== expectedType,
      )
    ) {
      return [];
    }

    return dedupeCompareEntries(
      normalizedMatches.map((device) => ({
        baseId: String(getResolvedProductId(device) || "").trim(),
        variantIndex: 0,
      })),
    );
  }, [availableDevices, normalizedCompareSlug, publishedComparePage]);

  const routeDeviceEntries = useMemo(
    () => restoreComparisonOptions(baseRouteEntries, location.search, location.hash),
    [baseRouteEntries, location.search, location.hash],
  );

  const queryDeviceEntries = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const fromQuery = parseCompareDevicesParam(params.get("devices"));
    if (fromQuery.length > 0) return fromQuery;
    if (routeDeviceEntries.length > 0) return routeDeviceEntries;
    return [];
  }, [routeDeviceEntries, location.search]);

  const activeCompareEntries = useMemo(() => {
    if (activeDevices.length > 0) {
      const entries = activeDevices
        .map((device) => {
          const baseIdRaw =
            device?.baseId ??
            device?.productId ??
            device?.product_id ??
            device?.id ??
            device?.model ??
            "";
          const baseId = String(baseIdRaw || "").trim();
          if (!baseId) return null;

          const variantIndex = normalizeVariantIndex(
            variantSelection[device.id] ?? device.selectedVariantIndex ?? 0,
          );

          return { baseId, variantIndex };
        })
        .filter(Boolean);

      return dedupeCompareEntries(entries);
    }

    return queryDeviceEntries;
  }, [activeDevices, queryDeviceEntries, variantSelection]);

  const canonicalCompareEntries = useMemo(() => {
    const entries = [...activeCompareEntries];
    entries.sort(sortCompareEntries);
    return entries;
  }, [activeCompareEntries]);

  const resultPath = useMemo(() => compareRoutes.resultPath(activeDevices, availableDevices),
    [activeDevices, availableDevices]);

  // Only older shared links can still supply a complete comparison as IDs.
  // Wait for the full selection, then replace that temporary address once.
  useEffect(() => {
    if (!isComparing || activeDevices.length < MIN_DEVICES || location.state || normalizedCompareSlug) return;
    if (resultPath !== location.pathname + location.search) navigate(resultPath, { replace: true });
  }, [activeDevices.length, isComparing, location.pathname, location.search, location.state, navigate, normalizedCompareSlug, resultPath]);

  const canonicalComparePath = normalizedCompareSlug
    ? preferredComparisonPath(location.pathname)
    : "/compare";

  const canonicalCompareUrl = useMemo(
    () => toCanonicalPageUrl(canonicalComparePath, SITE_ORIGIN),
    [canonicalComparePath],
  );

  // A result URL is complete. Only the builder needs a partial selection from navigation state.
  useEffect(() => {
    if (normalizedCompareSlug) return;
    try {
      const state = location.state || {};
      const initialItems = Array.isArray(state.initialProducts)
        ? state.initialProducts
        : state.initialProduct
          ? [state.initialProduct]
          : [];
      if (initialItems.length === 0) return;

      const entries = initialItems
        .map((initial) => toCompareSelectedEntry(
          initial,
          initial?.selectedVariantIndex ?? initial?.variantIndex ?? initial?.selected_variant_index ?? 0,
        ))
        .filter((entry, index, all) => entry && all.findIndex((item) => item?.id === entry.id) === index);

      if (entries.length === 0) return;

      if (entries.length >= MIN_DEVICES) {
        setComparedDevices(entries.slice(0, MAX_DEVICES));
        setSelectedDevices([]);
        setIsComparing(true);
      } else {
        setSelectedDevices((prev) => {
          const next = [...prev];
          entries.forEach((entry) => {
            if (next.some((item) => String(item.id) === String(entry.id))) {
              return;
            }
            next.push(entry);
          });
          return next;
        });
      }
      setVariantSelection((vs) => {
        const next = { ...vs };
        entries.forEach((entry) => {
          next[entry.id] = normalizeVariantIndex(
            entry.selectedVariantIndex ?? 0,
          );
        });
        return next;
      });

      // Remove navigation state after hydrating the compare page.
      try {
        navigate(`${location.pathname}${location.search}`, { replace: true });
      } catch { /* The selection is already applied. */ }
    } catch {
      // defensive
    }
    // run when navigation state changes
  }, [location.pathname, location.search, location.state, navigate, normalizedCompareSlug]);

  // Only record a resolved result, never an unvalidated query string or a
  // temporary address that is about to be replaced by the detail route.
  useEffect(() => {
    if (!isComparing || comparedDevices.length < MIN_DEVICES) return;
    if (!normalizedCompareSlug && resultPath !== location.pathname + location.search) return;
    try {
      const ids = comparedDevices.slice(0, 2).map((device) => Number(device.baseId ?? device.id));
      if (!ids.every((id) => Number.isSafeInteger(id) && id > 0)) return;
      const [l, r] = ids.sort((x, y) => x - y);
      const sessionKey = `compare_${l}_${r}`;
      if (
        typeof sessionStorage !== "undefined" &&
        sessionStorage.getItem(sessionKey)
      )
        return;

      // Post the normalized comparison to backend
      (async () => {
        try {
          await fetch(`${API_BASE}/public/compare`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              left_product_id: l,
              right_product_id: r,
              product_type: getResolvedProductType(comparedDevices[0]),
            }),
          });
        } catch {
          // ignore network errors
        }

        try {
          if (typeof sessionStorage !== "undefined")
            sessionStorage.setItem(sessionKey, "true");
        } catch {
          // Session storage can be unavailable.
        }
      })();
    } catch {
      // defensive
    }
  }, [location.pathname, location.search, normalizedCompareSlug, resultPath, isComparing, comparedDevices]);

  // Build a list of candidate items: one entry per product using the active or default variant.
  const filteredDevices = useMemo(() => {
    const parseNumber = (input) => {
      if (typeof input === "number" && Number.isFinite(input)) return input;
      if (typeof input !== "string") return null;
      const match = input.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
      if (!match) return null;
      const parsed = Number(match[1]);
      return Number.isFinite(parsed) ? parsed : null;
    };

    const mergeObjects = (...objects) =>
      objects.reduce((acc, obj) => {
        if (obj && typeof obj === "object" && !Array.isArray(obj)) {
          return { ...acc, ...obj };
        }
        return acc;
      }, {});

    const toLowerBlob = (value) => {
      if (value == null) return "";
      if (Array.isArray(value)) {
        return value.map((entry) => toLowerBlob(entry)).join(" ");
      }
      if (typeof value === "object") {
        return Object.values(value)
          .map((entry) => toLowerBlob(entry))
          .join(" ");
      }
      return String(value).toLowerCase();
    };

    const readMainCameraMp = (camera) => {
      const direct = parseNumber(camera?.main_camera_megapixels);
      if (direct) return direct;

      const rear = camera?.rear_camera;
      if (!rear) return null;

      if (typeof rear === "string") {
        return parseNumber(rear);
      }

      if (typeof rear === "object") {
        let highest = null;
        Object.values(rear).forEach((lensSpec) => {
          if (lensSpec == null) return;
          if (typeof lensSpec === "object" && !Array.isArray(lensSpec)) {
            const candidate =
              parseNumber(lensSpec?.resolution) ||
              parseNumber(lensSpec?.megapixels) ||
              parseNumber(lensSpec?.main_camera_megapixels);
            if (candidate && (highest == null || candidate > highest)) {
              highest = candidate;
            }
            return;
          }
          const candidate = parseNumber(lensSpec);
          if (candidate && (highest == null || candidate > highest)) {
            highest = candidate;
          }
        });
        return highest;
      }

      return null;
    };

    const readChargingWatt = (battery) => {
      const explicit =
        parseNumber(battery?.charging_speed_watt) ||
        parseNumber(battery?.fast_charging_watt) ||
        parseNumber(battery?.charging_wattage) ||
        parseNumber(battery?.wired_charging);
      if (explicit) return explicit;

      const chargingText = [
        battery?.charging,
        battery?.charging_speed,
        battery?.fast_charging,
        battery?.charging_tech,
      ]
        .filter(Boolean)
        .join(" ");
      const wattMatch = chargingText.match(/(\d+(?:\.\d+)?)\s*w/i);
      if (!wattMatch) return null;
      const watt = Number(wattMatch[1]);
      return Number.isFinite(watt) ? watt : null;
    };

    const readRefreshRate = (display) => {
      const explicit =
        parseNumber(display?.refresh_rate) ||
        parseNumber(display?.max_refresh_rate) ||
        parseNumber(display?.screen_refresh_rate) ||
        parseNumber(display?.refreshRate);
      if (explicit) return explicit;

      const blob = toLowerBlob(display);
      const match = blob.match(/(\d+(?:\.\d+)?)\s*hz/);
      if (!match) return null;
      const refresh = Number(match[1]);
      return Number.isFinite(refresh) ? refresh : null;
    };

    const getTrendSortScore = (base) => {
      const productId = getResolvedProductId(base);
      if (productId == null) return 0;
      const key = String(productId);
      const trend = trendSignalsByProductId[key] || {};
      const compareCount = Number(
        compareSignalsByProductId[key] ??
          base?.compare_count ??
          base?.compareCount ??
          0,
      );
      const views7d = Number(trend?.views7d ?? 0);
      const viewsPrev7d = Number(trend?.viewsPrev7d ?? 0);
      const trendScore = Number(trend?.trendScore ?? 0);
      const rank = Number(trend?.rank ?? 9999);

      const safeViews = Number.isFinite(views7d) ? Math.max(0, views7d) : 0;
      const safePrev = Number.isFinite(viewsPrev7d)
        ? Math.max(0, viewsPrev7d)
        : 0;
      const safeCompare = Number.isFinite(compareCount)
        ? Math.max(0, compareCount)
        : 0;
      const safeTrendScore = Number.isFinite(trendScore)
        ? Math.max(0, trendScore)
        : 0;
      const growthRatio =
        safePrev > 0
          ? (safeViews - safePrev) / safePrev
          : safeViews > 0
            ? 1
            : 0;
      const growthBoost = Math.max(0, Math.min(2, growthRatio));
      const rankBoost =
        Number.isFinite(rank) && rank > 0 ? Math.max(0, 140 - rank * 2.5) : 0;

      return (
        safeTrendScore * 5 +
        Math.log1p(safeViews) * 18 +
        Math.log1p(safeCompare) * 26 +
        growthBoost * 20 +
        rankBoost
      );
    };

    const quickFilterMatch = (base, variant) => {
      if (activeQuickFilter === "all") return true;

      const display = mergeObjects(base?.display, base?.display_json);
      const performance = mergeObjects(
        base?.performance,
        base?.performance_json,
      );
      const camera = mergeObjects(base?.camera, base?.camera_json);
      const battery = mergeObjects(base?.battery, base?.battery_json);
      const connectivity = mergeObjects(
        base?.connectivity,
        base?.network,
        base?.network_json,
        base?.ports,
      );

      const displayBlob = toLowerBlob(display);
      const performanceBlob = toLowerBlob(performance);
      const batteryBlob = toLowerBlob(battery);
      const networkBlob = toLowerBlob(connectivity);
      const aiBlob = toLowerBlob([
        base?.ai_features,
        performance?.ai_features,
        camera?.ai_features,
        display?.ai_features,
        battery?.ai_features,
      ]);

      const cameraMp = readMainCameraMp(camera) || 0;
      const batteryCapacity =
        parseNumber(battery?.battery_capacity_mah) ||
        parseNumber(battery?.battery_capacity) ||
        parseNumber(battery?.capacity_mah) ||
        parseNumber(battery?.capacity) ||
        0;
      const chargingWatt = readChargingWatt(battery) || 0;
      const refreshRate = readRefreshRate(display) || 0;

      const ramValue =
        parseNumber(variant?.ram) ||
        parseNumber(base?.ram) ||
        parseNumber(performance?.ram) ||
        0;
      const storageValue =
        parseNumber(variant?.storage) ||
        parseNumber(base?.storage) ||
        parseNumber(base?.internal_storage) ||
        0;

      switch (activeQuickFilter) {
        case "wireless":
          return (
            /wireless\s*(charging|charge|power)/i.test(batteryBlob) ||
            /\bqi\b/.test(batteryBlob)
          );
        case "highMpCamera":
          return cameraMp >= 50;
        case "fiveG":
          return (
            /\b5g\b/.test(networkBlob) ||
            /\b5g\b/.test(performanceBlob) ||
            /\b5g\b/.test(toLowerBlob(base?.name))
          );
        case "fastCharge":
          return chargingWatt >= 44;
        case "aiFeatures":
          return aiBlob.trim().length > 0;
        case "longBattery":
          return batteryCapacity >= 5000;
        case "amoled":
          return /\bamoled\b|\boled\b|\bp-?oled\b|\bltpo\b/.test(displayBlob);
        case "refresh120":
          return refreshRate >= 120;
        case "wifi":
          return (
            /wi[\s-]?fi/.test(networkBlob) ||
            /802\.11/.test(networkBlob) ||
            /\bwlan\b/.test(networkBlob)
          );
        case "highRam":
          return ramValue >= 8;
        case "highStorage":
          return storageValue >= 256;
        default:
          return true;
      }
    };

    let candidates = (availableDevices || []).map((device) => {
      const resolvedId = getResolvedProductId(device);
      const matchedEntry = [...comparedDevices, ...selectedDevices].find(
        (entry) => String(entry?.id) === String(resolvedId),
      );
      const variants =
        Array.isArray(device.variants) && device.variants.length
          ? device.variants
          : [];
      const rawVariantIndex =
        variantSelection[resolvedId] ?? matchedEntry?.selectedVariantIndex ?? 0;
      const safeVariantIndex =
        variants.length > 0 && variants[rawVariantIndex] ? rawVariantIndex : 0;

      return {
        base: device,
        variant: variants[safeVariantIndex] || null,
        variantIndex: safeVariantIndex,
      };
    });

    const effectiveCategory =
      catalogLockedType ||
      (catalogCategoryFilter !== "all" ? catalogCategoryFilter : "");

    if (effectiveCategory) {
      candidates = candidates.filter((candidate) => {
        const candidateType = getResolvedProductType(candidate.base);
        return candidateType === effectiveCategory;
      });
    }

    if (catalogBrandFilter !== "all") {
      candidates = candidates.filter(
        (candidate) =>
          String(candidate.base?.brand || "")
            .trim()
            .toLowerCase() === catalogBrandFilter,
      );
    }

    candidates = candidates
      .map((candidate) => {
        const displayPrice = getCardPrice(
          candidate.base,
          candidate.variant,
        );
        const releaseYear = getDeviceLaunchYear(candidate.base);
        return {
          ...candidate,
          displayPrice,
          releaseYear,
          trendSortScore: getTrendSortScore(candidate.base),
        };
      })
      .filter((candidate) =>
        matchesPriceRange(candidate.displayPrice, catalogPriceFilter),
      )
      .filter((candidate) =>
        catalogReleaseYearFilter === "all"
          ? true
          : String(candidate.releaseYear || "") === catalogReleaseYearFilter,
      );

    const quickFiltered = candidates.filter(({ base, variant }) =>
      !activeDeviceIdSet.has(String(getResolvedProductId(base) ?? base.id)) &&
      (getResolvedProductType(base) !== "smartphone" ||
        resolveComparePolicy(base).compareLimit > activeDeviceIdSet.size) &&
      quickFilterMatch(base, variant),
    );

    return quickFiltered
      .sort((a, b) => {
        if (searchSort === "priceAsc" || searchSort === "priceDesc") {
          if (a.displayPrice !== b.displayPrice) {
            if (a.displayPrice == null) return 1;
            if (b.displayPrice == null) return -1;
            return searchSort === "priceAsc"
              ? a.displayPrice - b.displayPrice
              : b.displayPrice - a.displayPrice;
          }
        }

        if (searchSort === "nameAsc") {
          return String(a.base?.name || "").localeCompare(
            String(b.base?.name || ""),
          );
        }

        const trendDiff = (b.trendSortScore || 0) - (a.trendSortScore || 0);
        if (Math.abs(trendDiff) > 0.001) return trendDiff;

        const aCompare = Number(
          compareSignalsByProductId[String(getResolvedProductId(a.base))] || 0,
        );
        const bCompare = Number(
          compareSignalsByProductId[String(getResolvedProductId(b.base))] || 0,
        );
        if (aCompare !== bCompare) return bCompare - aCompare;

        return String(a.base?.name || "").localeCompare(
          String(b.base?.name || ""),
        );
      })
      .map(({ base, variant, variantIndex }) => ({ base, variant, variantIndex }));
  }, [
    availableDevices,
    activeDeviceIdSet,
    selectedDevices,
    comparedDevices,
    variantSelection,
    trendSignalsByProductId,
    compareSignalsByProductId,
    activeQuickFilter,
    searchSort,
    catalogLockedType,
    catalogCategoryFilter,
    catalogBrandFilter,
    catalogPriceFilter,
    catalogReleaseYearFilter,
  ]);

  const catalogCategoryOptions = useMemo(() => {
    const types = Array.from(
      new Set(
        (availableDevices || [])
          .map((device) => getResolvedProductType(device))
          .filter(Boolean),
      ),
    );
    const order = ["smartphone", "tv", "laptop", "networking"];
    types.sort((a, b) => order.indexOf(a) - order.indexOf(b));

    return [
      { id: "all", label: "All categories" },
      ...types.map((type) => ({
        id: type,
        label: formatProductTypeLabel(type),
      })),
    ];
  }, [availableDevices]);

  const catalogBrandOptions = useMemo(() => {
    const effectiveCategory =
      catalogLockedType ||
      (catalogCategoryFilter !== "all" ? catalogCategoryFilter : "");

    const brands = Array.from(
      new Set(
        (availableDevices || [])
          .filter((device) => {
            if (!effectiveCategory) return true;
            return getResolvedProductType(device) === effectiveCategory;
          })
          .map((device) => String(device?.brand || "").trim())
          .filter(Boolean),
      ),
    ).sort((left, right) => left.localeCompare(right));

    return [
      { id: "all", label: "All brands" },
      ...brands
        .filter((brand, index) => brands.findIndex((item) => item.toLowerCase() === brand.toLowerCase()) === index)
        .map((brand) => ({ id: brand.toLowerCase(), label: brand })),
    ];
  }, [availableDevices, catalogCategoryFilter, catalogLockedType]);

  const catalogReleaseYearOptions = useMemo(() => {
    const effectiveCategory =
      catalogLockedType ||
      (catalogCategoryFilter !== "all" ? catalogCategoryFilter : "");

    const years = Array.from(
      new Set(
        (availableDevices || [])
          .filter((device) => {
            if (!effectiveCategory) return true;
            return getResolvedProductType(device) === effectiveCategory;
          })
          .map((device) => getDeviceLaunchYear(device))
          .filter((value) => Number.isFinite(value)),
      ),
    ).sort((left, right) => right - left);

    return [
      { id: "all", label: "Any year" },
      ...years.map((year) => ({ id: String(year), label: String(year) })),
    ];
  }, [availableDevices, catalogCategoryFilter, catalogLockedType]);

  const matches = useMemo(() =>
    matchComparisonDevices(filteredDevices, searchQuery),
    [filteredDevices, searchQuery],
  );

  useEffect(() => {
    if (
      catalogBrandFilter !== "all" &&
      !catalogBrandOptions.some((option) => option.id === catalogBrandFilter)
    ) {
      setCatalogBrandFilter("all");
    }
  }, [catalogBrandFilter, catalogBrandOptions]);

  useEffect(() => {
    if (
      catalogReleaseYearFilter !== "all" &&
      !catalogReleaseYearOptions.some(
        (option) => option.id === catalogReleaseYearFilter,
      )
    ) {
      setCatalogReleaseYearFilter("all");
    }
  }, [catalogReleaseYearFilter, catalogReleaseYearOptions]);

  useEffect(() => {
    if (signalsFetched || (availableDevices || []).length === 0) return;

    let cancelled = false;

    const loadSignals = async () => {
      try {
        const [trendingRes, comparedRes] = await Promise.all([
          fetch("https://api.mobilesx.in/api/public/trending/all"),
          fetch("https://api.mobilesx.in/api/public/trending/most-compared"),
        ]);

        if (!cancelled && trendingRes.ok) {
          const trendingJson = await trendingRes.json();
          const rows = Array.isArray(trendingJson?.trending)
            ? trendingJson.trending
            : [];

          const trendMap = {};
          rows.forEach((row, index) => {
            const pid = Number(
              row?.product_id ?? row?.productId ?? row?.id ?? null,
            );
            if (!Number.isFinite(pid)) return;

            const views7d = Number(
              row?.trend_views_7d ?? row?.views_7d ?? row?.views ?? 0,
            );
            const viewsPrev7d = Number(
              row?.trend_views_prev_7d ?? row?.views_prev_7d ?? 0,
            );
            const trendScore = Number(
              row?.trend_score ?? row?.trending_score ?? 0,
            );

            trendMap[String(pid)] = {
              views7d: Number.isFinite(views7d) ? views7d : 0,
              viewsPrev7d: Number.isFinite(viewsPrev7d) ? viewsPrev7d : 0,
              trendScore: Number.isFinite(trendScore) ? trendScore : 0,
              rank: index + 1,
            };
          });

          setTrendSignalsByProductId(trendMap);
        }

        if (!cancelled && comparedRes.ok) {
          const comparedJson = await comparedRes.json();
          const rows = Array.isArray(comparedJson?.mostCompared)
            ? comparedJson.mostCompared
            : [];

          const pairs = rows
            .filter((row) =>
              row.product_type === "smartphone" &&
              row.compared_product_type === "smartphone" &&
              row.product_name && row.compared_product_name,
            )
            .map((row) => {
              const phones = [
                { id: row.product_id, name: row.product_name, image: row.product_image },
                { id: row.compared_product_id, name: row.compared_product_name, image: row.compared_product_image },
              ];
              return { phones, path: buildCanonicalComparePathFromDevices({ devices: phones }) };
            });
          const seen = new Set();
          setPopularPairs(pairs.filter(({ phones, path }) => {
            const ids = phones.map((phone) => phone.id).sort().join(",");
            if (!compareRoutes.isPublished(path) || seen.has(ids) || phones[0].id === phones[1].id) return false;
            seen.add(ids);
            return true;
          }).slice(0, 6));

          const compareMap = {};
          rows.forEach((row) => {
            const count = Number(row?.compare_count ?? row?.compareCount ?? 0);
            if (!Number.isFinite(count) || count <= 0) return;

            [row?.product_id, row?.compared_product_id].forEach((idRaw) => {
              const pid = Number(idRaw);
              if (!Number.isFinite(pid)) return;
              const key = String(pid);
              compareMap[key] = (compareMap[key] || 0) + count;
            });
          });

          setCompareSignalsByProductId(compareMap);
        }
      } catch {
        // ignore signal fetch failures
      } finally {
        if (!cancelled) setSignalsFetched(true);
      }
    };

    loadSignals();
    return () => {
      cancelled = true;
    };
  }, [availableDevices, signalsFetched]);

  useEffect(() => {
    const container = searchResultsRef.current;
    if (container) container.scrollTop = 0;
    setCatalogVisibleCount(12);
  }, [
    searchQuery,
    activeQuickFilter,
    searchSort,
    catalogCategoryFilter,
    catalogBrandFilter,
    catalogPriceFilter,
    catalogReleaseYearFilter,
  ]);

  // Get device specs
  // Format price (hoisted so it can be used by other functions)
  function formatPrice(price) {
    if (!price || price === 0) return "N/A";
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);
  }

  const toNormalCase = (raw) => {
    if (!raw) return "";
    const normalizedKey = String(raw || "")
      .trim()
      .toLowerCase();
    if (SPEC_LABEL_OVERRIDES[normalizedKey]) {
      return SPEC_LABEL_OVERRIDES[normalizedKey];
    }
    let s = String(raw);
    s = s.replace(/_/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2");
    const parts = s.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    return parts
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  };

  const normalizeSpecOrderKey = (value) =>
    String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

  const getOrderedSpecIndex = (sectionId, specKey) => {
    const order = SECTION_SPEC_ORDER[sectionId] || [];
    return order.indexOf(normalizeSpecOrderKey(specKey));
  };

  const pickFirstRenderable = (...values) => {
    for (const value of values) {
      if (hasRenderableValue(value)) return value;
    }
    return null;
  };

  const COMPARE_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const extractScalarSpecText = (value) => {
    if (!hasRenderableValue(value)) return null;
    if (typeof value === "string") {
      const text = value.trim();
      return text || null;
    }
    if (typeof value === "number") {
      return Number.isFinite(value) ? String(value) : null;
    }
    if (typeof value === "boolean") {
      return value ? "Yes" : "No";
    }
    return null;
  };

  const formatLaunchDateValue = (value) => {
    const directText = extractScalarSpecText(value);
    if (!directText) return null;

    if (/^[A-Za-z]{3,9}\s+\d{4}$/.test(directText)) return directText;
    if (/^[A-Za-z]{3,9}\s+\d{1,2},\s*\d{4}$/.test(directText))
      return directText;
    if (/^\d{4}$/.test(directText)) return directText;

    const monthOnlyMatch = directText.match(/^(\d{4})-(\d{2})$/);
    if (monthOnlyMatch) {
      const monthDate = parseDateOnly(
        `${monthOnlyMatch[1]}-${monthOnlyMatch[2]}-01`,
      );
      return monthDate
        ? monthDate.toLocaleDateString("en-US", {
            month: "short",
            year: "numeric",
          })
        : directText;
    }

    const parsed = parseDateOnly(directText);
    return parsed ? COMPARE_DATE_FORMATTER.format(parsed) : directText;
  };

  const extractMeasurementText = (value, fallbackUnit = "") => {
    const scalar = extractScalarSpecText(value);
    if (scalar) {
      if (!fallbackUnit || /[a-zA-Z]/.test(scalar)) return scalar;
      return `${scalar} ${fallbackUnit}`.trim();
    }

    if (Array.isArray(value)) {
      for (const entry of value) {
        const text = extractMeasurementText(entry, fallbackUnit);
        if (text) return text;
      }
      return null;
    }

    if (!value || typeof value !== "object") return null;

    const direct = extractScalarSpecText(
      value.value ??
        value.measurement ??
        value.dimension ??
        value.size ??
        value.amount ??
        value.number ??
        value.numeric_value ??
        null,
    );
    const directUnit = extractScalarSpecText(value.unit ?? value.units ?? null);
    if (direct) {
      if (directUnit && !new RegExp(`${directUnit}\\s*$`, "i").test(direct)) {
        return `${direct} ${directUnit}`.trim();
      }
      if (!directUnit && fallbackUnit && !/[a-zA-Z]/.test(direct)) {
        return `${direct} ${fallbackUnit}`.trim();
      }
      return direct;
    }

    const unitKeyMap = {
      mm: "mm",
      millimeter: "mm",
      millimeters: "mm",
      cm: "cm",
      centimeter: "cm",
      centimeters: "cm",
      m: "m",
      meter: "m",
      meters: "m",
      in: "in",
      inch: "in",
      inches: "in",
      g: "g",
      gm: "g",
      gms: "g",
      gram: "g",
      grams: "g",
      kg: "kg",
    };

    for (const [key, unit] of Object.entries(unitKeyMap)) {
      if (hasRenderableValue(value[key])) {
        const text = extractMeasurementText(value[key], unit);
        if (text) return text;
      }
    }

    const usableEntries = Object.entries(value).filter(([, entryValue]) =>
      hasRenderableValue(entryValue),
    );
    if (usableEntries.length === 1) {
      const [nestedKey, nestedValue] = usableEntries[0];
      const text = extractMeasurementText(
        nestedValue,
        unitKeyMap[nestedKey.toLowerCase()] || fallbackUnit,
      );
      if (text) return text;
    }

    return null;
  };

  const buildStructuredDimensionsText = (source) => {
    if (!hasRenderableValue(source)) return null;

    const direct = extractScalarSpecText(source);
    if (direct) return direct;

    if (!source || typeof source !== "object") return null;

    const values = [
      extractMeasurementText(
        source.height ?? source.length ?? source.h ?? source.l,
      ),
      extractMeasurementText(
        source.width ?? source.breadth ?? source.w ?? source.b,
      ),
      extractMeasurementText(
        source.thickness ?? source.depth ?? source.d ?? source.t,
      ),
    ].filter(Boolean);

    return values.length >= 2 ? values.join(" x ") : null;
  };

  const getVariantSpecHints = (selectedVariant) =>
    [
      selectedVariant?.color_name,
      selectedVariant?.color,
      selectedVariant?.colour,
      selectedVariant?.variant_name,
      selectedVariant?.variant_title,
      selectedVariant?.variant_label,
      selectedVariant?.name,
      selectedVariant?.title,
    ]
      .map((entry) =>
        String(entry || "")
          .trim()
          .toLowerCase(),
      )
      .filter(Boolean);

  const buildWeightSpecValue = (source, selectedVariant = null) => {
    const direct = extractMeasurementText(source, "g");
    if (direct) return direct;

    if (Array.isArray(source)) {
      const values = source
        .map((entry) => extractMeasurementText(entry, "g"))
        .filter(Boolean);
      return values.length ? Array.from(new Set(values)).join(" / ") : null;
    }

    if (!source || typeof source !== "object") return null;

    const variantHints = getVariantSpecHints(selectedVariant);
    if (variantHints.length) {
      for (const [key, value] of Object.entries(source)) {
        const normalizedKey = String(key || "")
          .trim()
          .toLowerCase();
        if (
          normalizedKey &&
          variantHints.some(
            (hint) =>
              normalizedKey.includes(hint) || hint.includes(normalizedKey),
          )
        ) {
          const matched = extractMeasurementText(value, "g");
          if (matched) return matched;
        }
      }
    }

    const values = Object.values(source)
      .map((entry) => extractMeasurementText(entry, "g"))
      .filter(Boolean);

    if (!values.length) return null;
    return Array.from(new Set(values)).join(" / ");
  };

  const buildBodySpecValue = (buildSpecs = {}, physicalSpecs = {}) => {
    const direct = pickFirstRenderable(
      buildSpecs?.body,
      physicalSpecs?.body,
      buildSpecs?.materials,
      buildSpecs?.material,
    );
    if (direct) return direct;

    const parts = [
      buildSpecs?.front_material || buildSpecs?.front,
      buildSpecs?.frame_material || buildSpecs?.frame,
      buildSpecs?.back_material || buildSpecs?.back,
    ]
      .map((part) => String(part || "").trim())
      .filter(Boolean);

    return parts.length ? parts.join(", ") : null;
  };

  const buildDimensionsSpecValue = (buildSpecs = {}, physicalSpecs = {}) => {
    const direct = pickFirstRenderable(
      physicalSpecs?.dimensions,
      buildSpecs?.dimensions,
    );
    const directText = buildStructuredDimensionsText(direct);
    if (directText) return directText;

    const values = [
      extractMeasurementText(
        pickFirstRenderable(physicalSpecs?.height, buildSpecs?.height),
      ),
      extractMeasurementText(
        pickFirstRenderable(physicalSpecs?.width, buildSpecs?.width),
      ),
      extractMeasurementText(
        pickFirstRenderable(
          physicalSpecs?.thickness,
          buildSpecs?.thickness,
          physicalSpecs?.depth,
          buildSpecs?.depth,
        ),
      ),
    ].filter(Boolean);

    return values.length >= 2 ? values.join(" x ") : null;
  };

  const formatSpecValue = (value, key, depth = 0) => {
    if (value == null || value === "") return "N/A";
    if (Array.isArray(value)) {
      const items = value
        .map((item) => formatSpecValue(item, key, depth + 1))
        .filter((item) => item && item !== "N/A");
      return items.length ? items.join(", ") : "N/A";
    }
    if (typeof value === "object") {
      const parts = Object.entries(value)
        .map(([k, v]) => {
          if (v == null || v === "") return null;
          const nested = formatSpecValue(v, k, depth + 1);
          if (!nested || nested === "N/A") return null;
          if (typeof v === "object") {
            if (Array.isArray(v)) return `${toNormalCase(k)}: ${nested}`;
            return `${toNormalCase(k)} (${nested})`;
          }
          return `${toNormalCase(k)}: ${nested}`;
        })
        .filter(Boolean);
      return parts.length ? parts.join(depth === 0 ? " | " : ", ") : "N/A";
    }
    if (value === true) return "Yes";
    if (value === false) return "No";
    return String(value);
  };

  const renderStructuredSpecValue = (value, specKey) => {
    if (value == null || value === "" || value === "N/A") {
      return "N/A";
    }

    if (Array.isArray(value)) {
      const entries = value.filter((entry) => hasRenderableValue(entry));
      if (entries.length === 0) return "N/A";

      return <SpecList>{entries.map((entry) => formatSpecValue(entry, specKey, 1))}</SpecList>;
    }

    if (typeof value === "object") {
      const entries = Object.entries(value).filter(([, nestedValue]) =>
        hasRenderableValue(nestedValue),
      );

      if (entries.length === 0) return "N/A";

      return (
        <div className="space-y-1">
          {entries.map(([nestedKey, nestedValue]) => (
            <div
              key={`${specKey}-${nestedKey}`}
              className="leading-5 break-words"
            >
              <span className="font-semibold text-gray-700">
                {toNormalCase(nestedKey)}:
              </span>{" "}
              <span>{formatSpecValue(nestedValue, nestedKey, 1)}</span>
            </div>
          ))}
        </div>
      );
    }

    return formatSpecValue(value, specKey);
  };

  const renderCameraComparisonValue = (value, specKey) => {
    if (value == null || value === "" || value === "N/A") return "N/A";

    const CAMERA_FIELD_ALIASES = {
      fov: "FOV",
      ois: "OIS",
      eis: "EIS",
      af: "Autofocus",
      autofocus: "Autofocus",
      focus: "Focus",
      lens: "Lens",
      lenses: "Lens",
      aperture: "Aperture",
      pixel: "Pixel Size",
      pixelsize: "Pixel Size",
      resolution: "Resolution",
      megapixel: "Resolution",
      megapixels: "Resolution",
      sensor: "Sensor",
      sensorsize: "Sensor",
      focallength: "Focal Length",
      macrodistance: "Macro Distance",
      stabilization: "Stabilization",
      features: "Features",
      flash: "Flash",
    };

    const CAMERA_FIELD_ORDER = [
      "Resolution",
      "Sensor",
      "Aperture",
      "Pixel Size",
      "OIS",
      "EIS",
      "Autofocus",
      "Focus",
      "FOV",
      "Focal Length",
      "Lens",
      "Macro Distance",
      "Stabilization",
      "Flash",
      "Features",
    ];

    const CAMERA_SECTION_ORDER = [
      "Primary Camera",
      "Primary",
      "Main Camera",
      "Main",
      "Rear Camera",
      "Ultra Wide Camera",
      "Telephoto Camera",
      "Periscope Camera",
      "Depth Camera",
      "Macro Camera",
      "Front Camera",
      "Rear Video",
      "Video Recording",
      "Camera Features",
      "Features",
    ];

    const getFieldOrderIndex = (field) => {
      const index = CAMERA_FIELD_ORDER.indexOf(field);
      return index === -1 ? 999 : index;
    };

    const normalizeFieldToken = (token) =>
      String(token || "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

    const normalizeCameraField = (raw) => {
      const token = String(raw || "").trim();
      if (!token) return "";
      const compact = normalizeFieldToken(token);
      const aliased = CAMERA_FIELD_ALIASES[compact];
      if (aliased) return aliased;
      if (compact === "hdr") return "HDR";
      return toNormalCase(token);
    };

    const dedupeAndSortPairs = (pairs) => {
      const map = new Map();
      (pairs || []).forEach(([field, fieldValue]) => {
        if (!field || !fieldValue) return;
        const normalizedField = normalizeCameraField(field);
        const normalizedValue = String(fieldValue).trim();
        if (!normalizedField || !normalizedValue) return;
        if (map.has(normalizedField)) {
          const existing = map.get(normalizedField);
          if (!existing.includes(normalizedValue)) {
            map.set(normalizedField, `${existing} | ${normalizedValue}`);
          }
          return;
        }
        map.set(normalizedField, normalizedValue);
      });

      return Array.from(map.entries()).sort((a, b) => {
        const orderDiff = getFieldOrderIndex(a[0]) - getFieldOrderIndex(b[0]);
        if (orderDiff !== 0) return orderDiff;
        return a[0].localeCompare(b[0]);
      });
    };

    const sortSections = (sections) =>
      [...(sections || [])].sort((a, b) => {
        const aLabel = a?.label || "";
        const bLabel = b?.label || "";
        const aIndex = CAMERA_SECTION_ORDER.indexOf(aLabel);
        const bIndex = CAMERA_SECTION_ORDER.indexOf(bLabel);
        const left = aIndex === -1 ? 999 : aIndex;
        const right = bIndex === -1 ? 999 : bIndex;
        if (left !== right) return left - right;
        return aLabel.localeCompare(bLabel);
      });

    const featureKey = String(specKey || "").toLowerCase();
    const isFeatureLikeSpec =
      featureKey.includes("feature") || featureKey.includes("mode");

    const normalizeFeatureItem = (rawItem) => {
      const item = String(rawItem || "")
        .replace(/\s+/g, " ")
        .trim();
      if (!item) return "";

      const supportedMatch = item.match(/^(.*?):\s*(yes|true|supported)$/i);
      if (supportedMatch?.[1]) {
        return toNormalCase(supportedMatch[1].trim());
      }

      if (/^(na|n\/a|null|undefined|not specified)$/i.test(item)) return "";

      return item.length > 48 ? `${item.slice(0, 45)}...` : item;
    };

    const toFeatureItems = (input) => {
      const flatText = String(formatSpecValue(input, specKey, 1) || "").trim();
      if (!flatText || flatText === "N/A") return [];

      return Array.from(
        new Set(
          flatText
            .replace(/\r?\n/g, ",")
            .replace(/\|/g, ",")
            .replace(/;/g, ",")
            .split(",")
            .map((token) => normalizeFeatureItem(token))
            .filter(Boolean),
        ),
      );
    };

    const toPairsFromText = (text) => {
      const normalized = String(text || "")
        .replace(/\r?\n/g, " | ")
        .replace(/;/g, " | ")
        .replace(/,\s+(?=[A-Za-z][A-Za-z0-9 ()/+.-]{1,32}\s*:)/g, " | ")
        .replace(/\s+/g, " ")
        .trim();

      if (!normalized || !normalized.includes(":")) return [];

      return normalized
        .split("|")
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          const separatorIndex = part.indexOf(":");
          if (separatorIndex === -1) return null;
          const field = normalizeCameraField(part.slice(0, separatorIndex));
          const fieldValue = part.slice(separatorIndex + 1).trim();
          if (!field || !fieldValue) return null;
          return [field, fieldValue];
        })
        .filter(Boolean);
    };

    const sectionRegex =
      /(Main Camera|Rear Camera|Ultra Wide Camera|Front Camera|Telephoto Camera|Periscope Camera|Macro Camera|Depth Camera|Rear Video|Video Recording|Camera Features|Features)\s*:/gi;

    const toSectionsFromText = (text) => {
      const source = String(text || "").trim();
      if (!source) return [];

      const matches = Array.from(source.matchAll(sectionRegex));
      if (matches.length < 2) return [];

      return matches
        .map((match, index) => {
          const start = (match.index ?? 0) + match[0].length;
          const end =
            index + 1 < matches.length
              ? (matches[index + 1].index ?? source.length)
              : source.length;
          const sectionLabel = normalizeCameraField(match[1]);
          const body = source.slice(start, end).trim();
          const pairs = toPairsFromText(body);
          return { label: sectionLabel, pairs, text: body };
        })
        .filter((section) => hasRenderableValue(section.text));
    };

    const renderPairsTable = (pairs, keyPrefix, limit = 4) => {
      if (!Array.isArray(pairs) || pairs.length === 0) return null;

      const normalizedPairs = dedupeAndSortPairs(pairs);
      if (normalizedPairs.length === 0) return null;

      return (
        <SpecList limit={limit}>
          {normalizedPairs.map(([field, fieldValue]) => (
            <div className="mx-spec-pair" key={keyPrefix + field}>
              <strong>{field}</strong>
              <span>{fieldValue}</span>
            </div>
          ))}
        </SpecList>
      );
    };

    const renderSectionList = (sections, keyPrefix) => (
      <SpecList limit={1} moreLabel="Show all details">
        {sortSections(sections).map((section, index) => (
          <div key={`${keyPrefix}-section-${index}`} className="space-y-1">
            {section.label ? (
              <p className="mx-spec-subtitle">
                {section.label}
              </p>
            ) : null}
            {section.pairs?.length ? (
              renderPairsTable(section.pairs, `${keyPrefix}-${index}`, section.pairs.length)
            ) : (
              <p className="text-[12px] leading-5 text-slate-800">
                {section.text}
              </p>
            )}
          </div>
        ))}
      </SpecList>
    );

    if (Array.isArray(value)) {
      const entries = value
        .map((item) => String(formatSpecValue(item, specKey, 1) || "").trim())
        .filter((item) => item && item !== "N/A");
      if (entries.length === 0) return "N/A";
      return <SpecList>{entries}</SpecList>;
    }

    const text = String(formatSpecValue(value, specKey) || "").trim();
    if (!text || text === "N/A") return "N/A";

    if (isFeatureLikeSpec) {
      const featureItems = toFeatureItems(value);
      if (featureItems.length > 0) {
        return <SpecList>{featureItems}</SpecList>;
      }
    }

    const textSections = toSectionsFromText(text);
    if (textSections.length > 0) {
      return renderSectionList(textSections, `${specKey}-text-sections`);
    }

    const textPairs = toPairsFromText(text);
    if (textPairs.length >= 2) {
      return renderPairsTable(textPairs, `${specKey}-text-pairs`);
    }

    return (
      <p className="text-[12px] leading-5 text-slate-800 break-words">{text}</p>
    );
  };

  const hasRenderableValue = (value) => {
    if (value == null || value === false) return false;
    if (typeof value === "string") {
      const t = value.trim();
      if (!t) return false;
      const lower = t.toLowerCase();
      if (
        lower === "n/a" ||
        lower === "na" ||
        lower === "null" ||
        lower === "undefined" ||
        lower === "not specified" ||
        t === "{}" ||
        t === "[]"
      ) {
        return false;
      }
      return true;
    }
    if (typeof value === "number") return Number.isFinite(value);
    if (Array.isArray(value))
      return value.some((entry) => hasRenderableValue(entry));
    if (typeof value === "object") {
      return Object.values(value).some((entry) => hasRenderableValue(entry));
    }
    return Boolean(value);
  };

  const mergeSpecObjects = (...objects) =>
    objects.reduce((acc, obj) => {
      if (obj && typeof obj === "object" && !Array.isArray(obj)) {
        return { ...acc, ...obj };
      }
      return acc;
    }, {});

  const toArray = (value) => {
    if (Array.isArray(value))
      return value.filter((item) => item != null && item !== "");
    if (typeof value === "string") return value.trim() ? [value.trim()] : [];
    return [];
  };

  const collectAiFeatures = (device) => {
    const buckets = [
      device?.ai_features,
      device?.performance?.ai_features,
      device?.camera?.ai_features,
      device?.display?.ai_features,
      device?.battery?.ai_features,
      device?.connectivity?.ai_features,
      device?.multimedia?.ai_features,
      device?.build_design?.ai_features,
      device?.buildDesign?.ai_features,
    ];

    return Array.from(
      new Set(
        buckets.flatMap((bucket) =>
          toArray(bucket).map((x) => String(x).trim()),
        ),
      ),
    ).filter(Boolean);
  };

  const cleanSpecs = (specs) => {
    if (!specs || typeof specs !== "object") return {};
    const blocked = new Set(["sphere_rating"]);
    return Object.fromEntries(
      Object.entries(specs).filter(
        ([k, v]) =>
          !blocked.has(k) &&
          !/(^|[_-])score$/i.test(k) &&
          hasRenderableValue(v),
      ),
    );
  };

  // Get device specs
  const getDeviceSpecs = (device, section) => {
    const displaySpecs = mergeSpecObjects(
      device?.display,
      device?.display_json,
    );
    const performanceSpecs = mergeSpecObjects(
      device?.performance,
      device?.performance_json,
    );
    const cameraSpecs = mergeSpecObjects(device?.camera, device?.camera_json);
    const batterySpecs = mergeSpecObjects(
      device?.battery,
      device?.battery_json,
    );
    const networkSpecs = mergeSpecObjects(
      device?.connectivity,
      device?.connectivity_json,
      device?.network,
      device?.network_json,
      device?.ports,
    );
    const audioSpecs = mergeSpecObjects(
      device?.audio,
      device?.multimedia,
      device?.multimedia_json,
    );
    const buildSpecs = mergeSpecObjects(
      device?.build_design,
      device?.buildDesign,
    );
    const physicalSpecs = mergeSpecObjects(
      device?.physical,
      device?.physical_json,
    );
    const buildDesignSpecs = {
      protection:
        device?.display?.cover_glass ||
        buildSpecs?.front_protection ||
        buildSpecs?.protection_glass ||
        null,
      durability:
        buildSpecs?.durability ||
        buildSpecs?.military_grade_certification ||
        null,
      water_dust_resistance:
        buildSpecs?.water_dust_resistance || buildSpecs?.ip_rating || null,
      design_features: buildSpecs?.design_features || [],
    };
    const featureSpecs = {
      ai_features: collectAiFeatures(device),
      sensors: device?.sensors || null,
    };

    if (section === "overview") {
      const selectedVariant = getSelectedVariant(device);
      const launchDateRaw = device?.launch_date ?? device?.launchDate ?? null;
      const launchDateText = formatLaunchDateValue(launchDateRaw) || "N/A";
      const dimensions = buildDimensionsSpecValue(buildSpecs, physicalSpecs);
      const weight = buildWeightSpecValue(
        pickFirstRenderable(physicalSpecs?.weight, buildSpecs?.weight, physicalSpecs?.weight_gms, buildSpecs?.weight_gms),
        selectedVariant,
      );
      return {
        launch_date: launchDateText,
        body: buildBodySpecValue(buildSpecs, physicalSpecs) || "N/A",
        ...(getResolvedProductType(device) === "smartphone"
          ? phoneMeasurements(dimensions, weight)
          : { dimensions, weight }),
        ip_rating:
          pickFirstRenderable(
            buildSpecs?.ip_rating,
            buildSpecs?.water_dust_resistance,
            buildSpecs?.durability,
          ) || "N/A",
      };
    }

    if (section === "display") return comparisonDisplay(cleanSpecs(displaySpecs));
    if (section === "camera") return cleanSpecs(cameraSpecs);
    if (section === "performance") return cleanSpecs(comparisonProcessor(cleanSpecs(performanceSpecs)));
    if (section === "battery") return cleanSpecs(
      getResolvedProductType(device) === "smartphone" ? comparisonBattery(batterySpecs) : batterySpecs,
    );
    if (section === "network") return comparisonNetwork(cleanSpecs(networkSpecs));
    if (section === "audio") return cleanSpecs(audioSpecs);
    if (section === "build_design") return cleanSpecs(buildDesignSpecs);
    if (section === "features") return cleanSpecs(featureSpecs);

    return cleanSpecs(device[section] || {});
  };

  const getRenderedCompareSpecValue = (device, sectionId, specKey) => {
    const specs = getDeviceSpecs(device, sectionId);
    const value = specs[specKey];
    if (sectionId === "battery" && specKey === "capacity" && typeof value?.typical === "string" && typeof value?.rated === "string") {
      return {
        missingValue: false,
        renderedValue: (
          <div className="mx-battery-capacity">
            <strong>{value.typical}</strong> typical
            <small>{value.rated} rated</small>
          </div>
        ),
      };
    }
    if (sectionId === "overview" && Array.isArray(value) && ["weight", "thickness"].includes(specKey)) {
      return {
        missingValue: false,
        renderedValue: (
          <ul className="mx-measurements">
            {value.map(({ value: amount, colour }, index) => (
              <li key={index}><strong>{amount}</strong>{colour && <small>{colour}</small>}</li>
            ))}
          </ul>
        ),
      };
    }
    if (sectionId === "performance" && specKey === "cpu_configuration") {
      const groups = cpuClusters(value);
      if (groups) return {
        missingValue: false,
        renderedValue: (
          <ul className="mx-core-groups">
            {groups.map(({ count, speed, model }, index) => (
              <li key={index}>
                <span>{count} {count === 1 ? "core" : "cores"}</span>{" at "}
                <strong>{speed} GHz</strong>
                {model && <small>{model}</small>}
              </li>
            ))}
          </ul>
        ),
      };
    }
    if (sectionId === "network" && Array.isArray(value) && value.every((item) => typeof item !== "object")) {
      const items = value.filter(hasRenderableValue);
      const isBands = /^[2345]g_bands$/.test(specKey);
      return {
        missingValue: !items.length,
        renderedValue: isBands ? (
          <ul className="mx-network-bands">
            {items.map((band) => <li key={band}>{band}</li>)}
          </ul>
        ) : items.join(", "),
      };
    }
    const isEmpty =
      value === undefined || value === null || value === "" || value === "N/A";
    const renderedValue = isEmpty
      ? null
      : sectionId === "camera"
        ? renderCameraComparisonValue(value, specKey)
        : renderStructuredSpecValue(value, specKey);
    const missingValue = isEmpty || renderedValue === "N/A";

    return {
      missingValue,
      renderedValue,
    };
  };

  // Get selected variant for a device
  const getSelectedVariant = (device) => {
    const variantIndex = normalizeVariantIndex(
      variantSelection[device?.id] ?? device?.selectedVariantIndex ?? 0,
    );
    if (Array.isArray(device.variants) && device.variants.length > 0) {
      return device.variants[variantIndex] || device.variants[0];
    }
    return null;
  };

  const parseMegapixelValue = (value) => {
    if (value == null || value === "") return null;
    if (typeof value === "number") return `${value} MP`;
    const match = String(value).match(/(\d+(?:\.\d+)?)\s*mp/i);
    return match ? `${match[1]} MP` : null;
  };

  const getQuickProcessorText = (device) => {
    const specs = getDeviceSpecs(device, "performance");
    return [specs.chipset, specs.processor, specs.cpu_model, device?.processor]
      .find((value) => typeof value === "string" && hasRenderableValue(value)) || "N/A";
  };

  const getQuickDisplayText = (device) => {
    const display = device?.display || {};
    const size = display.size_inches || display.screen_size || display.display_size ||
      display.size || getSelectedVariant(device)?.screen_size;
    const resolution = display.resolution || display.screen_resolution;
    const sizeText = String(size || "").trim();
    const label = /^\d+(?:\.\d+)?$/.test(sizeText) ? sizeText + "″" : sizeText;
    return [label, resolution].filter(Boolean).join(" · ") || "N/A";
  };

  const getQuickBatteryText = (device) => {
    const battery = getDeviceSpecs(device, "battery");
    const capacity =
      battery.capacity?.typical ||
      battery.capacity ||
      battery.battery_capacity_mah ||
      battery.battery_capacity ||
      battery.capacity_mah ||
      battery.battery ||
      null;
    if (!capacity) return extractScalarSpecText(battery.battery_type || battery.type) || "N/A";
    return extractScalarSpecText(capacity) || "N/A";
  };

  const getQuickCameraText = (device) => {
    const camera = device?.camera || {};

    const directMain = parseMegapixelValue(camera.main_camera_megapixels);
    if (directMain) return directMain;

    const rear = camera.rear_camera;
    if (Array.isArray(rear?.cameras)) {
      const main = rear.cameras.find((lens) => /^(main|primary)( camera)?$/i.test(lens?.name));
      const resolution = parseMegapixelValue(main?.resolution ?? main?.megapixels);
      if (resolution) return resolution;
    }
    if (rear && typeof rear === "object" && !Array.isArray(rear)) {
      const rearValues = Object.values(rear);
      for (const lensSpec of rearValues) {
        if (!lensSpec) continue;
        if (typeof lensSpec === "object" && !Array.isArray(lensSpec)) {
          const nestedValue =
            lensSpec.resolution ||
            lensSpec.megapixels ||
            lensSpec.main_camera_megapixels;
          const parsedNested = parseMegapixelValue(nestedValue);
          if (parsedNested) return parsedNested;
        }
        const parsedLens = parseMegapixelValue(lensSpec);
        if (parsedLens) return parsedLens;
      }
    }

    const parsedRear = parseMegapixelValue(rear);
    if (parsedRear) return parsedRear;

    const parsedFront = parseMegapixelValue(camera.front_camera);
    if (parsedFront) return `Front ${parsedFront}`;

    return "N/A";
  };

  const makeSelectedEntry = (base, variantIndex = 0) => {
    const resolvedProductId = getResolvedProductId(base);
    const resolvedType = getResolvedProductType(base);
    const resolvedName = base?.name || base?.model || base?.title || null;
    const id = `${resolvedProductId}`;
    return {
      ...base,
      id,
      productId: resolvedProductId,
      baseId: resolvedProductId,
      productType: resolvedType,
      name: resolvedName,
      selectedVariantIndex: variantIndex,
    };
  };

  const formatVariantCompactLabel = (variant, index) => {
    if (!variant || typeof variant !== "object") return `Variant ${index + 1}`;
    const ram = String(variant.ram || variant.variantRam || "").trim();
    const storage = String(
      variant.storage || variant.variantStorage || "",
    ).trim();
    if (variant.screen_size) return variant.screen_size;
    const main = [ram, storage].filter(Boolean)
      .map((part) => part.replace(/(\d)\s*(GB|TB|MB)\b/gi, "$1 $2"))
      .join(" + ");
    return main || `Variant ${index + 1}`;
  };

  // Add device (base device + variantIndex)
  const addDevice = (baseDevice, variantIndex = 0) => {
    const entry = makeSelectedEntry(baseDevice, variantIndex);

    const existsInPending = selectedDevices.some(
      (s) => String(s.id) === String(entry.id),
    );
    const existsInCompared = comparedDevices.some(
      (s) => String(s.id) === String(entry.id),
    );

    if (existsInPending || existsInCompared) {
      setVariantSelection((vs) => ({ ...vs, [entry.id]: variantIndex }));
      setSelectedDevices((prev) =>
        prev.map((d) =>
          String(d.id) === String(entry.id)
            ? { ...d, selectedVariantIndex: variantIndex }
            : d,
        ),
      );
      setComparedDevices((prev) =>
        prev.map((d) =>
          String(d.id) === String(entry.id)
            ? { ...d, selectedVariantIndex: variantIndex }
            : d,
        ),
      );
      return;
    }

    // If there is already a selected device, enforce same product type
    const typeSource =
      isComparing && comparedDevices.length > 0
        ? comparedDevices
        : selectedDevices;
    const compareType = getResolvedProductType(baseDevice);
    const nextLimit =
      compareType === "smartphone"
        ? getCompareLimitForDevices([...typeSource, baseDevice])
        : MAX_DEVICES;

    if (compareType === "smartphone" && nextLimit === 0) {
      alert("Comparison is available after announcement.");
      return;
    }

    if (usedSlots >= nextLimit) {
      alert(`Maximum ${nextLimit} devices can be compared`);
      return;
    }
    if (typeSource.length > 0) {
      const existingType = getResolvedProductType(typeSource[0]);
      const newType = getResolvedProductType(baseDevice);
      if (existingType && newType && String(existingType) !== String(newType)) {
        alert(
          `Cannot compare different device types. Selected devices must all be the same type.`,
        );
        return;
      }
    }

    if (isComparing) {
      navigate(compareRoutes.resultPath([...activeDevices, entry], availableDevices));
      return;
    }
    setSelectedDevices((prev) => [...prev, entry]);
    setVariantSelection((vs) => ({ ...vs, [entry.id]: variantIndex }));
  };

  // Hydrate compare state from slug or legacy URL params.
  useEffect(() => {
    (async () => {
      try {
        if (selectedDevices.length > 0 || comparedDevices.length > 0) return;

        const params = new URLSearchParams(location.search);
        const toAdd = params.get("add");
        const devicesParam = params.get("devices");
        const forcedType = params.get("type");
        const descParam = params.get("desc");
        const routeEntries = Array.isArray(routeDeviceEntries)
          ? routeDeviceEntries
          : [];
        if (publishedCompareLoading || !availableDevices.length) return;
        if (normalizedCompareSlug && (toAdd || devicesParam)) {
          navigate("/compare" + location.search, { replace: true });
          return;
        }
        if (!toAdd && !devicesParam && !routeEntries.length) return;

        const getProductId = getResolvedProductId;

        const resolveDevice = (idValue, typeValue) => {
          if (!idValue) return false;
          if (typeValue) {
            let found = null;
            try {
              found = getDevice ? getDevice(typeValue, idValue) : null;
            } catch {
              found = null;
            }
            if (found) return found;
          }

          const foundAny = (availableDevices || []).find((d) => {
            const pid = String(getProductId(d) ?? "");
            return pid && String(pid) === String(idValue);
          });
          return foundAny || null;
        };

        const hydratedEntries = [];
        if (toAdd) {
          const found = resolveDevice(toAdd, forcedType);
          const entry = toCompareSelectedEntry(found, 0);
          if (entry) hydratedEntries.push(entry);
        }

        if (devicesParam) {
          const parts = devicesParam
            .split(",")
            .map((p) => p.trim())
            .filter(Boolean);
          for (const part of parts) {
            const [idOrModel, variantIdxRaw] = part.split(":");
            const variantIdx = variantIdxRaw ? parseInt(variantIdxRaw, 10) : 0;
            const found = resolveDevice(idOrModel, forcedType);
            const entry = toCompareSelectedEntry(found, variantIdx || 0);
            if (entry) hydratedEntries.push(entry);
          }
        }
        if (!toAdd && !devicesParam && routeEntries.length > 0) {
          for (const entry of routeEntries) {
            const found = resolveDevice(entry.baseId, null);
            const selectedEntry = toCompareSelectedEntry(
              found,
              normalizeVariantIndex(entry.variantIndex ?? 0),
            );
            if (selectedEntry) hydratedEntries.push(selectedEntry);
          }
        }

        // Catalogue resources arrive separately. Never commit half of a pair.
        const expected = (toAdd ? 1 : 0) + (devicesParam
          ? devicesParam.split(",").filter(Boolean).length
          : toAdd ? 0 : routeEntries.length);
        if (hydratedEntries.length !== expected) return;
        if (descParam) setSharedDescription(String(descParam));
        const type = getResolvedProductType(hydratedEntries[0]);
        const seen = new Set();
        const deduped = hydratedEntries.filter((entry) => {
          if (!entry.id || seen.has(entry.id) || getResolvedProductType(entry) !== type) return false;
          seen.add(entry.id);
          return true;
        }).slice(0, MAX_DEVICES);
        if (deduped.length >= MIN_DEVICES) {
          setComparedDevices(deduped);
          setSelectedDevices([]);
          setIsComparing(true);
          setVariantSelection((prev) => {
            const next = { ...prev };
            deduped.forEach((entry) => {
              next[entry.id] = normalizeVariantIndex(
                entry.selectedVariantIndex ?? 0,
              );
            });
            return next;
          });
        } else if (deduped.length === 1) {
          setSelectedDevices(deduped);
        }

        if (!normalizedCompareSlug && deduped.length === 1) {
          setVariantSelection({ [deduped[0].id]: deduped[0].selectedVariantIndex });
        }
      } catch {
        // ignore
      }
    })();
  }, [
    availableDevices,
    comparedDevices.length,
    getDevice,
    location.pathname,
    location.search,
    navigate,
    publishedCompareLoading,
    normalizedCompareSlug,
    routeDeviceEntries,
    selectedDevices.length,
  ]);
  // Sync variant selection
  useEffect(() => {
    setVariantSelection((prev) => {
      const next = { ...prev };
      const all = [...comparedDevices, ...selectedDevices];
      all.forEach((d) => {
        if (d?.id == null) return;
        if (next[d.id] === undefined) {
          next[d.id] = normalizeVariantIndex(d.selectedVariantIndex);
        }
      });
      Object.keys(next).forEach((k) => {
        if (!all.some((d) => String(d.id) === String(k))) {
          delete next[k];
        }
      });
      return next;
    });
  }, [selectedDevices, comparedDevices]);

  // Remove pending device
  const removeDevice = (deviceId) => {
    setSelectedDevices((prev) =>
      prev.filter((d) => String(d.id) !== String(deviceId)),
    );
  };

  // (formatPrice hoisted above)

  // Get device image
  const getPrimaryImage = (device) => {
    if (!device) return "";
    if (device.image) return device.image;
    if (Array.isArray(device.images) && device.images.length)
      return device.images[0];
    return "";
  };

  const normalizeScore100 = (value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === "string" && value.trim() === "") return null;

    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    if (n <= 0) return null;
    if (n <= 1) return Math.max(0, Math.min(100, n * 100));
    if (n <= 10) return Math.max(0, Math.min(100, n * 10));
    return Math.max(0, Math.min(100, n));
  };

  const pickScore100 = (...values) => {
    for (const value of values) {
      const normalized = normalizeScore100(value);
      if (normalized != null) return normalized;
    }
    return null;
  };

  const getDeviceSpecScore = (device) => {
    if (!device) return null;

    const normalizeScoreSource = (value) =>
      String(value || "")
        .trim()
        .toLowerCase();
    const resolvePersistedScore = (value, source) => {
      const normalized = normalizeScore100(value);
      if (normalized == null) return null;

      const sourceKey = normalizeScoreSource(source);
      if (sourceKey && sourceKey.includes("fallback")) {
        return null;
      }

      return normalized;
    };

    const specScoreV2Source =
      device?.spec_score_v2_source ?? device?.specScoreV2Source;
    const specScoreSource =
      device?.spec_score_source ?? device?.specScoreSource;

    const persistedSpecScore = pickScore100(
      resolvePersistedScore(device?.spec_score_v2_raw, specScoreV2Source),
      resolvePersistedScore(device?.specScoreV2Raw, specScoreV2Source),
      resolvePersistedScore(device?.spec_score_v2, specScoreV2Source),
      resolvePersistedScore(device?.specScoreV2, specScoreV2Source),
      resolvePersistedScore(device?.spec_score, specScoreSource),
      resolvePersistedScore(device?.specScore, specScoreSource),
    );

    const scoreFromDevice = pickScore100(persistedSpecScore);
    return scoreFromDevice != null ? Number(scoreFromDevice.toFixed(1)) : null;
  };

  const clearAll = () => {
    setSelectedDevices([]);
    setComparedDevices([]);
    setIsComparing(false);
    setCatalogCategoryFilter("all");
    resetCatalogFilters();
    navigate("/compare", { replace: true });
  };

  const buildShareUrl = () => {
    const overviewDesc = activeDevices
      .map((d) => {
        try {
          const specs = getDeviceSpecs(d, "performance");
          const selectedVariant = getSelectedVariant(d);
          const priceLabel = formatPrice(
            selectedVariant?.base_price ||
              selectedVariant?.basePrice ||
              selectedVariant?.price ||
              d?.price ||
              0,
          );
          return `${d.name} ${specs.processor || specs.chipset || ""} ${
            priceLabel !== "N/A" ? priceLabel : ""
          }`.trim();
        } catch {
          return d.name;
        }
      })
      .filter(Boolean)
      .join(" | ");

    const fallbackDesc =
      overviewDesc.length > 240
        ? `${overviewDesc.slice(0, 237)}...`
        : overviewDesc;
    const desc =
      String(sharedDescription || "").trim() ||
      String(metaDescription || "").trim() ||
      fallbackDesc;

    const sharePath = normalizedCompareSlug
      ? (publishedRoute ? canonicalComparePath : "/compare?models=" + encodeURIComponent(normalizedCompareSlug))
        + comparisonPreferences(location.search, location.hash)
      : activeDevices.length >= MIN_DEVICES ? resultPath : selectionPath(activeCompareEntries);

    return {
      url: `${SITE_ORIGIN}${sharePath}`,
      desc,
    };
  };

  const copyToClipboard = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "-9999px";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  // Share comparison
  const shareComparison = async () => {
    if (!activeDevices || activeDevices.length === 0) {
      alert("No devices selected to share");
      return;
    }

    const { url, desc } = buildShareUrl();

    if (navigator.share) {
      try {
        await navigator.share({
          title: normalizedMetaTitle || "Compare Devices",
          text: desc || "Compare these devices",
          url,
        });
        return;
      } catch {
        // fall back to copy if share is cancelled or fails
      }
    }

    const copied = await copyToClipboard(url);
    if (copied) {
      alert("Comparison link copied to clipboard!");
    } else {
      alert("Unable to copy link. Please copy it from the address bar.");
    }
  };

  const querySelectedNames = useMemo(() => {
    if (!queryDeviceEntries.length || !Array.isArray(availableDevices))
      return [];

    const nameByProductId = new Map();
    (availableDevices || []).forEach((device) => {
      const productId = getResolvedProductId(device);
      const key = String(productId || "").trim();
      const name = device?.name || device?.model || device?.title || "";
      if (!key || !name || nameByProductId.has(key)) return;
      nameByProductId.set(key, name);
    });

    return queryDeviceEntries
      .map((entry) => nameByProductId.get(String(entry.baseId || "")))
      .filter(Boolean);
  }, [queryDeviceEntries, availableDevices]);

  const selectedNames = activeDevices.map((device) => device.name);
  const publishedNames = publishedComparePage?.items?.map((item) => item.product_name || item.name);
  const seoSelectedNames = selectedNames.length
    ? selectedNames
    : publishedNames?.length ? publishedNames : querySelectedNames;
  const comparisonNames = seoSelectedNames.join(" and ");
  const currentYear = new Date().getFullYear();
  const {
    heading: compareHeading,
    title: normalizedMetaTitle,
    description: metaDescription,
  } = getComparisonMetadata(seoSelectedNames, publishedComparePage);
  const _metaKeywords = useMemo(
    () =>
      buildListSeoKeywords({
        devices: activeDevices,
        category: "device comparison",
        currentYear,
        baseTerms: [
          "device comparison",
          "compare smartphones laptops tvs",
          "side by side specs comparison",
        ],
        contextTerms: [
          seoSelectedNames.length > 0
            ? `${comparisonNames} comparison`
            : `compare ${canonicalCompareEntries.length || 0} devices`,
        ],
        maxKeywords: 45,
      }),
    [
      activeDevices,
      currentYear,
      seoSelectedNames.length,
      comparisonNames,
      canonicalCompareEntries.length,
    ],
  );

  const compareSchema = useMemo(() => {
    const page = {
      name: normalizedMetaTitle,
      url: canonicalCompareUrl,
      description: metaDescription,
    };
    const schemas = [createWebApplicationSchema({ ...page, applicationCategory: "UtilityApplication" })];
    if (Array.isArray(activeDevices) && activeDevices.length >= 2) {
      schemas.push(createItemListSchema({
        ...page,
        items: activeDevices.map((device) => {
          const name = device.name || device.model || device.title || "";
          const type = getResolvedProductType(device);
          const category = { tv: "tvs", networking: "networking", smartphone: "smartphones" }[type];
          return {
            name,
            image: device.image || device.images?.[0],
            url: category ? createProductPath(category, name) : undefined,
          };
        }),
      }));
    }
    return schemas;
  }, [activeDevices, normalizedMetaTitle, metaDescription, canonicalCompareUrl]);

  const effectiveCatalogCategoryValue =
    catalogLockedType || catalogCategoryFilter;

  const resetCatalogFilters = () => {
    setSearchQuery("");
    setActiveQuickFilter("all");
    setSearchSort("popularity");
    setCatalogBrandFilter("all");
    setCatalogPriceFilter("all");
    setCatalogReleaseYearFilter("all");
    setCatalogVisibleCount(12);
  };

  const getDeviceName = (device) =>
    device?.name || device?.model || device?.title || "Device";

  const getDeviceKey = (device) =>
    String(getResolvedProductId(device) ?? device?.id ?? "");

  const updateVariantSelection = (device, nextIndex) => {
    const variantIndex = normalizeVariantIndex(nextIndex);
    setVariantSelection((previous) => ({
      ...previous,
      [device.id]: variantIndex,
    }));

    const updateEntry = (entry) =>
      String(entry.id) === String(device.id)
        ? { ...entry, selectedVariantIndex: variantIndex }
        : entry;

    if (isComparing) {
      const updated = comparedDevices.map(updateEntry);
      setComparedDevices(updated);
      if (normalizedCompareSlug) {
        const params = new URLSearchParams(comparisonPreferences(location.search, location.hash).slice(1));
        const variants = updated.map((item) => item.selectedVariantIndex ?? 0);
        if (variants.some((index) => index > 0)) params.set("variants", variants.join(","));
        else params.delete("variants");
        const search = new URLSearchParams(location.search);
        search.delete("order");
        search.delete("variants");
        navigate({ pathname: location.pathname, search: search.toString(),
          hash: comparisonPreferences(params.toString()) }, { replace: true });
      }
    } else {
      setSelectedDevices((previous) => previous.map(updateEntry));
    }
  };

  const getQuickMemoryText = (device) => {
    const variant = getSelectedVariant(device);
    const direct = [variant?.ram, variant?.storage].filter(Boolean).join(" / ");
    if (direct) return direct;

    const performance = mergeSpecObjects(
      device?.performance,
      device?.performance_json,
    );
    return (
      [performance?.ram || performance?.memory, performance?.storage]
        .filter(Boolean)
        .join(" / ") || "N/A"
    );
  };

  const keySpecs = [
    {
      key: "processor",
      label: "Processor",
      category: "performance",
      getValue: getQuickProcessorText,
    },
    {
      key: "display",
      label: "Display",
      category: "display",
      getValue: getQuickDisplayText,
    },
    {
      key: "battery",
      label: "Battery",
      category: "battery",
      getValue: getQuickBatteryText,
    },
    {
      key: "camera",
      label: "Rear Camera",
      category: "camera",
      getValue: getQuickCameraText,
    },
    {
      key: "memory",
      label: "RAM / Storage",
      category: "memory",
      getValue: getQuickMemoryText,
    },
  ];

  const getStoreRowsForDevice = (device) => {
    const selectedVariant = getSelectedVariant(device);
    const selectedVariantRows = [
      ...(Array.isArray(selectedVariant?.store_prices)
        ? selectedVariant.store_prices
        : []),
      ...(Array.isArray(selectedVariant?.storePrices)
        ? selectedVariant.storePrices
        : []),
    ];
    const sourceRows = selectedVariantRows.length || (selectedVariant && device.variants?.length > 1)
      ? selectedVariantRows
      : collectStoreRows(device);
    const seen = new Set();

    return sourceRows
      .map((store) => {
        const price = Number(store?.price);
        const storeName = String(
          store?.display_store_name ||
            store?.store_name ||
            store?.storeName ||
            store?.store ||
            "Store",
        ).trim();
        const url = store?.url || store?.affiliate_url || store?.link || "";
        return {
          storeName,
          price: Number.isFinite(price) && price > 0 ? price : null,
          url,
        };
      })
      .filter((row) => {
        const key = `${row.storeName.toLowerCase()}-${row.price || "na"}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return row.price || row.url;
      })
      .slice(0, 3);
  };

  const getSectionRowKeys = (sectionId) => {
    const keys = Array.from(
      new Set(
        activeDevices.flatMap((device) =>
          Object.keys(getDeviceSpecs(device, sectionId) || {}),
        ),
      ),
    ).filter((key) =>
      activeDevices.some((device) =>
        hasRenderableValue(getDeviceSpecs(device, sectionId)?.[key]),
      ),
    );

    return keys.sort((left, right) => {
      const leftIndex = getOrderedSpecIndex(sectionId, left);
      const rightIndex = getOrderedSpecIndex(sectionId, right);
      if (leftIndex === -1 && rightIndex === -1) {
        return toNormalCase(left).localeCompare(toNormalCase(right));
      }
      if (leftIndex === -1) return 1;
      if (rightIndex === -1) return -1;
      return leftIndex - rightIndex;
    });
  };

  const handleCatalogSelection = (item) => {
    if (!item?.base) return;
    addDevice(item.base, item.variantIndex ?? 0);
  };

  const normalizeComparableSpecValue = (value) => {
    if (value == null || value === "" || value === "N/A") return "__na__";
    if (typeof value === "number") return String(value);
    if (typeof value === "string") {
      return value.trim().toLowerCase().replace(/\s+/g, " ")
        .replace(/(\d) (?=(?:hz|mah|gb|mp|ppi|nits)\b)/g, "$1");
    }
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  };

  const comparisonTableDefinitions = [
    {
      id: "general",
      label: "General",
      sources: [
        {
          sectionId: "overview",
          include: (key) => !bodyFields.has(key),
        },
      ],
    },
    {
      id: "display",
      label: "Display",
      sources: [{ sectionId: "display" }],
    },
    {
      id: "body",
      label: "Body",
      sources: [
        {
          sectionId: "overview",
          include: (key) => bodyFields.has(key),
        },
        { sectionId: "build_design" },
      ],
    },
    {
      id: "processor",
      label: "Processor",
      sources: [{ sectionId: "performance" }],
    },
    {
      id: "battery",
      label: "Battery",
      sources: [{ sectionId: "battery" }],
    },
    {
      id: "camera",
      label: "Camera",
      sources: [{ sectionId: "camera" }],
    },
    {
      id: "network",
      label: "Network",
      sources: [{ sectionId: "network" }],
    },
    {
      id: "features",
      label: "Features",
      sources: [{ sectionId: "features" }],
    },
    {
      id: "audio",
      label: "Audio",
      sources: [{ sectionId: "audio" }],
    },
  ];

  const getComparisonTableRows = (definition) => {
    const seen = new Set();
    const rows = [];

    definition.sources.forEach((source) => {
      getSectionRowKeys(source.sectionId).forEach((specKey) => {
        if (source.include && !source.include(specKey)) return;
        const rowKey = `${source.sectionId}:${specKey}`;
        if (seen.has(rowKey)) return;
        seen.add(rowKey);

        const values = activeDevices.map((device) =>
          getDeviceSpecs(device, source.sectionId)?.[specKey],
        );
        const label = SPEC_LABEL_OVERRIDES[specKey] || toNormalCase(specKey);
        const structuredCamera = source.sectionId === "camera" && values.some((value) =>
          Array.isArray(value)
            ? value.some((item) => item && typeof item === "object")
            : value && typeof value === "object",
        );
        if (structuredCamera) {
          const fields = cameraFields(values, hideCommonSpecs);
          if (fields.length) rows.push({ rowKey, label, fields });
          return;
        }
        const normalizedValues = values.map(normalizeComparableSpecValue);
        const isCommon =
          normalizedValues.length > 1 &&
          normalizedValues.every((value) => value === normalizedValues[0]);
        if (hideCommonSpecs && isCommon) return;

        rows.push({
          rowKey,
          sectionId: source.sectionId,
          specKey,
          label,
        });
      });
    });

    return rows;
  };

  const comparisonTables = comparisonTableDefinitions
    .map((definition) => ({
      ...definition,
      rows: getComparisonTableRows(definition),
    }))
    .filter((definition) => definition.rows.length > 0);

  const keySpecificationRows = keySpecs.filter((row) => {
    if (!activeDevices.some((device) => hasRenderableValue(row.getValue(device)))) return false;
    if (!hideCommonSpecs || activeDevices.length < 2) return true;
    const values = activeDevices.map((device) =>
      normalizeComparableSpecValue(row.getValue(device)),
    );
    return !values.every((value) => value === values[0]);
  });

  const flattenPropertyPairs = (value, prefix = "", depth = 0) => {
    if (value == null || value === "" || depth > 4) return [];
    if (Array.isArray(value)) {
      if (value.every((item) => item == null || typeof item !== "object")) {
        return [
          [prefix || "Details", value.map((item) => String(item)).join(", ")],
        ];
      }
      return value.flatMap((item, index) =>
        flattenPropertyPairs(
          item,
          `${prefix || "Item"} ${index + 1}`,
          depth + 1,
        ),
      );
    }
    if (typeof value !== "object") {
      const formatted = formatSpecValue(value, prefix || "value");
      return [[prefix || "Details", formatted || String(value)]];
    }
    return Object.entries(value).flatMap(([key, item]) => {
      const label = toNormalCase(key);
      if (item && typeof item === "object") {
        return flattenPropertyPairs(
          item,
          prefix ? `${prefix} · ${label}` : label,
          depth + 1,
        );
      }
      const formatted = formatSpecValue(item, key);
      return formatted && formatted !== "N/A"
        ? [[prefix ? `${prefix} · ${label}` : label, formatted]]
        : [];
    });
  };

  const sensorRows = (() => {
    const sensorsByDevice = activeDevices.map((device) =>
      flattenPropertyPairs(device?.sensors || {}, "")
        .map(([label, value]) => ({ label, value }))
        .filter((item) => item.label && hasRenderableValue(item.value)),
    );
    const labels = Array.from(
      new Set(
        sensorsByDevice.flatMap((rows) => rows.map((item) => item.label)),
      ),
    );
    return labels
      .map((label) => {
        const values = sensorsByDevice.map(
          (rows) => rows.find((item) => item.label === label)?.value ?? null,
        );
        const normalized = values.map(normalizeComparableSpecValue);
        if (
          hideCommonSpecs &&
          normalized.length > 1 &&
          normalized.every((value) => value === normalized[0])
        ) {
          return null;
        }
        return {
          rowKey: `sensor:${label}`,
          sectionId: "features",
          specKey: `sensor_${label}`,
          label,
          customValues: Object.fromEntries(
            activeDevices.map((device, index) => [
              String(getResolvedProductId(device)),
              values[index],
            ]),
          ),
          groupLabel: "Sensors",
        };
      })
      .filter(Boolean);
  })();

  const specificationTables = [
    {
      id: "key",
      label: "Key specifications",
      rows: keySpecificationRows.map((row) => ({
        rowKey: `key:${row.key}`,
        sectionId: "key",
        specKey: row.key,
        label: row.label,
        customResolver: row.getValue,
        category: row.category,
      })),
    },
    ...comparisonTables.map((definition) => ({
      ...definition,
      rows:
        definition.id === "features"
          ? [
              ...definition.rows.filter((row) => row.specKey !== "sensors"),
              ...sensorRows,
            ]
          : definition.rows,
    })),
  ].filter((section) => section.rows.length > 0);

  const getSpecRowValue = (row, device) => {
    if (row.customValues) {
      const value = row.customValues[String(getResolvedProductId(device))];
      return { missingValue: !hasRenderableValue(value), renderedValue: value };
    }
    if (row.customResolver) {
      const value = row.customResolver(device);
      if (row.specKey === "display" && value.includes(" · ")) {
        const separator = value.indexOf(" · ");
        return {
          missingValue: false,
          renderedValue: (
            <div className="mx-key-display">
              {value.slice(0, separator)}<span>{value.slice(separator + 3)}</span>
            </div>
          ),
        };
      }
      return { missingValue: !hasRenderableValue(value), renderedValue: value };
    }
    return getRenderedCompareSpecValue(device, row.sectionId, row.specKey);
  };

  const canCompare = activeDevices.length >= MIN_DEVICES;
  const showResults = isComparing && canCompare;
  const removeSelection = (id) => {
    if (isComparing) {
      const remaining = activeDevices.filter((device) => String(device.id) !== String(id));
      if (remaining.length >= MIN_DEVICES) {
        navigate(compareRoutes.resultPath(remaining, availableDevices));
      } else {
        navigate("/compare", { state: { initialProducts: remaining } });
      }
    } else {
      removeDevice(id);
      if (activeDevices.length === 1 && location.search) navigate("/compare", { replace: true });
    }
  };

  const cards = activeDevices.map((device) => {
    const selectedVariant = getSelectedVariant(device);
    const price = getCardPrice(device, selectedVariant);
    const name = getDeviceName(device);
    const selectedIndex = normalizeVariantIndex(
      variantSelection[device.id] ?? device.selectedVariantIndex ?? 0,
    );
    const variants = Array.isArray(device.variants) ? device.variants : [];
    const offers = getStoreRowsForDevice(device);
    const variantLabel = (variant, index) => {
      const size = device.productType === "tv" && device._raw?.variants?.[index]?.screen_size;
      return size || formatVariantCompactLabel(variant, index);
    };
    return {
      id: device.id,
      device,
      name,
      image: selectedVariant?.images?.[0] || getPrimaryImage(device),
      type: device.productType,
      amount: price,
      score: device.productType === "smartphone" ? getDeviceSpecScore(device) : null,
      price: price ? formatPrice(price) : "Price unavailable",
      stores: offers.length
        ? offers.map((offer) => ({
            ...offer,
            label: offer.price ? formatPrice(offer.price) : "",
          }))
        : [{ storeName: "Selected variant", label: price ? formatPrice(price) : "Not listed" }],
      variant: variants.length > 1 ? (
        <label className="relative mt-1 inline-flex max-w-full items-center gap-1 border-b border-slate-200 py-1 text-xs font-medium text-slate-600 focus-within:outline-2 focus-within:outline-blue-600">
          <span aria-hidden="true" className="text-balance">
            {variantLabel(variants[selectedIndex], selectedIndex)}
          </span>
          <span aria-hidden="true">▾</span>
          <select
            aria-label={`Change ${name} variant`}
            value={selectedIndex}
            onChange={(event) => updateVariantSelection(device, event.target.value)}
            className="absolute inset-0 h-full w-full opacity-0"
          >
            {variants.map((variant, index) => (
              <option key={index} value={index}>
                {variantLabel(variant, index)}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <span className="mt-1 block text-xs text-slate-500">
          {selectedVariant
            ? variantLabel(selectedVariant, selectedIndex)
            : getQuickMemoryText(device)}
        </span>
      ),
    };
  });

  const showPhoneLinks = ["all", "smartphone"].includes(effectiveCatalogCategoryValue);
  const pickerItems = matches.slice(0, catalogVisibleCount);
  const pickerProduct = (item) => {
    const { base, variant, variantIndex } = item;
    const price = getCardPrice(base, variant);
    return {
      item,
      id: getDeviceKey(base),
      name: getDeviceName(base),
      type: getResolvedProductType(base),
      image: variant?.images?.[0] || getPrimaryImage(base),
      detail: variant?.screen_size || (variant ? formatVariantCompactLabel(variant, variantIndex) : base.brand),
      price: price ? formatPrice(price) : "",
    };
  };
  const picker = {
    phone: effectiveCatalogCategoryValue === "smartphone",
    categories: catalogCategoryOptions,
    category: effectiveCatalogCategoryValue,
    onCategory: (category) => {
      setCatalogCategoryFilter(category);
      setCatalogBrandFilter("all");
    },
    filters: [
      { label: "Brand", options: catalogBrandOptions, value: catalogBrandFilter, onChange: setCatalogBrandFilter },
      { label: "Budget", options: SEARCH_PRICE_RANGE_OPTIONS, value: catalogPriceFilter, onChange: setCatalogPriceFilter },
      { label: "Sort by", options: SEARCH_SORT_OPTIONS, value: searchSort, onChange: setSearchSort },
    ],
    onReset: resetCatalogFilters,
    hasCatalogue: availableDevices.length > 0,
    count: activeDevices.length,
    limit: maxDevices,
    remaining: visibleRemainingSlots,
    query: searchQuery,
    onQuery: setSearchQuery,
    onPick: handleCatalogSelection,
    listRef: searchResultsRef,
    loading,
    onMore: matches.length > pickerItems.length
      ? () => setCatalogVisibleCount((count) => count + 12)
      : null,
    total: matches.length,
    items: pickerItems.map(pickerProduct),
    suggestions: showResults ? [] : filteredDevices.slice(0, 4).map(pickerProduct),
  };

  const loadingComparison = !cards.length && normalizedCompareSlug && (publishedCompareLoading || loading);
  return (
    <main className="mx-compare-page min-h-screen min-w-0 text-slate-900">
      {!loadingComparison && <SEO
        title={normalizedMetaTitle}
        description={metaDescription}
        url={canonicalCompareUrl}
        robots={normalizedCompareSlug && !publishedRoute ? "noindex, follow" : undefined}
        schema={compareSchema}
      />}

      <div className="mx-auto w-full min-w-0 max-w-[1360px] px-0 pb-10 pt-4 sm:px-5 sm:pb-14 sm:pt-6 lg:px-6 xl:px-8">
        <CompareHeader
          picker={picker}
          title={loadingComparison && !seoSelectedNames.length ? "Loading comparison…" : compareHeading}
          loading={loadingComparison}
          results={showResults}
          count={cards.length}
          limit={maxDevices}
          onShare={shareComparison}
          onClear={clearAll}
        />

        {normalizedCompareSlug && !loadingComparison && !cards.length && (
          <p role="status" className="mb-4 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-950">
            We couldn’t load every model in this comparison. Choose devices below to start a new one.
          </p>
        )}
        {loadingComparison ? (
          <section role="status" className="mx-compare-loading">
            <span className="sr-only">Loading specifications…</span>
            {normalizedCompareSlug.split("-and-").slice(0, 4).map((_, index) => (
              <div key={index} aria-hidden="true"><span /><span /><span /></div>
            ))}
          </section>
        ) : showResults ? (
          <ComparisonTable
            cards={cards}
            sections={specificationTables}
            getValue={getSpecRowValue}
            onRemove={removeSelection}
            hideCommon={hideCommonSpecs}
            onHideCommon={setHideCommonSpecs}
          />
        ) : (
          <CompareBuilder
            cards={cards}
            picker={picker}
            canCompare={canCompare}
            onRemove={removeSelection}
            onCompare={startComparison}
          />
        )}
        {!cards.length && showPhoneLinks && !normalizedCompareSlug && <CompareMatchups pairs={popularPairs} />}
      </div>

      {!loadingComparison && showPhoneLinks && (
        <div className="mx-compare-discovery">
          {!normalizedCompareSlug && (
            <p className="mb-5 text-sm text-slate-600">
              Still deciding what to compare?{" "}
              <Link to={PHONE_FINDER_PATH} className="font-semibold text-blue-700 hover:underline">
                Find phones by budget and features
              </Link>
            </p>
          )}
          <NewsPhoneBrowse compact brands={brands} />
        </div>
      )}
    </main>
  );
};

export default MobileCompare;
