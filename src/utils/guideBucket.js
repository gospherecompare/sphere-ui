// Group related public copy into small lazy bundles without a route manifest.
export function guideBucket(path, count) {
  let index = 0;
  for (const ch of path) index = (index * 31 + ch.charCodeAt(0)) % count;
  return index;
}
