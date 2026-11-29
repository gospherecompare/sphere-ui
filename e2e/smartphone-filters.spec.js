import { expect, test } from "@playwright/test";

const smartphones = [
  {
    id: "filter-test-alpha",
    product_id: "filter-test-alpha",
    name: "Fixture Phone Alpha",
    model: "Fixture Phone Alpha",
    brand_name: "Fixture Samsung",
    product_type: "smartphone",
    render_type: "released",
    launch_status: "released",
    published: true,
    price: 18_000,
    variants: [
      {
        id: "filter-test-alpha-variant",
        ram: "8 GB",
        storage: "128 GB",
        price: 18_000,
      },
    ],
    battery: {
      battery_capacity_mah: 5_000,
      fast_charging: "45W",
      wireless_charging: "15W",
    },
    performance: { processor: "Snapdragon 8 Gen 2" },
    display: { type: "AMOLED", refresh_rate: "120 Hz" },
    camera: {
      rear_camera: { main: { resolution: "50 MP" } },
      front_camera: { resolution: "12 MP" },
    },
    network: "5G",
  },
  {
    id: "filter-test-beta",
    product_id: "filter-test-beta",
    name: "Fixture Phone Beta",
    model: "Fixture Phone Beta",
    brand_name: "Fixture Samsung",
    product_type: "smartphone",
    render_type: "released",
    launch_status: "released",
    published: true,
    price: 32_000,
    variants: [
      {
        id: "filter-test-beta-variant",
        ram: "12 GB",
        storage: "256 GB",
        price: 32_000,
      },
    ],
    battery: {
      battery_capacity_mah: 4_500,
      fast_charging: "30W",
    },
    performance: { processor: "Snapdragon 8 Gen 3" },
    display: { type: "OLED", refresh_rate: "90 Hz" },
    camera: {
      rear_camera: { main: { resolution: "64 MP" } },
      front_camera: { resolution: "16 MP" },
    },
    network: "5G",
  },
  {
    id: "filter-test-gamma",
    product_id: "filter-test-gamma",
    name: "Fixture Phone Gamma",
    model: "Fixture Phone Gamma",
    brand_name: "Fixture Google",
    product_type: "smartphone",
    render_type: "released",
    launch_status: "released",
    published: true,
    price: 9_000,
    variants: [
      {
        id: "filter-test-gamma-variant",
        ram: "4 GB",
        storage: "64 GB",
        price: 9_000,
      },
    ],
    battery: {
      battery_capacity_mah: 4_000,
      fast_charging: "18W",
    },
    performance: { processor: "Google Tensor" },
    display: { type: "LCD", refresh_rate: "60 Hz" },
    camera: {
      rear_camera: { main: { resolution: "12 MP" } },
      front_camera: { resolution: "8 MP" },
    },
    network: "4G",
  },
];

const listingPath = "/smartphones/directory/all-models/list?e2e=1";

const visibleProductHeading = (page, name) =>
  page.locator("h3:visible").filter({ hasText: name });

const getSidebarSection = (sidebar, title) =>
  sidebar
    .locator("section")
    .filter({ hasText: title })
    .first();

test.beforeEach(async ({ page }) => {
  await page.route(/\/api\/smartphones(?:\?.*)?$/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        smartphones,
        page: 1,
        limit: 20,
        total: smartphones.length,
        hasNext: false,
      }),
    }),
  );

  await page.goto(listingPath);
  await expect(page.getByRole("heading", { name: "Filter By" })).toBeVisible();
  await expect(visibleProductHeading(page, "Fixture Phone Alpha")).toBeVisible();
});

test("shows customer-facing filter titles in the sidebar and filter sheet", async ({
  page,
}) => {
  const sidebar = page.locator('[aria-label="Smartphone filters"]');
  await expect(
    sidebar.getByRole("button", { name: "Price", exact: true }),
  ).toBeVisible();
  await expect(
    sidebar.getByRole("button", { name: "Featured Searches", exact: true }),
  ).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "All Filters" }).click();
  const filterSheet = page.getByRole("dialog", { name: "Filters" });
  await expect(
    filterSheet.getByRole("button", { name: "Price", exact: true }),
  ).toBeVisible();
  await filterSheet
    .getByRole("button", { name: "Featured Searches", exact: true })
    .click();
  await expect(filterSheet.getByText("Featured Searches", { exact: true }))
    .toBeVisible();
});

test("allows multiple checkbox selections and reset clears them", async ({
  page,
}) => {
  const sidebar = page.locator('[aria-label="Smartphone filters"]');
  const ramSection = getSidebarSection(sidebar, "Memory (RAM)");
  const optionFor = (label) =>
    ramSection.locator("label").filter({ hasText: label });
  const checkboxFor = (label) =>
    optionFor(label).locator('input[type="checkbox"]');

  await expect(optionFor("8 GB")).toHaveCount(1);
  await expect(optionFor("12 GB")).toHaveCount(1);
  await optionFor("8 GB").click();
  await optionFor("12 GB").click();
  await expect(checkboxFor("8 GB")).toBeChecked();
  await expect(checkboxFor("12 GB")).toBeChecked();

  await expect(visibleProductHeading(page, "Fixture Phone Alpha")).toBeVisible();
  await expect(visibleProductHeading(page, "Fixture Phone Beta")).toBeVisible();
  await expect(visibleProductHeading(page, "Fixture Phone Gamma")).toHaveCount(0);

  await page.getByRole("button", { name: "Reset All" }).click();
  await expect(checkboxFor("8 GB")).not.toBeChecked();
  await expect(checkboxFor("12 GB")).not.toBeChecked();
  await expect(visibleProductHeading(page, "Fixture Phone Gamma")).toBeVisible();
});

test("refresh-rate options match device values with or without whitespace", async ({
  page,
}) => {
  const sidebar = page.locator('[aria-label="Smartphone filters"]');
  const refreshRateSection = getSidebarSection(sidebar, "Refresh Rate");
  const refreshRateOption = refreshRateSection
    .locator("label")
    .filter({ hasText: "120Hz" });
  const refreshRateCheckbox = refreshRateOption.locator(
    'input[type="checkbox"]',
  );

  await refreshRateOption.click();
  await expect(refreshRateCheckbox).toBeChecked();
  await expect(visibleProductHeading(page, "Fixture Phone Alpha")).toBeVisible();
  await expect(visibleProductHeading(page, "Fixture Phone Beta")).toHaveCount(0);
});

test("checkbox filters in every available specification section can be toggled", async ({
  page,
}) => {
  const checkboxSections = [
    "Search & Brands",
    "Memory (RAM)",
    "Storage Capacity",
    "Battery Features",
    "Processor",
    "Network",
    "Refresh Rate",
    "Display",
    "Featured Searches",
    "Camera",
  ];

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "All Filters" }).click();
  const filterSheet = page.getByRole("dialog", { name: "Filters" });

  for (const title of checkboxSections) {
    await filterSheet.getByRole("button", { name: title }).click();
    const checkbox = filterSheet.locator('input[type="checkbox"]').first();
    await expect(
      checkbox,
      `expected ${title} to expose a checkbox option`,
    ).toBeAttached();

    const option = checkbox.locator("xpath=ancestor::label");
    await option.click();
    await expect(checkbox, `${title} option should become selected`).toBeChecked();
    await option.click();
    await expect(checkbox, `${title} option should become unselected`).not.toBeChecked();
    await filterSheet.getByRole("button", { name: "Filters", exact: true }).click();
  }
});

test("price bands behave as single-choice filters and reset", async ({
  page,
}) => {
  const sidebar = page.locator('[aria-label="Smartphone filters"]');
  const priceSection = getSidebarSection(sidebar, "Price");
  const priceBand = priceSection
    .locator("label")
    .filter({ hasText: "₹10,000 - ₹20,000" });
  const priceRadio = priceBand.locator('input[type="radio"]');

  await priceBand.click();
  await expect(priceRadio).toBeChecked();
  await page.getByRole("button", { name: "Reset All" }).click();
  await expect(priceRadio).not.toBeChecked();
});
