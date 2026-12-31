import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { expect, it } from "vitest";
import MobilePhoneHighlights from "./MobilePhoneHighlights";

function renderHighlights(path, context, overrides = {}) {
  const phones = [{ name: "Phone Alpha", launch_date: "2022-11-03", price: 15000, ...overrides }];
  return renderToStaticMarkup(
    <StaticRouter location={path}>
      <MobilePhoneHighlights devices={phones} context={context}
        initialHighlights={{ highlights: [{ label: "Trending Phones", phones }] }} />
    </StaticRouter>,
  );
}

it("shows the catalogue score only when permitted and keeps trending ranks distinct", () => {
  const render = overrides => renderHighlights("/smartphones/filter/new", "latest", overrides);
  const html = render({ allow_spec_score: true, spec_score: 88.6 });
  expect(html.match(/aria-label="MobilesX score 89 out of 100"/g)).toHaveLength(1);
  expect(html).toContain(">#1</span>");
  expect(html).toContain("View specs");
  expect(render({ allowSpecScore: false, specScore: 88 })).not.toContain("mxp-score");
  expect(render({ spec_score: 88 })).not.toContain("mxp-score");
  expect(render({ allow_spec_score: true })).not.toContain("mxp-score");
});

it("keeps the Phone Finder heading and sends visitors to the catalogue", () => {
  const html = renderHighlights("/phonefinder");
  expect(html).toContain("Mobile Phone Highlights in India");
  expect(html).toContain('href="/smartphones"');
  expect(html).not.toContain('href="/phonefinder"');
});

it("opens Latest on the latest listing and keeps discovery links crawlable", () => {
  const html = renderHighlights("/smartphones/filter/new", "latest");
  expect(html).toMatch(/aria-pressed="true"[^>]*>Latest</);
  expect(html).toContain('href="/phonefinder"');
  expect(html).toContain('href="/smartphones/phone-alpha-price-in-india"');
  expect(html).not.toContain('href="/smartphones/filter/new"');
});

it("offers a different feature on a feature listing", () => {
  const html = renderHighlights("/smartphones/feature/5g");
  expect(html).not.toContain('href="/smartphones/feature/5g"');
  expect(html).toContain('href="/smartphones/feature/fast-charging"');
});

it("keeps the six feature links outside the homepage grid styles after navigation", () => {
  const html = renderHighlights("/smartphones/filter/new", "latest");
  // Home's lazy-loaded CSS stays in the document after a client-side route change.
  expect(html).not.toMatch(/class="[^"]*\bmxh\b/);
  expect(html.match(/href="\/smartphones\/feature\//g)).toHaveLength(6);
});
