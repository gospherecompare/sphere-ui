const normalize = (text) => text.toLowerCase().replace(/[^a-z0-9+]+/g, " ").trim();
export const alphabetic = new Intl.Collator("en-IN", { numeric: true, sensitivity: "base" });

export function groupComparisons(entries, query, brand) {
  const terms = normalize(query).split(" ").filter((term) => term && term !== "vs");
  const groups = new Map();
  for (const entry of entries) {
    if (brand && !entry.brands.includes(brand)) continue;
    const text = normalize([...entry.names, ...entry.brands].join(" "));
    if (!terms.every((term) => text.includes(term))) continue;
    const key = brand || entry.brands[0];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }
  return [...groups].sort(([a], [b]) => alphabetic.compare(a, b));
}
