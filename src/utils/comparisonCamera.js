const aliases = {
  megapixel: "Resolution", megapixels: "Resolution", resolution: "Resolution",
  name: "Lens", lenses: "Lens", pixelsize: "Pixel size", pixel: "Pixel size",
  sensortype: "Sensor",
  ois: "OIS", opticalimagestabilization: "OIS", eis: "EIS",
  electronicimagestabilization: "EIS", fov: "FOV", af: "Autofocus",
  hdr: "HDR", ai: "AI", aifeatures: "AI features",
};

const priority = ["Resolution", "Aperture", "Lens", "Sensor", "OIS", "FOV", "Features"];
const token = (key) => key.toLowerCase().replace(/[^a-z0-9]/g, "");
function title(key) {
  const words = key.replace(/[_-]/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2").trim();
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
}

function text(value) {
  if (value === false) return "No";
  if (value === true) return "Yes";
  const str = String(value ?? "").trim();
  if (/^(n\/?a|null|undefined|not specified|\{\}|\[\])$/i.test(str)) return "";
  return str.replace(/^(\d+(?:\.\d+)?)\s*mp$/i, "$1 MP");
}

// Catalogues supply both { main: {...} } and { cameras: [{ name: "Main", ... }] }.
// Use the lens role and field as the row identity, never the array position alone.
export function cameraFields(values, differencesOnly = false) {
  const rows = new Map();
  function add(index, group, label, raw) {
    const value = text(raw);
    if (!value) return;
    const key = group + ":" + label;
    if (!rows.has(key)) rows.set(key, { key, group, label, values: values.map(() => "") });
    const cells = rows.get(key).values;
    if (!cells[index]) cells[index] = value;
    else if (cells[index] !== value) cells[index] += " · " + value;
  }

  function visit(index, node, group = "", field = "Details") {
    if (Array.isArray(node)) {
      if (node.every((item) => !item || typeof item !== "object")) {
        add(index, group, field, node.map(text).filter(Boolean).join(", "));
        return;
      }
      node.forEach((item, i) => {
        if (!item || typeof item !== "object") return add(index, group, field, item);
        const { name, ...details } = item;
        const lens = text(name) || (field === "Cameras" ? "Camera" : field) + " " + (i + 1);
        if (!Object.keys(details).length) return add(index, group, field, name);
        const role = lensGroup(group, lens);
        if (role === group && !details.lens) add(index, group, "Lens", "Main Camera");
        visit(index, details, role);
      });
      return;
    }
    if (!node || typeof node !== "object") return add(index, group, field, node);
    for (const [key, value] of Object.entries(node)) {
      const label = Object.hasOwn(aliases, token(key)) ? aliases[token(key)] : title(key);
      if (value && typeof value === "object" && !Array.isArray(value)) {
        visit(index, value, lensGroup(group, key));
      } else {
        visit(index, value, group, label);
      }
    }
  }

  function lensGroup(parent, name) {
    const role = token(name).replace(/(camera|lens)$/, "");
    if (role === "main" || role === "primary") return parent;
    const label = /^(depth|macro|telephoto|periscope)$/.test(role) ? title(role)
      : role === "ultrawide" ? "Ultra wide" : title(name);
    return [parent, label].filter(Boolean).join(" · ");
  }

  values.forEach((value, index) => visit(index, value));
  const rank = (label) => priority.includes(label) ? priority.indexOf(label) : priority.length;
  return [...rows.values()]
    .filter((row) => !differencesOnly || row.values.some((v) => v.toLowerCase() !== row.values[0].toLowerCase()))
    .sort((a, b) => a.group.localeCompare(b.group) || rank(a.label) - rank(b.label) || a.label.localeCompare(b.label));
}
