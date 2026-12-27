import { describe, expect, it } from "vitest";
import { comparisonNetwork } from "./compareDevices";

describe("comparison network rows", () => {
  it("combines band aliases without dropping suffixes or mixing generations", () => {
    expect(comparisonNetwork({
      "5g_bands": ["n78", "n28", "n3"],
      supported_5g_bands: "n28B, N3, n1 n78",
      supported_4g_bands: ["B28B", "B3"],
      "5g_fdd_bands": ["n3"],
    })).toEqual({
      "5g_bands": ["n1", "n3", "n28", "n28B", "n78"],
      "4g_bands": ["B3", "B28B"],
      "5g_fdd_bands": ["n3"],
    });
  });

  it("compares equivalent band sets, Bluetooth versions and Wi-Fi lists equally", () => {
    expect(comparisonNetwork({
      fiveGBands: ["n78", "n1"], bluetooth: "Bluetooth 5.4", wifi: "Wi-Fi 2.4 GHz / 5 GHz",
    })).toEqual(comparisonNetwork({
      supported_5g_bands: "n1, n78", bluetooth: "5.4", wifi: ["2.4 GHz", "5 GHz"],
    }));
  });

  it("keeps mixed SIM configurations and additional Wi-Fi information intact", () => {
    const fields = { dual_sim: true, sim_slots: 2, sim_type: ["Nano-SIM", "eSIM"], wifi: "Wi-Fi 6E" };
    expect(comparisonNetwork(fields)).toEqual(fields);
    expect(comparisonNetwork({ ...fields, sim_type: ["Nano-SIM", "Nano-SIM"] }))
      .toEqual({ sim: "Dual Nano-SIM", wifi: "Wi-Fi 6E" });
  });
});
