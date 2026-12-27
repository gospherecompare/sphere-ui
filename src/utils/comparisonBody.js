function millimetres(number, unit) {
  const scale = unit.toLowerCase() === "cm" ? 10 : 1;
  return Number((Number(number) * scale).toFixed(4)) + " mm";
}

// A semicolon or slash separates finishes. Commas belong to the colour list.
function measurements(source, kind, defaultUnit) {
  if (!source) return null;
  const parts = source.split(/\s*[;/]\s*(?=\d)/);
  const items = [];
  for (const part of parts) {
    const match = part.trim().match(/^(\d+(?:\.\d+)?)\s*(mm|cm|g(?:ms?|rams?)?)?\s*(?:\(([^()]+)\))?$/i);
    if (!match) return null;
    const [, number, unit = defaultUnit, colour = ""] = match;
    if (kind === "weight" ? !/^g/i.test(unit) : !/^(mm|cm)$/i.test(unit)) return null;
    const value = kind === "weight" ? Number(number) + " g" : millimetres(number, unit);
    items.push({ value, colour: colour.trim() });
  }
  return items;
}

// Only split complete phone measurements in height × width × thickness order.
// Keep free text and nonstandard dimensions intact if any part is ambiguous.
export function phoneMeasurements(dimensions, weight) {
  const result = { dimensions, weight: measurements(weight, "weight", "g") ?? weight };
  const match = dimensions?.trim().match(/^(\d+(?:\.\d+)?)\s*(mm|cm)?\s*[x×]\s*(\d+(?:\.\d+)?)\s*(mm|cm)?\s*[x×]\s*(.+)$/i);
  if (!match) return result;
  const [, height, heightUnit, width, widthUnit, depth] = match;
  const sharedUnit = depth.match(/^\d+(?:\.\d+)?\s*(mm|cm)\b/i)?.[1];
  const thickness = measurements(depth, "thickness", sharedUnit);
  if (!thickness || (!sharedUnit && (!heightUnit || !widthUnit))) return result;
  return {
    height: millimetres(height, heightUnit || sharedUnit),
    width: millimetres(width, widthUnit || sharedUnit),
    thickness,
    weight: result.weight,
  };
}
