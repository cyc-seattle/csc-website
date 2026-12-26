import { expect, test, type Page } from "@playwright/test";

// Hosting's emulator, which serves the security header too. Its port is in firebase.json.
const hosting = "http://localhost:4330";

/** The error reports a page sends, as they arrive. */
function reportsFrom(page: Page): Record<string, string>[] {
  const reports: Record<string, string>[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname === "/client-error.txt") reports.push(Object.fromEntries(url.searchParams));
  });
  return reports;
}

test("a working page reports nothing", async ({ page }) => {
  const reports = reportsFrom(page);
  await page.goto(`${hosting}/donate`, { waitUntil: "networkidle" });
  expect(reports).toEqual([]);
});

test("a script that fails is reported once, with its page but not the page's query", async ({ page }) => {
  const reports = reportsFrom(page);
  await page.route("**/broken.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: "for (let i = 0; i < 3; i++) setTimeout(() => { throw new Error('Broken'); });",
    }),
  );
  await page.goto(`${hosting}/donate?email=sailor@example.com`);
  await page.addScriptTag({ url: "/broken.js" });
  await expect.poll(() => reports.length).toBe(1);
  await page.waitForTimeout(300);
  expect(reports).toHaveLength(1);
  expect(reports[0]).toMatchObject({ kind: "script", page: "/donate", message: "Uncaught Error: Broken" });
  expect(reports[0]!["source"]).toMatch(/^\/broken\.js:1:\d+$/);
});

test("a rejected promise in the site's script is reported", async ({ page }) => {
  const reports = reportsFrom(page);
  await page.route("**/broken.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: "Promise.reject(new Error('Refused'));" }),
  );
  await page.goto(`${hosting}/donate`);
  await page.addScriptTag({ url: "/broken.js" });
  await expect
    .poll(() => reports)
    .toEqual([{ kind: "script", page: "/donate", message: "Refused", source: "promise" }]);
});

test("a picture on the page that won't load is reported", async ({ page }) => {
  const reports = reportsFrom(page);
  await page.route(/\/_astro\/.*\.(webp|jpg|jpeg|png|avif)$/, (route) => route.fulfill({ status: 404 }));
  await page.goto(hosting);
  await expect.poll(() => reports.length).toBeGreaterThan(0);
  expect(reports[0]).toMatchObject({ kind: "file", page: "/" });
  expect(reports[0]!["source"]).toMatch(/^\/_astro\//);
  await page.waitForTimeout(500);
  expect(reports.length).toBeLessThanOrEqual(5);
});

test("what the security header blocks is reported, and another site's failure isn't", async ({ page }) => {
  const reports = reportsFrom(page);
  await page.route("https://www.googletagmanager.com/**", (route) => route.abort());
  await page.goto(`${hosting}/donate`);
  await page.evaluate(() => {
    for (const src of ["https://www.googletagmanager.com/gtag/js", "https://example.com/a.js?key=1"]) {
      const script = document.createElement("script");
      script.src = src;
      document.head.append(script);
    }
  });
  await expect.poll(() => reports.length).toBe(1);
  await page.waitForTimeout(300);
  expect(reports).toEqual([
    { kind: "blocked", page: "/donate", message: "script-src-elem", source: "https://example.com/a.js" },
  ]);
});

test("a picture Google Ads' tag asks for is blocked, and not reported", async ({ page }) => {
  const reports = reportsFrom(page);
  await page.goto(`${hosting}/donate`);
  const blocked = await page.evaluate(async () => {
    const seen: string[] = [];
    document.addEventListener("securitypolicyviolation", (event) => seen.push(new URL(event.blockedURI).host));
    for (const src of [
      "https://www.google.com/ccm/collect?a=1",
      "https://ad.doubleclick.net/ccm/s/collect",
      "https://www.google.co.uk/ads/ga-audiences",
    ]) {
      new Image().src = src;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
    return seen;
  });
  expect(blocked).toEqual(["www.google.com", "ad.doubleclick.net", "www.google.co.uk"]);
  expect(reports).toEqual([]);
});

test("the address reports go to answers, and is never cached", async ({ page }) => {
  const response = await page.request.get(`${hosting}/client-error.txt?kind=script`);
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("no-store");
});
