const MAX_META_DESCRIPTION_LENGTH = 160;
const TRUNCATION_SUFFIX = "...";

export const normalizeMetaDescription = (value) => {
  const description = String(value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (description.length <= MAX_META_DESCRIPTION_LENGTH) return description;

  const excerptLength =
    MAX_META_DESCRIPTION_LENGTH - TRUNCATION_SUFFIX.length;
  const excerpt = description.slice(0, excerptLength);
  const lastSpace = excerpt.lastIndexOf(" ");
  const completeWords = lastSpace > 0 ? excerpt.slice(0, lastSpace) : excerpt;

  return `${completeWords.replace(/[.,;:!?-]+$/, "").trim()}${TRUNCATION_SUFFIX}`;
};
