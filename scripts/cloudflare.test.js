import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { cloudflareRedirects } from "./legacyRoutes.js";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const source = html.match(/<script id="mx-asset-recovery">([\s\S]*?)<\/script>/)[1];

function browser(storage = new Map(), online = true) {
  const events = {};
  const location = { href: "https://mobilesx.in/compare", origin: "https://mobilesx.in", reload: vi.fn() };
  runInNewContext(source, {
    location, URL, navigator: { onLine: online },
    window: { addEventListener: (name, callback) => { events[name] = callback; } },
    sessionStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
  });
  return { events, reload: location.reload };
}

describe("frontend asset recovery", () => {
  const lazy = () => ({
    payload: new Error("Failed to fetch dynamically imported module: /assets/product-retired.js"),
    preventDefault: vi.fn(),
  });
  it("retries a stale chunk just once across consecutive loads", () => {
    const storage = new Map();
    const first = browser(storage);
    const event = lazy();
    first.events["vite:preloadError"](event);
    expect(first.reload).toHaveBeenCalledOnce();
    expect(event.preventDefault).toHaveBeenCalledOnce();
    const second = browser(storage);
    second.events["vite:preloadError"](lazy());
    expect(second.reload).not.toHaveBeenCalled();
  });
  it("handles a missing entry module before React starts and ignores external assets", () => {
    const { events, reload } = browser();
    const fail = src => events.error({ target: { tagName: "SCRIPT", type: "module", src }, preventDefault: vi.fn() });
    fail("https://example.org/assets/lib.js");
    fail("/firebase-messaging-sw.js");
    expect(reload).not.toHaveBeenCalled();
    fail("/assets/index-old.js");
    expect(reload).toHaveBeenCalledOnce();
  });
  it("does not reload offline, when storage is disabled or on a code exception", () => {
    for (const { events, reload } of [browser(new Map(), false), browser(null)]) {
      events["vite:preloadError"](lazy());
      expect(reload).not.toHaveBeenCalled();
    }
    const { events, reload } = browser();
    events["vite:preloadError"]({ payload: new Error("Undefined variable") });
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("Worker static redirects", () => {
  const routes = ["/", "/news", "/smartphones", "/compare", "/compare/a-and-b-comparison"];
  it("keeps comparisons as individual prerendered documents", () => {
    const body = cloudflareRedirects(new Map([["/tech/compare", "/compare"]]), routes);
    expect(body).toContain("/tech/compare /compare 301\n");
    expect(body).toContain("/compare/:part0/ /compare/:part0 301\n");
    expect(body).not.toMatch(/\*| 200|301!/);
  });
  it("rejects missing destinations and redirects that would mask pages", () => {
    expect(() => cloudflareRedirects([["/old", "/missing"]], routes)).toThrow();
    expect(() => cloudflareRedirects([["/news", "/"]], routes)).toThrow();
  });
  it("resolves reversed comparison orders and old top-level aliases in one hop", () => {
    const body = cloudflareRedirects(new Map([
      ["/compare/b-and-a-comparison", "/compare/a-and-b-comparison"],
      ["/mobiles", "/smartphones"],
    ]), routes);
    expect(body).toContain("/compare/b-and-a-comparison/ /compare/a-and-b-comparison 301\n");
    expect(body).toContain("/mobiles/ /smartphones 301\n");
    expect(body).not.toContain("/index.html/");
    expect(body).not.toContain("/smartphones/brand/haier");
  });
});
