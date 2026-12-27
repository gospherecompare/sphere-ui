const isRecord = (value) => value && typeof value === "object" && !Array.isArray(value);
const isName = (value) => typeof value === "string" && value.trim() && !/^n\/?a$/i.test(value.trim());

// Only calculate totals when every cluster has a count and a clock.
// Partial configurations and prose stay exactly as supplied by the catalogue.
export function cpuClusters(value) {
  if (typeof value !== "string") return null;
  const groups = value.split(/\s*\+\s*/).map((part) => {
    const match = part.trim().match(/^(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*GHz(?:\s+([\w.-]+))?$/i);
    if (!match) return null;
    const [, count, speed, model] = match;
    return { count: Number(count), speed: Number(speed), model };
  });
  return groups.every(Boolean) ? groups : null;
}

export function comparisonProcessor(fields) {
  const result = { ...fields };
  const cpu = isRecord(fields.cpu) ? fields.cpu : {};
  const processor = fields.processor;
  if (!result.chipset && isName(processor) && !/\b(?:cpu|cores?|GHz)\b/i.test(processor)) {
    result.chipset = processor;
  }
  if (!result.chipset && isName(cpu.name)) result.chipset = cpu.name;
  if (isName(processor)) {
    if (processor === result.chipset) delete result.processor;
    else if (!result.cpu_model && /\bcpu\b/i.test(processor)) {
      result.cpu_model = processor;
      delete result.processor;
    }
  }

  if (isRecord(fields.cpu)) {
    const keys = {
      configuration: "cpu_configuration", cores: "cpu_cores", name: "cpu_model",
      architecture: "cpu_architecture", process_node: "process_node", max_clock_speed: "max_clock_speed",
    };
    const other = {};
    for (const [key, value] of Object.entries(cpu)) {
      if (value == null || value === "" || (key === "name" && value === result.chipset)) continue;
      const field = keys[key];
      if (field && (result[field] == null || result[field] === value)) result[field] = value;
      else other[key] = value;
    }
    if (Object.keys(other).length) result.cpu = other;
    else delete result.cpu;
  } else if (typeof fields.cpu === "string" && !result.cpu_configuration && /[×x]\s*\d|GHz/i.test(fields.cpu)) {
    result.cpu_configuration = fields.cpu;
    delete result.cpu;
  }

  const groups = cpuClusters(result.cpu_configuration);
  if (groups) {
    result.cpu_cores ??= groups.reduce((sum, group) => sum + group.count, 0);
    result.max_clock_speed ??= Math.max(...groups.map((group) => group.speed)) + " GHz";
    result.cpu_configuration = groups.map(({ count, speed, model }) =>
      [count, "×", speed, "GHz", model].filter(Boolean).join(" "),
    ).join(" + ");
  }
  if (/^octa[- ]?core$/i.test(result.cpu_cores)) result.cpu_cores = 8;
  if (typeof result.max_clock_speed === "string") {
    result.max_clock_speed = result.max_clock_speed.replace(/(\d)\s*ghz\b/i, "$1 GHz");
  }
  if (isRecord(fields.gpu) && isName(fields.gpu.name)) {
    const { name, ...details } = fields.gpu;
    if (!result.gpu_details) {
      result.gpu = name;
      if (Object.keys(details).length) result.gpu_details = details;
    }
  }
  return result;
}
