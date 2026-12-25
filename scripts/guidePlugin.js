import { guideBucket } from "../src/utils/guideBucket.js";

// Lazy chunks contain only the reader-facing copy and links. Keep source
// catalog rows, ranking logic and SEO build machinery out of the browser.
const prefix = "virtual:buying-guides";
const count = 32;

export function guidePlugin(guides) {
  const groups = Array.from({ length: count }, () => ({}));
  for (const [path, guide] of guides) groups[guideBucket(path, count)][path] = guide;
  return {
    name: "mobilesx-buying-guides",
    resolveId(id) {
      if (id === prefix || id.startsWith(prefix + "/")) return "\0" + id;
    },
    load(id) {
      if (id === "\0" + prefix) {
        const loads = groups.map((_, i) => '() => import("' + prefix + '/' + i + '")');
        return "export default [" + loads.join(",") + "];";
      }
      if (id.startsWith("\0" + prefix + "/")) {
        const data = groups[Number(id.split("/").at(-1))];
        if (data) return "export default " + JSON.stringify(data);
      }
    },
  };
}
