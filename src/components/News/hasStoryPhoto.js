// The feed supplies generated SVG artwork when an article has no photo.
export const hasStoryPhoto = (story) => {
  const image = story?.image;
  return Boolean(
    image &&
      !image.startsWith("data:image/svg+xml;charset=UTF-8,") &&
      image !== "/mobilex-favicon.svg" &&
      !["none", "removed", "empty"].includes(
        story.heroImageSource?.toLowerCase(),
      ),
  );
};
