import { comparisonPhones } from "./prerenderCatalog.js";
import { comparisonInsights, productInsights } from "./buyerInsights.js";

const link = ({ path, name }) => ({ path, name });
const links = (heading, items) => ({ heading, items: items.map(link) });
const byPath = (a, b) => a.path.localeCompare(b.path);

function alternatives(device, products) {
  return products.filter((other) => other.phone === device.phone &&
    String(other.id) !== String(device.id) && other.price && device.price)
    .sort((a,b) => Math.abs(a.price - device.price) - Math.abs(b.price - device.price))
    .slice(0, 4);
}

// Preserve the original six links on each device, then distribute uncovered
// comparisons to their least crowded participating phone. Never invent a slug.
export function assignComparisons(comparisons) {
  const byPhone = new Map();
  const covered = new Set();
  for (const entry of comparisons) {
    for (const device of entry.devices) {
      if (!byPhone.has(device.path)) byPhone.set(device.path, []);
      const group = byPhone.get(device.path);
      if (group.length < 6) {
        group.push(entry);
        covered.add(entry.path);
      }
    }
  }
  for (const entry of comparisons.filter((entry) => !covered.has(entry.path))) {
    const choices = entry.devices.map(({path}) => byPhone.get(path));
    choices.sort((a,b) => a.length - b.length);
    choices[0].push(entry);
  }
  return byPhone;
}

function relatedComparisons(entry, comparisons) {
  const related = [];
  for (const other of comparisons) {
    if (entry === other) continue;
    const shared = other.devices.filter((device) => entry.devices.includes(device)).length;
    if (shared) related.push({ ...other, shared });
  }
  return related.sort((a,b) => b.shared - a.shared ||
    Math.abs(a.mean - entry.mean) - Math.abs(b.mean - entry.mean) || byPath(a,b)).slice(0, 3);
}

const standalone = new Map([
  ["/smartphones/upcoming", {
    heading: "Should you wait for a launch?",
    points: [
      { label: "Check the India date", text: "A global announcement may precede local sales. Look for an India sale date, the supported bands and warranty coverage before delaying a purchase." },
      { label: "Check the real cost", text: "Compare the same RAM and storage option with a phone already on sale. Count exchange and card discounts only if you qualify for them." },
    ],
    groups: [links("Phones you can compare now", [
      { name: "Recent launches", path: "/smartphones/filter/new" },
      { name: "Trending phones", path: "/trending/smartphones" },
      { name: "Phone Finder", path: "/tech/phonefinder" },
    ])],
  }],
  ["/networking", {
    heading: "Choosing a home router",
    points: [
      { label: "Coverage", text: "Start with the room where your connection drops. Test beside the router and again in that room. If only the distant room is slow, moving the router or adding a wired access point may help more than a faster internet plan." },
      { label: "Port speed", text: "Check the speed of both the internet port and the wired ports on the router. A 100 Mbps port limits a wired connection even on a faster plan." },
    ],
    groups: [links("Wireless features on devices", [
      { name: "Wi-Fi 7 phones", path: "/smartphones/feature/wifi-7" },
      { name: "Wi-Fi 6 TVs", path: "/tvs/features/wifi-6" },
    ])],
  }],
  ["/trending/networking", {
    heading: "Which network upgrade will help?",
    points: [
      { label: "Video calls", text: "Compare a call over Ethernet with one over Wi-Fi in the same room. If both break up, check upload speed and congestion before buying new equipment." },
      { label: "Streaming", text: "If buffering only affects the TV, test a wired connection or move the access point out of the TV cabinet. Check the TV’s wireless standard before paying for a newer router." },
    ],
    groups: [links("Check compatibility", [
      { name: "Router buying guide", path: "/networking" },
      { name: "TVs with Ethernet", path: "/tvs/features/ethernet" },
    ])],
  }],
]);

// Match a complete model in an article headline. A shared prefix alone can
// refer to a different handset, such as a Pro Max rather than a Pro.
export function mentionedPhones(title, devices) {
  const words = (value) => value.toLowerCase().replace(/\+/g, " plus ").replace(/[^a-z0-9]+/g, " ").trim();
  const headline = " " + words(title) + " ";
  return devices.filter((item) => {
    if (!item.phone) return false;
    const name = words(item.name).replace(/^apple iphone /, "iphone ");
    if (!name.includes(" ") || !/\d/.test(name)) return false;
    const needle = " " + name + " ";
    let index = headline.indexOf(needle);
    while (index >= 0) {
      const tail = headline.slice(index + needle.length);
      if (!/^(?:pro|max|plus|ultra|lite|neo|fe|se|mini|4g|5g|series|family|edge)\b/.test(tail)) return true;
      index = headline.indexOf(needle, index + 1);
    }
    return false;
  });
}

export function buildCatalogGuides({ paths, products, comparisons, collections, brandPath, articles = new Map() }) {
  const indexed = new Set(paths);
  const devices = [...products.values()].filter((device) => indexed.has(device.path));
  const guides = new Map();
  const add = (path, guide) => {
    if (!indexed.has(path)) return;
    const seen = new Set([path]);
    const groups = guide.groups.map(({heading, items}) => ({
      heading,
      items: items.filter((item) => {
        if (!indexed.has(item.path) || seen.has(item.path)) return false;
        seen.add(item.path);
        return true;
      }),
    })).filter((group) => group.items.length);
    if (guide.points.length || groups.length) guides.set(path, { ...guide, groups });
  };

  const pairs = [...comparisons.keys()].filter((path) => indexed.has(path)).map((path) => {
    const models = comparisonPhones(path, products);
    if (!models.length) throw new Error("Missing comparison models for " + path);
    return { path, devices: models, name: models.map((item) => item.name).join(" vs "),
      mean: models.reduce((sum, item) => sum + item.price, 0) / models.length };
  });
  const assigned = assignComparisons(pairs);
  const stories = new Map();
  for (const [path, article] of articles) {
    if (!article.title || !indexed.has(path)) continue;
    const phones = mentionedPhones(article.title, devices);
    if (!phones.length) continue;
    add(path, {
      heading: "Phones in this story",
      points: [],
      groups: [links("Current prices and specifications", phones)],
    });
    for (const phone of phones) {
      if (!stories.has(phone.path)) stories.set(phone.path, []);
      stories.get(phone.path).push({ path, name: article.title });
    }
  }
  for (const item of devices) {
    const categories = [];
    if (item.phone && item.brand) categories.push({ path: brandPath(item.brand), name: item.brand + " phones" });
    for (const [path, matches] of collections) {
      if (!matches.includes(item)) continue;
      const range = path.match(/^\/smartphones\/filter\/(under|above)-(\d+)$/);
      if (range) {
        categories.push({ path, name: "Phones " + range[1] + " ₹" + Number(range[2]).toLocaleString("en-IN") });
        break;
      }
    }
    if (!item.phone) {
      for (const [slug, label] of [["ultra-hd-4k", "4K TVs"], ["dolby-vision", "Dolby Vision TVs"],
        ["google-tv", "Google TVs"], ["high-refresh-rate", "High refresh rate TVs"]]) {
        const path = "/tvs/features/" + slug;
        if (collections.get(path)?.includes(item)) categories.push({ path, name: label });
      }
    }
    const peers = alternatives(item, collections.get(item.category) || devices);
    add(item.path, {
      catalog: true,
      heading: "Buying the " + item.name,
      points: productInsights(item, peers),
      groups: [
        links("Compare " + item.name, assigned.get(item.path) || []),
        links("Closest in price", peers),
        links("Browse similar models", categories),
        links("Related coverage", (stories.get(item.path) || []).slice(0, 3)),
      ],
    });
  }
  for (const pair of pairs) {
    add(pair.path, {
      catalog: true,
      heading: "How to choose between these phones",
      points: comparisonInsights(pair.devices),
      groups: [
        links("Full specifications and prices", pair.devices),
        links("Compare other options", relatedComparisons(pair, pairs)),
      ],
    });
  }
  for (const [path, guide] of standalone) add(path, guide);
  return guides;
}
