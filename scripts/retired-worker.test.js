import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const worker = readFileSync(new URL("../public/encrypted-image-worker.js", import.meta.url), "utf8");
const legacy = "https://mobilesx.in/encrypted-image-worker.js?apiBaseUrl=https%3A%2F%2Fapi.mobilesx.in";
const messaging = "https://mobilesx.in/firebase-messaging-sw.js";

function load(registration) {
  const handlers = {};
  const self = {
    location: { href: legacy },
    registration: { ...registration, unregister: vi.fn(async () => true) },
    skipWaiting: vi.fn(async () => undefined),
    addEventListener: (name, listener) => { handlers[name] = listener; },
  };
  runInNewContext(worker, { self });
  return { self, handlers };
}

describe("retired image service worker", () => {
  it("retires the legacy registration with its original query string and no fetch handler", async () => {
    const { self, handlers } = load({ active: { scriptURL: legacy } });
    const pending = [];
    const event = { waitUntil: promise => pending.push(promise) };
    handlers.install(event);
    handlers.activate(event);
    await Promise.all(pending);
    expect(pending).toHaveLength(2);
    expect(self.skipWaiting).toHaveBeenCalledOnce();
    expect(self.registration.unregister).toHaveBeenCalledOnce();
    expect(handlers.fetch).toBeUndefined();
  });

  it.each(["active", "waiting", "installing"])("leaves %s Firebase messaging intact", slot => {
    const { self, handlers } = load({ active: { scriptURL: legacy }, [slot]: { scriptURL: messaging } });
    handlers.activate({ waitUntil: vi.fn() });
    expect(self.registration.unregister).not.toHaveBeenCalled();
  });
});
