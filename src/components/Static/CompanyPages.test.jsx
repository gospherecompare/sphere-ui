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

it("renders direct discovery links even when the mobile footer groups are closed", () => {
  const html = renderToStaticMarkup(
    <StaticRouter location="/">
      <Footer />
    </StaticRouter>,
  );
  for (const path of [
    "/smartphones/brand/apple",
    "/smartphones/filter/under-10000",
    "/smartphones/feature/esim",
    "/phonefinder",
    "/compare",
    "/contact#support",
  ]) {
    expect(html).toContain('href="' + path + '"');
  }
  const panels = Array.from(html.matchAll(/aria-controls="(mxf-[^"]+)"/g), (match) => match[1]);
  expect(new Set(panels).size).toBe(5);
  for (const id of panels) expect(html).toContain('<ul id="' + id + '"');
});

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
  if (path === "/about") {
    expect(body).not.toContain('id="mxco-links"');
    for (const anchor of ["why-mobilesx", "how-mobilesx-works", "editorial-standards", "data-accuracy", "retailer-links", "future"]) {
      expect(body).toContain('id="' + anchor + '"');
    }
    for (const target of ["/phonefinder", "/compare", "/news", "/smartphones", "/tvs", "/contact#support"]) {
      expect(body).toContain('href="' + target + '"');
    }
  }
  if (["/terms", "/privacy-policy"].includes(path)) {
    const contents = body.split('id="mxco-links"')[1].split("</ol>")[0];
    const targets = [...contents.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
    const sections = [...body.matchAll(/<section id="([^"]+)"/g)].map(match => match[1]);
    expect(targets).toEqual(sections);
    expect(contents.match(/aria-current="location"/g)).toHaveLength(1);
    expect(contents).toContain('href="#' + sections[0] + '" aria-current="location"');
    expect(sections).toHaveLength(path === "/terms" ? 12 : 10);
    expect(body).toContain("Effective August 1, 2026");
    expect(body).toContain('href="/contact#contact"');
    expect(body).toContain('href="mailto:contact@mobilesx.in"');
    expect(body).toContain(path === "/terms" ? "Print terms" : "Print policy");
  }
  for (const [, anchor] of body.matchAll(/href="([^"]*#[^"]+)"/g)) {
    const link = new URL(anchor, url);
    if (link.pathname === path) expect(body).toContain('id="' + link.hash.slice(1) + '"');
  }
  if (path === "/terms") {
    expect(body).toContain('href="#accuracy"');
    expect(body).toContain('href="#third-party-services"');
    expect(body).toContain('href="/contact#support"');
  } else if (path === "/privacy-policy") {
    expect(body).toContain('href="#your-choices"');
  }
  if (path === "/contact") {
    for (const { key, email } of mobileXContactChannels) {
      const section = body.split('<section id="' + key + '"')[1]?.split("</section>")[0];
      expect(section).toContain('href="mailto:' + email + '"');
      expect(section).toContain('aria-label="Copy ' + email + '"');
    }
    expect(body).toContain('href="/privacy-policy#your-choices"');
    expect(body).toContain('href="/about#editorial-standards"');
  }
  if (path === "/careers") expect(body.match(/type="radio" name="role"/g)).toHaveLength(5);
});

