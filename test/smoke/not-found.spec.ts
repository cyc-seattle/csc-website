import { expect, test, type Page } from "@playwright/test";

// Hosting's emulator, which answers a missing address with the 404 page. Its port is in firebase.json.
const hosting = "http://localhost:4330";

/** The reports a page sends, as they arrive. */
function reportsFrom(page: Page): Record<string, string>[] {
  const reports: Record<string, string>[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname === "/client-error.txt") reports.push(Object.fromEntries(url.searchParams));
  });
  return reports;
}

test("a missing page is reported once, with the page that linked to it and neither one's query", async ({ page }) => {
  const reports = reportsFrom(page);
  await page.goto(`${hosting}/donate?email=sailor@example.com`);
  await page.evaluate(() => location.assign("/old-page?email=sailor@example.com"));
  await expect(page.getByRole("heading", { name: "Page Not Found" })).toBeVisible();
  await expect.poll(() => reports.length).toBe(1);
  await page.waitForTimeout(300);
  expect(reports).toEqual([{ kind: "not-found", page: "/old-page", referrer: `${hosting}/donate` }]);
});

test("a missing page is reported when its pictures are in the browser's cache", async ({ page }) => {
  const reports = reportsFrom(page);
  await page.goto(`${hosting}/old-page`);
  await expect.poll(() => reports.length).toBe(1);
  await page.goto(`${hosting}/older-page`);
  await expect.poll(() => reports.length).toBe(2);
  expect(reports[1]).toEqual({ kind: "not-found", page: "/older-page" });
});

test("a missing page isn't reported when no picture loads, as for a bot", async ({ page }) => {
  const reports = reportsFrom(page);
  await page.route(/\.(webp|jpg|jpeg|png|avif)$/, (route) => route.abort());
  await page.goto(`${hosting}/old-page`, { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "Page Not Found" })).toBeVisible();
  expect(reports).toEqual([]);
});
