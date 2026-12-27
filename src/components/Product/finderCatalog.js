import { catalogProduct } from "../Home/homeCatalog";
import { finderModels } from "./finderModels";
import { safeText } from "../Home/homeData";
import {
  getBatteryMah, getMaxRamGb, getMaxRearCameraMp, has5g, hasNfc, hasOis,
  hasEsim, hasIpRating,
} from "../../utils/smartphonePopularFeatures";

export const finderDefaults = { min: "", max: "", query: "", brands: [], features: [], ram: 0 };
export const featureLabels = {
  fiveG: "5G", oled: "AMOLED", camera: "50 MP+ camera", battery: "6,000 mAh+",
  smooth: "120 Hz+", ois: "OIS", esim: "eSIM", nfc: "NFC", ip: "IP rating",
};

function specifications(product) {
  const { raw, specs } = product;
  const display = raw.display || raw.display_json || {};
  const panel = safeText(display.panel, display.type, display.panel_type, display.display_type);
  const hz = Number(specs.refresh.match(/(\d+)\s*Hz/gi)?.at(-1)?.match(/\d+/)?.[0] ||
    specs.refresh.match(/(\d+)\s*$/)?.[1]) || null;
  const mah = Number(specs.battery.replace(/,/g, "").match(/\d{3,5}/)?.[0]) || getBatteryMah(raw);
  const rear = raw.camera?.rear_camera;
  const lenses = Array.isArray(rear?.cameras) ? rear.cameras : [];
  const mp = Math.max(getMaxRearCameraMp(raw) || 0, ...lenses.map(lens =>
    parseFloat(lens?.resolution_mp || lens?.resolution) || 0));
  const ram = getMaxRamGb(raw);
  const processor = safeText(specs.processor, raw.performance?.cpu?.name, raw.processor, raw.chipset);
  const features = {
    fiveG: has5g(raw), oled: /amoled/i.test(panel), camera: mp >= 50,
    battery: mah >= 6000, smooth: hz >= 120, ois: hasOis(raw),
    esim: hasEsim(raw), nfc: hasNfc(raw), ip: hasIpRating(raw),
  };
  return { ...product, processor, panel, hz, mah, mp, ram, features };
}

export function finderCatalog(inventory, trending) {
  return finderModels(inventory, trending, catalogProduct).map(specifications);
}

export function filterPhones(phones, filters, sort) {
  const tokens = filters.query.trim().toLowerCase().split(/\s+/);
  const items = phones.filter(phone => {
    if (filters.brands.length && !filters.brands.includes(phone.brand)) return false;
    if (filters.ram && !(phone.ram >= filters.ram)) return false;
    if (!filters.features.every(key => phone.features[key])) return false;
    if (filters.min || filters.max) {
      if (!(phone.price > 0) || phone.price < Number(filters.min)) return false;
      if (filters.max && phone.price > Number(filters.max)) return false;
    }
    const text = [phone.brand, phone.name, phone.processor].join(" ").toLowerCase();
    return tokens.every(token => text.includes(token));
  });
  switch (sort) {
    case "low": return items.sort((a, b) => (a.price || Infinity) - (b.price || Infinity));
    case "high": return items.sort((a, b) => (b.price || 0) - (a.price || 0));
    case "score": return items.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    case "new": return items.sort((a, b) => launch(b) - launch(a));
    default: return items;
  }
}

function launch({ raw }) {
  return Date.parse(raw.launch_date || raw.launchDate || raw.release_date || raw.releaseDate) || 0;
}
