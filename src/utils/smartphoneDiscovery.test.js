import { describe, expect, it } from "vitest";
import {
  indexPhones,
  resolvePhoneCards,
  selectPhoneBrands,
  selectRelatedPhones,
} from "./smartphoneDiscovery";

const current = { productId: 1, name: "Motorola Signature 27", brand: "Motorola", spec_score: 95 };
const phones = indexPhones([
  { ...current, name: "Signature 27", price: 134999 },
  { id: 2, name: "Motorola Edge", brand: "MOTOROLA", price: 54999, spec_score: 94 },
  { id: 2, name: "Duplicate listing", brand: "Motorola", price: 55000 },
  { id: 3, name: "OnePlus A", brand: "OnePlus", price: 100000 },
  { id: 4, name: "Vivo A", brand: "Vivo", price: 134999, spec_score: 71 },
  { id: 5, name: "Vivo B", brand: "Vivo", price: 134999, spec_score: 94 },
  { id: 6, name: "Apple A", brand: "Apple", price: 100001, spec_score: 95, allow_spec_score: false },
  { id: 7, name: "Unknown price", brand: "Motorola" },
], (phone) => phone.price);

const ids = (items) => items.map((item) => item.id);

describe("smartphone recommendations", () => {
  it("keeps other models of the current brand separate from similarly priced alternatives", () => {
    const result = selectRelatedPhones(phones, current, 134999);
    expect(result.brand).toBe("Motorola");
    expect(ids(result.sameBrand)).toEqual(["2"]);
    expect(result.segment).toBe("Above ₹1,00,000");
    expect(ids(result.samePrice)).toEqual(["5", "4", "6"]);
  });

  it("updates the band for the selected price, including the ₹1 lakh boundary", () => {
    const lower = selectRelatedPhones(phones, current, 100000);
    expect(lower.segment).toBe("₹60,000–₹1,00,000");
    expect(ids(lower.samePrice)).toEqual(["3"]);
    expect(selectRelatedPhones(phones, current, 100001).samePrice[0].id).toBe("6");
  });

  it("does not invent a price range when the selected phone has no price", () => {
    const result = selectRelatedPhones(phones, current, null);
    expect(result.segment).toBeUndefined();
    expect(result.samePrice).toEqual([]);
    expect(ids(result.sameBrand)).toEqual(["2"]);
  });

  it("preserves feed order, removes duplicates, and respects hidden scores", () => {
    const cards = resolvePhoneCards([
      { product_id: 6, price: 120000 },
      { id: "2" },
      { id: 2 },
      { product_id: 4, allowSpecScore: false },
    ], phones);
    expect(ids(cards)).toEqual(["6", "2", "4"]);
    expect(cards[0]).toMatchObject({ name: "Apple A", price: 100001, score: null });
    expect(cards[1]).toMatchObject({ name: "Motorola Edge", price: 54999, score: 94 });
    expect(cards[2].score).toBeNull();
  });

  it("uses current starting prices for history, with saved prices as a fallback", () => {
    const cards = resolvePhoneCards([
      { id: 2, price: "₹ 59,999" },
      { id: 8, name: "Previous phone", price: "₹ 11,999" },
    ], phones);
    expect(cards.map((card) => card.price)).toEqual([54999, "₹ 11,999"]);
  });

  it("combines brand spellings and uses logos from the brand directory", () => {
    const brands = selectPhoneBrands(phones, [{ name: "Motorola", logo: "moto.svg" }]);
    expect(brands[0]).toMatchObject({ name: "Motorola", count: 3, logo: "moto.svg" });
    expect(brands).toHaveLength(4);
  });
});
