import { CATALOG_API_BASE_URL } from "./apiUrl.js";

let initialRequest;

async function loadPhone(id) {
  const response = await fetch(
    `${CATALOG_API_BASE_URL}/public/product/${encodeURIComponent(id)}`,
    { signal: AbortSignal.timeout(15000) },
  );
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const phone = await response.json();
  // The public route uses product_id. The phone table has its own id.
  if (!phone?.id || Number(phone.product_id ?? phone.id) !== Number(id)) {
    throw new Error("Invalid product data");
  }
  return phone;
}

// Start only on a direct, prerendered phone visit. The normal Redux request
// consumes this promise once. Navigating or retrying always gets fresh data.
export function prepareInitialPhone(id) {
  if (!Number.isSafeInteger(id) || id <= 0) return;
  const promise = loadPhone(id);
  initialRequest = { id, promise };
  const clear = () => {
    if (initialRequest?.promise === promise) initialRequest = undefined;
  };
  promise.then(() => {
    if (initialRequest?.promise === promise) setTimeout(clear, 5000);
  }, clear);
}

export function requestPhone(id) {
  const pending = initialRequest;
  initialRequest = undefined;
  return pending?.id === Number(id) ? pending.promise : loadPhone(id);
}
