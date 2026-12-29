import { resolveSmartphoneBadgeScore } from "./smartphoneBadgeScore";

export const RECENT_STORAGE_KEY = "hooks_recent_smartphones_v1";
export const TRENDING_PHONES_ENDPOINT = "/public/trending/smartphones/views?limit=12";
export const MOST_SEARCHED_PHONES_ENDPOINT = "/public/most-searched/smartphones?limit=12&days=30";

const PRICE_SEGMENTS = [
  { max: 10_000, label: "Under ₹10,000" },
  { max: 20_000, label: "₹10,000–₹20,000" },
  { max: 30_000, label: "₹20,000–₹30,000" },
  { max: 40_000, label: "₹30,000–₹40,000" },
  { max: 60_000, label: "₹40,000–₹60,000" },
  { max: 100_000, label: "₹60,000–₹1,00,000" },
  { max: Infinity, label: "Above ₹1,00,000" },
];

const priceSegment = (price) =>
  price > 0 ? PRICE_SEGMENTS.find((segment) => price <= segment.max) : null;

const brandKey = (name) => String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");

const getScore = (device) =>
  device?.allow_spec_score === false || device?.allowSpecScore === false
    ? null
    : resolveSmartphoneBadgeScore(device);

const getId = (device) => String(device?.product_id ?? device?.productId ?? device?.id ?? "");

export function indexPhones(devices, getPrice) {
  const phones = new Map();
  for (const device of devices) {
    const id = getId(device);
    const name = device?.name || device?.product_name;
    if (!id || !name || phones.has(id)) continue;
    phones.set(id, {
      id,
      name,
      source: device,
      brand: device.brand || device.brand_name,
      logo: device.brand_logo || device.brand_logo_url,
      image: device.image_url || device.image || device.images?.[0],
      price: getPrice(device),
      score: getScore(device),
    });
  }
  return phones;
}

export function selectPhoneBrands(phones, brands) {
  const brandDetails = new Map(brands.map((brand) => [brandKey(brand.name), brand]));
  const available = new Map();
  for (const { brand, logo } of phones.values()) {
    const key = brandKey(brand);
    if (!key) continue;
    const entry = available.get(key);
    if (entry) {
      entry.count += 1;
      continue;
    }
    const details = brandDetails.get(key);
    available.set(key, {
      name: details?.name || brand,
      logo: details?.logo || logo,
      count: 1,
    });
  }
  return [...available.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 9);
}

export function selectRelatedPhones(phones, device, price) {
  const brand = device?.brand || device?.brand_name;
  const currentBrand = brandKey(brand);
  const currentName = (device?.name || device?.product_name || device?.model || "").trim().toLowerCase();
  const currentId = getId(device);
  const segment = priceSegment(price);
  const score = getScore(device);
  const sameBrand = [];
  const samePrice = [];

  for (const phone of phones.values()) {
    if (
      !(phone.price > 0) ||
      phone.id === currentId ||
      phone.name.trim().toLowerCase() === currentName
    ) continue;
    const sameSegment = segment && priceSegment(phone.price) === segment;
    if (currentBrand && currentBrand === brandKey(phone.brand)) {
      sameBrand.push(phone);
    } else if (sameSegment) {
      samePrice.push(phone);
    }
  }

  // Prefer nearby prices, with a smaller adjustment for comparable spec scores.
  const distance = (phone) => {
    const priceGap = price > 0 ? Math.abs(phone.price - price) / price : 0;
    const scoreGap = score == null || phone.score == null ? 0 : Math.abs(phone.score - score) / 100;
    return priceGap + scoreGap * 0.25;
  };
  const byDistance = (a, b) => distance(a) - distance(b);
  sameBrand.sort((a, b) =>
    Number(priceSegment(b.price) === segment) - Number(priceSegment(a.price) === segment) ||
    byDistance(a, b),
  );
  samePrice.sort(byDistance);

  return {
    brand,
    segment: segment?.label,
    sameBrand: sameBrand.slice(0, 6),
    samePrice: samePrice.slice(0, 6),
  };
}

// Keep the feed's order, but prefer the current starting price over stale snapshots.
export function resolvePhoneCards(items, phones) {
  const cards = new Map();
  for (const item of items) {
    const id = getId(item);
    const phone = phones.get(id);
    const name = item?.name || item?.product_name || phone?.name;
    if (!name || cards.has(id || name)) continue;
    cards.set(id || name, {
      id: id || name,
      name,
      image: item.image || item.image_url || item.images?.[0] || phone?.image,
      price: phone?.price || item.price || item.starting_price,
      score: item.allow_spec_score === false || item.allowSpecScore === false
        ? null
        : phone ? phone.score : getScore(item),
    });
  }
  return [...cards.values()];
}
