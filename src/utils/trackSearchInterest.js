import { buildApiUrl } from "./apiUrl";

const createEventId = () => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export const trackSearchInterest = (payload = {}) => {
  const query = String(payload.query || "").trim();
  if (!query) return;

  try {
    const bodyPayload = { ...payload, query, event_id: payload.event_id || createEventId() };
    const rawProductId = bodyPayload.product_id ?? bodyPayload.productId;
    const productId = Number(rawProductId);
    delete bodyPayload.productId;
    if (Number.isInteger(productId) && productId > 0) {
      bodyPayload.product_id = productId;
    } else {
      delete bodyPayload.product_id;
    }

    const body = JSON.stringify(bodyPayload);
    const endpoint = buildApiUrl("/public/search-interest");
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const queued = navigator.sendBeacon(
        endpoint,
        new Blob([body], { type: "application/json" }),
      );
      if (queued) return;
    }

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      credentials: "omit",
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Search tracking must not delay navigation.
  }
};
