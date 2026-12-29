// Capture the public markup before createRoot replaces it. A saved page can
// only supply details (or a lookup ID) for its own canonical path.
const product = typeof document === "undefined"
  ? null
  : document.querySelector('#root > main[data-product-prerendered="true"]');
const canonical = product && document.querySelector('link[rel="canonical"]')?.href;
const path = canonical && new URL(canonical).pathname;

export function productSnapshot(pathname) {
  return path === pathname.replace(/\/+$/, "") ? product : null;
}

export function snapshotProductId(pathname) {
  const id = Number(productSnapshot(pathname)?.dataset?.productId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
