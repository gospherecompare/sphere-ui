import { isPublishedProduct } from "./publishedProducts";
import { createSmartphoneDetailPath } from "./slugGenerator";
import { lowestPriceFor, safeText } from "../components/Home/homeData";

const nameOf = phone => safeText(phone?.name, phone?.product_name, phone?.model, phone?.title);
const idOf = phone => phone?.product_id ?? phone?.productId ?? phone?.baseId ?? phone?.id;

const indiaDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" });

function day(value) {
  if (!value) return "";
  const raw = String(value).trim();
  const iso = raw.match(/^\d{4}-\d{2}-\d{2}/);
  const parts = raw.match(/^(\d{1,2})[\s/-](\d{1,2})[\s/-](\d{4})$/);
  const key = iso?.[0] || (parts && [parts[3], parts[2].padStart(2, "0"), parts[1].padStart(2, "0")].join("-"));
  if (key) {
    const parsed = new Date(key);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(key) ? key : "";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

const launchDay = phone => day(phone.launch_date || phone.launchDate || phone.release_date || phone.releaseDate);
const saleDay = phone => day(phone.sale_start_date || phone.saleStartDate ||
  phone.predicted_available_date || phone.predictedAvailableDate || phone.sale_date || phone.saleDate);

function unique(phones) {
  const seen = new Set();
  return phones.filter(phone => {
    const name = nameOf(phone);
    if (!name || !isPublishedProduct(phone)) return false;
    const path = createSmartphoneDetailPath(name);
    if (path === "/smartphones" || seen.has(path)) return false;
    seen.add(path);
    return true;
  });
}

export function phoneHighlights({ devices = [], catalog = [], highlights, ranked = [], context,
  today = indiaDay.format(new Date()) }) {
  const rows = Array.isArray(highlights?.highlights) ? highlights.highlights : [];
  const feed = pattern => {
    const row = rows.find(item => pattern.test(item?.label));
    return Array.isArray(row?.phones) ? row.phones : [];
  };
  const byName = new Map();
  const byId = new Map();
  for (const phone of [...devices, ...catalog]) {
    if (!nameOf(phone)) continue;
    byName.set(nameOf(phone).toLowerCase(), phone);
    if (idOf(phone) != null) byId.set(String(idOf(phone)), phone);
  }
  const enrich = items => unique(items.filter(Boolean).map(item => {
    const match = byName.get(nameOf(item).toLowerCase()) || byId.get(String(idOf(item)));
    if (!match || match === item) return item;
    if (!isPublishedProduct(match) || !isPublishedProduct(item)) return null;
    return {
      ...item, ...match,
      name: nameOf(match),
      launch_date: launchDay(match) || launchDay(item),
      images: match.images?.length ? match.images : item.images,
      image: match.image || match.image_url || item.image || item.image_url,
      highlightPrice: lowestPriceFor(match) || lowestPriceFor(item),
    };
  }));

  const isUpcoming = phone =>
    String(phone.render_type || phone.renderType).toLowerCase() === "upcoming" ||
    launchDay(phone) > today || saleDay(phone) > today;
  const inventory = unique([...catalog, ...devices]);
  const future = enrich([
    ...feed(/upcoming|expected/i),
    ...(context === "upcoming" ? devices : []),
    ...inventory.filter(isUpcoming),
  ]);
  const upcomingNames = new Set(future.map(phone => nameOf(phone).toLowerCase()));
  // A catalogue position is neither a popularity signal nor a launch date.
  const trending = enrich(ranked.length ? ranked : feed(/trending|hot/i));
  const latest = enrich([...(context === "latest" ? devices : []), ...feed(/latest|new/i), ...inventory])
    .filter(phone => launchDay(phone) && !isUpcoming(phone) && !upcomingNames.has(nameOf(phone).toLowerCase()))
    .sort((a, b) => launchDay(b).localeCompare(launchDay(a)));
  const select = items => items.slice(0, 5).map(phone => {
    const name = nameOf(phone);
    const upcoming = upcomingNames.has(name.toLowerCase());
    const expected = upcoming || isUpcoming(phone) || phone.price_is_expected || phone.priceIsExpected;
    return {
      id: createSmartphoneDetailPath(name),
      name,
      phone,
      date: upcoming ? saleDay(phone) || launchDay(phone) : launchDay(phone),
      expected,
      price: phone.highlightPrice || lowestPriceFor(phone) ||
        (expected ? lowestPriceFor({ price: phone.expected_price || phone.expectedPrice }) : null),
    };
  });
  return { latest: select(latest), trending: select(trending), upcoming: select(future) };
}
