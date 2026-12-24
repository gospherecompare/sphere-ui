import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPhoneMatches } from "./phoneFinder";

const profile = {
  minBudget: 15000,
  maxBudget: 20000,
  primaryUse: "balanced",
  priorities: ["battery"],
  mustHave: ["5g"],
};

const reply = (results) => Response.json({ results });

afterEach(() => vi.unstubAllGlobals());

describe("Phone Finder", () => {
  it("keeps the API's ranked results and sends the chosen budget and preferences", async () => {
    const matches = [{ id: 3 }, { id: 1 }];
    const request = vi.fn().mockResolvedValueOnce(reply(matches));
    vi.stubGlobal("fetch", request);

    expect(await fetchPhoneMatches(profile)).toEqual(matches);
    expect(request).toHaveBeenCalledTimes(1);
    const [url, options] = request.mock.calls[0];
    expect(url).toMatch(/\/smartphones\/finder$/);
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({
      profile,
      filters: { minPrice: 15000, maxPrice: 20000, fiveG: true },
      limit: 6,
    });
  });

  it("checks structured network data in rank order if the 5G filter returns no matches", async () => {
    const candidates = [
      { id: 6, network5G: false, network: { "5g_bands": ["n78"] } },
      { id: 4, network: { network_type: "4G" } },
      { id: 2, network: { network_support: ["4G", "5G"] } },
      { id: 3, network: { "5g_support": false, "5g_bands": ["n1"] } },
      { id: 1, network: { network_type: "5G" } },
      { id: 5, network: { "5g_support": true } },
      { id: 7, name: "5G in name only" },
    ];
    const request = vi.fn()
      .mockResolvedValueOnce(reply([]))
      .mockResolvedValueOnce(reply(candidates));
    vi.stubGlobal("fetch", request);

    const matches = await fetchPhoneMatches(profile);
    expect(matches.map((phone) => phone.id)).toEqual([6, 2, 1, 5]);
    expect(JSON.parse(request.mock.calls[1][1].body)).toMatchObject({
      profile,
      filters: { minPrice: 15000, maxPrice: 20000, fiveG: false },
    });
  });

  it("does not retry empty results without a 5G requirement", async () => {
    const request = vi.fn().mockResolvedValueOnce(reply([]));
    vi.stubGlobal("fetch", request);
    expect(await fetchPhoneMatches({ ...profile, mustHave: [] })).toEqual([]);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("distinguishes an unavailable service from an empty result", async () => {
    const request = vi.fn().mockResolvedValueOnce(new Response("", { status: 503 }));
    vi.stubGlobal("fetch", request);
    await expect(fetchPhoneMatches(profile)).rejects.toThrow("Unable to load");
    expect(request).toHaveBeenCalledTimes(1);
  });
});
