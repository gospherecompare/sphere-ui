import { describe, expect, it } from "vitest";
import {
  buildLaptopListingPath,
  parseLaptopListingPath,
} from "./laptopListingRoutes";

describe("laptop listing routes", () => {
  it("recognizes approved canonical listing paths", () => {
    expect(parseLaptopListingPath("/laptops").canonicalPath).toBe("/laptops");
    expect(parseLaptopListingPath("/laptops/latest").canonicalPath).toBe(
      "/laptops/latest",
    );
    expect(parseLaptopListingPath("/laptops/under-50000").canonicalPath).toBe(
      "/laptops/under-50000",
    );
    expect(parseLaptopListingPath("/laptops/brands/lenovo").canonicalPath).toBe(
      "/laptops/brands/lenovo",
    );
  });

  it("builds the same path used by approved brand and feature links", () => {
    expect(
      buildLaptopListingPath({ brand: "lenovo", feature: "gaming" }),
    ).toBe("/laptops/brands/lenovo/features/gaming");
  });

  it("does not parse retired or malformed listing aliases", () => {
    for (const pathname of [
      "/laptops/brand/lenovo",
      "/laptops/feature/gaming",
      "/laptops/filter/new",
      "/laptops/under-29000",
      "/laptop/brands/lenovo",
    ]) {
      expect(parseLaptopListingPath(pathname), pathname).toBeNull();
    }
  });
});
