import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getChatCompareDevice,
  getRequestContext,
  MAX_CHAT_MESSAGES,
  readStoredChatSession,
  removeStoredChatSession,
  requestChatReply,
  sanitizeChatContext,
  saveChatSession,
} from "./assistantChat";
import { buildApiUrl } from "./apiUrl";
import { buildCanonicalComparePathFromDevices } from "./compareRoutes";

const tv = { id: 41, name: "Lumio Vision 9", productType: "tv", price: 51999 };
const phone = { id: 14, name: "Motorola Signature 27", productType: "smartphone" };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Shopping assistant", () => {
  it("posts the prompt and filter context once and builds local product paths", async () => {
    const context = sanitizeChatContext({ filters: { maxPrice: 55000 } }, "/tvs");
    const signal = new AbortController().signal;
    const request = vi.fn().mockResolvedValue(Response.json({
      message: "Two choices",
      items: [
        { ...tv, url: "/other", specs: [{ label: "Gaming", value: "true" }] },
        { ...phone, image: "//external", url: "/smartphones/brands/motorola/signature-27" },
      ],
      context: { ...context, currentResultIds: [41, 14] },
    }));
    vi.stubGlobal("fetch", request);
    const reply = await requestChatReply("Find a TV", context, signal);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(buildApiUrl("/chat/message"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Find a TV", context }),
      signal,
    });
    expect(reply.message.items[0]).toMatchObject({
      url: "/tvs/lumio-vision-9",
      specs: [{ label: "Gaming", value: "Gaming" }],
    });
    expect(reply.message.items[1]).toMatchObject({
      url: "/smartphones/motorola-signature-27-price-in-india",
      image: null,
      price: null,
    });
    expect(reply.context.currentResultIds).toEqual([41, 14]);
  });

  it("preserves filters for more results, follows a selected card and resets on category changes", () => {
    const context = sanitizeChatContext({
      domain: "tv",
      filters: { maxPrice: 55000, useCase: "movies" },
      currentResultIds: [11, 12],
      shownProductIds: [11, 12, 11, -1],
    }, "/tvs");
    expect(getRequestContext(context, "/tvs")).toMatchObject({
      filters: context.filters,
      shownProductIds: [11, 12],
    });
    expect(getRequestContext(context, "/tvs", [tv], tv.id)).toMatchObject({
      selectedProductId: tv.id,
      currentResultIds: [tv.id],
    });
    const next = getRequestContext(context, "/smartphones");
    expect(next).toMatchObject({ domain: "smartphone", filters: {}, shownProductIds: [] });
    expect(getRequestContext(next, "/smartphones", [tv])).toMatchObject({ domain: "tv" });
  });

  it("opens Compare with selected TV variants and keeps a usable fallback without catalog data", () => {
    const variants = [{ base_price: tv.price, screen_size: "55 inch" }];
    const first = getChatCompareDevice(tv, { product_id: tv.id, variants_json: variants });
    const second = getChatCompareDevice({ ...tv, id: 42, name: "Samsung Crystal UHD" });
    expect(first).toMatchObject({ productId: tv.id, name: tv.name, variants });
    expect(second.variants[0].base_price).toBe(tv.price);
    expect(buildCanonicalComparePathFromDevices({ devices: [first, second] }))
      .toBe("/compare?models=lumio-vision-9-and-samsung-crystal-uhd-comparison");
  });

  it("handles rate limits and missing answers as failures", async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(Response.json({ message: null }));
    vi.stubGlobal("fetch", request);
    await expect(requestChatReply("Hi", {})).rejects.toMatchObject({ status: 429 });
    await expect(requestChatReply("Hi", {})).rejects.toThrow("Empty chat response");
  });

  it("expires after seven days of inactivity, even when the page is reloaded", () => {
    vi.useFakeTimers();
    const entries = new Map();
    vi.stubGlobal("window", { localStorage: {
      setItem: (key, value) => entries.set(key, value),
      getItem: (key) => entries.get(key),
      removeItem: (key) => entries.delete(key),
    } });
    const messages = Array.from({ length: 45 }, (_, i) => ({
      id: String(i), role: "user", content: "Hi", createdAt: Date.now(),
    }));
    const expiresAt = saveChatSession(messages, sanitizeChatContext({}, "/tvs"));
    expect(expiresAt - Date.now()).toBe(7 * 24 * 60 * 60 * 1000);
    vi.setSystemTime(expiresAt - 1000);
    const saved = readStoredChatSession("/tvs");
    expect(saved.messages).toHaveLength(MAX_CHAT_MESSAGES);
    expect(saved.messages.at(-1).id).toBe("44");
    expect(saveChatSession(saved.messages, saved.context)).toBe(expiresAt);
    vi.setSystemTime(expiresAt);
    expect(readStoredChatSession("/tvs")).toBeNull();
    expect(entries.size).toBe(0);
  });

  it("keeps chat usable with corrupt or disabled browser storage", () => {
    const removeItem = vi.fn();
    const setItem = () => { throw new Error("Storage unavailable"); };
    vi.stubGlobal("window", { localStorage: { getItem: () => "{", removeItem, setItem } });
    expect(readStoredChatSession("/")).toBeNull();
    expect(removeItem).toHaveBeenCalledOnce();
    expect(() => saveChatSession([{ createdAt: Date.now() }], {})).not.toThrow();
    removeStoredChatSession();
    expect(removeItem).toHaveBeenCalledTimes(2);
  });
});
