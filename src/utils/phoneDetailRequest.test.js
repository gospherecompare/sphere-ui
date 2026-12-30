import { afterEach, expect, it, vi } from "vitest";
import { prepareInitialPhone, requestPhone } from "./phoneDetailRequest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const phone = id => Response.json({ id, name: "Phone " + id });

it("starts only for a positive prerendered ID and reuses the request once", async () => {
  const fetch = vi.fn(async () => phone(204));
  vi.stubGlobal("fetch", fetch);
  for (const id of [null, undefined, -1, 0, "204"]) prepareInitialPhone(id);
  expect(fetch).not.toHaveBeenCalled();
  prepareInitialPhone(204);
  expect(fetch.mock.calls[0][0]).toMatch(/\/public\/product\/204$/);
  expect((await requestPhone("204")).id).toBe(204);
  expect(fetch).toHaveBeenCalledTimes(1);
  await requestPhone(204);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("never serves the previous phone after navigation", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(phone(1)).mockResolvedValueOnce(phone(2));
  vi.stubGlobal("fetch", fetch);
  prepareInitialPhone(1);
  expect((await requestPhone(2)).id).toBe(2);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("matches the public product identifier even when the phone record ID differs", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ id: 171, product_id: 204 })));
  prepareInitialPhone(204);
  expect((await requestPhone(204)).id).toBe(171);
  await expect(requestPhone(171)).rejects.toThrow("Invalid product data");
});

it("allows a fresh request after a mismatched response or failed request", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(phone(1))
    .mockResolvedValueOnce(new Response(null, { status: 503 })).mockResolvedValueOnce(phone(2));
  vi.stubGlobal("fetch", fetch);
  prepareInitialPhone(2);
  await expect(requestPhone(2)).rejects.toThrow("Invalid product data");
  await expect(requestPhone(2)).rejects.toThrow("HTTP 503");
  expect((await requestPhone(2)).id).toBe(2);
});
