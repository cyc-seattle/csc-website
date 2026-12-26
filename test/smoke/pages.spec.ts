import { expect, test, type Page } from "@playwright/test";

// Every page the sitemap lists, as a path such as /donate.
async function sitemapPaths(page: Page): Promise<string[]> {
  const response = await page.request.get("/sitemap-0.xml");
  expect(response.ok()).toBe(true);
  return [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
}

test("the sitemap lists every page", async ({ page }) => {
  const paths = await sitemapPaths(page);
  for (const path of ["/", "/contact-us", "/donate", "/summer-camps", "/opti-race-team", "/program/learn-to-sail"]) {
    expect(paths).toContain(path);
  }
  expect(paths.filter((p) => p.startsWith("/program-category"))).toEqual([]);
});

test("every page loads, with a heading, its pictures and videos, and links that work", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`${page.url()}: ${m.text()}`);
  });
  const links = new Set<string>();
  // Contact Us's map is OpenStreetMap's; the smoke test stays off the network.
  await page.route("https://www.openstreetmap.org/**", (route) => route.fulfill({ body: "" }));

  for (const path of await sitemapPaths(page)) {
    await test.step(path, async () => {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();

      // Loads the lazy pictures too, then checks that each one has pixels. An album's stay hidden until it opens.
      const pictures = page.locator("img:not(dialog img)");
      for (const img of await pictures.all()) await img.scrollIntoViewIfNeeded();
      const broken = await pictures.evaluateAll((imgs: HTMLImageElement[]) =>
        imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src),
      );
      expect(broken, path).toEqual([]);

      const media = await page
        .locator("video")
        .evaluateAll((vs) => vs.flatMap((v) => [v.getAttribute("src"), v.getAttribute("poster")]));
      for (const src of media) if (src) links.add(src);

      for (const href of await page
        .locator("a[href^='/']")
        .evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) {
        links.add(href.split("#")[0]!);
      }
    });
  }

  expect([...links]).toContain("/media/00000000-0000-4000-8000-000000000011.mp4");
  for (const href of links) {
    const response = await page.request.get(href);
    expect(response.status(), `link to ${href}`).toBe(200);
  }
  expect(errors).toEqual([]);
});

test("a page that doesn't exist says so", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page Not Found" })).toBeVisible();
});

test("only prod's build counts visits in Google Analytics", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("script[src*='googletagmanager']")).toHaveCount(0);
});

test("a banner grows on a wide screen and keeps its picture's focal point in view", async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1440 });
  await page.goto("/calendar");
  const banner = page.locator("[data-banner]");
  expect((await banner.boundingBox())!.height).toBe(448);
  await expect(banner.locator("img")).toHaveCSS("object-position", "50% 30%");
});

test("the phone menu opens without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  // Contact Us sits in the phone header already, so check one of the menu's own links instead.
  const firstItem = page.locator("details nav a").first();
  await expect(firstItem).toBeHidden();
  await page.getByLabel("Menu", { exact: true }).click();
  await expect(firstItem).toBeVisible();
  await context.close();
});

test("no page is wider than a phone", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  for (const path of await sitemapPaths(page)) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(390);
  }
  await context.close();
});

test("every cell in a schedule is the same height, whatever it holds", async ({ browser }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    for (const path of [
      "/summer-camps",
      "/opti-race-team",
      "/adult-sailing",
      "/program/learn-to-sail",
      "/program/opti-race",
      "/program/adult-learn-to-sail",
    ]) {
      await page.goto(path);
      // Each schedule's visible cells, by height: one height per schedule.
      const heights = await page.evaluate(() =>
        Array.from(document.querySelectorAll(".card"), (schedule) => {
          const cells = Array.from(schedule.querySelectorAll(".schedule-cell"), (c) => c as HTMLElement);
          return [...new Set(cells.filter((c) => c.offsetParent).map((c) => c.offsetHeight))];
        }),
      );
      for (const h of heights.filter((h) => h.length > 0)) expect(h, `${path} at ${viewport.width}px`).toHaveLength(1);
    }
    await context.close();
  }
});

test("a gallery photo opens the album at that photo, and Escape closes it", async ({ page }) => {
  await page.goto("/summer-camps");
  const gallery = page.locator("section", { has: page.getByRole("heading", { name: "Gallery" }) });
  const card = gallery.locator("[data-album-open]").nth(2);
  await card.click();
  const album = page.getByRole("dialog", { name: "Gallery" });
  await expect(album).toBeVisible();
  await expect(album.getByText("3 / 5")).toBeVisible();
  await expect(album.locator("img").nth(2)).toBeInViewport();

  await page.keyboard.press("ArrowDown");
  await expect(album.getByText("4 / 5")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(album).toBeHidden();
  await expect(card).toBeFocused();
});

test("a crew card opens the album with their name, title and bio", async ({ page }) => {
  await page.goto("/summer-camps");
  const crew = page.locator("section", { has: page.getByRole("heading", { name: "Meet Our Crew" }) });
  const name = (await crew.locator("h3").first().textContent())!;
  await crew.locator("article").first().click();
  const album = page.getByRole("dialog", { name: "Meet Our Crew" });
  await expect(album.getByRole("heading", { name })).toBeInViewport();
  await album.getByRole("button", { name: "Close" }).click();
  await expect(album).toBeHidden();
});

test("an album opens without JavaScript, at its first photo", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/summer-camps");
  await page.locator("[data-album-open]").last().click();
  await expect(page.getByRole("dialog", { name: "Gallery" })).toBeVisible();
  await context.close();
});

test("the calendar shows a month at a time, and steps through them", async ({ page }) => {
  await page.goto("/calendar/race-teams#m-2027-03");
  const months = page.locator("[data-month]:visible");
  await expect(months).toHaveCount(1);
  await expect(months.getByRole("heading", { level: 2 })).toHaveText("March 2027");
  await months.getByRole("button", { name: "Next month" }).click();
  await expect(page.locator("[data-month]:visible").getByRole("heading", { level: 2 })).toHaveText("April 2027");
  expect(new URL(page.url()).hash).toBe("#m-2027-04");
});

test("the calendar lists every month without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/calendar");
  expect(await page.locator("[data-month]:visible").count()).toBeGreaterThan(1);
  await expect(page.getByRole("button", { name: "Next month" })).toHaveCount(0);
  await context.close();
});

test("each calendar's Subscribe offers its own feed", async ({ page }) => {
  await page.goto("/calendar/race-teams");
  await page.getByText("Subscribe", { exact: true }).click();
  const google = await page.getByRole("link", { name: "Google Calendar" }).getAttribute("href");
  expect(google).toBe(
    `https://calendar.google.com/calendar/render?cid=${encodeURIComponent("webcal://cyccommunitysailing.org/calendar/race-teams.ics")}`,
  );
  const ics = await page.request.get("/calendar/race-teams.ics");
  expect(ics.ok()).toBe(true);
  expect(await ics.text()).toMatch(/^BEGIN:VCALENDAR/);
});

test("a team's card goes to the team's page, not to Clubspot", async ({ page }) => {
  await page.goto("/race-teams");
  await expect(page.locator('article a[href*="theclubspot.com"]')).toHaveCount(0);
  await page.getByRole("link", { name: "Learn more about Opti Race Team" }).click();
  await expect(page).toHaveURL(/\/opti-race-team$/);
});
