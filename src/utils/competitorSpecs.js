import { normalizeMemoryFilterLabel } from "./smartphoneListingState";
import {
  getBatteryMah, getFastChargeWatt, getMaxRearCameraMp, getRefreshRateHz, getWirelessChargeWatt,
} from "./smartphonePopularFeatures";

function firstText(...values) {
  return values.find(value => typeof value === "string" && value.trim() &&
    !/^(?:n\/?a|null|unknown|undefined|not (?:available|specified)|-+)$/i.test(value.trim()))?.trim() || "";
}

function memoryLabel(value) {
  if (!/^\s*\d+(?:\.\d+)?\s*(?:[GMT]B)?\s*$/i.test(String(value ?? ""))) return "";
  return normalizeMemoryFilterLabel(value);
}

function memory(variant) {
  return {
    ram: memoryLabel(variant?.ram ?? variant?.RAM ?? variant?.memory),
    storage: memoryLabel(variant?.storage ?? variant?.ROM_storage ?? variant?.rom),
  };
}

// A catalogue high-end configuration cannot be assumed to sell at the entry price.
// Multiple colour variants can have the same price and identical memory.
function pricedMemory(device, price) {
  const variants = device?.variants ?? device?.variant;
  if (!Array.isArray(variants) || !variants.length) return memory(device?.performance || device);
  const matches = variants.filter(variant => {
    if (!price || !variant) return false;
    const stores = variant.store_prices ?? variant.storePrices ?? variant.stores;
    const prices = [variant.price, variant.base_price, variant.basePrice, variant.numericPrice,
      ...(Array.isArray(stores) ? stores.map(store => store?.price) : [])];
    return prices.some(value => Number(String(value ?? "").replace(/[₹,\s]/g, "")) === price);
  });
  const variantIndex = matches.length === 1 ? variants.indexOf(matches[0]) : 0;
  const options = matches.map(memory);
  const common = key => options.length && options.every(item => item[key] === options[0][key]) ? options[0][key] : "";
  return { ram: common("ram"), storage: common("storage"), variantIndex };
}

function displayText(screen) {
  const raw = screen?.inches ?? screen?.size_inches ?? screen?.size ?? screen?.display_size ?? screen?.screen_size;
  const cm = String(raw ?? "").match(/^(\d+(?:\.\d+)?)\s*cm$/i)?.[1];
  const inches = String(raw ?? "").match(/(\d+(?:\.\d+)?)\s*(?:"|″|inch|in\b)/i)?.[1] ||
    (cm ? (Number(cm) / 2.54).toFixed(2) : Number(raw) > 2 && Number(raw) < 10 ? raw : "");
  const panel = firstText(screen?.panel, screen?.panel_type, screen?.display_type, screen?.type);
  return [inches && inches + "″", panel].filter(Boolean).join(" ");
}

function frontResolution(camera) {
  const front = camera?.front_camera || camera?.front || camera?.frontCamera;
  const raw = front?.resolution ?? front?.megapixels ?? front?.resolution_mp ??
    camera?.front_camera_megapixels ?? front;
  return Number(String(raw ?? "").match(/^(\d+(?:\.\d+)?)\s*(?:mp\b|$)/i)?.[1]) || null;
}

export function competitorSpecs(device, price, selectedVariant) {
  const performance = device?.performance || device?.performance_json;
  const display = device?.display || device?.display_json;
  const camera = device?.camera || device?.camera_json;
  const battery = device?.battery || device?.battery_json;
  const phone = { ...device, display, camera, battery };
  const { ram, storage, variantIndex = 0 } = selectedVariant ? memory(selectedVariant) : pricedMemory(device, price);
  const processor = firstText(performance?.chipset, performance?.processor, performance?.cpu?.name,
    device?.processor, device?.chipset).replace(/^(Qualcomm (?=Snapdragon)|MediaTek (?=Dimensity|Helio))/i, "");
  const weight = String(device?.build_design?.weight ?? device?.build_design_json?.weight ?? "")
    .trim().match(/^(\d+(?:\.\d+)?)\s*(?:g|grams?)$/i);
  return {
    processor, ram, storage, variantIndex, display: displayText(display),
    battery: getBatteryMah(phone), charging: getFastChargeWatt(phone),
    refresh: getRefreshRateHz(phone), rear: getMaxRearCameraMp(phone), front: frontResolution(camera),
    wireless: getWirelessChargeWatt(phone), weight: weight ? Number(weight[1]) : null,
    software: firstText(performance?.operating_system, performance?.os, device?.software?.os, device?.ui),
  };
}

const fields = [
  ["processor", "Chipset"], ["display", "Display"], ["battery", "Battery", "mAh"],
  ["charging", "Charging", "W"], ["refresh", "Refresh rate", "Hz"],
  ["ram", "RAM"], ["storage", "Storage"], ["rear", "Rear camera", "MP"],
  ["front", "Selfie", "MP"], ["wireless", "Wireless", "W"],
  ["weight", "Weight", "g"], ["software", "Software"],
];

function renderValue(value, unit) {
  if (typeof value === "number") {
    return value > 0 && Number.isFinite(value) ? value.toLocaleString("en-IN") + " " + unit : "";
  }
  return value || "";
}

export function competitorRows(alternative, reference) {
  const rows = [];
  for (const [key, label, unit] of fields) {
    const value = renderValue(alternative[key], unit);
    if (!value) continue;
    const base = renderValue(reference[key], unit);
    const different = !!base && value.toLowerCase() !== base.toLowerCase();
    // Direction is a measurement, not a judgment of camera or processor quality.
    const direction = different && unit ? Math.sign(alternative[key] - reference[key]) : 0;
    rows.push({ key, label, value, base, different, direction });
  }
  // Keep hardware differences up front, then shared specs, then one-sided entries.
  const priority = row => row.different ? 0 : row.base ? 1 : 2;
  return rows.sort((a, b) => priority(a) - priority(b));
}

// Compare like units. A larger megapixel count or a different SoC is not a
// camera-quality or performance benchmark.
const differenceLabels = {
  battery: ["Larger battery", "Smaller battery"],
  charging: ["Higher charging power", "Lower charging power"],
  refresh: ["Higher refresh rate", "Lower refresh rate"],
  ram: ["More RAM", "Less RAM"],
  storage: ["More storage", "Less storage"],
  wireless: ["Higher wireless power", "Lower wireless power"],
  weight: ["Lighter", "Heavier"],
  rear: ["Higher rear resolution", "Lower rear resolution"],
  front: ["Higher selfie resolution", "Lower selfie resolution"],
};

function memoryInMb(text) {
  const match = text.match(/^(\d+(?:\.\d+)?)\s*(MB|GB|TB)$/i);
  return match && Number(match[1]) * { MB: 1, GB: 1024, TB: 1048576 }[match[2].toUpperCase()];
}

export function competitorHighlights(rows) {
  const gains = [], tradeoffs = [], other = [];
  for (const row of rows) {
    if (!row.different) continue;
    let sign = row.direction;
    if (row.key === "ram" || row.key === "storage") {
      const left = memoryInMb(row.value), right = memoryInMb(row.base);
      if (left && right && left === right) continue;
      sign = left && right ? left - right : 0;
    }
    if (row.key === "weight") sign *= -1;
    const labels = differenceLabels[row.key];
    if (sign && labels) {
      const list = sign > 0 ? gains : tradeoffs;
      list.push({ ...row, shortLabel: row.label, label: labels[sign > 0 ? 0 : 1] });
    } else {
      other.push(row);
    }
  }
  const up = gains.slice(0, 3);
  const down = tradeoffs.slice(0, 3);
  // For a sparse catalogue record, show known facts without inventing a winner.
  const neutral = up.length || down.length || other.length
    ? other.slice(0, Math.min(2, 6 - up.length - down.length))
    : rows.slice(0, 4);
  return { up, down, neutral };
}

const brandKey = value => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function competitorGroups({ ranked, phones, productId, productName, brand, price, limit }) {
  const currentBrand = brandKey(brand);
  const seen = new Set([String(productId)]);
  const names = new Set([brandKey(productName)]);
  const candidates = [];
  for (const phone of [...ranked, ...phones]) {
    const id = String(phone.id);
    const name = brandKey(phone.name || phone.model);
    if (!name || !Number.isInteger(Number(id)) || Number(id) <= 0 || seen.has(id) || names.has(name)) continue;
    seen.add(id);
    names.add(name);
    candidates.push(phone);
  }
  const sameBrand = item => currentBrand && brandKey(item.brand_name || item.brand) === currentBrand;
  const distance = item => price && item.price ? Math.abs(price - item.price) : Infinity;
  const closest = (a, b) => distance(a) - distance(b);
  const top = new Set(ranked.map(item => String(item.id)));
  const rivals = candidates.filter(item => top.has(String(item.id)));
  // Keep the server ranking within each price band, with nearby models first.
  const nearby = item => price && distance(item) <= price * 0.3;
  rivals.sort((a, b) => Number(nearby(b)) - Number(nearby(a)));
  const budget = price ? candidates.filter(item => item.price > 0 && item.price < price).sort(closest) : [];
  const brandPhones = candidates.filter(sameBrand).sort(closest);
  return [
    { name: "Competitors", items: rivals.length ? rivals : candidates.sort(closest) },
    { name: "Budget", items: budget },
    { name: "Same brand", items: brandPhones },
  ].filter(group => group.items.length).map(group => ({ ...group, items: group.items.slice(0, limit) }));
}

export function comparisonLimit(device, summary) {
  // Compact competitor rows omit launch dates. Prefer the full product's launch policy.
  const allowed = device?.allowCompare ?? device?.allow_compare ?? summary?.allowCompare ?? summary?.allow_compare;
  if (allowed === false) return 0;
  const limit = Number(device?.compareLimit ?? device?.compare_limit ?? summary?.compareLimit ?? summary?.compare_limit ?? 4);
  return Number.isInteger(limit) && limit >= 0 ? Math.min(4, limit) : 4;
}

export function toggleComparison(items, phone) {
  if (items.some(item => item.id === phone.id)) return items.filter(item => item.id !== phone.id);
  const next = [...items, phone];
  return next.every(item => next.length <= item.limit) ? next : items;
}
