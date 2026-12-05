import { generateSlug } from "./slugGenerator";
import { toCanonicalPagePath } from "./publicUrl";

const normalizeCompareName = (value = "") =>
  generateSlug(String(value || "").trim());

const normalizeCompareIdentifier = (value = null) => {
  if (value == null) return "";
  return String(value).trim();
};

const normalizeCompareVariantIndex = (value = 0) => {
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric >= 0 ? numeric : 0;
};

export const isCanonicalComparePath = (pathname = "") => {
  const path = String(pathname || "").replace(/\/+$/g, "") || "/";
  if (path === "/tech/compare") return true;
  const match = path.match(/^\/tech\/compare\/([a-z0-9-]+)$/i);
  if (!match) return false;
  const names = match[1].replace(/-comparison$/i, "").split("-and-");
  return (
    /-comparison$/i.test(match[1]) &&
    names.length >= 2 &&
    names.length <= 3 &&
    names.every((name) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(name))
  );
};

const buildSlugPathFromNames = (names = []) => {
  const parts = (Array.isArray(names) ? names : [])
    .map((name) => normalizeCompareName(name))
    .filter(Boolean);

  if (parts.length < 2 || parts.length > 3) return "";
  return toCanonicalPagePath(`/tech/compare/${parts.join("-and-")}-comparison`);
};

export const buildCanonicalComparePath = ({
  leftName = "",
  rightName = "",
} = {}) => {
  const path = buildSlugPathFromNames([leftName, rightName]);
  return path || toCanonicalPagePath("/tech/compare");
};

export const toCanonicalCompareSlug = normalizeCompareName;

export const buildCanonicalComparePathFromDevices = ({
  devices = [],
  getName = (device) =>
    device?.name ||
    device?.model ||
    device?.title ||
    device?.product_name ||
    "",
  getId = (device) =>
    device?.productId ??
    device?.product_id ??
    device?.id ??
    device?.baseId ??
    device?.model ??
    null,
  getVariantIndex = (device) =>
    device?.variantIndex ?? device?.selectedVariantIndex ?? 0,
} = {}) => {
  const normalizedDevices = Array.isArray(devices) ? devices.filter(Boolean) : [];
  if (normalizedDevices.length === 0) return "/tech/compare";

  const entries = normalizedDevices
    .map((device) => ({
      id: normalizeCompareIdentifier(getId(device)),
      variantIndex: normalizeCompareVariantIndex(getVariantIndex(device)),
      name: getName(device),
    }))
    .filter((entry) => entry.id);

  const canUseSlugOnly =
    entries.length >= 2 &&
    entries.length <= 3 &&
    entries.every((entry) => entry.variantIndex === 0);

  if (canUseSlugOnly) {
    const slugPath = buildSlugPathFromNames(entries.map((entry) => entry.name));
    if (slugPath) return slugPath;
  }

  return toCanonicalPagePath("/tech/compare");
};
