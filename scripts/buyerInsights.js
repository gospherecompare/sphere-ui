const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
});
const money = (price) => rupees.format(price);
const spec = (device, key) => device.specs.find(([name]) => name === key)?.[1];
const point = (label, text) => ({ label, text });
const list = new Intl.ListFormat("en-IN", { type: "conjunction" });
const screenSize = (item) => {
  const value = spec(item, "Screen size")?.match(/^(\d+(?:\.\d+)?)\s*(?:inches|inch|in|″|")$/i);
  return value ? Number(value[1]) : null;
};

// Require a stated unit and an unambiguous value. Do not compare a rated
// minimum with a typical capacity, or treat touch sampling as refresh rate.
function capacity(item) {
  const match = spec(item, "Battery")?.match(/^([\d,]+)\s*mAh(?:\s*\(typical\))?$/i);
  return match ? Number(match[1].replaceAll(",", "")) : null;
}

function refresh(item) {
  const match = spec(item, "Refresh rate")?.match(/^(?:up to\s*|adaptive up to\s*|\d+\s*[-–]\s*)?(\d+)\s*Hz(?:\s*\(adaptive\))?$/i);
  return match ? Number(match[1]) : null;
}

export function storageOptions(item) {
  return (spec(item, "Storage options") || "").split(",").map((text) => {
    const unit = text.trim().match(/^(\d+)\s*(GB|TB)$/i);
    return unit ? { label: unit[1] + " " + unit[2].toUpperCase(),
      size: Number(unit[1]) * (/tb/i.test(unit[2]) ? 1000 : 1) } : null;
  }).filter(Boolean).sort((a, b) => a.size - b.size);
}

function variantAdvice(item) {
  const options = item.prices.filter((entry) => Number.isFinite(entry.amount) && entry.amount > 0)
    .sort((a, b) => a.amount - b.amount);
  const first = options[0];
  if (!first) return null;
  const normalize = (option) => option.replace(/\s/g, "").toLowerCase();
  const second = options.find((row) => normalize(row.option) !== normalize(first.option) &&
    row.amount > first.amount);
  if (!second) return null;
  const delta = money(second.amount - first.amount);
  const unit = item.phone && first.option.includes("/") && second.option.includes("/") ? " (RAM / storage)" : "";
  return point(item.phone ? "Choosing a configuration" : "Size and price",
    "The " + first.option + unit + " version is listed at " + money(first.amount) +
    ". The " + second.option + " version costs " + delta + " more at " + money(second.amount) + ".");
}

function tvAdvice(item) {
  const points = [];
  const size = screenSize(item);
  const panel = spec(item, "Panel");
  const resolution = spec(item, "Resolution");
  const os = spec(item, "Operating system");
  if (size && size >= 20 && size <= 120 && /\b(?:3840\s*[x×]\s*2160|1920\s*[x×]\s*1080|1280\s*[x×]\s*720)\b/i.test(resolution || "")) {
    const height = size * 2.54 / Math.hypot(16, 9) * 9;
    points.push(point("Will it fit?", "A " + size + "-inch 16:9 screen measures about " +
      Math.round(height * 16 / 9) + " cm across and " + Math.round(height) +
      " cm high. Allow extra space for the frame, feet and cables when measuring your cabinet."));
  }
  const rate = refresh(item);
  if (rate) {
    points.push(point("Console use", "The listed refresh rate is " + rate + " Hz" +
      (rate >= 120 ? ". For 120 Hz gaming, check which HDMI ports support that rate at your preferred resolution."
        : ". If 120 Hz console output is essential, check a model that explicitly supports it at your preferred resolution.")));
  }
  if (os) points.push(point("Streaming apps", item.name + " lists " + os +
    ". Check that your preferred streaming services and casting method are supported before choosing this model."));
  if (panel && resolution && points.length < 3) points.push(point("Picture quality",
    "This model lists a " + panel + " panel with " + resolution +
    " resolution. For a bright room, compare reflections and daylight visibility in addition to resolution."));
  return points;
}

function phoneAdvice(item) {
  const points = [];
  const options = storageOptions(item);
  const main = spec(item, "Main camera");
  const processor = spec(item, "Processor");
  const rate = refresh(item);
  const mah = capacity(item);
  const charging = spec(item, "Charging");
  if (options.length) {
    const choices = [...new Set(options.map((option) => option.label))];
    points.push(point("Space for apps and photos", item.name + (choices.length > 1
      ? " is listed with " + list.format(choices) + " storage options. Compare your current storage use with the smallest option before paying for more space."
      : " lists " + choices[0] + " of storage. Check how much space your apps, downloaded media and videos already use before switching.")));
  }
  if (rate && processor) points.push(point("Gaming and scrolling",
    "The " + processor + " is paired with a display rated up to " + rate +
    " Hz. Check frame-rate support in the games you play. The panel limit alone cannot predict sustained frame rates."));
  if (mah) points.push(point("Battery and charging",
    "The battery is listed at " + mah.toLocaleString("en-IN") + " mAh. " +
    (charging && /\d\s*W\b/i.test(charging)
      ? "Listed charging is " + charging + ". Check the required adapter and whether it comes in the box."
      : "For travel, compare charging support as well as capacity. Screen brightness and signal strength affect actual runtime.")));
  if (main && /\d\s*MP\b/i.test(main)) points.push(point("Photography",
    "The main camera is listed as " + main + ". If you shoot indoors, compare low-light samples and check for optical stabilisation before deciding on resolution alone."));
  if (!points.length && processor) points.push(point("Performance",
    item.name + " uses " + processor + ". For demanding apps, compare the RAM and storage of the exact configuration you plan to buy."));
  return points;
}

function priceAlternative(item, peers) {
  if (!item.phone || !(item.price > 0)) return null;
  const neighbour = peers.find((other) => other.price > 0 &&
    Math.abs(other.price - item.price) <= item.price * 0.15 &&
    capacity(other) && capacity(item) && capacity(other) !== capacity(item));
  if (!neighbour) return null;
  const difference = neighbour.price - item.price;
  const gap = capacity(neighbour) - capacity(item);
  const cost = difference === 0 ? "has the same starting price as " :
    "starts " + money(Math.abs(difference)) + (difference < 0 ? " below " : " above ");
  return point("An alternative near this price",
    neighbour.name + " " + cost + item.name + " and lists " +
    Math.abs(gap).toLocaleString("en-IN") + " mAh " + (gap > 0 ? "more" : "less") +
    " battery capacity. Compare the base storage on both models before deciding.");
}

export function productInsights(item, peers = []) {
  return [variantAdvice(item), priceAlternative(item, peers),
    ...(item.phone ? phoneAdvice(item) : tvAdvice(item))].filter(Boolean);
}

function lead(items, measure) {
  const scores = items.map((item) => ({ item, value: measure(item) }));
  if (!scores.every(({value}) => Number.isFinite(value) && value > 0)) return null;
  scores.sort((a,b) => b.value - a.value);
  if (scores[0].value === scores[1].value) return null;
  return scores[0];
}

// A low entry price can be for a different configuration. Match both RAM
// and storage, and compare the lowest listed amount for that exact variant.
function configurationPrices(items) {
  const variants = items.map((item) => {
    const prices = new Map();
    for (const { option, amount } of item.prices) {
      const match = option.match(/^(\d+)\s*GB\s*\/\s*(\d+)\s*(GB|TB)$/i);
      if (!match || !(amount > 0) || !Number.isFinite(amount)) continue;
      const key = match[1] + " GB RAM and " + match[2] + " " + match[3].toUpperCase() + " storage";
      prices.set(key, Math.min(prices.get(key) ?? Infinity, amount));
    }
    return prices;
  });
  const shared = [...variants[0].keys()].filter((key) => variants.every((prices) => prices.has(key)));
  const sum = (key) => variants.reduce((total, prices) => total + prices.get(key), 0);
  const option = shared.sort((a,b) => sum(a) - sum(b))[0];
  if (!option) return null;
  const rows = items.map((item, i) => ({ name: item.name, price: variants[i].get(option) }))
    .sort((a, b) => a.price - b.price);
  const amounts = rows.map((row) => row.name + " at " + money(row.price));
  const difference = rows.at(-1).price - rows[0].price;
  const gap = difference
    ? rows[0].name + " costs " + money(difference) + " less than " + rows.at(-1).name + "."
    : "All models cost the same in this configuration.";
  return point("Same RAM and storage", "With " + option + ", compare " + list.format(amounts) + ". " + gap);
}

export function comparisonInsights(devices) {
  const points = [];
  const sorted = [...devices].sort((a,b) => a.price - b.price);
  const matched = configurationPrices(devices);
  if (sorted.every((item) => item.price > 0)) {
    const first = sorted[0];
    const last = sorted.at(-1);
    const spread = last.price - first.price;
    const prices = sorted.map((item) => {
      const variant = item.prices.find((row) => row.amount === item.price);
      return item.name + " starts at " + money(item.price) + (variant ? " (" + variant.option + ")" : "");
    });
    points.push(point("Starting prices", spread
      ? list.format(prices) + ". The starting prices span " + money(spread) + " across these models."
      : "These phones share a listed starting price of " + money(first.price) + ". Check how much RAM and storage each base model includes."));
  }
  if (matched) points.push(matched);
  const battery = lead(devices, capacity);
  if (battery) points.push(point("Battery capacity",
    battery.item.name + " has the largest listed capacity at " + battery.value.toLocaleString("en-IN") +
    " mAh. Compare battery tests under the same workload before judging which lasts longer."));
  const smooth = lead(devices, refresh);
  if (smooth) points.push(point("Display motion", smooth.item.name +
    " has the highest listed refresh rate at " + smooth.value + " Hz. This matters most for scrolling and games that can use the extra frames."));
  const space = lead(devices, (item) => storageOptions(item).at(-1)?.size);
  if (space) points.push(point("Offline storage", space.item.name + " offers the most listed storage at " +
    storageOptions(space.item).at(-1).label + ". Check the price of that configuration separately from the entry price."));
  const size = lead(devices, screenSize);
  if (size) points.push(point("Screen size", size.item.name + " has the largest display here at " +
    size.value + " inches diagonally. If one-handed use matters, also compare handset width and weight."));
  const chips = devices.map((item) => spec(item, "Processor"));
  if (points.length < 3 && chips.every(Boolean)) {
    points.push(point("Processor", new Set(chips).size === 1
      ? "All models list " + chips[0] + ". Compare RAM, cooling and software support to decide whether the price difference is worthwhile."
      : devices.map((item,i) => item.name + " uses " + chips[i] + ".").join(" ") +
        " For gaming, check sustained frame rates in the same game and graphics settings."));
  }
  return points.slice(0, matched ? 5 : 4);
}
