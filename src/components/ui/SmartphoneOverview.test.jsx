import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import SmartphoneOverview from "./SmartphoneOverview";
import SmartphonePhotos from "./SmartphonePhotos";

const options = [
  { ram: "6GB", storage: "128 GB", amount: 17999 },
  { ram: "6 GB", storage: "256GB", amount: 19999 },
  { ram: "8 GB", storage: "256 GB", amount: 21999 },
];

function renderOverview({ selected = 0, ...props } = {}) {
  return renderToStaticMarkup(
    <SmartphoneOverview
      title="OPPO K14 5G"
      phone={{ display: { panel: "LCD", refresh_rate: "120Hz" }, battery: { charging_power: "45 W" } }}
      specs={{ processor: "Dimensity 6300", display: "6.75″", battery: "7,000 mAh" }}
      selected={selected}
      options={options}
      amount={options[selected].amount}
      offers={[]}
      {...props}
    />
  );
}

describe("smartphone detail overview", () => {
  it("explains comparable upgrades and changes price with the selection", () => {
    const base = renderOverview();
    expect(base).toContain("With 6 GB of RAM, the 256 GB version costs ₹2,000 more.");
    expect(base).toContain("6.75″ · LCD · 120 Hz");
    expect(base).toContain("7,000 mAh · 45 W");
    const higher = renderOverview({ selected: 2 });
    expect(higher).toContain("With 256 GB of storage, the 6 GB RAM version costs ₹2,000 less.");
    expect(higher).toMatch(/Price in India<\/span><strong[^>]*>₹21,999/);
    expect(higher.match(/aria-pressed="true"/g)).toHaveLength(1);
  });

  it("only promotes a matching retailer, with additional offers accessible", () => {
    const html = renderOverview({ offers: [
      { id: 1, storeName: "Store A", url: "https://example.org/a", numericPrice: 18500, cta_label: "Buy Now" },
      { id: 2, storeName: "Store B", url: "https://example.org/b", numericPrice: 17999, cta_label: "Buy Now" },
    ] });
    expect(html).toContain("View on Store B");
    expect(html.indexOf("Store B")).toBeLessThan(html.indexOf("Other stores"));
    expect(html.indexOf("Store A")).toBeGreaterThan(html.indexOf("Other stores"));
  });

  it("does not invent stock, stores or variant prices", () => {
    const html = renderOverview({ amount: 0, options: [], phone: {}, specs: {} });
    expect(html).toContain("No store offers yet");
    expect(html).toContain("Price pending");
    expect(html).not.toMatch(/Available|In stock|₹|href=|Key specifications|MobilesX score|undefined/);
    expect(renderOverview({ upcoming: true })).not.toContain("costs ₹");
    expect(renderOverview({ phone: { display_status: "Sold out" } })).toContain("Out of stock");
  });

  it("keeps all thumbnails accessible and omits controls for missing photos", () => {
    const render = images => renderToStaticMarkup(<SmartphonePhotos name="OPPO" images={images} />);
    expect(render([])).toContain("Photo unavailable");
    expect(render(["/phone.png"])).not.toContain("Next product image");
    const gallery = render(Array.from({ length: 8 }, (_, i) => "/phone-" + i + ".png"));
    expect(gallery).toContain("View OPPO image 8");
    expect(gallery).toContain("View all photos of OPPO");
  });
});
