import { catalogImageUrl, catalogPhoto } from "../src/utils/catalogFacts.js";
import { displayImage, phoneHeroSize } from "../src/utils/displayImage.js";
import { comparisonKey, toCanonicalPageUrl, tvSizeVariant } from "../src/utils/publicUrl.js";
import { createBreadcrumbSchema, createProductSchema, createWebPageSchema } from "../src/utils/schemaGenerators.js";

const money = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
});
const label = (value) => {
  if (typeof value !== "string" && typeof value !== "number") return "";
  const text = String(value).trim();
  return /^(?:null|undefined|unknown|n\/a|not set|-)$/i.test(text) ? "" : text;
};
const lowest = (prices) => prices.map(Number)
  .filter((price) => Number.isFinite(price) && price > 0).sort((a, b) => a - b)[0];

const safeImage = (image) => {
  const src = typeof image === "string" ? image : image?.url;
  if (!src || !/^https:\/\//i.test(src)) return "";
  try {
    const resolved = catalogImageUrl(src);
    return resolved === src ? new URL(src).href : toCanonicalPageUrl(resolved);
  } catch { return ""; }
};

function measurement(value, unit) {
  const text = label(value);
  if (!text || /^(0|none|no|false|not available|not applicable|unsupported)$/i.test(text)) return "";
  return /^\d+(?:\.\d+)?$/.test(text) ? text + " " + unit : text;
}

// Some records use separate fields with explicit units. Never treat rated
// capacity as typical capacity, or wireless charging as wired charging.
export function phoneSpecs(row, storage) {
  const display = row.display || {};
  const perf = row.performance || {};
  const battery = row.battery || {};
  const rear = row.camera?.rear_camera || row.camera?.rear;
  const main = rear?.main || rear?.main_camera;
  const selfie = row.camera?.front_camera || row.camera?.front;
  const capacity = label(battery.capacity?.typical) || label(battery.capacity)
    || battery.capacity_typical_mah || battery.capacity_mah;
  const wired = label(battery.wired_charging) || label(battery.charging_power?.wired)
    || label(battery.charging_power) || label(battery.fast_charging);
  return [
    ["Processor", label(perf.chipset) || label(perf.processor) || perf.processor?.name],
    ["Screen size", label(display.size) || label(display.screen_size) || measurement(display.size_inches, "inches")],
    ["Display", label(display.type) || label(display.display_type) || label(display.panel) || display.panel_type || display.display_technology],
    ["Resolution", display.resolution],
    ["Refresh rate", label(display.refresh_rate) || measurement(display.refresh_rate_hz, "Hz")],
    ["Main camera", label(main?.name) || measurement(main?.resolution, "MP")],
    ["Front camera", measurement(selfie?.resolution, "MP")],
    ["Storage options", storage],
    ["Battery", measurement(capacity, "mAh")],
    ["Charging", measurement(wired, "W")],
    ["Network", row.network?.network_support || row.network?.network_type],
    ["Graphics", perf.gpu],
    ["Operating system", perf.operating_system],
  ].map(([key, value]) => [key, label(value)]).filter(([, value]) => value);
}

// A retained comparison must map in full to distinct published smartphones.
// Earlier paths win so a ranking change never reverses an existing canonical.
export function planComparisonRoutes(paths, products) {
  const preferred = new Map();
  const aliases = new Map();
  for (const path of paths) {
    const key = comparisonKey(path);
    if (!key || !comparisonPhones(path, products).length) continue;
    if (!preferred.has(key)) preferred.set(key, path);
    else if (preferred.get(key) !== path) aliases.set(path, preferred.get(key));
  }
  return { paths: [...preferred.values()], aliases };
}

// Never infer a different model from a partial match or truncate a long slug.
export function comparisonPhones(path, products) {
  const slug = path.match(/^\/compare\/([a-z0-9-]+)-comparison$/)?.[1];
  if (!slug) return [];
  const parts = slug.split("-and-");
  if (parts.length < 2 || parts.length > 3 || parts.some((part) => !part)) return [];
  const devices = parts.map((part) => products.get("/smartphones/" + part + "-price-in-india"));
  if (!devices.every((device) => device?.phone && device.id && device.name)) return [];
  return new Set(devices.map((device) => String(device.id))).size === parts.length ? devices : [];
}

export function comparisonPriceSummary(items) {
  const sorted = items.map((item) => ({
    name: label(item.product_name || item.name), price: Number(item.best_price),
  })).sort((a, b) => a.price - b.price);
  if (sorted.length < 2 || sorted.some(({ name, price }) =>
    !name || !Number.isFinite(price) || price <= 0)) return "";
  const first = sorted[0];
  const last = sorted.at(-1);
  if (first.price === last.price) {
    return sorted.map((item) => item.name).join(" and ") + " are each listed at " + money.format(first.price) + ".";
  }
  return sorted.slice(1).map(({ name, price }) => price === first.price
    ? name + " and " + first.name + " are both listed at " + money.format(price) + "."
    : name + " is listed at " + money.format(price) + ", " +
      money.format(price - first.price) + " more than " + first.name + ".").join(" ");
}

// Extract only the facts that are also presented in the public catalog.
export function describeProduct(row, path) {
  const phone = path.startsWith("/smartphones/");
  const variants = (phone ? row.variants : row.variants_json) || [];
  const name = label(row.name || row.product_name);
  const brand = label(row.brand_name || row.brand);
  const tv = row.key_specs_json || {};
  const screen = label(variants[0]?.screen_size || tv.screen_size);
  const fallbackPhoto = catalogPhoto(row);
  const image = [...(row.images || []), ...(row.images_json || []),
    ...variants.flatMap((variant) => variant.images || [])].map(safeImage).find(Boolean) ||
    (fallbackPhoto ? toCanonicalPageUrl(fallbackPhoto) : "");
  const storage = [...new Set(variants.map((v) => label(v.storage)).filter(Boolean))].join(", ");
  const specs = phone ? phoneSpecs(row, storage) : [
    ["Screen size", screen],
    ["Panel", tv.panel_type || row.display_json?.panel_type],
    ["Resolution", tv.resolution || row.display_json?.resolution],
    ["Refresh rate", tv.refresh_rate || row.display_json?.refresh_rate],
    ["Operating system", tv.operating_system || row.smart_tv_json?.operating_system],
    ["Audio output", tv.audio_output || row.audio_json?.output_power],
    ["Processor", row.video_engine_json?.processor],
    ["Model", row.basic_info_json?.model_number || row.model],
  ].map(([key, value]) => [key, label(value)]).filter(([, value]) => value);
  const variantPrices = variants.map((variant) => {
    const option = phone
      ? [label(variant.ram), label(variant.storage)].filter(Boolean).join(" / ")
      : label(variant.screen_size);
    const amount = lowest((variant.store_prices || []).map((offer) => offer.price))
      ?? lowest([variant.base_price]);
    return { option, amount };
  });
  const prices = variantPrices.filter(({option, amount}) => option && amount);
  const price = lowest(variantPrices.map(v => v.amount)) ?? lowest([row.best_price, row.price]);
  return { name, path, brand, price, image, specs, prices, phone, id: row.product_id,
    category: phone ? "/smartphones" : "/tvs", label: phone ? "Smartphones" : "TVs" };
}

export function sizeSpecificTv(row, baseSlug, requestedSlug) {
  const index = tvSizeVariant(requestedSlug, baseSlug, row.variants_json);
  if (index < 0) return null;
  const variant = row.variants_json[index];
  return {
    ...row, product_name: `${row.product_name} (${variant.screen_size})`,
    variants_json: [variant], images_json: variant.images || [],
  };
}

export function deviceSchemas(device, seo) {
  const { name, path, brand, price, image, specs } = device;
  const url = toCanonicalPageUrl(path);
  const schema = createProductSchema({
    name, description: seo.description, url, brand, price,
    // A listed price alone doesn't establish stock or purchase availability.
    availability: null,
  });
  if (image) schema.image = image;
  if (specs.length) {
    schema.additionalProperty = specs.map(([name, value]) => ({
      "@type": "PropertyValue", name, value,
    }));
  }
  return [
    createWebPageSchema({ name: seo.title, description: seo.description, url }),
    createBreadcrumbSchema([
      { label: "Home", url: "/" },
      { label: device.label, url: device.category },
      { label: name, url },
    ]),
    schema,
  ];
}

export function renderProductDetails(device, escape) {
  const { name, brand, price, image, specs, prices } = device;
  // Match the gallery's first request so the browser can reuse the preview.
  const hero = device.category === "/smartphones" ? displayImage(image, phoneHeroSize, true) : image;
  const candidate = hero !== image ? ` srcset="${escape(hero)} 1x"` : "";
  const rows = (brand ? [["Brand", brand], ...specs] : specs).map(([key, value]) =>
    `<div><dt>${escape(key)}</dt><dd>${escape(value)}</dd></div>`,
  ).join("");
  const options = [...new Set(prices.map(({ option, amount }) =>
    `<li>${escape(option)} <strong>${money.format(amount)}</strong></li>`,
  ))];
  return `<div class="mx-preview-overview${image ? "" : " is-text"}">
    ${image ? `<div class="mx-preview-image"><img src="${escape(image)}"${candidate} alt="${escape(name)}" width="300" height="300" fetchpriority="high"></div>` : ""}
    <header>
      <h1>${escape(name)}</h1>
      ${price ? `<p>${options.length > 1 ? "<small>From</small> " : ""}${money.format(price)}</p>` : ""}
    </header>
    ${options.length > 1 ? `<section class="mx-preview-options"><h2>Variants and prices</h2><ul>${options.join("")}</ul></section>` : ""}
    ${rows ? `<section class="mx-preview-specs"><h2>Key specifications</h2><dl>${rows}</dl></section>` : ""}
  </div>`;
}

export function renderLinks(title, items, escape) {
  if (!items.length) return "";
  const links = items.map(({path, name, price}) =>
    `<li><a class="font-semibold text-blue-700" href="${escape(path)}">${escape(name)}</a>${price ? ` · ${money.format(price)}` : ""}</li>`,
  );
  return `<section class="mx-auto max-w-[1280px] px-4 py-6"><h2 class="mb-3 text-xl font-bold">${escape(title)}</h2><ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${links.join("")}</ul></section>`;
}
