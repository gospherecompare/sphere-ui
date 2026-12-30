import { comparisonPhones } from "./prerenderCatalog.js";
import { PHONE_FINDER_PATH } from "../src/utils/phoneFinderSeo.js";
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

// Each participating phone links back to the same published comparison.
export function assignComparisons(comparisons) {
  const byPhone = new Map();
  for (const entry of comparisons) {
    for (const device of entry.devices) {
      if (!byPhone.has(device.path)) byPhone.set(device.path, []);
      byPhone.get(device.path).push(entry);
    }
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
  ["/smartphones/filter/new", {
    heading: "More ways to find a phone", points: [],
    groups: [links("Explore smartphones", [
      { path: "/smartphones/upcoming", name: "Upcoming phones" },
      { path: "/trending/smartphones", name: "Trending phones" },
      { path: "/compare", name: "Compare phones" },
    ])],
  }],
  ["/tvs/latest", {
    heading: "More TVs to explore", points: [],
    groups: [links("Browse TVs", [
      { path: "/trending/tvs", name: "Trending TVs" },
      { path: "/tvs/features/ultra-hd-4k", name: "4K TVs" },
      { path: "/tvs/features/oled-qled", name: "OLED and QLED TVs" },
    ])],
  }],
  ["/trending/tvs", {
    heading: "More TVs to explore", points: [],
    groups: [links("Browse TVs", [
      { path: "/tvs/latest", name: "Latest TVs" },
      { path: "/tvs/features/gaming", name: "Gaming TVs" },
      { path: "/tvs/features/large-screen", name: "TVs 55 inches and larger" },
    ])],
  }],
  ["/tvs/features/wifi", {
    heading: "Home networking for streaming", points: [],
    groups: [links("Explore connectivity", [
      { path: "/trending/networking", name: "Trending networking devices" },
      { path: "/tvs/features/wifi-6", name: "Wi-Fi 6 TVs" },
      { path: "/tvs/features/ethernet", name: "TVs with Ethernet" },
    ])],
  }],
  ["/smartphones/upcoming", {
    heading: "Should you wait for a launch?",
    points: [
      { label: "Check the India date", text: "A global announcement may precede local sales. Look for an India sale date, the supported bands and warranty coverage before delaying a purchase." },
      { label: "Check the real cost", text: "Compare the same RAM and storage option with a phone already on sale. Count exchange and card discounts only if you qualify for them." },
    ],
    groups: [links("Phones you can compare now", [
      { name: "Recent launches", path: "/smartphones/filter/new" },
      { name: "Trending phones", path: "/trending/smartphones" },
      { name: "Phone Finder", path: PHONE_FINDER_PATH },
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

// Filtered variants can be copies with a different price. Match the product
// path, and only suggest destinations where that product actually appears.
export function productBrowseLinks(devices, collections, label) {
  const result = new Map(devices.map(item => [item.path, []]));
  const ranges = new Map();
  const features = [];
  for (const [path, matches] of collections) {
    const range = path.match(/^\/smartphones\/filter\/(under|above)-(\d+)$/);
    if (range) {
      for (const item of matches) {
        const previous = ranges.get(item.path);
        const limit = range[1] === "above" ? Infinity : Number(range[2]);
        if (!previous || limit < previous.limit) {
          ranges.set(item.path, { path, limit,
            name: "Phones " + range[1] + " ₹" + Number(range[2]).toLocaleString("en-IN") });
        }
      }
    } else if (/^\/smartphones\/brand\/[^/]+\/feature\/5g$/.test(path)) {
      for (const item of matches) {
        if (item.brand) result.get(item.path)?.push({ path, name: item.brand + " 5G phones" });
      }
    } else if (/^\/(smartphones\/feature|tvs\/features)\//.test(path)) {
      const name = label(path);
      if (name) features.push({ path, name, matches });
    }
  }
  // Give niche features (e.g. eARC) space before ubiquitous ones (e.g. USB).
  // Distribute the links across eligible models so each list stays compact.
  const counts = new Map();
  const coreTvFeatures = new Set(["ultra-hd-4k", "dolby-vision", "google-tv", "high-refresh-rate"]);
  for (const { path, name, matches } of features) {
    if (!path.startsWith("/tvs/") || !coreTvFeatures.has(path.split("/").at(-1))) continue;
    for (const item of matches) {
      result.get(item.path)?.push({ path, name });
      counts.set(item.path, (counts.get(item.path) || 0) + 1);
    }
  }
  for (const { path, name, matches } of features.sort((a,b) => a.matches.length - b.matches.length || byPath(a,b))) {
    const eligible = matches.filter(item => result.has(item.path) &&
      !result.get(item.path).some(entry => entry.path === path))
      .sort((a,b) => (counts.get(a.path) || 0) - (counts.get(b.path) || 0) || byPath(a,b));
    const target = Math.max(4, Math.ceil(eligible.length / 6));
    for (const item of eligible.slice(0, target)) {
      const count = counts.get(item.path) || 0;
      if (count >= (item.phone ? 3 : 6)) continue;
      result.get(item.path).push({ path, name });
      counts.set(item.path, count + 1);
    }
  }
  for (const [item, range] of ranges) result.get(item)?.unshift(link(range));
  return result;
}

// Adjacent articles in the same section keep older coverage discoverable
// after it drops out of the live news feed.
export function archiveLinks(articles) {
  const groups = new Map();
  const result = new Map();
  const ordered = [...articles].filter(([, item]) => item.title)
    .map(([path, item]) => ({path, name: item.title, category: item.category,
      time: Date.parse(item.publishedAt) || 0}))
    .sort((a,b) => b.time - a.time || byPath(a,b));
  for (const article of ordered) {
    if (!groups.has(article.category)) groups.set(article.category, []);
    groups.get(article.category).push(article);
  }
  for (const [index, article] of ordered.entries()) {
    const section = groups.get(article.category);
    const i = section.indexOf(article);
    const neighbors = new Set([section[i-1], section[i+1]]);
    // Keep the chronological archive connected across topic boundaries.
    neighbors.add(ordered[index+1]);
    neighbors.add(ordered[index-1]);
    result.set(article.path, [...neighbors].filter(Boolean).map(link));
  }
  return result;
}

export function buildCatalogGuides({ paths, products, comparisons, collections, brandPath, articles = new Map(), featureLabel = () => "" }) {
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
  const archive = archiveLinks([...articles].filter(([path]) => indexed.has(path)));
  for (const [path, article] of articles) {
    if (!article.title || !indexed.has(path)) continue;
    const phones = mentionedPhones(article.title, devices);
    add(path, {
      heading: "Continue reading",
      points: [],
      groups: [links("Phones in this story", phones),
        links("From the news archive", archive.get(path) || [])],
    });
    for (const phone of phones) {
      if (!stories.has(phone.path)) stories.set(phone.path, []);
      stories.get(phone.path).push({ path, name: article.title });
    }
  }
  const browse = productBrowseLinks(devices, collections, featureLabel);
  for (const item of devices) {
    const categories = [];
    if (item.phone && item.brand) categories.push({ path: brandPath(item.brand), name: item.brand + " phones" });
    categories.push(...browse.get(item.path));
    const peers = alternatives(item, collections.get(item.category) || devices);
    const content = item.phone ? {
      phoneLinks: true,
      heading: "Related links for " + item.name,
      points: [],
    } : {
      catalog: true,
      heading: "Buying the " + item.name,
      points: productInsights(item, peers),
    };
    add(item.path, {
      ...content,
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
