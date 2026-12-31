import { describe, it, expect } from "vitest";
import { phoneHighlights } from "./phoneHighlights";

const today = "2026-12-31";
const older = { product_id: 1, name: "Phone Alpha", launch_date: "5/11/2026", starting_price: 19000 };
const newest = { product_id: 2, name: "Phone Beta", launch_date: "2026-12-10" };

describe("phone highlights", () => {
  it("never presents catalogue order as a popularity ranking", () => {
    const rows = phoneHighlights({ devices: [older, newest], today });
    expect(rows.latest.map(item => item.name)).toEqual(["Phone Beta", "Phone Alpha"]);
    expect(rows.trending).toEqual([]);
    expect(rows.upcoming).toEqual([]);
  });

  it("keeps the views ranking, joins catalogue prices and deduplicates variants", () => {
    const rows = phoneHighlights({
      today, catalog: [older, newest],
      ranked: [{ product_id: 1, price: 22000 }, older, newest],
      highlights: { highlights: [{ label: "Trending Phones", phones: [newest] }] },
    });
    expect(rows.trending.map(item => item.name)).toEqual(["Phone Alpha", "Phone Beta"]);
    expect(rows.trending[0]).toMatchObject({ price: 19000, id: "/smartphones/phone-alpha-price-in-india" });
    expect(rows.latest[0].name).toBe("Phone Beta");
  });

  it("separates future launches and excludes invalid dates, drafts and creation timestamps", () => {
    const rows = phoneHighlights({ today, catalog: [
      { name: "Draft", published: false, launch_date: today },
      { name: "Unscheduled", created_at: today },
      { name: "Invalid", launch_date: "31/02/2026" },
      { name: "Next", launch_date: "2027-01-03", expected_price: 25000 },
      { name: "On sale later", saleStartDate: "2027-02-01", launchDate: today },
      { name: "Now", launchDate: today },
    ] });
    expect(rows.latest.map(item => item.name)).toEqual(["Now"]);
    expect(rows.upcoming.map(item => item.name)).toEqual(["Next", "On sale later"]);
    expect(rows.upcoming[0]).toMatchObject({ expected: true, price: 25000 });
  });

  it("retains server highlights when the ranked feed is unavailable", () => {
    const rows = phoneHighlights({ today, highlights: { highlights: [
      { label: "Trending Phones", phones: [older] },
      { label: "Upcoming Phones", phones: [newest] },
    ] }, devices: [older, newest] });
    expect(rows.trending[0].name).toBe("Phone Alpha");
    expect(rows.latest.map(item => item.name)).toEqual(["Phone Alpha"]);
    expect(rows.upcoming[0].expected).toBe(true);
  });
});
