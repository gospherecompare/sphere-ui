import { describe, expect, it } from "vitest";
import { cameraFields } from "./comparisonCamera";

const rear = [
  { main: { resolution: "50 MP", lens: "Main Camera", aperture: "f/1.8" }, depth: { resolution: "0.08 MP" } },
  { cameras: [
    { name: "Depth", resolution: "2MP", optical_image_stabilization: false },
    { name: "Main", resolution: "50MP", aperture: "f/1.8", sensor_type: "IMX852" },
  ], flash: "LED" },
  { main: { megapixels: "50 mp", aperture: "f/1.88", lens: "ZEISS OIS Main Camera" } },
];

describe("camera comparison rows", () => {
  it("aligns named lenses with keyed lenses even when the list starts with depth", () => {
    const rows = cameraFields(rear);
    expect(rows.slice(0, 3).map((row) => row.label)).toEqual(["Resolution", "Aperture", "Lens"]);
    expect(rows[0].values).toEqual(["50 MP", "50 MP", "50 MP"]);
    expect(rows[2].values).toEqual(["Main Camera", "Main Camera", "ZEISS OIS Main Camera"]);
    expect(rows.find((row) => row.key === "Depth:Resolution").values).toEqual(["0.08 MP", "2 MP", ""]);
    expect(rows.find((row) => row.key === "Depth:OIS").values).toEqual(["", "No", ""]);
  });

  it("filters identical fields independently and retains differences in secondary lenses", () => {
    const rows = cameraFields(rear, true);
    expect(rows.map((row) => row.key)).not.toContain(":Resolution");
    expect(rows[0].values).toEqual(["f/1.8", "f/1.8", "f/1.88"]);
    expect(rows.map((row) => row.key)).toContain("Depth:Resolution");
    expect(cameraFields(rear.slice(0, 2), true).map((row) => row.key)).not.toContain(":Lens");
  });

  it("keeps mixed video formats, missing values and feature lists in the right column", () => {
    const rows = cameraFields([null, { rear_camera: ["Slow motion", "Dual view"] }, "1080p", ["8K", "4K"]]);
    expect(rows.find((row) => row.label === "Rear camera").values).toEqual(["", "Slow motion, Dual view", "", ""]);
    expect(rows.find((row) => row.label === "Details").values).toEqual(["", "", "1080p", "8K, 4K"]);
  });
});
