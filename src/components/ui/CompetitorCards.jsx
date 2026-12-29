import React, { useEffect, useMemo, useState } from "react";
import {
  FiArrowDown, FiArrowUp, FiArrowRight, FiChevronRight, FiChevronDown,
  FiSmartphone, FiCheck, FiMinus, FiPlus, FiX, FiChevronLeft, FiCpu, FiLayers,
} from "react-icons/fi";
import {
  competitorRows, competitorSpecs, competitorHighlights, competitorGroups, comparisonLimit, toggleComparison,
} from "../../utils/competitorSpecs";
import { Link, useNavigate } from "react-router-dom";
import { createProductPath } from "../../utils/slugGenerator";
import { buildCanonicalComparePathFromDevices } from "../../utils/compareRoutes";
import { readPreloadedApiResponse } from "../../utils/preloadedApi";
import { resolveSmartphoneBadgeScore } from "../../utils/smartphoneBadgeScore";
import { buildApiUrl } from "../../utils/apiUrl";

const formatPrice = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "Price unavailable";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
};

const normalizeList = (value) =>
  Array.isArray(value)
    ? value.map((item) => String(item || "").trim()).filter(Boolean)
    : [];

const normalizeText = (value) => String(value || "").trim();

const buildCompetitorsEndpoint = (productId, entityType) => {
  const pid = Number(productId);
  if (!Number.isInteger(pid) || pid <= 0) return "";
  const queryEntity = encodeURIComponent(String(entityType || "smartphones"));
  return buildApiUrl(
    `/public/product/${encodeURIComponent(
      pid,
    )}/competitors?entity_type=${queryEntity}`,
  );
};

const toFiniteNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const toPriceNumber = (value) => {
  if (value == null || value === "") return null;
  const normalized =
    typeof value === "string" ? value.replace(/[^0-9.]/g, "") : value;
  const n = Number(normalized);
  return Number.isFinite(n) && n > 0 ? n : null;
};

const resolveLowestPrice = (device) => {
  if (!device || typeof device !== "object") return null;
  const candidates = [
    toPriceNumber(
      device.price ??
        device.base_price ??
        device.basePrice ??
        device.numericPrice ??
        null,
    ),
  ];

  const topLevelStores = Array.isArray(device.store_prices)
    ? device.store_prices
    : Array.isArray(device.storePrices)
      ? device.storePrices
      : [];
  for (const store of topLevelStores) {
    candidates.push(toPriceNumber(store?.price));
  }

  const variants = Array.isArray(device.variants) ? device.variants : [];
  for (const variant of variants) {
    candidates.push(
      toPriceNumber(
        variant?.base_price ??
          variant?.price ??
          variant?.basePrice ??
          variant?.numericPrice ??
          null,
      ),
    );

    const stores = Array.isArray(variant?.store_prices)
      ? variant.store_prices
      : Array.isArray(variant?.storePrices)
        ? variant.storePrices
        : [];
    for (const store of stores) {
      candidates.push(toPriceNumber(store?.price));
    }
  }

  const validCandidates = candidates.filter((candidate) => candidate != null);
  return validCandidates.length > 0 ? Math.min(...validCandidates) : null;
};

const resolveBestStoreName = (device) => {
  if (!device || typeof device !== "object") return null;
  if (device.best_store_name) return String(device.best_store_name);

  const topLevelStores = Array.isArray(device.store_prices)
    ? device.store_prices
    : Array.isArray(device.storePrices)
      ? device.storePrices
      : [];
  let best = null;
  for (const store of topLevelStores) {
    const price = toPriceNumber(store?.price);
    if (price == null) continue;
    if (!best || price < best.price) {
      best = {
        price,
        name: store?.store_name || store?.store || store?.storeName || null,
      };
    }
  }

  const variants = Array.isArray(device.variants) ? device.variants : [];
  for (const variant of variants) {
    const stores = Array.isArray(variant?.store_prices)
      ? variant.store_prices
      : Array.isArray(variant?.storePrices)
        ? variant.storePrices
        : [];
    for (const store of stores) {
      const price = toPriceNumber(store?.price);
      if (price == null) continue;
      if (!best || price < best.price) {
        best = {
          price,
          name: store?.store_name || store?.store || store?.storeName || null,
        };
      }
    }
  }
  return best?.name ? String(best.name) : null;
};

const toSlug = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const parseTimeValue = (value) => {
  if (!value) return null;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
};

const formatLaunchDate = (value) => {
  const ts = parseTimeValue(value);
  if (ts == null) return "";
  try {
    return new Date(ts).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
};

const formatCompetitorName = (value) => {
  const raw = String(value || "")
    .replace(/\s+/g, " ")
    .trim();
  if (!raw) return "Competitor";

  const fixes = [
    ["iqoo", "iQOO"],
    ["oneplus", "OnePlus"],
    ["oppo", "OPPO"],
    ["vivo", "vivo"],
    ["realme", "realme"],
    ["redmi", "Redmi"],
    ["xiaomi", "Xiaomi"],
    ["motorola", "Motorola"],
    ["google", "Google"],
    ["infinix", "Infinix"],
  ];

  let out = raw;
  for (const [pattern, replacement] of fixes) {
    out = out.replace(new RegExp(`\\b${pattern}\\b`, "ig"), replacement);
  }
  return out;
};

const clampNumber = (value, min = 0, max = 100) =>
  Math.min(max, Math.max(min, value));

const stringifySpecValue = (value) => {
  if (value == null) return "";
  if (Array.isArray(value)) return value.map(stringifySpecValue).join(" ");
  if (typeof value === "object") {
    return Object.values(value).map(stringifySpecValue).join(" ");
  }
  return String(value);
};

const pickSpecValue = (...values) =>
  values.find((value) => normalizeText(stringifySpecValue(value))) ?? "";

const normalizeSpecText = (value) =>
  stringifySpecValue(value)
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const parseSpecNumber = (value) => {
  const text = stringifySpecValue(value).replace(/,/g, "");
  const match = text.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
};

const parseGbValue = (value) => {
  const text = normalizeSpecText(value);
  const parsed = parseSpecNumber(text);
  if (parsed == null) return null;
  return /\btb\b/.test(text) ? parsed * 1024 : parsed;
};

const maxParsedValue = (values, parser = parseSpecNumber) => {
  const parsed = values
    .flat()
    .map((value) => parser(value))
    .filter((value) => Number.isFinite(value) && value > 0);
  return parsed.length > 0 ? Math.max(...parsed) : null;
};

const getVariantRows = (device) =>
  Array.isArray(device?.variants)
    ? device.variants
    : Array.isArray(device?.variant)
      ? device.variant
      : [];

const resolveCandidateScore = (device) => {
  const values = [
    resolveSmartphoneBadgeScore(device),
    device?.spec_score_v2_display_80_98,
    device?.specScoreV2Display8098,
    device?.spec_score_display,
    device?.specScoreDisplay,
    device?.spec_score_v2,
    device?.specScoreV2,
    device?.spec_score,
    device?.specScore,
    device?.overall_score_v2_display_80_98,
    device?.overallScoreV2Display8098,
    device?.overall_score_v2,
    device?.overallScoreV2,
    device?.overall_score,
    device?.overallScore,
  ];

  for (const value of values) {
    const parsed = toFiniteNumber(value) ?? parseSpecNumber(value);
    if (parsed != null) return clampNumber(parsed);
  }
  return null;
};

const getProcessorTokens = (value) => {
  const ignored = new Set([
    "qualcomm",
    "mediatek",
    "processor",
    "chipset",
    "mobile",
    "octa",
    "core",
    "gen",
    "soc",
  ]);
  return normalizeSpecText(value)
    .split(" ")
    .filter((token) => token.length > 1 && !ignored.has(token));
};

const tokenOverlapRatio = (leftTokens, rightTokens) => {
  if (!leftTokens.length || !rightTokens.length) return null;
  const left = new Set(leftTokens);
  const right = new Set(rightTokens);
  const matches = [...left].filter((token) => right.has(token)).length;
  return matches / Math.max(left.size, right.size);
};

const numericSimilarityRatio = (left, right, tolerance) => {
  if (left == null || right == null || tolerance <= 0) return null;
  return clampNumber(1 - Math.abs(left - right) / tolerance, 0, 1);
};

const scorePriceFit = (currentPrice, competitorPrice) => {
  if (!(currentPrice > 0) || !(competitorPrice > 0)) return 55;
  const denominator = Math.max(currentPrice, competitorPrice);
  const diffRatio = Math.abs(currentPrice - competitorPrice) / denominator;
  if (diffRatio <= 0.15) return 100;
  if (diffRatio <= 0.3) return 90;
  if (diffRatio <= 0.5) return 72;
  return clampNumber(62 - (diffRatio - 0.5) * 80, 20, 62);
};

const resolveRatingScore = (device) => {
  const rating = toFiniteNumber(device?.rating ?? device?.avg_rating);
  if (rating == null || rating <= 0) return 55;
  return rating <= 5 ? clampNumber(rating * 20) : clampNumber(rating);
};

const resolveRecencyScore = (device) => {
  const launchTime = parseTimeValue(
    device?.launch_date || device?.launchDate || device?.created_at,
  );
  if (launchTime == null) return 55;
  const ageDays = Math.max(0, (Date.now() - launchTime) / 86400000);
  return clampNumber(100 - ageDays / 4, 45, 100);
};

const buildDeviceSignals = (device, overrides = {}) => {
  const variants = getVariantRows(device);
  const performance = device?.performance || {};
  const display = device?.display || {};
  const camera = device?.camera || device?.cameras || {};
  const battery = device?.battery || {};
  const processorText = pickSpecValue(
    performance.processor,
    performance.chipset,
    device?.processor,
    device?.chipset,
    device?.cpu,
  );
  const displayType = normalizeSpecText(
    pickSpecValue(
      display.display_type,
      display.displayType,
      display.type,
      device?.display_type,
      device?.screen_type,
    ),
  );
  const networkText = normalizeSpecText(
    pickSpecValue(
      device?.network,
      device?.network_connectivity,
      device?.connectivity,
      device?.general,
      device?.sim,
      device?.technology,
    ),
  );

  return {
    brand: normalizeSpecText(
      overrides.brand || device?.brand || device?.brand_name,
    ),
    price:
      overrides.price && overrides.price > 0
        ? overrides.price
        : resolveLowestPrice(device),
    score: resolveCandidateScore(device),
    ratingScore: resolveRatingScore(device),
    recencyScore: resolveRecencyScore(device),
    processorText: normalizeText(stringifySpecValue(processorText)),
    processorTokens: getProcessorTokens(processorText),
    ramGb: maxParsedValue(
      [
        variants.map((variant) => variant?.ram ?? variant?.memory),
        performance.ram,
        performance.ram_options,
        device?.ram,
        device?.memory,
      ],
      parseGbValue,
    ),
    storageGb: maxParsedValue(
      [
        variants.map((variant) => variant?.storage ?? variant?.ROM_storage),
        performance.storage,
        performance.storage_options,
        performance.ROM_storage,
        device?.storage,
      ],
      parseGbValue,
    ),
    batteryMah: maxParsedValue([
      battery.battery_capacity_mah,
      battery.battery_capacity,
      battery.capacity,
      device?.battery_capacity_mah,
      device?.battery_capacity,
      device?.battery,
    ]),
    chargingW: maxParsedValue([
      battery.charging_wattage,
      battery.fast_charging,
      battery.quick_charging,
      battery.charging,
      device?.charging,
    ]),
    refreshHz: maxParsedValue([
      display.refresh_rate,
      display.refreshRate,
      display.screen_refresh_rate,
      device?.refresh_rate,
      device?.refreshRate,
    ]),
    displaySize: maxParsedValue([
      display.size,
      display.screen_size,
      display.screenSize,
      device?.screen_size,
    ]),
    displayType,
    rearCameraMp: maxParsedValue([
      camera.rear_camera,
      camera.rearCamera,
      camera.rear,
      device?.rear_camera,
      device?.main_camera,
    ]),
    frontCameraMp: maxParsedValue([
      camera.front_camera,
      camera.frontCamera,
      camera.front,
      device?.front_camera,
      device?.selfie_camera,
    ]),
    networkGeneration: /\b5g\b/.test(networkText)
      ? "5g"
      : /\b(4g|lte)\b/.test(networkText)
        ? "4g"
        : "",
  };
};

const scoreSpecSimilarity = (currentSignals, competitorSignals) => {
  const weighted = [];
  const add = (ratio, weight) => {
    if (ratio == null) return;
    weighted.push({ ratio: clampNumber(ratio, 0, 1), weight });
  };

  add(
    tokenOverlapRatio(
      currentSignals.processorTokens,
      competitorSignals.processorTokens,
    ),
    18,
  );
  add(
    numericSimilarityRatio(
      currentSignals.ramGb,
      competitorSignals.ramGb,
      Math.max((currentSignals.ramGb || 0) * 0.75, 4),
    ),
    10,
  );
  add(
    numericSimilarityRatio(
      currentSignals.storageGb,
      competitorSignals.storageGb,
      Math.max((currentSignals.storageGb || 0) * 0.75, 128),
    ),
    8,
  );
  add(
    numericSimilarityRatio(
      currentSignals.batteryMah,
      competitorSignals.batteryMah,
      Math.max((currentSignals.batteryMah || 0) * 0.35, 1500),
    ),
    10,
  );
  add(
    numericSimilarityRatio(
      currentSignals.chargingW,
      competitorSignals.chargingW,
      Math.max((currentSignals.chargingW || 0) * 0.75, 35),
    ),
    5,
  );
  add(
    numericSimilarityRatio(
      currentSignals.refreshHz,
      competitorSignals.refreshHz,
      Math.max((currentSignals.refreshHz || 0) * 0.5, 60),
    ),
    8,
  );
  add(
    numericSimilarityRatio(
      currentSignals.displaySize,
      competitorSignals.displaySize,
      0.8,
    ),
    5,
  );
  add(
    numericSimilarityRatio(
      currentSignals.rearCameraMp,
      competitorSignals.rearCameraMp,
      Math.max((currentSignals.rearCameraMp || 0) * 0.7, 50),
    ),
    7,
  );
  add(
    numericSimilarityRatio(
      currentSignals.frontCameraMp,
      competitorSignals.frontCameraMp,
      Math.max((currentSignals.frontCameraMp || 0) * 0.75, 20),
    ),
    4,
  );
  if (currentSignals.networkGeneration && competitorSignals.networkGeneration) {
    add(
      currentSignals.networkGeneration === competitorSignals.networkGeneration
        ? 1
        : 0,
      7,
    );
  }
  if (currentSignals.displayType && competitorSignals.displayType) {
    add(
      currentSignals.displayType === competitorSignals.displayType ? 1 : 0,
      4,
    );
  }

  const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) return 55;
  const total = weighted.reduce(
    (sum, item) => sum + item.ratio * item.weight,
    0,
  );
  return clampNumber((total / totalWeight) * 100);
};

const buildCompetitorReasons = ({
  sameBrand,
  priceScore,
  specSimilarity,
  currentSignals,
  competitorSignals,
}) => {
  const parts = [];
  if (priceScore >= 80) parts.push("Close price band");
  if (sameBrand) parts.push("Same brand option");
  if (specSimilarity >= 74) parts.push("Similar core specs");
  if (
    tokenOverlapRatio(
      currentSignals.processorTokens,
      competitorSignals.processorTokens,
    ) >= 0.5
  ) {
    parts.push("Similar processor class");
  }
  if (
    currentSignals.networkGeneration &&
    currentSignals.networkGeneration === competitorSignals.networkGeneration
  ) {
    parts.push(`${currentSignals.networkGeneration.toUpperCase()} ready`);
  }
  if (parts.length === 0) parts.push("Worth comparing");
  return parts;
};

const buildComparableSpecBullets = ({
  priceScore,
  specSimilarity,
  competitorSignals,
}) => {
  const bullets = [];
  if (priceScore >= 80) bullets.push("Close in price");
  if (specSimilarity >= 74) bullets.push("Similar everyday specs");
  if (competitorSignals.processorText) {
    bullets.push(`Processor: ${competitorSignals.processorText}`);
  }
  if (competitorSignals.ramGb || competitorSignals.storageGb) {
    const ram = competitorSignals.ramGb
      ? `${Math.round(competitorSignals.ramGb)} GB RAM`
      : "";
    const storage = competitorSignals.storageGb
      ? `${Math.round(competitorSignals.storageGb)} GB storage`
      : "";
    bullets.push([ram, storage].filter(Boolean).join(" / "));
  }
  if (competitorSignals.batteryMah) {
    bullets.push(`Battery: ${Math.round(competitorSignals.batteryMah)} mAh`);
  }
  if (competitorSignals.rearCameraMp) {
    bullets.push(
      `Rear camera: ${Math.round(competitorSignals.rearCameraMp)} MP`,
    );
  }
  return bullets.filter(Boolean).slice(0, 5);
};

const humanizeComparisonText = (value) => {
  let text = normalizeText(value).replace(/\s+/g, " ");
  if (!text) return "";

  const replacements = [
    [/^Weaker processor tier$/i, "Lower processor class"],
    [/^Higher Weight:\s*/i, "Heavier build: "],
    [/^Lower Weight:\s*/i, "Lighter build: "],
    [/^Higher Screen Size:\s*/i, "Larger screen: "],
    [/^Lower Screen Size:\s*/i, "Smaller screen: "],
    [/^Higher Brightness:\s*/i, "Brighter display: "],
    [/^Lower Brightness:\s*/i, "Lower display brightness: "],
    [/^Higher Battery Capacity:\s*/i, "Bigger battery: "],
    [/^Lower Battery Capacity:\s*/i, "Smaller battery: "],
    [/^Rear Camera:\s*/i, "Rear camera: "],
    [/^Front Camera:\s*/i, "Front camera: "],
    [/^Higher /i, "More "],
    [/^Lower /i, "Less "],
    [/\bScreen Size\b/g, "screen size"],
    [/\bBattery Capacity\b/g, "battery"],
    [/\bBrightness\b/g, "brightness"],
    [/\bWeight\b/g, "weight"],
  ];

  for (const [pattern, replacement] of replacements) {
    text = text.replace(pattern, replacement);
  }

  return text;
};

const buildFallbackCompetitorRows = ({
  productId,
  fallbackCompetitors,
  currentDevice,
  currentBrand,
  currentPrice,
}) => {
  const list = Array.isArray(fallbackCompetitors) ? fallbackCompetitors : [];
  const currentId = Number(productId);
  const currentSignals = buildDeviceSignals(currentDevice || {}, {
    brand: currentBrand,
    price: currentPrice,
  });

  return list
    .map((item) => {
      const competitorId = Number(
        item?.id ?? item?.product_id ?? item?.productId,
      );
      if (!Number.isInteger(competitorId) || competitorId <= 0) return null;
      if (Number.isInteger(currentId) && competitorId === currentId)
        return null;

      const brand = String(item?.brand || item?.brand_name || "").trim();
      const price = resolveLowestPrice(item);
      const bestStoreName = resolveBestStoreName(item);
      const sameBrand =
        currentSignals.brand && brand
          ? currentSignals.brand === normalizeSpecText(brand)
          : false;

      const competitorSignals = buildDeviceSignals(item, { price });
      const priceScore = scorePriceFit(currentSignals.price, price);
      const specSimilarity = scoreSpecSimilarity(
        currentSignals,
        competitorSignals,
      );

      const hookScore = toFiniteNumber(item?.hook_score);
      const overallScoreRaw = toFiniteNumber(
        item?.overall_score_v2 ??
          item?.overallScoreV2 ??
          item?.overall_score ??
          item?.overallScore ??
          item?.spec_score_v2 ??
          item?.specScoreV2 ??
          item?.spec_score ??
          item?.specScore ??
          null,
      );
      const candidateScore = resolveCandidateScore(item);
      const overallScoreDisplay =
        resolveSmartphoneBadgeScore(item) ?? candidateScore;
      const competitionScore = Math.round(
        Math.min(
          98,
          Math.max(
            45,
            priceScore * 0.38 +
              (candidateScore != null ? candidateScore : 70) * 0.24 +
              specSimilarity * 0.22 +
              (sameBrand ? 100 : 55) * 0.07 +
              competitorSignals.ratingScore * 0.05 +
              competitorSignals.recencyScore * 0.04 +
              (hookScore != null ? hookScore : 0) * 0.02,
          ),
        ),
      );

      const reasonParts = buildCompetitorReasons({
        sameBrand,
        priceScore,
        specSimilarity,
        currentSignals,
        competitorSignals,
      });
      const commonFeatures = buildComparableSpecBullets({
        priceScore,
        specSimilarity,
        competitorSignals,
      });

      return {
        id: competitorId,
        name: item?.name || item?.model || "Competitor",
        brand_name: brand || null,
        image_url: item?.image_url || item?.images?.[0] || item?.image || null,
        best_store_name: bestStoreName || null,
        price,
        spec_score: toFiniteNumber(
          item?.spec_score_v2 ??
            item?.specScoreV2 ??
            item?.spec_score ??
            item?.specScore ??
            null,
        ),
        overall_score: overallScoreRaw,
        spec_score_v2: toFiniteNumber(
          item?.spec_score_v2 ?? item?.specScoreV2 ?? null,
        ),
        overall_score_v2: toFiniteNumber(
          item?.overall_score_v2 ?? item?.overallScoreV2 ?? null,
        ),
        spec_score_display: toFiniteNumber(
          item?.spec_score_v2_display_80_98 ??
            item?.spec_score_display ??
            item?.specScoreDisplay ??
            item?.specScoreV2Display8098 ??
            null,
        ),
        specScoreDisplay: toFiniteNumber(
          item?.spec_score_v2_display_80_98 ??
            item?.spec_score_display ??
            item?.specScoreDisplay ??
            item?.specScoreV2Display8098 ??
            null,
        ),
        spec_score_v2_display_80_98: toFiniteNumber(
          item?.spec_score_v2_display_80_98 ??
            item?.specScoreV2Display8098 ??
            null,
        ),
        specScoreV2Display8098: toFiniteNumber(
          item?.spec_score_v2_display_80_98 ??
            item?.specScoreV2Display8098 ??
            null,
        ),
        overall_score_v2_display_80_98: overallScoreDisplay,
        overallScoreV2Display8098: overallScoreDisplay,
        overall_score_display: overallScoreDisplay,
        overallScoreDisplay: overallScoreDisplay,
        competition_score: competitionScore,
        match_score: competitionScore,
        price_match_score: Math.round(priceScore),
        spec_match_score: Math.round(specSimilarity),
        reason: reasonParts.slice(0, 2).join(" | "),
        common_features:
          commonFeatures.length > 0
            ? commonFeatures
            : ["Relevant alternative in this segment"],
        advantages: [],
        disadvantages: [],
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      const matchDiff =
        (b.match_score ?? b.competition_score ?? 0) -
        (a.match_score ?? a.competition_score ?? 0);
      if (matchDiff !== 0) return matchDiff;
      const scoreDiff =
        (b.overall_score_display ?? b.spec_score_display ?? 0) -
        (a.overall_score_display ?? a.spec_score_display ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      return (
        (a.price ?? Number.MAX_SAFE_INTEGER) -
        (b.price ?? Number.MAX_SAFE_INTEGER)
      );
    });
};

const detailIcons = {
  processor: <FiCpu aria-hidden="true" />,
  display: <FiSmartphone aria-hidden="true" />,
  software: <FiLayers aria-hidden="true" />,
};

function ComparisonNotes({ rows, name, baseProductName }) {
  const { up, down, neutral } = competitorHighlights(rows);
  return (
    <div className="mx-rival-notes" role="group" aria-label={name + " compared with " + baseProductName}>
      {[
        ["gain", "Advantages", up, <FiArrowUp aria-hidden="true" />],
        ["loss", "Trade-offs", down, <FiArrowDown aria-hidden="true" />],
        ["other", "Other specifications", neutral, <FiMinus aria-hidden="true" />],
      ].map(([kind, heading, lines, icon]) => lines.length > 0 && (
        <ul key={kind} className={"mx-rival-" + kind} aria-label={heading}>
          {lines.map(({ key, label, shortLabel, value, base, different }) => (
            <li key={key} className={detailIcons[key] ? undefined : "mx-rival-amount"}>
              {kind === "other" ? detailIcons[key] || icon : icon}
              <span className="mx-rival-line">
                <span className="mx-rival-label">
                  {shortLabel && key !== "weight" ? (
                    <><span className="mx-rival-wide">{label}</span><span className="mx-rival-compact">{shortLabel}</span></>
                  ) : label}
                </span>{" "}
                <span className="mx-rival-values">
                  <strong>{value}</strong>{different && <small> <span className="mx-rival-wide">(</span>vs {base}<span className="mx-rival-wide">)</span></small>}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

function CompetitorCard({
  competitor, phone, specs, reference, baseProductName, currentPrice, productPath, comparePath,
  canCompare, picked, onToggle, full,
}) {
  const [failedImage, setFailedImage] = useState("");
  const displayName = formatCompetitorName(competitor.name || competitor.model);
  const price = toPriceNumber(competitor.price);
  const difference = price && currentPrice ? price - currentPrice : null;
  const source = [competitor.image_url, phone?.image_url, phone?.images?.[0], phone?.image]
    .find(value => typeof value === "string" && value);
  const thumb = source?.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/)/,
    "$1e_trim/c_limit,w_340,h_340,q_auto,f_auto/");
  const image = failedImage === source ? null : failedImage === thumb ? source : thumb;
  const rows = competitorRows(specs, reference);
  const configuration = [specs.ram && specs.ram + " RAM", specs.storage && specs.storage + " storage"]
    .filter(Boolean).join(" · ");
  const insights = [
    ...normalizeList(competitor.advantages),
    ...normalizeList(competitor.disadvantages),
    ...normalizeList(competitor.common_features),
  ].map(humanizeComparisonText).filter(item => /\d/.test(item) && !/price|₹|\[object/i.test(item));

  return (
    <article className="mx-rival" data-picked={picked}>
      <Link to={productPath} className="mx-rival-head" aria-label={"View " + displayName + " details"}>
        <div className="mx-rival-image">
          {image && image !== failedImage ? (
            <img src={image} alt="" loading="lazy" decoding="async" onError={() => setFailedImage(image)} />
          ) : <FiSmartphone aria-hidden="true" />}
        </div>
        <div className="mx-rival-summary">
          <h3>{displayName}</h3>
          {configuration && <p>{configuration}</p>}
          <div className="mx-rival-pricing">
            <strong>{formatPrice(price)}</strong>
            {difference !== null && (
              <span className="mx-price-change" data-change={Math.sign(difference)}>
                {difference === 0 ? "Same price" : formatPrice(Math.abs(difference)) + (difference > 0 ? " more" : " less")}
              </span>
            )}
          </div>
        </div>
      </Link>
      {canCompare && (
        <button type="button" className="mx-rival-add" aria-pressed={picked}
          disabled={!picked && full} onClick={onToggle}
          aria-label={picked ? "Remove " + displayName + " from comparison" : "Add " + displayName + " to comparison"}>
          {picked ? <FiCheck /> : <FiPlus />}{picked ? "Added" : full ? "Selection full" : (
            <><span className="mx-rival-wide">Add to Compare</span><span className="mx-rival-compact">Shortlist</span></>
          )}
        </button>
      )}
      {rows.length ? (
        <ComparisonNotes rows={rows} name={displayName} baseProductName={baseProductName} />
      ) : insights.length > 0 && (
        <ul className="mx-rival-other">{insights.slice(0, 3).map((line, index) => <li key={index}>{line}</li>)}</ul>
      )}
      {canCompare && comparePath ? (
        <Link className="mx-rival-compare" to={comparePath}
          aria-label={"Compare " + baseProductName + " with " + displayName}>
          <span className="mx-rival-wide">{baseProductName} <em>vs</em> {displayName}</span>
          <span className="mx-rival-compact">Compare now</span><FiArrowRight />
        </Link>
      ) : <Link className="mx-rival-compare" to={productPath}>View details <FiArrowRight /></Link>}
    </article>
  );
}

function RivalCollection({ children, listId, expanded }) {
  const track = React.useRef(null);
  const [index, setIndex] = useState(0);
  const count = React.Children.count(children);
  const move = step => {
    const list = track.current;
    const next = list.children[index + step];
    if (!next) return;
    list.scrollTo({
      left: next.offsetLeft - list.firstElementChild.offsetLeft,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };
  const syncIndex = event => {
    const list = event.currentTarget;
    const distance = list.children[1]?.offsetLeft - list.firstElementChild?.offsetLeft;
    if (distance > 0) setIndex(Math.max(0, Math.min(count - 1, Math.round(list.scrollLeft / distance))));
  };
  return (
    <>
      <div ref={track} className="mx-rivals" id={listId} data-expanded={expanded} onScroll={syncIndex}>
        {children}
      </div>
      {count > 1 && (
        <div className="mx-rival-paging" role="group" aria-label="Browse alternatives">
          <button type="button" disabled={!index} aria-controls={listId} onClick={() => move(-1)}>
            <FiChevronLeft /> Previous
          </button>
          <span role="status" aria-atomic="true">{index + 1} of {count}</span>
          <button type="button" disabled={index === count - 1} aria-controls={listId} onClick={() => move(1)}>
            Next <FiChevronRight />
          </button>
        </div>
      )}
    </>
  );
}

function RivalTray({ items, current, toggle, clear }) {
  if (!items.length) return null;
  const limit = Math.min(...items.map(item => item.limit));
  const canAddCurrent = items.length < Math.min(limit, current.limit) && !items.some(item => item.id === current.id);
  return (
    <aside className="mx-rival-tray" aria-label="Selected phones">
      <div className="mx-rival-picked">
        {items.map(item => (
          <button key={item.id} type="button" onClick={() => toggle(item)}
            title={item.name} aria-label={"Remove " + item.name}>
            {item.image ? <img src={item.image} alt="" /> : <FiSmartphone />}
            <span>{item.name}</span><FiX />
          </button>
        ))}
        {canAddCurrent && (
          <button type="button" className="mx-rival-include" title={"Add " + current.name}
            aria-label={"Add " + current.name + " to comparison"} onClick={() => toggle(current)}>
            {items.length > 1 && current.image && <img src={current.image} alt="" />}
            <FiPlus /><span>{current.name}</span>
          </button>
        )}
      </div>
      <button className="mx-rival-clear" type="button" onClick={clear}>Clear</button>
      {items.length > 1
        ? <Link to={buildCanonicalComparePathFromDevices({ devices: items })}>
            Compare ({items.length}) <FiArrowRight />
          </Link>
        : <span role="status">Pick one more</span>}
    </aside>
  );
}

const RecentLaunchesPanel = ({
  brandName = "",
  items = [],
  productBasePath = "/smartphones",
  onOpenProduct,
}) => {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-4">
      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.34em] text-blue-600">
        Recent Launches By {brandName || "This Brand"}
      </h4>
      <div className="space-y-2">
        {items.map((item, index) => {
          const key = String(item?.id ?? item?.name ?? `item-${index}`);
          const launch = formatLaunchDate(
            item?.launch_date || item?.launchDate,
          );
          const itemName = item?.name || "Device";
          const itemPath = createProductPath(productBasePath, itemName);
          return (
            <Link
              key={key}
              to={itemPath}
              onClick={(event) => {
                if (typeof onOpenProduct !== "function") return;
                event.preventDefault();
                onOpenProduct(item);
              }}
              aria-label={`View ${itemName} specs and price`}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-[12px] font-medium text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50/50"
            >
              <div className="min-w-0">
                <p className="truncate">{itemName}</p>
                {launch ? (
                  <p className="text-[11px] font-normal text-slate-500">
                    {launch}
                  </p>
                ) : null}
              </div>
              <FiChevronRight className="shrink-0 text-[10px] text-slate-500" />
            </Link>
          );
        })}
      </div>
    </aside>
  );
};

const CompetitorCards = ({
  productId,
  currentVariantIndex = 0,
  fallbackCompetitors = [],
  recentLaunches = [],
  currentDevice = null,
  currentVariant,
  currentBrand = "",
  currentPrice = null,
  title = "",
  productName = "",
  maxCards = 6,
  recentLaunchesLimit = 3,
  showRecentLaunches = false,
  productBasePath = "/smartphones",
  catalog = [],
  phoneIndex,
  compareLimit = 4,
  entityType = "smartphones",
  className = "",
  compareDisabled = false,
}) => {
  const navigate = useNavigate();
  const competitorsEndpoint = useMemo(
    () => buildCompetitorsEndpoint(productId, entityType),
    [entityType, productId],
  );
  const [payload, setPayload] = useState(() =>
    competitorsEndpoint ? readPreloadedApiResponse(competitorsEndpoint) : null,
  );
  const [loading, setLoading] = useState(
    () =>
      Boolean(competitorsEndpoint) &&
      !readPreloadedApiResponse(competitorsEndpoint),
  );
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("Competitors");
  const [expanded, setExpanded] = useState(false);
  const [selection, setSelection] = useState([]);

  useEffect(() => {
    if (!competitorsEndpoint) {
      setPayload(null);
      setLoading(false);
      return;
    }

    const preloadedPayload = readPreloadedApiResponse(competitorsEndpoint);
    if (preloadedPayload) {
      setPayload(preloadedPayload);
      setLoading(false);
      setError("");
      return;
    }

    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(competitorsEndpoint);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        if (!cancelled) {
          setPayload(data);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load competitor insights right now.");
          setPayload(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [competitorsEndpoint]);

  const competitors = useMemo(() => {
    const raw = Array.isArray(payload?.competitors) ? payload.competitors : [];
    const seenIds = new Set([Number(productId)]);
    const fromApi = raw.filter(row => {
      const id = Number(row?.id);
      if (!Number.isInteger(id) || id <= 0 || seenIds.has(id) || !(row.name || row.model)) return false;
      seenIds.add(id);
      return true;
    });
    const fallbackRows = buildFallbackCompetitorRows({
      productId,
      fallbackCompetitors,
      currentDevice,
      currentBrand,
      currentPrice,
    });
    const limit = Number.isFinite(Number(maxCards))
      ? Math.max(1, Math.floor(Number(maxCards)))
      : 6;

    if (fromApi.length === 0) return fallbackRows;
    if (fromApi.length >= limit || fallbackRows.length === 0) return fromApi;

    const seen = new Set(
      fromApi
        .map((row) => Number(row?.id))
        .filter((id) => Number.isFinite(id) && id > 0),
    );
    const merged = [...fromApi];
    for (const row of fallbackRows) {
      const rid = Number(row?.id);
      if (Number.isFinite(rid) && rid > 0 && seen.has(rid)) continue;
      merged.push(row);
      if (Number.isFinite(rid) && rid > 0) seen.add(rid);
      if (merged.length >= limit) break;
    }
    return merged;
  }, [
    payload,
    productId,
    fallbackCompetitors,
    currentDevice,
    currentBrand,
    currentPrice,
    maxCards,
  ]);

  const limitedCompetitors = useMemo(() => {
    const limit = Number.isFinite(Number(maxCards))
      ? Math.max(1, Math.floor(Number(maxCards)))
      : 6;
    return competitors.slice(0, limit);
  }, [competitors, maxCards]);

  const recentLaunchRows = useMemo(() => {
    const source =
      Array.isArray(recentLaunches) && recentLaunches.length > 0
        ? recentLaunches
        : fallbackCompetitors;
    if (!Array.isArray(source) || source.length === 0) return [];

    const excludedIds = new Set(
      limitedCompetitors
        .map((item) => Number(item?.id))
        .filter((id) => Number.isInteger(id) && id > 0),
    );
    const currentId = Number(productId);
    if (Number.isInteger(currentId) && currentId > 0) {
      excludedIds.add(currentId);
    }

    const normalized = source
      .map((item) => ({
        id: Number(item?.id ?? item?.product_id ?? item?.productId) || null,
        name: String(item?.name || item?.model || "").trim(),
        brand: String(item?.brand || item?.brand_name || "").trim(),
        launch_date: item?.launch_date || item?.launchDate || null,
      }))
      .filter((item) => item.name && !excludedIds.has(Number(item.id)));

    if (normalized.length === 0) return [];

    const currentBrandText = String(currentBrand || "")
      .trim()
      .toLowerCase();
    const sameBrand = normalized.filter((item) =>
      currentBrandText ? item.brand.toLowerCase() === currentBrandText : true,
    );
    const base = sameBrand.length > 0 ? sameBrand : normalized;

    const seen = new Set();
    const unique = [];
    for (const item of base) {
      const key = item.id ? `id:${item.id}` : `name:${item.name.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(item);
    }

    unique.sort((a, b) => {
      const ta = parseTimeValue(a.launch_date) ?? 0;
      const tb = parseTimeValue(b.launch_date) ?? 0;
      if (tb !== ta) return tb - ta;
      return a.name.localeCompare(b.name);
    });

    const limit = Number.isFinite(Number(recentLaunchesLimit))
      ? Math.max(1, Math.floor(Number(recentLaunchesLimit)))
      : 3;
    return unique.slice(0, limit);
  }, [
    recentLaunches,
    fallbackCompetitors,
    limitedCompetitors,
    currentBrand,
    productId,
    recentLaunchesLimit,
  ]);
  const hasRecentLaunches = showRecentLaunches && recentLaunchRows.length > 0;

  const phonesById = useMemo(() => {
    const index = new Map();
    for (const phone of [...(catalog || []), ...fallbackCompetitors]) {
      const key = String(phone?.product_id ?? phone?.productId ?? phone?.id);
      if (!index.has(key)) index.set(key, phone);
    }
    return index;
  }, [catalog, fallbackCompetitors]);

  const handleOpenRecentProduct = (item) => {
    const slug = toSlug(item?.name);
    const basePath = String(productBasePath || "/smartphones").replace(
      /\/$/,
      "",
    );
    if (slug) {
      navigate(createProductPath(basePath, slug));
      return;
    }
    navigate(basePath);
  };

  const basePrice = toPriceNumber(currentPrice);
  const reference = competitorSpecs(currentDevice, basePrice, currentVariant);
  const selectedMemory = [reference.ram, reference.storage].filter(Boolean).join(" / ");
  const groups = useMemo(() => {
    const available = Array.from(phonesById, ([id, phone]) => {
      const indexed = phoneIndex?.get(id);
      return {
        id, name: indexed?.name || phone.name || phone.product_name || phone.model,
        price: toPriceNumber(indexed?.price) || resolveLowestPrice(phone),
        brand: indexed?.brand || phone.brand || phone.brand_name,
        image_url: indexed?.image || phone.image_url || phone.images?.[0],
      };
    });
    const ranked = limitedCompetitors.map(item => {
      const id = String(item.id);
      const phone = phonesById.get(id);
      return {
        ...item, id, name: item.name || item.model,
        brand_name: item.brand_name || phone?.brand || phone?.brand_name,
        price: toPriceNumber(item.price) || toPriceNumber(phoneIndex?.get(id)?.price) || resolveLowestPrice(phone),
      };
    });
    return competitorGroups({ ranked, phones: available, productId, productName, brand: currentBrand,
      price: basePrice, limit: Math.max(1, Math.floor(Number(maxCards) || 6)) });
  }, [limitedCompetitors, phonesById, phoneIndex, productId, productName, currentBrand, basePrice, maxCards]);
  const selected = groups.find(item => item.name === filter) || groups[0];
  const listId = React.useId();
  const sectionRef = React.useRef(null);
  const toggle = item => setSelection(items => toggleComparison(items, item));
  const current = {
    id: String(productId), name: productName, image: currentDevice?.image_url || currentDevice?.images?.[0],
    limit: comparisonLimit({ compareLimit }), variantIndex: currentVariantIndex,
  };

  if (!selected) {
    return (
      <div role="status" className="mx-spec-message">
        {loading ? "Loading alternatives…" : error || "No alternatives are available for this phone yet."}
      </div>
    );
  }

  return (
    <div className={className} ref={sectionRef}>
      <div className="mx-research-head">
        <div>
          <h2>{title || <>{productName} <span>alternatives</span></>}</h2>
          {(selectedMemory || basePrice) && (
            <p className="mx-rival-reference">
              {selectedMemory ? "Selected variant" : "Listed price"}
              {selectedMemory && <span>{selectedMemory}</span>}
              {basePrice && <strong>{formatPrice(basePrice)}</strong>}
            </p>
          )}
        </div>
        {groups.length > 1 && (
          <div className="mx-rival-filters" role="group" aria-label="Filter competitors">
            {groups.map(({ name }) => (
              <button type="button" key={name} aria-pressed={selected.name === name}
                aria-controls={listId} onClick={() => { setFilter(name); setExpanded(false); }}>
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
      <RivalCollection key={selected.name + ":" + selected.items.map(item => item.id).join(",")}
        listId={listId} expanded={expanded}>
        {selected.items.map(competitor => {
          const phone = phonesById.get(competitor.id) || competitor;
          const specs = competitorSpecs(phone, competitor.price);
          const item = {
            variantIndex: specs.variantIndex,
            id: competitor.id, name: formatCompetitorName(competitor.name),
            image: competitor.image_url || phone.image_url || phone.images?.[0],
            limit: comparisonLimit(phone, competitor),
          };
          const picked = selection.some(entry => entry.id === item.id);
          const canCompare = !compareDisabled && current.limit >= 2 && item.limit >= 2 && Number(productId) > 0;
          const comparePath = canCompare ? buildCanonicalComparePathFromDevices({ devices: [current, item] }) : "";
          return (
            <CompetitorCard
              key={competitor.id}
              competitor={competitor}
              phone={phone}
              reference={reference}
              baseProductName={productName}
              currentPrice={basePrice}
              productPath={createProductPath(productBasePath, competitor.name)}
              comparePath={comparePath}
              specs={specs}
              canCompare={canCompare}
              picked={picked}
              full={selection.length >= Math.min(item.limit, ...selection.map(entry => entry.limit))}
              onToggle={() => toggle(item)}
            />
          );
        })}
      </RivalCollection>
      {selected.items.length > 2 && (
        <button type="button" className="mx-rival-more" aria-expanded={expanded}
          aria-controls={listId} onClick={() => {
            if (expanded) sectionRef.current?.closest("section")?.scrollIntoView({ block: "start" });
            setExpanded(!expanded);
          }}>
          {expanded ? "Show fewer" : "Show more"} <FiChevronDown />
        </button>
      )}
      {!compareDisabled && <RivalTray items={selection.map(item => item.id === current.id ? current : item)}
        current={current} toggle={toggle} clear={() => setSelection([])} />}
      {hasRecentLaunches && (
        <RecentLaunchesPanel
          brandName={currentBrand}
          items={recentLaunchRows}
          productBasePath={productBasePath}
          onOpenProduct={handleOpenRecentProduct}
        />
      )}
    </div>
  );
};

export default CompetitorCards;
