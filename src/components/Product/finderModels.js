import { normalizeHomeProduct, productRowsFromPayload, uniqueProducts } from "../Home/homeData";
import { createItemListSchema } from "../../utils/schemaGenerators";
import { PHONE_FINDER_PATH } from "../../utils/phoneFinderSeo";

export const FINDER_PAGE_SIZE = 12;

export function finderListJson(models) {
  if (!models.length) return null;
  const schema = createItemListSchema({
    name: "Phone results",
    url: PHONE_FINDER_PATH,
    items: models.map(({ name, path }) => ({ name, url: path })),
  });
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}

export function finderModels(inventory, trending, normalize = normalizeHomeProduct) {
  const ranks = new Map(productRowsFromPayload(trending).map((row, i) => [
    String(row.product_id ?? row.productId ?? row.id), i,
  ]));
  const products = productRowsFromPayload(inventory).map(row => normalize(row))
    .filter(item => item && item.type === "smartphones" && item.raw.render_type !== "upcoming");
  // The sitemap and product page use the first record for each model URL.
  const seen = new Set();
  return uniqueProducts(products).filter(item => {
    if (seen.has(item.path)) return false;
    seen.add(item.path);
    return true;
  })
    .sort((a, b) => (ranks.get(a.id) ?? Infinity) - (ranks.get(b.id) ?? Infinity));
}
