import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { expect, it } from "vitest";
import ListingPhoneBrowse from "./ListingPhoneBrowse";

const browse = path => renderToStaticMarkup(
  <StaticRouter location={path}>
    <ListingPhoneBrowse brands={[{ name: "Vivo" }, { name: "Oppo" }]} />
  </StaticRouter>,
);

it("keeps five distinct budget choices when the current budget is already selected", () => {
  const html = browse("/smartphones/filter/under-15000");
  expect(html.match(/class="mx-price-link"/g)).toHaveLength(5);
  expect(html).toContain('href="/smartphones/filter/under-50000"');
  expect(html).toContain('href="/smartphones"');
  expect(html).not.toContain('href="/smartphones/filter/under-15000"');
});

it.each(["/smartphones", "/smartphones/filter/new", "/smartphones/brand/vivo", "/smartphones/feature/ois"])(
  "avoids links back to %s and keeps the listing price links",
  path => {
    const html = browse(path);
    expect(html).not.toContain('href="' + path + '"');
    for (const amount of [10000, 15000, 20000, 25000, 30000]) {
      expect(html).toContain('href="/smartphones/filter/under-' + amount + '"');
    }
  },
);
