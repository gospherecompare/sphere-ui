import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { expect, it } from "vitest";
import { companyPages } from "../../utils/companyPages";
import { mobileXContactChannels } from "../../utils/mobileXContactChannels";
import Footer from "../Home/Footer";
import About from "./About";
import Contact from "./Contact";
import Careers from "./Careers";
import Terms from "./Terms";
import PrivacyPolicy from "./PrivacyPolicy";

const routes = [
  ["/about", About, "AboutPage", "editorial-standards"],
  ["/contact", Contact, "ContactPage", "support"],
  ["/careers", Careers, "WebPage", "firstName"],
  ["/privacy-policy", PrivacyPolicy, "WebPage", "your-choices"],
  ["/terms", Terms, "WebPage", "accuracy"],
];

it.each(routes)("prerenders %s with consistent navigation and structured data", (path, Page, type, id) => {
  const context = {};
  const html = renderToStaticMarkup(
    <HelmetProvider context={context}>
      <StaticRouter location={path}>
        <Page />
        <Footer />
      </StaticRouter>
    </HelmetProvider>,
  );
  const meta = companyPages[path];
  const url = "https://mobilesx.in" + path;
  const head = [context.helmet.priority, context.helmet.title, context.helmet.meta, context.helmet.link].join(" ");
  expect(head).toContain(meta.title);
  expect(head).toContain(meta.description);
  expect(head).toContain('href="' + url + '"');
  expect(html.match(/<h1\b/g)).toHaveLength(1);
  expect(html).toContain(">" + meta.heading + "</h1>");
  expect(html).toContain('id="' + id + '"');
  const scripts = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]));
  expect(scripts.map(entry => entry["@type"])).toEqual(["BreadcrumbList", type]);
  expect(scripts[0].itemListElement.at(-1).item).toBe(url);
  expect(scripts[1].url).toBe(url);
  const [body, footer] = html.split("<footer");
  for (const [route] of routes) {
    expect(body).toContain('href="' + route + '"');
    if (route !== "/careers") expect(footer).toContain('href="' + route + '"');
  }
  expect(footer).not.toMatch(/href="\/careers?(?:[/?#"])/);
  for (const [, anchor] of body.matchAll(/href="([^"]*#[^"]+)"/g)) {
    const link = new URL(anchor, url);
    if (link.pathname === path) expect(body).toContain('id="' + link.hash.slice(1) + '"');
  }
  if (path === "/contact") {
    for (const { email } of mobileXContactChannels) expect(body).toContain('href="mailto:' + email + '"');
  }
  if (path === "/careers") expect(body.match(/type="radio" name="role"/g)).toHaveLength(5);
});

