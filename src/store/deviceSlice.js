import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  DEFAULT_LOCAL_API_BASE_URL,
  DEFAULT_REMOTE_API_BASE_URL,
  resolveApiBaseUrl,
} from "../utils/apiUrl";
import { fetchPublicJson } from "../utils/publicJsonRequest";
import { matchesCanonicalSmartphoneProduct } from "../utils/smartphoneListingRoutes";

const WINDOW_PAYLOAD_KEY = "__HOOKS_PRERENDER_DATA__";

const API_BASE_URL = resolveApiBaseUrl();
const API_BASE_URL_ALIASES = Array.from(
  new Set([API_BASE_URL, DEFAULT_REMOTE_API_BASE_URL]),
);

// Normalization helpers (copied from previous DeviceContext)
const toNumber = (v) => {
  if (v == null || v === "") return null;
  const n = Number(String(v).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : null;
};

const toRetailPrice = (value) => {
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 ? value : null;
  }
  if (value == null || String(value).trim() === "") return null;
  const normalized = String(value)
    .trim()
    .replace(/^(?:₹|rs\.?|inr)\s*/i, "")
    .replace(/\s*(?:inr|rs\.?)$/i, "")
    .replace(/\s*\/\-\s*$/, "")
    .replace(/,/g, "")
    .trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const price = Number(normalized);
  return Number.isFinite(price) && price > 0 ? price : null;
};

const normalizeSensors = (s) => {
  if (s == null) return null;
  if (typeof s === "string") {
    const t = s.trim();
    if (t.startsWith("{") || t.startsWith("[")) {
      try {
        return JSON.parse(t);
      } catch (e) {
        return s;
      }
    }
    return s;
  }
  return s;
};

const normalizeColors = (c) => {
  if (c == null) return [];
  if (Array.isArray(c)) {
    return c
      .map((item) => {
        if (item && typeof item === "object") return item;
        if (typeof item === "string") {
          const t = item.trim();
          if (t === "[object Object]") return null;
          if (t.startsWith("{") || t.startsWith("[")) {
            try {
              return JSON.parse(t);
            } catch (e) {
              return t;
            }
          }
          return t;
        }
        return item;
      })
      .filter(Boolean);
  }
  if (typeof c === "string") {
    const t = c.trim();
    if (t.startsWith("[") || t.startsWith("{")) {
      try {
        const parsed = JSON.parse(t);
        return Array.isArray(parsed) ? parsed : [parsed];
      } catch (e) {
        return [t];
      }
    }
    return [t];
  }
  return [];
};

const normalizeImages = (imgs) => {
  if (imgs == null) return [];
  if (Array.isArray(imgs)) return imgs.filter(Boolean).map(String);
  if (typeof imgs === "string") {
    const t = imgs.trim();
    if (t.startsWith("[") || t.startsWith("{")) {
      try {
        const parsed = JSON.parse(t);
        return Array.isArray(parsed)
          ? parsed.filter(Boolean).map(String)
          : [String(parsed)];
      } catch (e) {
        return [t];
      }
    }
    return [t];
  }
  return [];
};

const normalizeStorePrices = (sp) => {
  if (!Array.isArray(sp)) return [];
  return sp
    .filter(Boolean)
    .map((p) => {
      const price = toRetailPrice(p.price ?? p.amount ?? p.base_price);
      const url = p.url ?? p.link ?? p.url_link ?? null;
      const store = p.store ?? p.store_name ?? p.storeName ?? null;
      const offer = p.offer_text ?? p.offer ?? null;
      const delivery = p.delivery_info ?? p.delivery ?? null;
      return {
        ...p,
        price,
        url,
        store,
        offer,
        delivery,
      };
    })
    .map((p) => ({ ...p }));
};

// Normalize variants to always be an array of objects
const normalizeVariants = (d) => {
  if (!d) return [];
  let v = d.variants ?? d.variant ?? null;

  const makeVariant = (item, idx) => {
    if (item == null) return null;
    let vItem = item;
    if (typeof vItem === "string") {
      const t = vItem.trim();
      if (t.startsWith("[") || t.startsWith("{")) {
        try {
          vItem = JSON.parse(t);
        } catch (e) {
          // leave as string price fallback
          return {
            id: `${d.id}-${idx}`,
            ram: null,
            storage: null,
            base_price: toNumber(t) ?? t,
            store_prices: [],
          };
        }
      } else {
        return {
          id: `${d.id}-${idx}`,
          ram: null,
          storage: null,
          base_price: toNumber(t) ?? t,
          store_prices: [],
        };
      }
    }

    if (Array.isArray(vItem)) {
      return null;
    }

    const id = vItem.id ?? vItem.variant_id ?? `${d.id}-${idx}`;
    const ram = vItem.ram ?? vItem.RAM ?? vItem.memory ?? null;
    const storage =
      vItem.storage ??
      vItem.internal_storage ??
      vItem.storage_capacity ??
      vItem.rom ??
      null;
    const base_price =
      toNumber(vItem.price ?? vItem.base_price ?? vItem.amount) ??
      vItem.price ??
      vItem.base_price ??
      null;
    const variantStorePrices = vItem.store_prices ?? vItem.storePrices;
    const canUseProductStorePrices = !Array.isArray(v) || v.length <= 1;
    const store_prices = normalizeStorePrices(
      variantStorePrices ??
        (canUseProductStorePrices ? d.store_prices : []),
    );

    return { ...vItem, id, ram, storage, base_price, store_prices };
  };

  if (Array.isArray(v)) {
    return v.map((it, i) => makeVariant(it, i)).filter((x) => x != null);
  }

  if (v && typeof v === "object") {
    const single = makeVariant(v, 0);
    return single ? [single] : [];
  }

  // fallback: construct a single variant from top-level fields if available
  const topRam = d.ram ?? d.RAM ?? null;
  const topStorage =
    d.storage ?? d.internal_storage ?? d.storage_capacity ?? null;
  const topPrice = toNumber(d.price) ?? (d.price || null);
  if (topRam || topStorage || topPrice) {
    return [
      {
        id: `${d.id}-0`,
        ram: topRam,
        storage: topStorage,
        base_price: topPrice,
        store_prices: normalizeStorePrices(d.store_prices),
      },
    ];
  }

  return [];
};

const normalizeDate = (d) => {
  if (!d) return null;
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toISOString();
};

const pickArrayFromBody = (body, preferredKeys = []) => {
  if (Array.isArray(body)) return body;
  for (const key of preferredKeys) {
    if (Array.isArray(body?.[key])) {
      return body[key];
    }
  }
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.rows)) return body.rows;
  return [];
};

const normalizeSmartphoneCollection = (body, preferredKeys = []) => {
  const arr = pickArrayFromBody(body, preferredKeys);
  const publishArr = Array.isArray(body?.publish) ? body.publish : [];
  const publishMap = {};
  for (const p of publishArr) {
    publishMap[p.smartphone_id ?? p.product_id ?? p.id] = p;
  }

  return (arr || []).map((d) => {
    const id = d.product_id ?? d.id ?? null;
    const variants = normalizeVariants(d);

    const aggregatedStorePrices = (variants || []).flatMap(
      (v) => v.store_prices || [],
    );

    const priceFromVariants = (variants || []).reduce((acc, v) => {
      const p = toNumber(v.base_price ?? v.price) ?? v.base_price ?? v.price;
      if (p == null) return acc;
      if (acc == null) return p;
      return Math.min(acc, p);
    }, null);

    const price = priceFromVariants ?? toNumber(d.price) ?? d.price ?? null;

    return {
      ...d,
      id,
      product_id: d.product_id ?? d.id ?? null,
      name: d.name ?? d.model ?? null,
      product_type: d.product_type ?? null,
      brand: d.brand_name ?? d.brand ?? null,
      category: d.category ?? null,
      model: d.model ?? d.name ?? null,
      published:
        publishMap[id] != null
          ? !!publishMap[id].published
          : Boolean(d.published ?? d.is_published ?? d.publish ?? false),
      sensors: normalizeSensors(d.sensors),
      colors: normalizeColors(d.colors),
      images: normalizeImages(d.images),
      price,
      store_prices: aggregatedStorePrices,
      launch_date: normalizeDate(d.launch_date),
      created_at: normalizeDate(d.created_at ?? d.createdAt ?? null),
      hook_score: toNumber(d.hook_score) ?? null,
      buyer_intent: toNumber(d.buyer_intent) ?? null,
      trend_velocity: toNumber(d.trend_velocity) ?? null,
      freshness: toNumber(d.freshness) ?? null,
      hook_calculated_at: normalizeDate(d.hook_calculated_at),
      render_type: d.render_type ?? d.renderType ?? null,
      renderType: d.renderType ?? d.render_type ?? null,
      display_status: d.display_status ?? d.displayStatus ?? null,
      displayStatus: d.displayStatus ?? d.display_status ?? null,
      launch_status: d.launch_status ?? d.launchStatus ?? null,
      launchStatus: d.launchStatus ?? d.launch_status ?? null,
      sale_status: d.sale_status ?? d.saleStatus ?? null,
      saleStatus: d.saleStatus ?? d.sale_status ?? null,
      store_stage: d.store_stage ?? d.storeStage ?? null,
      storeStage: d.storeStage ?? d.store_stage ?? null,
      available_date: normalizeDate(
        d.available_date ?? d.availableDate ?? null,
      ),
      availableDate: normalizeDate(d.availableDate ?? d.available_date ?? null),
      available_date_label:
        d.available_date_label ?? d.availableDateLabel ?? null,
      availableDateLabel:
        d.availableDateLabel ?? d.available_date_label ?? null,
      variants,
    };
  });
};

const normalizeSmartphonePage = (body) => ({
  items: normalizeSmartphoneCollection(body, ["new", "smartphones"]),
  pagination:
    body && typeof body === "object" && body.page != null
      ? {
          page: Number(body.page) || 1,
          limit: Number(body.limit) || 20,
          total: Number(body.total) || 0,
          hasNext: Boolean(body.hasNext),
        }
      : null,
});

const normalizeNetworkingCollection = (body, preferredKeys = []) =>
  pickArrayFromBody(body, preferredKeys);

const normalizeLaptopsCollection = (body, preferredKeys = []) => {
  const arr = pickArrayFromBody(body, preferredKeys);
  const toObject = (value) =>
    value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const toArray = (value) => (Array.isArray(value) ? value : []);

  return arr.map((row) => {
    const item =
      row && typeof row === "object" && !Array.isArray(row) ? row : {};
    const basicInfo = toObject(item.basic_info);
    const performance = toObject(item.performance);
    const display = toObject(item.display);
    const memory = toObject(item.memory);
    const storage = toObject(item.storage);
    const battery = toObject(item.battery);
    const multimedia = toObject(item.multimedia);
    const physical = toObject(item.physical);
    const software = toObject(item.software);
    const metadata = toObject(item.metadata);

    const sections =
      item.spec_sections &&
      typeof item.spec_sections === "object" &&
      !Array.isArray(item.spec_sections)
        ? item.spec_sections
        : {};
    const metadataConnectivity = toObject(metadata.connectivity);
    const metadataWarranty = toObject(metadata.warranty);

    const images =
      Array.isArray(item.images) && item.images.length > 0
        ? item.images
        : Array.isArray(metadata.images)
          ? metadata.images
          : Array.isArray(sections.images_json)
            ? sections.images_json
            : [];

    const variants =
      Array.isArray(item.variants) && item.variants.length > 0
        ? item.variants
        : Array.isArray(metadata.variants)
          ? metadata.variants
          : Array.isArray(sections.variants_json)
            ? sections.variants_json
            : [];

    const pickFirstObject = (...values) => {
      for (const v of values) {
        const obj = toObject(v);
        if (Object.keys(obj).length) return obj;
      }
      return {};
    };

    const name = item.name || basicInfo.product_name || basicInfo.title || null;
    const brandName =
      item.brand_name || basicInfo.brand_name || basicInfo.brand || null;
    const productType = item.product_type || basicInfo.product_type || "laptop";
    const model = item.model || basicInfo.model || null;
    const category = item.category || basicInfo.category || null;
    const launchDate = item.launch_date || basicInfo.launch_date || null;
    const colors = toArray(item.colors).length
      ? toArray(item.colors)
      : toArray(basicInfo.colors);

    const cpu = pickFirstObject(item.cpu, performance);
    const connectivity = pickFirstObject(
      item.connectivity,
      metadataConnectivity,
    );
    const warranty = pickFirstObject(item.warranty, metadataWarranty);
    const features = Array.isArray(item.features)
      ? item.features
      : Array.isArray(multimedia.features)
        ? multimedia.features
        : [];

    return {
      ...item,
      name,
      brand_name: brandName,
      product_type: productType,
      model,
      category,
      launch_date: launchDate,
      colors,
      cpu,
      display: pickFirstObject(item.display, display),
      memory: pickFirstObject(item.memory, memory),
      storage: pickFirstObject(item.storage, storage),
      battery: pickFirstObject(item.battery, battery),
      connectivity,
      physical: pickFirstObject(item.physical, physical),
      software: pickFirstObject(item.software, software),
      warranty,
      features,
      created_at: item.created_at || metadata.created_at || null,
      rating: item.rating ?? null,
      images,
      variants,
    };
  });
};

const normalizeHomeAppliancesCollection = (body, preferredKeys = []) =>
  pickArrayFromBody(body, preferredKeys);

const normalizeBrandStatus = (s) => {
  if (typeof s === "boolean") return s;
  if (s === null || typeof s === "undefined") return false;
  const str = String(s).toLowerCase();
  return (
    str === "true" ||
    str === "1" ||
    str === "visible" ||
    str === "active" ||
    str === "yes"
  );
};

const normalizeBrandItem = (c) => {
  const id = c?.id ?? c?.brand_id ?? c?._id ?? null;
  const name = (c?.name ?? c?.brand_name ?? c?.title ?? "") || null;
  const logo =
    c?.logo ?? c?.image ?? c?.logo_url ?? c?.thumbnail ?? c?.logoUrl ?? null;
  const published_products =
    toNumber(
      c?.published_products ??
        c?.published_products_count ??
        c?.products_count ??
        c?.products,
    ) ??
    toNumber(c?.published) ??
    null;
  const slug =
    c?.slug ?? (name ? String(name).toLowerCase().replace(/\s+/g, "-") : null);
  const category = c?.category ?? c?.cat ?? c?.type ?? null;
  const created_at = normalizeDate(c?.created_at ?? c?.createdAt ?? c?.created);

  return {
    id,
    name,
    logo,
    category,
    created_at,
    published_products,
    status: normalizeBrandStatus(
      c?.status ?? c?.is_visible ?? c?.published ?? c?.active ?? true,
    ),
    slug,
    raw: c,
  };
};

const normalizeBrandsCollection = (body, preferredKeys = []) => {
  const arr = pickArrayFromBody(body, preferredKeys);
  const looksLikeCategory = (item) => item && Array.isArray(item.brands);
  if (arr.length > 0 && looksLikeCategory(arr[0])) {
    return arr.map((cat) => ({
      ...cat,
      status: normalizeBrandStatus(cat.status),
      brands: Array.isArray(cat.brands)
        ? cat.brands.map(normalizeBrandItem)
        : [],
    }));
  }

  return arr.map((c) => normalizeBrandItem(c));
};

const normalizeCategoriesCollection = (body, preferredKeys = []) => {
  const rows = pickArrayFromBody(body, preferredKeys);
  return (rows || []).map((c) => ({
    id: c.id ?? c.category_id ?? c.name ?? null,
    name:
      c.name ?? c.title ?? c.product_type ?? String(c.id || "").toLowerCase(),
    product_type: c.product_type ?? c.type ?? null,
    description: c.description ?? null,
    brands: Array.isArray(c.brands) ? c.brands : [],
    raw: c,
  }));
};

const buildPreloadedDeviceState = () => {
  if (typeof window === "undefined") return {};
  const payload = window[WINDOW_PAYLOAD_KEY];
  const byUrl =
    payload && typeof payload === "object" && payload.byUrl
      ? payload.byUrl
      : null;

  if (!byUrl || typeof byUrl !== "object") return {};

  const next = {};
  const readBodyForPath = (path) => {
    for (const baseUrl of API_BASE_URL_ALIASES) {
      const candidates = [
        `${baseUrl}${path}`,
        path === "/smartphones"
          ? `${baseUrl}/smartphones?page=1&limit=20`
          : null,
      ].filter(Boolean);
      for (const url of candidates) {
        if (Object.prototype.hasOwnProperty.call(byUrl, url)) {
          return byUrl[url];
        }
      }
    }
    return undefined;
  };

  try {
    const smartphoneBody = readBodyForPath("/smartphones");
    if (typeof smartphoneBody !== "undefined") {
      const smartphones = normalizeSmartphoneCollection(smartphoneBody, [
        "new",
        "smartphones",
      ]);
      next.smartphone = smartphones;
      next.smartphoneAll = smartphones;
      next.smartphonePagination =
        smartphoneBody &&
        typeof smartphoneBody === "object" &&
        smartphoneBody.page != null
          ? {
              page: Number(smartphoneBody.page) || 1,
              limit: Number(smartphoneBody.limit) || 20,
              total: Number(smartphoneBody.total) || smartphones.length,
              hasNext: Boolean(smartphoneBody.hasNext),
            }
          : null;
      next.loaded = true;
    }
  } catch {
    // Ignore malformed preloaded smartphone payloads.
  }

  try {
    const networkingBody = readBodyForPath("/networking");
    if (typeof networkingBody !== "undefined") {
      next.networking = normalizeNetworkingCollection(networkingBody, [
        "networking",
      ]);
      next.networkingLoaded = true;
    }
  } catch {
    // Ignore malformed preloaded networking payloads.
  }

  try {
    const laptopBody = readBodyForPath("/laptops");
    if (typeof laptopBody !== "undefined") {
      next.laptops = normalizeLaptopsCollection(laptopBody, ["new", "laptops"]);
      next.laptopsLoaded = true;
    }
  } catch {
    // Ignore malformed preloaded laptop payloads.
  }

  try {
    const tvBody = readBodyForPath("/tvs");
    if (typeof tvBody !== "undefined") {
      next.homeAppliances = normalizeHomeAppliancesCollection(tvBody, ["tvs"]);
      next.homeAppliancesLoaded = true;
    }
  } catch {
    // Ignore malformed preloaded TV payloads.
  }

  try {
    const brandBody = readBodyForPath("/brand");
    if (typeof brandBody !== "undefined") {
      next.brands = normalizeBrandsCollection(brandBody, ["brands"]);
      next.brandsLoaded = true;
    }
  } catch {
    // Ignore malformed preloaded brand payloads.
  }

  try {
    const categoryBody = readBodyForPath("/category");
    if (typeof categoryBody !== "undefined") {
      next.categories = normalizeCategoriesCollection(categoryBody, [
        "categories",
      ]);
      next.categoriesLoaded = true;
    }
  } catch {
    // Ignore malformed preloaded category payloads.
  }

  return next;
};

export const fetchSmartphones = createAsyncThunk(
  "device/fetchSmartphones",
  // Accept an optional options object: { feature }
  async (opts = {}, { rejectWithValue, signal }) => {
    try {
      const params = new URLSearchParams();
      if (opts.page != null) params.set("page", String(opts.page));
      if (opts.limit != null) params.set("limit", String(opts.limit));
      if (opts.filters && typeof opts.filters === "object") {
        params.set("filters", JSON.stringify(opts.filters));
      }
      if (opts.search) params.set("search", String(opts.search));
      if (opts.sort) params.set("sort", String(opts.sort));
      if (Array.isArray(opts.popularIds) && opts.popularIds.length) {
        params.set("popularIds", opts.popularIds.join(","));
      }
      const query = params.toString();
      const res = await fetch(
        `${API_BASE_URL}/smartphones${query ? `?${query}` : ""}`,
        { signal },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return normalizeSmartphonePage(data);
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
  {
    condition: (opts, { getState }) => {
      if (opts && opts.force === true) return true;
      const state = getState();
      if (opts?.page && opts.page > 1) return true;
      return !state?.device?.loading && !state?.device?.loaded;
    },
  },
);

// Trending smartphones (DB-driven)
export const fetchTrendingSmartphones = createAsyncThunk(
  "device/fetchTrendingSmartphones",
  async (_, { rejectWithValue }) => {
    try {
      const data = await fetchPublicJson(`${API_BASE_URL}/public/trending/smartphones`);
      return normalizeSmartphoneCollection(data, ["trending", "smartphones"]);
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
);

// New launches - latest products
export const fetchNewLaunchSmartphones = createAsyncThunk(
  "device/fetchNewLaunchSmartphones",
  async (_, { rejectWithValue }) => {
    try {
      const data = await fetchPublicJson(`${API_BASE_URL}/public/new/smartphones`);
      return normalizeSmartphoneCollection(data, ["smartphones", "new"]);
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
);

// Upcoming smartphones - server-filtered launch feed
export const fetchUpcomingSmartphones = createAsyncThunk(
  "device/fetchUpcomingSmartphones",
  async (_, { rejectWithValue }) => {
    try {
      const data = await fetchPublicJson(`${API_BASE_URL}/public/upcoming/smartphones`);
      return normalizeSmartphoneCollection(data, ["upcoming", "smartphones"]);
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
);

export const fetchNetworking = createAsyncThunk(
  "device/fetchNetworking",
  async (opts = {}, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/networking`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      return normalizeNetworkingCollection(body, ["networking"]);
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
  {
    condition: (opts, { getState }) => {
      if (opts && opts.force === true) return true;
      const state = getState();
      return (
        !state?.device?.networkingLoading && !state?.device?.networkingLoaded
      );
    },
  },
);

// Trending networking
export const fetchTrendingNetworking = createAsyncThunk(
  "device/fetchTrendingNetworking",
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(
        "https://api.mobilesx.in/api/public/trending/networking",
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      const arr = Array.isArray(body)
        ? body
        : Array.isArray(body.trending)
          ? body.trending
          : Array.isArray(body.data)
            ? body.data
            : Array.isArray(body.rows)
              ? body.rows
              : [];
      return arr;
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
);

// New launch networking
export const fetchNewLaunchNetworking = createAsyncThunk(
  "device/fetchNewLaunchNetworking",
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(
        "https://api.mobilesx.in/api/public/new/networking",
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      const arr = Array.isArray(body)
        ? body
        : Array.isArray(body.new)
          ? body.new
          : Array.isArray(body.data)
            ? body.data
            : Array.isArray(body.rows)
              ? body.rows
              : [];
      return arr;
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
);

export const fetchLaptops = createAsyncThunk(
  "device/fetchLaptops",
  async (opts = {}, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/laptops`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      return normalizeLaptopsCollection(body, ["new", "laptops"]);
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
  {
    condition: (opts, { getState }) => {
      if (opts && opts.force === true) return true;
      const state = getState();
      return !state?.device?.laptopsLoading && !state?.device?.laptopsLoaded;
    },
  },
);

// Trending laptops
export const fetchTrendingLaptops = createAsyncThunk(
  "device/fetchTrendingLaptops",
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(
        "https://api.mobilesx.in/api/public/trending/laptops",
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      const arr = Array.isArray(body)
        ? body
        : Array.isArray(body.trending)
          ? body.trending
          : Array.isArray(body.laptops)
            ? body.laptops
            : Array.isArray(body.data)
              ? body.data
              : Array.isArray(body.rows)
                ? body.rows
                : [];
      return arr;
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
);

// Latest laptop entries
export const fetchNewLaunchLaptops = createAsyncThunk(
  "device/fetchNewLaunchLaptops",
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(
        "https://api.mobilesx.in/api/public/new/laptops",
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      return normalizeLaptopsCollection(body, ["new", "laptops"]);
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
);

export const fetchHomeAppliances = createAsyncThunk(
  "device/fetchHomeAppliances",
  async (opts = {}, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/tvs`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      return normalizeHomeAppliancesCollection(body, ["tvs"]);
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
  {
    condition: (opts, { getState }) => {
      if (opts && opts.force === true) return true;
      const state = getState();
      return (
        !state?.device?.homeAppliancesLoading &&
        !state?.device?.homeAppliancesLoaded
      );
    },
  },
);

// Trending home appliances
export const fetchTrendingHomeAppliances = createAsyncThunk(
  "device/fetchTrendingHomeAppliances",
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/public/trending/tvs`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      const arr = Array.isArray(body)
        ? body
        : Array.isArray(body.trending)
          ? body.trending
          : Array.isArray(body.data)
            ? body.data
            : Array.isArray(body.rows)
              ? body.rows
              : [];
      return arr;
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
);

// New launch home appliances
export const fetchNewLaunchHomeAppliances = createAsyncThunk(
  "device/fetchNewLaunchHomeAppliances",
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/public/new/tvs`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      const arr = Array.isArray(body)
        ? body
        : Array.isArray(body.new)
          ? body.new
          : Array.isArray(body.data)
            ? body.data
            : Array.isArray(body.rows)
              ? body.rows
              : [];
      return arr;
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
);

export const fetchBrands = createAsyncThunk(
  "device/fetchBrands",
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/brand`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return normalizeBrandsCollection(data, ["brands"]);
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
  {
    condition: (_, { getState }) => {
      const state = getState();
      return !state?.device?.brandsLoading && !state?.device?.brandsLoaded;
    },
  },
);

// Fetch categories (public/admin endpoint). Includes auth token if available.
export const fetchCategories = createAsyncThunk(
  "device/fetchCategories",
  async (_, { rejectWithValue }) => {
    try {
      // Use the public categories endpoint (no auth) to avoid 401 on public site
      const res = await fetch(`${API_BASE_URL}/category`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      return normalizeCategoriesCollection(body, ["categories"]);
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
  {
    condition: (_, { getState }) => {
      const state = getState();
      return (
        !state?.device?.categoriesLoading && !state?.device?.categoriesLoaded
      );
    },
  },
);

// Fetch a single smartphone by ID or canonical route slug.
export const fetchSmartphone = createAsyncThunk(
  "device/fetchSmartphone",
  async (identifier, { rejectWithValue }) => {
    try {
      if (!identifier) throw new Error("Missing identifier");

      const mapSingle = (d) => ({
        ...d,
        sensors: normalizeSensors(d.sensors),
        colors: normalizeColors(d.colors),
        images: normalizeImages(d.images),
        price: toNumber(d.price) ?? (d.price || null),
        store_prices: normalizeStorePrices(d.store_prices),
        launch_date: normalizeDate(d.launch_date),
        created_at: normalizeDate(d.created_at ?? d.createdAt ?? null),
        hook_score: toNumber(d.hook_score ?? d.hookScore) ?? null,
        buyer_intent: toNumber(d.buyer_intent ?? d.buyerIntent) ?? null,
        trend_velocity: toNumber(d.trend_velocity ?? d.trendVelocity) ?? null,
        freshness: toNumber(d.freshness) ?? null,
        hook_calculated_at: normalizeDate(d.hook_calculated_at),
        variants: normalizeVariants(d),
      });

      const routeLookup =
        identifier && typeof identifier === "object"
          ? identifier
          : null;
      const normalizedIdentifier = String(
        routeLookup?.modelSlug ?? identifier,
      ).trim();
      if (!normalizedIdentifier) throw new Error("Missing identifier");
      const numericId = Number(normalizedIdentifier);
      const isNumericId =
        !routeLookup && !Number.isNaN(numericId) && normalizedIdentifier !== "";
      if (!routeLookup && !isNumericId) {
        throw new Error("A canonical route or numeric product ID is required");
      }
      if (routeLookup && (!routeLookup.brandSlug || !routeLookup.modelSlug)) {
        throw new Error("A canonical brand and model route is required");
      }
      const detailUrl = isNumericId
        ? `${API_BASE_URL}/public/product/${encodeURIComponent(normalizedIdentifier)}`
        : `${API_BASE_URL}/public/smartphones/by-brand-and-slug/${encodeURIComponent(routeLookup.brandSlug)}/${encodeURIComponent(normalizedIdentifier)}`;
      let body;
      try {
        body = await fetchPublicJson(detailUrl, { cacheTtlMs: 60_000 });
      } catch (error) {
        if (isNumericId) throw error;
        // Some API deployments lack the canonical brand/model endpoint. This
        // fallback is only reachable from a canonical route and is validated below.
        const compositeSlug = `${routeLookup.brandSlug}-${normalizedIdentifier}`;
        body = await fetchPublicJson(
          `${API_BASE_URL}/public/smartphones/by-slug/${encodeURIComponent(compositeSlug)}`,
          { cacheTtlMs: 60_000 },
        );
      }

      if (!body || !body.id) throw new Error("Invalid product data");
      if (
        routeLookup?.brandSlug &&
        !matchesCanonicalSmartphoneProduct(body, routeLookup)
      ) {
        throw new Error("Smartphone response does not match the requested route");
      }
      return mapSingle(body);
    } catch (err) {
      return rejectWithValue(err.message || String(err));
    }
  },
);

const initialState = {
  categories: [],
  categoriesLoading: false,
  categoriesLoaded: false,
  smartphone: [],
  // always keep the full list available (feature/trending/new pages can set `smartphone`)
  smartphoneAll: [],
  smartphonePagination: null,
  networking: [],
  homeAppliances: [],
  // flat registry for quick lookups by type:id
  devicesById: {},
  brands: [],
  history: [],
  selectedDevice: null,
  smartphoneDetailRequestId: null,
  filters: {
    brand: [],
    priceRange: { min: 0, max: 300000 },
    ram: [],
    storage: [],
    battery: [],
    processor: [],
    network: [],
    refreshRate: [],
    camera: [],
  },
  loading: false,
  error: null,
  loaded: false,
  networkingLoading: false,
  networkingLoaded: false,
  homeAppliancesLoading: false,
  homeAppliancesLoaded: false,
  brandsLoading: false,
  brandsLoaded: false,
  laptops: [],
  laptopsLoading: false,
  laptopsLoaded: false,
  ...buildPreloadedDeviceState(),
};

const deviceSlice = createSlice({
  name: "device",
  initialState,
  reducers: {
    addToHistory(state, action) {
      const payload = action.payload || {};
      const entry = {
        id: payload.id ?? null,
        model: payload.model ?? null,
        timestamp: Date.now(),
      };
      state.history = [...state.history, entry];
    },
    clearHistory(state) {
      state.history = [];
    },
    setFilters(state, action) {
      state.filters = { ...(state.filters || {}), ...(action.payload || {}) };
    },
    selectDeviceById(state, action) {
      const id = action.payload;
      if (id == null) {
        state.selectedDevice = null;
        return;
      }
      const list =
        (state.smartphoneAll && state.smartphoneAll.length
          ? state.smartphoneAll
          : state.smartphone) || [];
      const dev = list.find(
        (s) => String(s.id) === String(id) || String(s.name) === String(id),
      );
      if (dev) {
        state.selectedDevice = dev;
        state.history = [
          ...state.history,
          {
            id: dev.id ?? null,
            model: dev.model ?? null,
            timestamp: Date.now(),
          },
        ];
      } else if (!state.loading) {
        state.selectedDevice = null;
      }
    },
    selectDeviceByModel(state, action) {
      const model = action.payload;
      if (!model) {
        state.selectedDevice = null;
        return;
      }
      const list =
        (state.smartphoneAll && state.smartphoneAll.length
          ? state.smartphoneAll
          : state.smartphone) || [];
      const dev = list.find((s) => String(s.model) === String(model));
      if (dev) {
        state.selectedDevice = dev;
        state.history = [
          ...state.history,
          {
            id: dev.id ?? null,
            model: dev.model ?? null,
            timestamp: Date.now(),
          },
        ];
      } else if (!state.loading) {
        state.selectedDevice = null;
      }
    },
    // Allow registering normalized devices into the store for a given category
    setDevicesForType(state, action) {
      const payload = action.payload || {};
      const type = payload.type || null;
      const devices = Array.isArray(payload.devices) ? payload.devices : [];
      if (!type) return;
      // map known types to state keys
      const keyMap = {
        smartphone: "smartphone",
        smartphones: "smartphone",
        laptop: "laptops",
        laptops: "laptops",
        networking: "networking",
        tv: "homeAppliances",
        tvs: "homeAppliances",
        television: "homeAppliances",
        "home-appliance": "homeAppliances",
        home_appliance: "homeAppliances",
        appliances: "homeAppliances",
        homeappliance: "homeAppliances",
      };
      const key = keyMap[type] || type;
      if (state.hasOwnProperty(key)) {
        const existing = state[key] || [];

        // If lengths differ, replace. Otherwise compare ids to avoid
        // replacing with a new array reference when contents are identical.
        const existingIds = new Set(
          existing.map((d) => d?.id ?? d?.product_id ?? d?.productId),
        );
        const incomingIds = (devices || []).map(
          (d) => d?.id ?? d?.product_id ?? d?.productId,
        );

        const isSame =
          existing.length === incomingIds.length &&
          incomingIds.every((id) => existingIds.has(id));

        if (!isSame) {
          state[key] = devices;
        }
      }
    },
    // set a single device into flat registry by productType and productId
    setDevice(state, action) {
      const payload = action.payload || {};
      const type = payload.productType || payload.type || null;
      const id = payload.productId ?? payload.id ?? null;
      const device = payload.device || payload;
      if (!type || id == null) return;
      const key = `${type}:${String(id)}`;
      state.devicesById = state.devicesById || {};
      state.devicesById[key] = device;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSmartphones.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.smartphoneRequestId = action.meta.requestId;
      })
      .addCase(fetchSmartphones.fulfilled, (state, action) => {
        if (state.smartphoneRequestId !== action.meta.requestId) return;
        const page = action.payload?.items || action.payload || [];
        state.smartphone = page;
        state.smartphoneAll = page;
        state.smartphonePagination = action.payload?.pagination || null;
        state.smartphoneRequestId = null;
        state.loading = false;
        state.loaded = true;
        state.error = null;
      })
      .addCase(fetchSmartphones.rejected, (state, action) => {
        if (state.smartphoneRequestId !== action.meta.requestId) return;
        state.smartphoneRequestId = null;
        state.loading = false;
        state.loaded = true;
        state.error = action.meta.aborted
          ? null
          : action.payload || action.error?.message || String(action.error);
      })
      .addCase(fetchTrendingSmartphones.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTrendingSmartphones.fulfilled, (state, action) => {
        state.smartphone = action.payload || [];
        state.loading = false;
      })
      .addCase(fetchTrendingSmartphones.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload || action.error?.message || String(action.error);
      })
      .addCase(fetchNewLaunchSmartphones.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchNewLaunchSmartphones.fulfilled, (state, action) => {
        state.smartphone = action.payload || [];
        state.loading = false;
      })
      .addCase(fetchNewLaunchSmartphones.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload || action.error?.message || String(action.error);
      })
      .addCase(fetchUpcomingSmartphones.pending, (state) => {
        state.loading = true;
        state.smartphone = [];
        state.error = null;
      })
      .addCase(fetchUpcomingSmartphones.fulfilled, (state, action) => {
        state.smartphone = action.payload || [];
        state.loading = false;
      })
      .addCase(fetchUpcomingSmartphones.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload || action.error?.message || String(action.error);
      })
      .addCase(fetchBrands.pending, (state) => {
        state.brandsLoading = true;
        state.error = null;
      })
      .addCase(fetchBrands.fulfilled, (state, action) => {
        state.brands = action.payload || [];
        state.brandsLoading = false;
        state.brandsLoaded = true;
      })
      .addCase(fetchBrands.rejected, (state, action) => {
        state.brandsLoading = false;
        state.brandsLoaded = true;
        state.error =
          action.payload || action.error?.message || String(action.error);
      });
    // categories
    builder
      .addCase(fetchCategories.pending, (state) => {
        state.categoriesLoading = true;
        state.error = null;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories = action.payload || [];
        state.categoriesLoading = false;
        state.categoriesLoaded = true;
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.categoriesLoading = false;
        state.categoriesLoaded = true;
        state.error =
          action.payload || action.error?.message || String(action.error);
      });
    // networking list
    builder
      .addCase(fetchNetworking.pending, (state) => {
        state.networkingLoading = true;
        state.error = null;
      })
      .addCase(fetchNetworking.fulfilled, (state, action) => {
        state.networking = action.payload || [];
        state.networkingLoading = false;
        state.networkingLoaded = true;
      })
      .addCase(fetchNetworking.rejected, (state, action) => {
        state.networkingLoading = false;
        state.networkingLoaded = true;
        state.error =
          action.payload || action.error?.message || String(action.error);
      });
    // trending/new networking
    builder
      .addCase(fetchTrendingNetworking.pending, (state) => {
        state.networkingLoading = true;
        state.error = null;
      })
      .addCase(fetchTrendingNetworking.fulfilled, (state, action) => {
        state.networking = action.payload || [];
        state.networkingLoading = false;
      })
      .addCase(fetchTrendingNetworking.rejected, (state, action) => {
        state.networkingLoading = false;
        state.error =
          action.payload || action.error?.message || String(action.error);
      })
      .addCase(fetchNewLaunchNetworking.pending, (state) => {
        state.networkingLoading = true;
        state.error = null;
      })
      .addCase(fetchNewLaunchNetworking.fulfilled, (state, action) => {
        state.networking = action.payload || [];
        state.networkingLoading = false;
      })
      .addCase(fetchNewLaunchNetworking.rejected, (state, action) => {
        state.networkingLoading = false;
        state.error =
          action.payload || action.error?.message || String(action.error);
      });
    // home appliances list
    builder
      .addCase(fetchHomeAppliances.pending, (state) => {
        state.homeAppliancesLoading = true;
        state.error = null;
      })
      .addCase(fetchHomeAppliances.fulfilled, (state, action) => {
        state.homeAppliances = action.payload || [];
        state.homeAppliancesLoading = false;
        state.homeAppliancesLoaded = true;
      })
      .addCase(fetchHomeAppliances.rejected, (state, action) => {
        state.homeAppliancesLoading = false;
        state.homeAppliancesLoaded = true;
        state.error =
          action.payload || action.error?.message || String(action.error);
      });
    // trending/new home appliances
    builder
      .addCase(fetchTrendingHomeAppliances.pending, (state) => {
        state.homeAppliancesLoading = true;
        state.error = null;
      })
      .addCase(fetchTrendingHomeAppliances.fulfilled, (state, action) => {
        state.homeAppliances = action.payload || [];
        state.homeAppliancesLoading = false;
      })
      .addCase(fetchTrendingHomeAppliances.rejected, (state, action) => {
        state.homeAppliancesLoading = false;
        state.error =
          action.payload || action.error?.message || String(action.error);
      })
      .addCase(fetchNewLaunchHomeAppliances.pending, (state) => {
        state.homeAppliancesLoading = true;
        state.error = null;
      })
      .addCase(fetchNewLaunchHomeAppliances.fulfilled, (state, action) => {
        state.homeAppliances = action.payload || [];
        state.homeAppliancesLoading = false;
      })
      .addCase(fetchNewLaunchHomeAppliances.rejected, (state, action) => {
        state.homeAppliancesLoading = false;
        state.error =
          action.payload || action.error?.message || String(action.error);
      });
    // laptops list
    builder
      .addCase(fetchLaptops.pending, (state) => {
        state.laptopsLoading = true;
        state.error = null;
      })
      .addCase(fetchLaptops.fulfilled, (state, action) => {
        state.laptops = action.payload || [];
        state.laptopsLoading = false;
        state.laptopsLoaded = true;
      })
      .addCase(fetchLaptops.rejected, (state, action) => {
        state.laptopsLoading = false;
        state.laptopsLoaded = true;
        state.error =
          action.payload || action.error?.message || String(action.error);
      });
    // trending / new laptops
    builder
      .addCase(fetchTrendingLaptops.pending, (state) => {
        state.laptopsLoading = true;
        state.error = null;
      })
      .addCase(fetchTrendingLaptops.fulfilled, (state, action) => {
        state.laptops = action.payload || [];
        state.laptopsLoading = false;
      })
      .addCase(fetchTrendingLaptops.rejected, (state, action) => {
        state.laptopsLoading = false;
        state.error =
          action.payload || action.error?.message || String(action.error);
      })
      .addCase(fetchNewLaunchLaptops.pending, (state) => {
        state.laptopsLoading = true;
        state.error = null;
      })
      .addCase(fetchNewLaunchLaptops.fulfilled, (state, action) => {
        state.laptops = action.payload || [];
        state.laptopsLoading = false;
      })
      .addCase(fetchNewLaunchLaptops.rejected, (state, action) => {
        state.laptopsLoading = false;
        state.error =
          action.payload || action.error?.message || String(action.error);
      });
    // single smartphone fetch handlers
    builder
      .addCase(fetchSmartphone.pending, (state, action) => {
        state.smartphoneDetailRequestId = action.meta.requestId;
        state.selectedDevice = null;
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSmartphone.fulfilled, (state, action) => {
        if (state.smartphoneDetailRequestId !== action.meta.requestId) return;
        // Wrap the single device in a structure that matches what Smartphone.jsx expects
        const device = action.payload;
        state.selectedDevice = {
          smartphones: [device],
          ...device,
        };
        state.smartphoneDetailRequestId = null;
        state.loading = false;
      })
      .addCase(fetchSmartphone.rejected, (state, action) => {
        if (state.smartphoneDetailRequestId !== action.meta.requestId) return;
        state.selectedDevice = null;
        state.smartphoneDetailRequestId = null;
        state.loading = false;
        state.error =
          action.payload || action.error?.message || String(action.error);
      });
  },
});

export const {
  addToHistory,
  clearHistory,
  setFilters,
  selectDeviceById,
  selectDeviceByModel,
  setDevicesForType,
  setDevice,
} = deviceSlice.actions;

export default deviceSlice.reducer;
