import { describe, expect, it } from "vitest";
import { comparisonProcessor } from "./comparisonProcessor";
import { phoneMeasurements } from "./comparisonBody";
import { comparisonBattery } from "./comparisonBattery";

describe("battery rows", () => {
  it("separates typical and rated figures without treating them as different phones", () => {
    expect(comparisonBattery({ capacity: "10000 mAh typical; 9800 mAh rated" }).capacity)
      .toEqual({ typical: "10,000 mAh", rated: "9,800 mAh" });
    expect(comparisonBattery({ battery_capacity_mah: 5500 })).toEqual({ capacity: "5,500 mAh" });
  });

  it("combines repeated power figures while retaining charging technology", () => {
    expect(comparisonBattery({ wired_charging: "44W FlashCharge", fast_charging: "44W" }))
      .toEqual({ charging_power: "44 W", charging_technology: "FlashCharge" });
    expect(comparisonBattery({ fast_charging: "90W FlashCharge" }).charging_power).toBe("90 W");
  });

  it("retains conflicting figures and distinguishes unknown from unsupported", () => {
    expect(comparisonBattery({
      wired_charging: "66W", fast_charging: "44W", wireless_charging: false, reverse_charging: "6W",
    })).toEqual({
      charging_power: "66 W", fast_charging: "44W", wireless_charging: "No", reverse_charging: "6 W",
    });
    expect(comparisonBattery({ wireless_charging: "Not supported" })).toEqual({ wireless_charging: "No" });
    expect(comparisonBattery({})).toEqual({});
  });
});

describe("processor rows", () => {
  it("compares flat CPU strings with nested configurations", () => {
    const flat = comparisonProcessor({ processor: "Snapdragon 4 Gen 2", cpu: "2 × 2.2 GHz + 6 × 1.95 GHz" });
    expect(flat).toMatchObject({ chipset: "Snapdragon 4 Gen 2", cpu_cores: 8, max_clock_speed: "2.2 GHz" });
    expect(flat).not.toHaveProperty("processor");
    const chipset = "MediaTek Dimensity 7300e";
    const fields = comparisonProcessor({
      chipset, cpu: { name: chipset, cores: 8, architecture: "64-bit", process_node: "6 nm",
        configuration: "4 x 2.5 GHz Cortex-A78 + 4 x 2.0 GHz Cortex-A55" },
      gpu: { name: "Mali-G610 MC2" },
    });
    expect(fields).toEqual({
      chipset, cpu_cores: 8, cpu_architecture: "64-bit", process_node: "6 nm",
      max_clock_speed: "2.5 GHz", cpu_configuration: "4 × 2.5 GHz Cortex-A78 + 4 × 2 GHz Cortex-A55",
      gpu: "Mali-G610 MC2",
    });
  });

  it("keeps a distinct CPU model and explicit core count and speed", () => {
    expect(comparisonProcessor({ chipset: "Snapdragon", processor: "Oryon CPU",
      cpu_cores: "Octa-core", max_clock_speed: "Up to 5.0GHz",
    })).toEqual({ chipset: "Snapdragon", cpu_model: "Oryon CPU", cpu_cores: 8, max_clock_speed: "Up to 5.0 GHz" });
  });

  it("does not extrapolate incomplete layouts or discard extra details", () => {
    const configuration = "1 x 3 GHz + other cores";
    expect(comparisonProcessor({ cpu: { configuration, cache: "8 MB" } }))
      .toEqual({ cpu_configuration: configuration, cpu: { cache: "8 MB" } });
  });
});

describe("phone body rows", () => {
  it("aligns centimetres with shared and individual millimetre units", () => {
    const result = phoneMeasurements("16.614 cm x 7.701 cm x 0.839 cm", "201 g");
    expect(result).toEqual(phoneMeasurements("166.14 × 77.01 × 8.39 mm", "201g"));
    expect(result).toMatchObject({ height: "166.14 mm", width: "77.01 mm", thickness: [{ value: "8.39 mm" }] });
  });

  it("keeps colour names attached to their own thickness and weight", () => {
    const result = phoneMeasurements(
      "163.9 mm x 76.5 mm x 8.59 mm (Stellar Green, Titan Black); 8.69 mm (Zen White)",
      "224 g (Stellar Green, Titan Black) / 225 g (Zen White)",
    );
    expect(result.thickness).toEqual([
      { value: "8.59 mm", colour: "Stellar Green, Titan Black" },
      { value: "8.69 mm", colour: "Zen White" },
    ]);
    expect(result.weight[1]).toEqual({ value: "225 g", colour: "Zen White" });
  });

  it("leaves missing units and non-standard measurements alone", () => {
    expect(phoneMeasurements("160 x 75 x 8", "approx. 210 g"))
      .toEqual({ dimensions: "160 x 75 x 8", weight: "approx. 210 g" });
  });
});
