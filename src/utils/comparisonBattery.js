const capacityFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const formatCapacity = (number) => capacityFormat.format(Number(number.replace(/,/g, ""))) + " mAh";

function capacityValue(raw) {
  if (typeof raw !== "string" && typeof raw !== "number") return raw;
  const value = String(raw).trim();
  const pair = value.match(/^([\d,]+)\s*mAh\s*typical\s*[;/,]\s*([\d,]+)\s*mAh\s*rated$/i);
  if (pair) return { typical: formatCapacity(pair[1]), rated: formatCapacity(pair[2]) };
  const simple = value.match(/^(\d[\d,]*(?:\.\d+)?)\s*(?:mAh)?$/i);
  return simple ? formatCapacity(simple[1]) : raw;
}

export function comparisonBattery(fields) {
  const result = { ...fields };
  for (const key of ["capacity", "battery_capacity_mah", "capacity_mah", "battery_capacity"]) {
    if (fields[key] == null) continue;
    const capacity = capacityValue(fields[key]);
    if (key !== "capacity" && result.capacity != null && result.capacity !== capacity) continue;
    result.capacity = capacity;
    if (key !== "capacity") delete result[key];
  }
  if (fields.type && (!fields.battery_type || fields.battery_type === fields.type)) {
    result.battery_type = fields.type;
    delete result.type;
  }

  // Wireless and reverse charging have their own power limits. Never fold
  // those figures, conflicting wattages or free-form notes into the main row.
  for (const key of ["wired_charging", "fast_charging", "charging_speed_watt", "fast_charging_watt", "charging_wattage"]) {
    const raw = fields[key];
    if (typeof raw !== "string" && typeof raw !== "number") continue;
    const watts = String(raw).trim().match(/^(\d+(?:\.\d+)?)\s*(W(?:atts?)?)?(?:\s+(.+))?$/i);
    if (!watts || (!watts[2] && !key.includes("watt")) || /wireless|reverse/i.test(raw)) continue;
    const power = Number(watts[1]) + " W";
    const method = watts[3];
    if (result.charging_power && result.charging_power !== power) continue;
    if (method && result.charging_technology && result.charging_technology !== method) continue;
    result.charging_power = power;
    if (method) result.charging_technology = method;
    delete result[key];
  }
  for (const key of ["wireless_charging", "reverse_charging", "reverse_wireless_charging", "charger_in_box"]) {
    const value = fields[key];
    if (value === false || /^(?:no|not supported|false)$/i.test(value)) result[key] = "No";
    else if (value === true || /^(?:yes|supported|true)$/i.test(value)) result[key] = "Yes";
    else if (typeof value === "string") {
      result[key] = value.replace(/(\d)\s*W\b/i, "$1 W");
      if (key === "reverse_charging") result[key] = result[key].replace(/\s+reverse charging$/i, "");
    }
  }
  return result;
}
