import { generateSlug } from "./slugGenerator";
import { comparisonKey, siteComparisonPath } from "./publicUrl";

export const toCanonicalCompareSlug = (value = "") =>
  generateSlug(String(value || "").trim()).replace(/-price-in-india$/i, "");

const deviceId = (item) => String(item.baseId ?? item.productId ?? item.product_id ?? item.id ?? "").trim();
const deviceName = (item) => item.name || item.product_name || item.title || item.model || "";
const variantIndex = (item) => {
  const number = Number(item.selectedVariantIndex ?? item.variantIndex ?? item.selected_variant_index);
  return Number.isSafeInteger(number) && number > 0 ? number : 0;
};

// Keep ambiguous model names reloadable without passing through the ID query builder.
function modelParts(devices, catalogue) {
  const ids = new Map();
  for (const item of [...devices, ...catalogue]) {
    const slug = toCanonicalCompareSlug(deviceName(item));
    const id = deviceId(item);
    if (id) ids.set(slug, ids.has(slug) && ids.get(slug) !== id ? null : id);
  }
  return devices.map((item) => {
    const slug = toCanonicalCompareSlug(deviceName(item));
    if (slug && !slug.includes("-and-") && ids.get(slug) !== null) return slug;
    const id = deviceId(item);
    return /^\d+$/.test(id) ? (slug.replaceAll("-and-", "-") || "device") + "-id-" + id : "";
  });
}

export function comparisonRoutes(paths) {
  const published = new Set(paths);
  const byModels = new Map();
  for (const path of published) {
    const key = comparisonKey(path);
    if (key && !byModels.has(key)) byModels.set(key, path);
  }

  function preferredPath(value) {
    const path = siteComparisonPath(value);
    return byModels.get(comparisonKey(path)) || path;
  }

  function resultPath(devices, catalogue = [], preserveOrder = true) {
    if (devices.length < 2 || devices.length > 4) return "/compare";
    const parts = modelParts(devices, catalogue);
    if (parts.some((part) => !part) || new Set(parts).size !== parts.length) return "/compare";
    // Published URLs win. New comparisons use a stable order regardless of entry point.
    const requested = siteComparisonPath("/compare/" + parts.join("-and-") + "-comparison");
    const publishedPath = byModels.get(comparisonKey(requested));
    const path = publishedPath ||
      siteComparisonPath("/compare/" + [...parts].sort().join("-and-") + "-comparison");
    const routeParts = path.slice("/compare/".length, -"-comparison".length).split("-and-");
    const order = parts.map((part) => routeParts.indexOf(part));
    const variants = devices.map(variantIndex);
    const params = [];
    if ((preserveOrder || variants.some(Boolean)) && order.some((index, i) => index !== i)) {
      params.push("order=" + order.join(","));
    }
    if (variants.some(Boolean)) params.push("variants=" + variants.join(","));
    // Only published results have their own HTML. Keep ad hoc selections on
    // the builder so sharing and reloading them doesn't require a global 200.
    const address = publishedPath || "/compare?models=" + path.slice("/compare/".length);
    return params.length ? address + "#" + params.join("&") : address;
  }

  return { preferredPath, resultPath, isPublished: (path) => published.has(path) };
}

export const compareRoutes = comparisonRoutes((import.meta.env.MX_COMPARE_PATHS || "").split(",").filter(Boolean));
export const preferredComparisonPath = compareRoutes.preferredPath;

export const buildCanonicalComparePath = ({ leftName, rightName, leftId, rightId } = {}) =>
  compareRoutes.resultPath([{ name: leftName, id: leftId }, { name: rightName, id: rightId }], [], false);

export function buildCanonicalComparePathFromDevices({
  devices = [], getName = deviceName, getId = deviceId, getVariantIndex = variantIndex,
} = {}) {
  if (!Array.isArray(devices)) return "/compare";
  const items = devices.filter(Boolean).map((item) => ({
    id: getId(item), name: getName(item), variantIndex: getVariantIndex(item),
  }));
  return compareRoutes.resultPath(items, [], false);
}
