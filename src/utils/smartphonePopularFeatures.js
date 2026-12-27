import {
  FaBatteryFull,
  FaBolt,
  FaCamera,
  FaFingerprint,
  FaGamepad,
  FaMemory,
  FaMicrochip,
  FaMobileAlt,
  FaRobot,
  FaShieldAlt,
  FaSignal,
  FaTachometerAlt,
  FaWifi,
} from "react-icons/fa";

const parseFirstInt = (val) => {
  if (val === null || val === undefined) return null;
  const m = String(val).match(/(\d{1,6})/);
  return m ? parseInt(m[1], 10) : null;
};

const asLower = (v) => String(v || "").toLowerCase();

const truthySupport = (raw) => {
  if (raw === null || raw === undefined) return false;
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "object") return truthySupport(raw.supported);
  const s = asLower(raw).trim();
  if (!s) return false;
  if (s === "no" || s === "false" || s === "0") return false;
  if (s.includes("not supported")) return false;
  if (/\b(?:not|no|without)\b/.test(s)) return false;
  if (s.includes("unsupported")) return false;
  return s.includes("supported") || s.includes("yes") || s.includes("true");
};

export const getBatteryMah = (device) => {
  const b = device?.battery;
  const candidates = [
    b?.capacity_typical_mah, b?.capacity_typical, b?.typical_capacity, b?.capacity?.typical,
    b?.battery_capacity_mah, b?.capacity_mAh, b?.capacity_mah, b?.battery_capacity,
    b?.capacity, b?.battery, device?.battery_capacity_mah, device?.battery_capacity,
    device?.capacity_mAh, device?.capacity_mah, b?.capacity_rated_mah, b?.capacity_rated,
    b?.capacity?.rated, b?.capacity?.rated_minimum, device?.specs?.battery, b,
  ];
  for (const value of candidates) {
    const text = String(value ?? "").replace(/,/g, "");
    const match = text.match(/(\d{3,6})\s*mAh\b/i) || text.match(/^\s*(\d{3,6})\s*$/);
    if (match) return Number(match[1]);
  }
  return null;
};

function watts(value) {
  if (typeof value === "object" && value !== null) {
    if (value.supported === false) return null;
    return watts(value.power_w ?? value.wattage ?? value.max_power_w ?? value.power);
  }
  const text = String(value ?? "").trim();
  if (/^(no\b|false|not\b|unsupported|without\b)/i.test(text)) return null;
  const match = text.match(/(\d+(?:\.\d+)?)\s*w(?:atts?)?\b/i) || text.match(/^(\d+(?:\.\d+)?)$/);
  return match ? Number(match[1]) || null : null;
}

export const getFastChargeWatt = (device) => {
  const b = device?.battery;
  // Capacity, reverse charging and adapter requirements are not wired input power.
  if (!b || typeof b !== "object") return null;
  for (const field of [b.wired_charging, b.wiredCharging, b.fast_charging, b.fastCharging,
    b.fast_charge, b.fastCharge, b.charging_speed, b.chargingSpeed, b.charging?.wired,
    b.charging?.charging_speed, b.charging_power?.wired, b.charging_power, b.charging]) {
    if (typeof field === "string" && /\b(?:reverse|wireless|adapter|charger required)\b/i.test(field)) continue;
    const power = watts(field);
    if (power) return power;
  }
  return null;
};

const wireless = b => b?.wireless_charging ?? b?.wirelessCharging ??
  b?.wireless_charge ?? b?.wirelessCharge ?? b?.charging?.wireless ?? b?.charging_power?.wireless;
export const getWirelessChargeWatt = device => {
  const value = wireless(device?.battery);
  if (value === false || value?.supported === false) return null;
  return watts(value) ?? watts(device?.battery?.wireless_charging_speed) ?? watts(device?.battery?.charging?.wireless_charging_speed);
};

export const hasWirelessCharging = device => {
  const value = wireless(device?.battery);
  if (value === false || value?.supported === false) return false;
  if (/^(no\b|false|not\b|unsupported|without\b)/i.test(String(value ?? "").trim())) return false;
  return truthySupport(value?.supported ?? value) || getWirelessChargeWatt(device) > 0 ||
    /\b(?:magsafe|qi2?)\b/i.test(String(value ?? ""));
};

export const getRefreshRateHz = (d) => {
  const disp = d?.display || d?.display_json || {};
  const raw =
    (disp &&
      typeof disp === "object" &&
      (disp.refresh_rate || disp.refreshRate)) ||
    d?.refresh_rate ||
    d?.specs?.refreshRate ||
    "";
  const text = String(raw?.maximum_hz ?? raw).split(/touch|sampling/i)[0];
  const rates = text.match(/\d+(?:\.\d+)?/g);
  return rates ? Math.max(...rates.map(Number)) : null;
};

export const getMaxRamGb = (d) => {
  const variants = Array.isArray(d?.variants) ? d.variants : [];
  const maxFromVariants = variants.reduce((acc, v) => {
    const n = parseFirstInt(v?.ram) || 0;
    return Math.max(acc, n);
  }, 0);
  if (maxFromVariants) return maxFromVariants;

  const rOpts = d?.performance?.ram_options;
  if (Array.isArray(rOpts)) {
    const maxFromOpts = rOpts.reduce((acc, v) => {
      const n = parseFirstInt(v) || 0;
      return Math.max(acc, n);
    }, 0);
    if (maxFromOpts) return maxFromOpts;
  }

  return (
    parseFirstInt(d?.performance?.ram) ?? parseFirstInt(d?.specs?.ram) ?? null
  );
};

// Older API records use named lens objects. Newer records use arrays.
function rearLenses(camera = {}) {
  const lenses = [];
  const collect = value => {
    if (!value) return;
    if (Array.isArray(value)) return value.forEach(collect);
    lenses.push(value);
    if (typeof value === "object") {
      for (const [key, child] of Object.entries(value)) {
        if (typeof child === "object" || /^(main|wide|telephoto|ultra_wide|macro|depth)$/.test(key)) {
          collect(child);
        }
      }
    }
  };
  for (const key of ["rear_camera", "rear_cameras", "rearCamera", "rear", "main", "primary", "primary_camera", "wide", "telephoto",
    "ultra_wide", "periscope_telephoto", "main_camera", "ultra_wide_camera", "telephoto_camera"]) {
    collect(camera?.[key]);
  }
  return lenses;
}

export const getMaxRearCameraMp = d => {
  const camera = d?.camera;
  const candidates = [camera?.main_camera_megapixels, camera?.rear_camera_megapixels, camera?.telephoto_camera_megapixels,
    camera?.ultrawide_camera_megapixels];
  for (const lens of rearLenses(camera)) {
    if (typeof lens === "string" && /mp\b/i.test(lens)) candidates.push(lens);
    else candidates.push(lens.resolution, lens.resolution_mp, lens.megapixels, lens.mp, lens.res);
  }
  let max = 0;
  for (const value of candidates) {
    const text = String(value ?? "");
    const n = Number(text.match(/(\d+(?:\.\d+)?)\s*mp\b/i)?.[1] ?? text);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return max || null;
};

export const hasWifi7 = (d) => {
  const w = d?.connectivity?.wifi;
  if (Array.isArray(w))
    return w.some((x) => /wi-?fi\s*7|802\.11be/i.test(String(x)));
  return /wi-?fi\s*7|802\.11be/i.test(String(w || ""));
};

const lists5g = value => /\b5g\b/i.test(String(value || "")) &&
  !/(?:no|without)\s+5g|5g\s+(?:not supported|unsupported)/i.test(String(value));
const hasBands = (value) => Array.isArray(value)
  ? value.some(hasBands)
  : value === true || (typeof value === "string" && /^(?:yes|true|supported|sa|nsa|n?\d+|5g)\b/i.test(value.trim()));

export const has5g = (device) => {
  if (!device) return false;
  const sources = [device.network, device.connectivity, device.connectivity_network,
    device.networks, device.specs?.network, device.performance?.network].filter(Boolean);
  const flags = sources.map((n) => n["5g_support"] ?? n["5G_support"] ?? n._5g_support ?? n["5g"]);
  if (flags.some((flag) => /^(false|no|not supported|0)$/i.test(String(flag)))) return false;
  if (flags.some(hasBands)) return true;
  return [...sources, device].some((n) => {
    if (typeof n === "string" || Array.isArray(n)) return lists5g(n);
    return [n.network_type, n.network_technology, n.technology, n.supported_networks,
      n.network_support, n.network, n["5g_type"]].some(lists5g) ||
      [n["5g_bands"], n["5G_bands"], n.five_g_bands, n.fiveGBands, n.five_g,
        n.fiveG, n["5g"], n["5G NSA"], n["5G SA"], n.bands?.["5g"],
        n.bands?.five_g, n.bands?.fiveG, n.network_bands?.["5g"],
        n.supported_5g_bands, n["5g_fdd_bands"], n["5g_tdd_bands"],
        n["5g_fdd_sub6"], n["5g_tdd_sub6"], n.dual_5g, n.dual_sim_5g].some(hasBands) ||
      Number(n["5g_band_count"]) > 0;
  });
};

// A missing network specification is not evidence that a phone is 4G-only.
export const getNetworkGeneration = device => {
  if (has5g(device)) return "5G";
  for (const n of [device?.network, device?.connectivity, device?.specs?.network]) {
    if (!n) continue;
    if ([n, n.network_type, n.network_technology, n.technology, n.supported_networks,
      n.network_support, n.network].some(value => /\b(?:4g|lte)\b/i.test(String(value || ""))) ||
      [n["4g_bands"], n["4g_support"], n["4g_lte"], n.dual_sim_4g, n["4g_volte"]].some(hasBands)) return "4G";
  }
  return "";
};

export const hasIpRating = (d) => {
  const bd = d?.build_design || d?.design || {};
  const raw =
    (bd &&
      typeof bd === "object" &&
      (bd.water_dust_resistance || bd.waterDustResistance)) ||
    d?.water_dust_resistance ||
    "";
  return /\bip\d{2}\b/i.test(String(raw));
};

export const hasAiFeatures = (d) => {
  const buckets = [
    d?.ai_features,
    d?.performance?.ai_features,
    d?.camera?.ai_features,
    d?.camera?.ai_camera_features,
    d?.battery?.ai_features,
    d?.connectivity?.ai_features,
    d?.multimedia?.ai_features,
  ];
  for (const b of buckets) {
    if (!b) continue;
    if (Array.isArray(b) && b.length) return true;
    if (typeof b === "string" && /\bai\b/i.test(b)) return true;
  }
  return false;
};

export const hasEsim = (d) => {
  const explicit = d?.connectivity?.esim ?? d?.connectivity?.eSIM ?? d?.network?.esim ?? d?.network?.esim_supported ?? d?.network?.dual_esim;
  if (explicit != null) return truthySupport(explicit) || /^(?:dual )?e-?sim$/i.test(String(explicit));
  return [d?.network?.sim, d?.network?.sim_type, d?.network?.simType, d?.connectivity?.sim, d?.connectivity?.sim_type, d?.connectivity?.sim_card]
    .some(value => /\be-?sim\b/i.test(String(value)) &&
      !/(?:without|no)\s+e-?sim|e-?sim\s*(?::\s*)?(?:not supported|unsupported|no\b)/i.test(String(value)));
};

export const hasNfc = (d) => {
  const raw = d?.connectivity?.nfc ?? d?.nfc ?? null;
  if (/\b(?:excluding India|except India|not (?:available|supported) in India)\b/i.test(String(raw))) return false;
  return truthySupport(raw) || /^reader\/writer mode/i.test(String(raw));
};

export const hasOis = (d) => {
  return rearLenses(d?.camera).some(lens => {
    const value = lens.ois ?? lens.OIS ?? lens.optical_image_stabilization;
    if (truthySupport(value)) return true;
    const text = String(value ?? lens.stabilization ?? lens.branding ?? "");
    return /\bois\b|optical image stabili[sz]ation/i.test(text) &&
      !/\b(?:no|without|not|unsupported)\b/i.test(text);
  });
};

export const hasPeriscope = d => rearLenses(d?.camera).some(lens => {
  const type = lens.type ?? lens.name ?? lens.lens;
  return (typeof lens.periscope_telephoto === "object" && lens.periscope_telephoto != null) ||
    truthySupport(lens.periscope_telephoto) || /\bperiscope\b/i.test(String(type || ""));
});

export const hasUfs4 = (d) => {
  const raw = d?.performance?.storage_type ?? d?.performance?.storageType ?? "";
  return /ufs\s*4/i.test(String(raw));
};

export const hasLpddr5x = (d) => {
  const raw = d?.performance?.ram_type ?? d?.performance?.ramType ?? "";
  return /lpddr\s*5x/i.test(String(raw));
};

export const hasFingerprint = (d) => {
  const s = d?.sensors ?? d?.specs?.sensors ?? null;
  if (!s) return false;
  const supported = value => !!value && !/^(no\b|false|0|not\b|unsupported|without\b|none|n\/a)/i.test(String(value).trim());
  if (Array.isArray(s)) return s.some(value => hasFingerprint({sensors: value}));
  if (typeof s === "object") {
    return Object.entries(s).some(([key, value]) => /fingerprint/i.test(key) &&
      supported(value?.supported ?? value));
  }
  return supported(s) && /fingerprint/i.test(s) && !/fingerprint.*(?:unsupported|not supported)/i.test(s);
};

export const isGamingPhone = (d) => {
  const processor = String(d?.performance?.processor || d?.performance?.chipset ||
    d?.performance?.cpu?.name || d?.processor || "");
  // A chipset family alone (e.g. MediaTek) is not a gaming specification.
  return /\bgaming\b/i.test([d?.category, d?.name].join(" ")) ||
    (getRefreshRateHz(d) >= 120 &&
      /\b(?:snapdragon\s*8|dimensity\s*[89]\d{3}|exynos\s*2[2-9]\d{2}|(?:apple\s+)?a(?:1[6-9]|2\d)\b)/i.test(processor));
};

export const SMARTPHONE_FEATURE_CATALOG = [
  {
    id: "ai-features",
    name: "AI Features",
    description: "AI tools & assistants",
    icon: FaRobot,
    priority: 100,
    match: hasAiFeatures,
  },
  {
    id: "high-camera",
    name: "High MP Camera",
    description: "50MP+ cameras",
    icon: FaCamera,
    priority: 95,
    match: (d) => (getMaxRearCameraMp(d) || 0) >= 50,
  },
  {
    id: "long-battery",
    name: "Long Battery",
    description: "6000mAh+",
    icon: FaBatteryFull,
    priority: 94,
    match: (d) => (getBatteryMah(d) || 0) >= 6000,
  },
  {
    id: "fast-charging",
    name: "Fast Charge",
    description: "65W+ charging",
    icon: FaBolt,
    priority: 93,
    match: (d) => (getFastChargeWatt(d) || 0) >= 65,
  },
  {
    id: "wireless-charging",
    name: "Wireless Charging",
    description: "Wireless charging",
    icon: FaSignal,
    priority: 90,
    match: hasWirelessCharging,
  },
  {
    id: "amoled",
    name: "AMOLED",
    description: "AMOLED displays",
    icon: FaMobileAlt,
    priority: 92,
    match: (d) =>
      asLower(
        d?.display?.panel || d?.display?.panel_type || d?.display?.type || d?.display || "",
      ).includes("amoled"),
  },
  {
    id: "high-refresh-rate",
    name: "120Hz+",
    description: "Smooth display",
    icon: FaTachometerAlt,
    priority: 91,
    match: (d) => (getRefreshRateHz(d) || 0) >= 120,
  },
  {
    id: "5g",
    name: "5G",
    description: "5G connectivity",
    icon: FaSignal,
    priority: 89,
    match: has5g,
  },
  {
    id: "wifi-7",
    name: "Wi‑Fi 7",
    description: "Latest Wi‑Fi",
    icon: FaWifi,
    priority: 88,
    match: hasWifi7,
  },
  {
    id: "ip-rating",
    name: "IP Rated",
    description: "Listed IP rating",
    icon: FaShieldAlt,
    priority: 87,
    match: hasIpRating,
  },
  {
    id: "high-ram",
    name: "High RAM",
    description: "12GB+ RAM",
    icon: FaMemory,
    priority: 86,
    match: (d) => (getMaxRamGb(d) || 0) >= 12,
  },
  {
    id: "gaming",
    name: "Gaming",
    description: "Gaming models or selected chipsets with 120Hz+ displays",
    icon: FaGamepad,
    priority: 85,
    match: isGamingPhone,
  },
  {
    id: "esim",
    name: "eSIM",
    description: "eSIM support",
    icon: FaMobileAlt,
    priority: 83,
    match: hasEsim,
  },
  {
    id: "nfc",
    name: "NFC",
    description: "Tap to pay",
    icon: FaSignal,
    priority: 82,
    match: hasNfc,
  },
  {
    id: "ois",
    name: "OIS",
    description: "Optical stabilization",
    icon: FaCamera,
    priority: 81,
    match: hasOis,
  },
  {
    id: "periscope",
    name: "Periscope",
    description: "Periscope lens",
    icon: FaCamera,
    priority: 80,
    match: hasPeriscope,
  },
  {
    id: "ufs-4",
    name: "UFS 4.x",
    description: "Fast storage",
    icon: FaMicrochip,
    priority: 79,
    match: hasUfs4,
  },
  {
    id: "lpddr5x",
    name: "LPDDR5X",
    description: "Fast RAM",
    icon: FaMemory,
    priority: 78,
    match: hasLpddr5x,
  },
  {
    id: "fingerprint",
    name: "Fingerprint",
    description: "Fingerprint sensor",
    icon: FaFingerprint,
    priority: 75,
    match: hasFingerprint,
  },
];

export const computePopularSmartphoneFeatures = (
  devices = [],
  { limit = 12 } = {},
) => {
  const arr = Array.isArray(devices) ? devices : [];

  const withCounts = SMARTPHONE_FEATURE_CATALOG.map((def) => {
    let count = 0;
    if (arr.length) {
      for (const d of arr) {
        try {
          if (def.match(d)) count += 1;
        } catch (e) {
          // ignore per-device matcher errors
        }
      }
    }
    return { ...def, count };
  });

  const filtered = arr.length
    ? withCounts.filter((f) => f.count > 0)
    : withCounts;

  const sorted = [...filtered].sort((a, b) => {
    const pd = (b.priority || 0) - (a.priority || 0);
    if (pd) return pd;
    const cd = (b.count || 0) - (a.count || 0);
    if (cd) return cd;
    return String(a.name || "").localeCompare(String(b.name || ""));
  });

  return limit ? sorted.slice(0, limit) : sorted;
};
