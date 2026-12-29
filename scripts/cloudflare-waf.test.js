import { describe, expect, it } from "vitest";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { readSitemaps } from "./sitemaps.js";
import { configure, rules } from "./cloudflare-waf.mjs";

// Read the path conditions from the actual expression sent to Cloudflare.
function pageScope(expression) {
  const values = (pattern) => new Set([...expression.match(pattern)[1].matchAll(/"([^"]*)"/g)]
    .map((match) => match[1]));
  const extensions = values(/http\.request\.uri\.path\.extension in \{([^}]+)\}/);
  const excluded = values(/not \(lower\(http\.request\.uri\.path\) in \{([^}]+)\}/);
  const prefixes = [...expression.matchAll(/not starts_with\(lower\(http\.request\.uri\.path\), "([^"]+)"\)/g)]
    .map((match) => match[1]);
  return (url) => {
    const path = new URL(url, "https://mobilesx.in").pathname.toLowerCase();
    return extensions.has(extname(path).slice(1)) && !excluded.has(path) &&
      !prefixes.some((prefix) => path.startsWith(prefix));
  };
}

function zoneApi(existing, name = "mobilesx.in") {
  const zone = { name, status: "active", id: "a".repeat(32) };
  const base = "/zones/" + zone.id + "/rulesets";
  let current = existing && { id: "example", rules: [...existing] };
  const writes = [];
  return {
    writes,
    async request(path, payload) {
      if (payload) {
        writes.push(payload);
        if (path === base) current = { id: "example", rules: [...payload.rules] };
        else if (path === base + "/example/rules") current.rules.push(payload);
        else throw new Error("Unexpected write");
        return;
      }
      if (path === "/zones?name=mobilesx.in") return [zone];
      if (path === base + "/phases/http_request_firewall_custom/entrypoint") return current;
      throw new Error("Unexpected read");
    },
  };
}

describe("MobilesX Cloudflare rules", () => {
  it("excludes verified crawlers from the challenge without skipping other protections", () => {
    expect(rules.map((rule) => rule.action)).toEqual(["block", "managed_challenge"]);
    expect(rules[1].expression).toContain("(not cf.client.bot)");
    expect(rules[1].expression).toContain('http.request.method in {"GET" "HEAD"}');
    for (const rule of rules) {
      expect(rule.expression).toContain('http.host in {"mobilesx.in" "www.mobilesx.in"}');
      expect(rule.expression).not.toMatch(/googlebot|bingbot|ahrefs/);
    }
  });

  it("includes all sitemap pages, legacy paths and future routes", () => {
    const includes = pageScope(rules[1].expression);
    const maps = readSitemaps(fileURLToPath(new URL("../public/", import.meta.url)), "https://mobilesx.in");
    const pages = maps.flatMap((map) => map.urls);
    expect(pages.filter((url) => !includes(url))).toEqual([]);
    for (const path of ["/", "/search?q=x.xml", "/brand/oppo", "/networking/router",
      "/appliances", "/devices/tvs", "/tech/compare/a-and-b-comparison", "/Smartphones/",
      "/account", "/login", "/signup", "/wishlist", "/new-section/phone", "/about/index.html"]) {
      expect(includes(path), path).toBe(true);
    }
  });

  it("keeps services, static resources and discovery files outside the challenge", () => {
    const includes = pageScope(rules[1].expression);
    for (const path of ["/api", "/API/products?device=x", "/graphql", "/cdn-cgi/trace",
      "/.well-known/acme-challenge/test", "/asset/img", "/assets/font", "/home/img", "/static/data",
      "/robots.txt", "/sitemap.xml", "/news-sitemap.xml", "/sitemap-smartphones.xml",
      "/favicon.ico", "/news/share.png", "/firebase-messaging-sw.js", "/_redirects", "/.htaccess"]) {
      expect(includes(path), path).toBe(false);
    }
  });

  it("never writes in check mode", async () => {
    const api = zoneApi();
    expect(await configure(api.request)).toEqual({ existing: 0, missing: 2 });
    expect(api.writes).toEqual([]);
  });

  it("creates a missing entry point once and verifies both rules", async () => {
    const api = zoneApi();
    expect(await configure(api.request, true)).toEqual({ existing: 2, added: 2, missing: 0 });
    await configure(api.request, true);
    expect(api.writes).toEqual([expect.objectContaining({
      kind: "zone", phase: "http_request_firewall_custom", rules,
    })]);
  });

  it("can complete a partial installation without modifying existing rules", async () => {
    const api = zoneApi([rules[0]]);
    await configure(api.request, true);
    expect(api.writes).toEqual([rules[1]]);
  });

  it("stops on a different zone, an unrelated rule or a manual change", async () => {
    for (const api of [zoneApi([], "example.org"), zoneApi([{ action: "skip" }]),
      zoneApi([{ ...rules[0], enabled: false }])]) {
      await expect(configure(api.request, true)).rejects.toThrow();
      expect(api.writes).toEqual([]);
    }
  });
});
