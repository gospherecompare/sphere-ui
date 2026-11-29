import { describe, expect, it } from "vitest";
import {
  buildCanonicalComparePath,
  buildCanonicalComparePathFromDevices,
} from "./compareRoutes";

describe("compare canonical routes", () => {
  it("uses the tech compare prefix for the landing and detail pages", () => {
    expect(buildCanonicalComparePath()).toBe("/tech/compare");
    expect(
      buildCanonicalComparePath({
        leftName: "iPhone 17 Pro",
        rightName: "Pixel 10",
      }),
    ).toBe("/tech/compare/iphone-17-pro-and-pixel-10-comparison");
  });

  it("uses the tech compare prefix for device comparisons", () => {
    expect(
      buildCanonicalComparePathFromDevices({
        devices: [
          { id: 1, name: "iPhone 17 Pro" },
          { id: 2, name: "Pixel 10" },
        ],
      }),
    ).toBe("/tech/compare/iphone-17-pro-and-pixel-10-comparison");
  });
});
