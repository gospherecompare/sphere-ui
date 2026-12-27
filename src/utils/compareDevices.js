// The TV catalogue uses product_name for the retail name and model for
// the manufacturer code. Preserve the original variant fields when sharing.
export function comparisonDevice(device) {
  const rawType = String(device.productType || device.product_type || device.deviceType || "").trim().toLowerCase();
  const type = rawType.replace(/^(laptop|smartphone|tv)s$/, "$1");
  const tv = /^(tv|television|homeappliance)$/.test(type);
  const name = [device.name, device.product_name, device.title, device.model]
    .find((value) => typeof value === "string" && value.trim() && !/^(device|unknown(?: device)?|undefined|null|n\/a)$/i.test(value.trim()));
  const result = {
    ...device,
    name: name?.trim(),
    brand: device.brand || device.brand_name,
    productType: tv ? "tv" : type,
  };
  if (!tv) return result;

  const variants = device.variants?.length ? device.variants : device.variants_json || [];
  const images = [device.images, device.images_json, variants[0]?.images]
    .find((items) => Array.isArray(items) && items.length);
  return {
    ...result,
    variants,
    images: images || [],
    display: device.display ?? device.display_json,
    audio: device.audio ?? device.audio_json,
    ports: device.ports ?? device.ports_json,
    connectivity: device.connectivity ?? device.connectivity_json,
  };
}

// Some feeds use short labels for the same display attributes. Keep separate
// rows when a product actually supplies two different values.
export function comparisonDisplay(fields) {
  const display = { ...fields };
  const aliases = {
    display_type: ["panel", "panel_type", "screen_type"],
    display_size: ["size", "screen_size", "size_inches"],
    resolution: ["screen_resolution"],
  };
  for (const [field, keys] of Object.entries(aliases)) {
    for (const key of keys) {
      const value = display[key];
      if (value == null || value === "" || typeof value === "object") continue;
      if (display[field] != null && display[field] !== value) continue;
      display[field] = value;
      delete display[key];
    }
  }
  if (/^\d+(?:\.\d+)?$/.test(String(display.display_size))) {
    display.display_size += "″";
  }
  return display;
}

const bandOrder = new Intl.Collator("en", { numeric: true });

// Feed aliases describe the same band set. Keep radio-specific groups (SA,
// NSA, FDD and TDD) separate and preserve suffixes such as n28B.
export function comparisonNetwork(fields) {
  const network = {};
  const bands = new Map();
  for (const [key, value] of Object.entries(fields)) {
    const token = key.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/^fiveg/, "5g");
    const match = token.match(/^(?:supported)?([2345]g)bands$/);
    const items = Array.isArray(value) ? value : [value];
    if (!match || !items.every((item) => typeof item === "string" || typeof item === "number")) {
      network[key] = value;
      continue;
    }
    const field = match[1] + "_bands";
    if (!bands.has(field)) bands.set(field, new Set());
    for (const item of items) {
      for (const part of String(item).split(/[,;|]|\s+(?=[nb]?\d+[a-z]?\b)/i)) {
        const band = part.trim().replace(/^([nNbB])(\d+)([a-z]?)$/i, (_, prefix, number, suffix) =>
          (prefix.toLowerCase() === "n" ? "n" : "B") + number + suffix.toUpperCase());
        if (band) bands.get(field).add(band);
      }
    }
  }
  for (const [key, codes] of bands) {
    if (codes.size) network[key] = [...codes].sort(bandOrder.compare);
  }

  // Collapse the split SIM fields only when both slots explicitly match.
  const types = network.sim_type;
  if (!network.sim && Array.isArray(types) && types.length === 2 &&
      typeof types[0] === "string" && types[0] && types[0] === types[1] &&
      String(network.sim_slots) === "2" && /^(true|yes)$/i.test(String(network.dual_sim))) {
    network.sim = "Dual " + types[0];
    delete network.dual_sim;
    delete network.sim_slots;
    delete network.sim_type;
  }
  if (typeof network.bluetooth === "string") {
    network.bluetooth = network.bluetooth.replace(/^bluetooth\s+(?=\d)/i, "");
  }
  if (network.wifi && (typeof network.wifi === "string" || Array.isArray(network.wifi))) {
    const frequencies = [network.wifi].flat().flatMap((part) => String(part).split(/[,/]/));
    if (frequencies.length && frequencies.every((part) => /^\s*(?:wi-?fi\s+)?\d+(?:\.\d+)?\s*ghz\s*$/i.test(part))) {
      network.wifi = frequencies.map((part) => part.replace(/[^\d.]/g, "") + " GHz");
    }
  }
  return network;
}

function specificationText(value) {
  if (value == null) return "";
  if (typeof value !== "object") return String(value);
  return Object.values(value).map(specificationText).join("|");
}

// Preserve the current sort order within each group. A model name should
// outrank a match on a storage size, chipset number or camera specification.
export function matchComparisonDevices(devices, query) {
  const normalize = (value) => String(value || "").toLowerCase().replace(/[-\s]+/g, "");
  const terms = query.trim().toLowerCase().split(/\s+/).map(normalize).filter(Boolean);
  if (!terms.length) return devices;
  const primary = [];
  const secondary = [];
  for (const entry of devices) {
    const { base, variant } = entry;
    const name = [base.name, base.model, base.brand].map(normalize).join(" ");
    if (terms.every((term) => name.includes(term))) {
      primary.push(entry);
      continue;
    }
    const specs = specificationText([variant?.ram, variant?.storage, variant?.screen_size,
      base.display, base.performance, base.camera, base.battery, base.connectivity,
      base.network, base.ai_features]);
    const text = name + " " + normalize(specs);
    if (terms.every((term) => text.includes(term))) secondary.push(entry);
  }
  return primary.concat(secondary);
}

export function selectionPath(entries) {
  const devices = entries.map(({ baseId, variantIndex = 0 }) =>
    encodeURIComponent(baseId) + ":" + variantIndex,
  );
  return devices.length ? "/compare?devices=" + devices.join(",") : "/compare";
}

// The picker, budget filters, price comparison and selected models all use
// the same variant. Never substitute a different variant's store offer.
export function comparisonPrice(device, variant) {
  const prices = [variant?.store_prices, variant?.storePrices]
    .filter(Array.isArray)
    .flat()
    .map((store) => Number(store?.price))
    .filter((price) => Number.isFinite(price) && price > 0);
  if (prices.length) return Math.min(...prices);

  const candidates = [variant?.base_price, variant?.price, variant?.basePrice];
  if (!variant || !(device?.variants?.length > 1)) {
    candidates.push(device?.price, device?.base_price, device?.basePrice, device?.numericPrice);
  }
  return candidates.map(Number).find((price) => Number.isFinite(price) && price > 0) ?? null;
}

export function priceGap(cards) {
  const prices = cards.map((card) => card.amount);
  if (prices.length < 2 || prices.some((value) => !Number.isFinite(value) || value <= 0)) return null;
  return Math.max(...prices) - Math.min(...prices);
}
