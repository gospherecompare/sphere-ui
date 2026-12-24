import { buildApiUrl } from "./apiUrl";
import { createProductPath } from "./slugGenerator";

export const WELCOME_MESSAGE = {
  id: "welcome",
  role: "assistant",
  title: "Welcome to MobilesX Assistant",
  content:
    "I can help you find and compare smartphones and TVs using the latest product details on MobilesX. Tell me your budget, a feature you need, or choose a category below.",
  suggestions: ["Find a smartphone", "Find a TV"],
};
const CHAT_SESSION_STORAGE_KEY = "mobilesx-chat-session-v1";
const CHAT_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_CHAT_MESSAGES = 40;

const sanitizeChatProduct = (product) => {
  if (!product || typeof product !== "object") return null;
  const id = Number(product.id);
  const name = typeof product.name === "string" ? product.name.trim().slice(0, 160) : "";
  if (!Number.isInteger(id) || id < 1 || !name) return null;

  const productType = product.productType === "tv" ? "tv" : "smartphone";
  const url = createProductPath(productType === "tv" ? "tvs" : "smartphones", name);
  const image = typeof product.image === "string" &&
    (/^https?:\/\//i.test(product.image) || /^\/(?![\\/])/.test(product.image))
    ? product.image.slice(0, 1000)
    : null;
  const price = product.price == null ? null : Number(product.price);

  return {
    id,
    name,
    brand: typeof product.brand === "string" ? product.brand.slice(0, 80) : null,
    productType,
    price: Number.isFinite(price) && price > 0 ? price : null,
    image,
    url,
    specs: Array.isArray(product.specs)
      ? product.specs.slice(0, 3).flatMap((spec) => {
          if (typeof spec?.label !== "string" || typeof spec.value !== "string") return [];
          const label = spec.label.trim().slice(0, 60);
          const value = spec.value.trim().slice(0, 120);
          if (!label || !value || /^false$/i.test(value)) return [];
          return [{ label, value: /^true$/i.test(value) ? label : value }];
        })
      : [],
  };
};

const sanitizeChatMessage = (message) => {
  if (!message || typeof message !== "object" || !["user", "assistant"].includes(message.role)) return null;
  const id = typeof message.id === "string" ? message.id.slice(0, 100) : `stored-${Date.now()}`;
  const storedTime = Number(message.createdAt);
  const content = typeof message.content === "string" ? message.content.slice(0, 3000) : "";
  return {
    id,
    role: message.role,
    createdAt: Number.isFinite(storedTime) && storedTime > 0 ? storedTime : null,
    ...(typeof message.title === "string"
      ? { title: message.title.slice(0, 140) }
      : {}),
    content: message.role === "assistant"
      ? content.replace(/(: | vs )(true|false)\b/gi, (_, prefix, flag) =>
          prefix + (flag.toLowerCase() === "true" ? "Yes" : "No"))
      : content,
    items: Array.isArray(message.items)
      ? message.items.slice(0, 2).map(sanitizeChatProduct).filter(Boolean)
      : [],
    suggestions: Array.isArray(message.suggestions)
      ? message.suggestions.filter((suggestion) => typeof suggestion === "string").slice(0, 6).map((suggestion) => suggestion.slice(0, 120))
      : [],
    comparison: Array.isArray(message.comparison)
      ? message.comparison.slice(0, 2).map(sanitizeChatProduct).filter(Boolean)
      : null,
  };
};

export const sanitizeChatContext = (context, pathname = "/") => {
  const source = context && typeof context === "object" ? context : {};
  const sourceFilters = source.filters && typeof source.filters === "object" ? source.filters : {};
  const filters = {};
  for (const key of ["maxPrice", "minPrice", "minScreenSize"]) {
    if (sourceFilters[key] == null || sourceFilters[key] === "") continue;
    const value = Number(sourceFilters[key]);
    if (Number.isFinite(value) && value >= 0) filters[key] = value;
  }
  for (const key of ["brand", "excludedBrand", "feature"]) {
    if (typeof sourceFilters[key] === "string") filters[key] = sourceFilters[key].slice(0, 80);
  }
  if (["gaming", "camera", "movies"].includes(sourceFilters.useCase)) filters.useCase = sourceFilters.useCase;
  const ids = (value, limit) => Array.isArray(value)
    ? [...new Set(value.map(Number).filter((id) => Number.isInteger(id) && id > 0))].slice(0, limit)
    : [];
  const selectedProductId = Number(source.selectedProductId);

  return {
    domain: ["smartphone", "tv"].includes(source.domain) ? source.domain : categoryFromPath(pathname),
    page: typeof source.page === "string" ? source.page.slice(0, 240) : pathname,
    filters,
    currentResultIds: ids(source.currentResultIds, 12),
    shownProductIds: ids(source.shownProductIds, 50),
    selectedProductId: Number.isInteger(selectedProductId) && selectedProductId > 0 ? selectedProductId : null,
  };
};

const categoryFromPath = (pathname = "") => {
  const path = String(pathname).toLowerCase();
  if (/\/(tvs?|televisions?)(?:\/|$)/.test(path)) return "tv";
  if (/\/(smartphones?|mobiles?)(?:\/|$)/.test(path)) return "smartphone";
  return null;
};

export const removeStoredChatSession = () => {
  try {
    window.localStorage.removeItem(CHAT_SESSION_STORAGE_KEY);
  } catch {
    // Browser storage may be disabled. The in-memory chat can still run.
  }
};

export const readStoredChatSession = (pathname) => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CHAT_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (
      saved?.version !== 1 ||
      !Number.isFinite(saved.expiresAt) ||
      saved.expiresAt <= Date.now()
    ) {
      removeStoredChatSession();
      return null;
    }
    const messages = Array.isArray(saved.messages)
      ? saved.messages.slice(-MAX_CHAT_MESSAGES).map(sanitizeChatMessage).filter(Boolean)
      : [];
    return {
      messages: messages.length ? messages : [WELCOME_MESSAGE],
      context: sanitizeChatContext(saved.context, pathname),
    };
  } catch {
    removeStoredChatSession();
    return null;
  }
};

export const saveChatSession = (messages, context) => {
  const lastActivityAt = messages.at(-1)?.createdAt;
  if (!lastActivityAt) return;
  const expiresAt = lastActivityAt + CHAT_SESSION_TTL_MS;
  try {
    window.localStorage.setItem(CHAT_SESSION_STORAGE_KEY, JSON.stringify({
      version: 1,
      lastActivityAt,
      expiresAt,
      messages: messages.slice(-MAX_CHAT_MESSAGES),
      context,
    }));
  } catch {
    // Browsers with restricted storage can still use the current conversation.
  }
  return expiresAt;
};

export const getRequestContext = (context, pathname, products = [], selectedProductId = null) => {
  // Preserve a category chosen in chat until the visitor changes product pages.
  const domain = products[0]?.productType ||
    (context.page !== pathname && categoryFromPath(pathname)) || context.domain;
  const current = domain === context.domain ? context : {};
  return sanitizeChatContext({
    ...current,
    domain,
    page: pathname,
    ...(products.length ? { currentResultIds: products.map((p) => p.id) } : {}),
    ...(selectedProductId ? { selectedProductId } : {}),
  }, pathname);
};

// TV records use product_name and variants_json. Compare expects a name and variants.
export const getChatCompareDevice = (product, device) => {
  const variants = device?.variants?.length ? device.variants : device?.variants_json;
  const images = device?.images?.length ? device.images : device?.images_json;
  return {
    ...device,
    id: product.id,
    productId: product.id,
    productType: product.productType,
    name: product.name,
    brand: product.brand || device?.brand_name || device?.brand,
    price: product.price,
    variants: variants?.length ? variants : [{ base_price: product.price }],
    images: images?.length ? images : [product.image].filter(Boolean),
    audio: device?.audio ?? device?.audio_json,
    ports: device?.ports ?? device?.ports_json,
  };
};

export const requestChatReply = async (message, context, signal) => {
  const response = await fetch(buildApiUrl("/chat/message"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, context }),
    signal,
  });
  if (!response.ok) {
    const error = new Error("Chat request failed");
    error.status = response.status;
    throw error;
  }

  const payload = await response.json();
  if (typeof payload?.message !== "string" || !payload.message.trim()) {
    throw new Error("Empty chat response");
  }
  const createdAt = Date.now();
  return {
    message: sanitizeChatMessage({
      id: `assistant-${createdAt}`,
      role: "assistant",
      createdAt,
      title: payload.title || "MobilesX Assistant",
      content: payload.message,
      items: payload.items,
      suggestions: payload.suggestions,
      comparison: payload.comparison,
    }),
    context: sanitizeChatContext(payload.context || context, context.page),
  };
};
