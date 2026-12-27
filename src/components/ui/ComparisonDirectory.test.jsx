import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ComparisonDirectory from "./ComparisonDirectory";
import { groupComparisons } from "../../utils/comparisonDirectory";

const entries = [
  { path: "/compare/alpha-and-beta-comparison", names: ["Alpha 12", "Beta 9"], brands: ["Alpha", "Beta"] },
  { path: "/compare/alpha-and-gamma-and-beta-comparison", names: ["Alpha 12", "Gamma 5", "Beta 7"], brands: ["Alpha", "Gamma", "Beta"] },
];

describe("comparison directory", () => {
  it("renders the same links once each with or without client controls", () => {
    for (const interactive of [true, false]) {
      const html = renderToStaticMarkup(<ComparisonDirectory interactive={interactive} entries={entries} />);
      expect([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1])).toEqual(entries.map((item) => item.path));
    }
  });

  it("searches every participating phone regardless of ordering", () => {
    expect(groupComparisons(entries, "BETA 9 vs alpha", "")).toEqual([["Alpha", [entries[0]]]]);
    expect(groupComparisons(entries, "alpha", "Gamma")).toEqual([["Gamma", [entries[1]]]]);
    expect(groupComparisons(entries, "missing", "")).toEqual([]);
  });
});
