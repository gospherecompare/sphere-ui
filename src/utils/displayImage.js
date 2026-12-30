// Only transform original versioned uploads. Signed or already transformed
// images, local assets and third-party URLs must retain their original path.
const upload = /^(https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/)(?=v\d+\/)/;

export function displayImage(source, size, trim = false) {
  if (!source || !Number.isSafeInteger(size) || size < 1) return source;
  const transform = (trim ? "e_trim/" : "") + `c_limit,w_${size},h_${size},q_auto,f_auto/`;
  return source.replace(upload, "$1" + transform);
}

export const phoneHeroSize = 800;
