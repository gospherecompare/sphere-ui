import { expect, it } from "vitest";
import { renderProductDetails } from "../../scripts/prerenderCatalog.js";
import { displayImage, phoneHeroSize } from "./displayImage.js";

const base = "https://res.cloudinary.com/demo/image/upload/";
const image = base + "v123/phone.webp";

it("limits news photos without trimming their artwork", () => {
  expect(displayImage(image, 320)).toBe(base + "c_limit,w_320,h_320,q_auto,f_auto/v123/phone.webp");
});

it("does not rewrite signed, previously transformed or unrelated photos", () => {
  for (const source of [base + "s--sig--/v123/a.jpg", displayImage(image, 320),
    "/phone.webp", "https://example.org/image/upload/v123/phone.jpg", undefined]) {
    expect(displayImage(source, 800, true)).toBe(source);
  }
});

it("requests the gallery hero immediately and keeps the original as the fallback", () => {
  const device = { category: "/smartphones", name: "Example", image, specs: [], prices: [] };
  const preview = renderProductDetails(device, String);
  expect(preview).toContain('src="' + image + '"');
  expect(preview).toContain('srcset="' + displayImage(image, phoneHeroSize, true) + ' 1x"');
  expect(renderProductDetails({ ...device, category: "/tvs" }, String)).not.toContain("srcset=");
});
