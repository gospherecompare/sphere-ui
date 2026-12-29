import { comparisonKey } from "./publicUrl";
export { compareRoutes, comparisonRoutes } from "./compareRoutes";

export function selectedComparisonSlug(routeSlug, search) {
  if (routeSlug) return routeSlug;
  const params = new URLSearchParams(search);
  const slug = params.get("models");
  if (!slug || params.has("devices") || params.has("add")) return "";
  return comparisonKey("/compare/" + slug) ? slug : "";
}

// Selection preferences never change the set of products or the canonical.
export function restoreComparisonOptions(entries, search, hash = "") {
  const params = new URLSearchParams(comparisonPreferences(search, hash).slice(1));
  const indices = (key) => {
    const value = params.get(key);
    if (!value || !/^\d+(,\d+)*$/.test(value)) return [];
    const list = value.split(",").map(Number);
    return list.length === entries.length && list.every(Number.isSafeInteger) ? list : [];
  };
  const order = indices("order");
  const variants = indices("variants");
  const reorder = new Set(order).size === entries.length && order.every((i) => i < entries.length);
  return entries.map((entry, i) => ({
    ...(reorder ? entries[order[i]] : entry),
    variantIndex: variants[i] ?? entry.variantIndex ?? 0,
  }));
}

export function comparisonPreferences(search, hash = "") {
  const params = new URLSearchParams(search);
  const preferences = new URLSearchParams(hash.replace(/^#/, ""));
  for (const key of ["order", "variants"]) {
    if (preferences.has(key)) params.set(key, preferences.get(key));
  }
  const fields = ["order", "variants"].filter((key) => /^\d+(,\d+)*$/.test(params.get(key)));
  return fields.length ? "#" + fields.map((key) => key + "=" + params.get(key)).join("&") : "";
}
