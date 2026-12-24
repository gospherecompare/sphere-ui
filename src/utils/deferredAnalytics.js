import { buildApiUrl } from "./apiUrl";

const scheduleIdle = (callback) => {
  if (typeof window === "undefined") return;
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(callback, { timeout: 2500 });
    return;
  }
  window.setTimeout(callback, 900);
};

// Unlike sendBeacon, fetch can carry the API's per-page key header.
const sendEvent = (url, body) => {
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
    keepalive: true,
  }).catch(() => {});
};

export const sendDeferredPost = (url, body = {}) => {
  if (url) scheduleIdle(() => sendEvent(url, body));
};

export const trackFeatureClick = (deviceType, featureId) =>
  sendEvent(buildApiUrl("/public/feature-click"), {
    device_type: deviceType,
    feature_id: featureId,
  });

export const trackProductView = (productId) => {
  const pid = Number(productId);
  if (!Number.isInteger(pid) || pid <= 0) return;
  sendEvent(buildApiUrl(`/public/product/${pid}/view`), {});
};

export const sendDeferredProductView = (productId) =>
  scheduleIdle(() => trackProductView(productId));
