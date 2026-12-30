// Product-specific local photos for records with empty galleries. A catalog
// photo always takes precedence. See scripts/product-image-sources.md.
const modelPhotos = new Map([
  ["k-55xr35m2", "sony-k-55xr35m2"],
  ["k-55xr50", "sony-k-55xr50"],
  ["th-50px660dx", "panasonic-th-50px660dx"],
  ["th-65px800dx", "panasonic-th-65px800dx"],
  ["lava virat v1 5g", "lava-virat-v1-5g"],
]);

const photoSizes = {
  "tcl-c6k": [1600, 1200],
  "lava-virat-v1-5g": [624, 832],
  "sony-k-55xr35m2": [400, 400],
  "sony-k-55xr50": [400, 400],
  "panasonic-th-50px660dx": [500, 500],
  "panasonic-th-65px800dx": [390, 390],
};

export function catalogPhotoSize(url) {
  const file = String(url || "").match(/\/asset\/products\/([\w-]+)\.(?:jpg|png)$/)?.[1];
  return photoSizes[file] ?? [];
}

// The manufacturer's image host rejected this catalog image during crawling.
// Match just this file, leaving other models and gallery angles untouched.
export function catalogImageUrl(src) {
  return typeof src === "string" &&
    src.split("?")[0] === "https://aws-obg-image-lb-4.tcl.com/content/dam/brandsite/product/tv/c/c6k/id/1.png"
    ? "/asset/products/tcl-c6k.png" : src;
}

export function catalogPhoto(row) {
  const name = String(row?.product_name || row?.name || "").trim().toLowerCase();
  const model = String(row?.basic_info_json?.model_number || row?.model_number || "").trim().toLowerCase();
  const photo = modelPhotos.get(model) || modelPhotos.get(name) ||
    (/^panasonic th-65px800dx\b/.test(name) && modelPhotos.get("th-65px800dx"));
  return photo ? "/asset/products/" + photo + ".jpg" : "";
}

export function catalogImages(images, row) {
  if (images?.length) return images;
  const photo = catalogPhoto(row);
  return photo ? [photo] : [];
}

export function cheapestVariantIndex(variants, getPrice) {
  let cheapest = Infinity;
  let index = 0;
  variants.forEach((variant, i) => {
    const amount = Number(getPrice(variant));
    if (amount > 0 && amount < cheapest) {
      index = i;
      cheapest = amount;
    }
  });
  return index;
}

export function tvInches(value) {
  const text = String(value ?? "").trim();
  const inches = text.match(/(\d+(?:\.\d+)?)\s*(?:inches|inch|in\b|["″])/i);
  return inches ? Number(inches[1]) : /^\d+(?:\.\d+)?$/.test(text) ? Number(text) : 0;
}

// A boosted game mode, interpolation or an HDMI input is not a panel rate.
export function panelHz(value, size) {
  if (value && typeof value === "object") {
    if (value.native != null) return panelHz(value.native, size);
    const key = Object.keys(value).find(k => tvInches(size) && tvInches(k) === tvInches(size));
    return key ? panelHz(value[key], size) : 0;
  }
  const text = String(value ?? "").trim();
  const native = text.match(/native\s*:?\s*(\d+)|(?:^|\s)(\d+)\s*hz\s*native/i);
  if (native) return Number(native[1] || native[2]);
  if (/^\d+\s*hz\s*(?:dlg|memc|boost|motion|game)/i.test(text)) return 0;
  return Number(text.match(/^(\d+)(?:\s*hz\b|$)/i)?.[1] || 0);
}

export function matchesPanel(feature, size, refresh) {
  if (feature === "large-screen") return tvInches(size) >= 55;
  if (feature === "high-refresh-rate") return panelHz(refresh, size) >= 120;
  return true;
}

export function matchesTvVariant(row, variant, feature) {
  const size = variant?.screen_size || variant?.size || variant?.attributes?.screen_size ||
    variant?.screen_size_value || row.key_specs_json?.screen_size || row.display_json?.screen_size ||
    row.specs?.screenSize;
  const refresh = variant?.refresh_rate || variant?.attributes?.refresh_rate ||
    row.key_specs_json?.refresh_rate || row.display_json?.refresh_rate || row.specs?.refreshRate;
  return matchesPanel(feature, size, refresh);
}
