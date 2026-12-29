import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { expect, it } from "vitest";
import Careers from "./Careers";

it("renders the careers form with an indexable canonical after routing", () => {
  const context = {};
  const html = renderToStaticMarkup(
    <HelmetProvider context={context}>
      <StaticRouter location="/careers"><Careers /></StaticRouter>
    </HelmetProvider>,
  );
  expect(html).toMatch(/<h1[^>]*>Careers at MobilesX<\/h1>/);
  expect(html).toContain('id="firstName"');
  const head = [context.helmet.priority, context.helmet.link, context.helmet.meta].join(" ");
  expect(head).toContain('href="https://mobilesx.in/careers"');
  expect(head).toMatch(/name="robots" content="index,\s*follow/);
});
