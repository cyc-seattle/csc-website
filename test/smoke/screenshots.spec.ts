import { test } from "@playwright/test";

// For a UI PR's description (AGENTS.md): `mise run screenshots` saves each page at both review sizes to screenshots/.
const pages = [
  ["home", "/"],
  ["group", "/summer-camps"],
  ["teams", "/race-teams"],
  ["race-team", "/opti-race-team"],
  ["pods", "/doublehanded-race-team"],
  ["clinics", "/performance-clinics"],
  ["adult", "/adult-sailing"],
  ["program", "/program/learn-to-sail"],
  ["program-race", "/program/opti-race"],
  ["program-adult", "/program/adult-learn-to-sail"],
  ["sailfest", "/summer-sailfest"],
  ["crew", "/our-crew"],
  ["donate", "/donate"],
  ["contact", "/contact-us"],
  ["newsletter", "/newsletter"],
  ["sponsorships", "/sponsorships"],
  ["policy", "/policy/cancellation-policy"],
  ["calendar", "/calendar"],
  ["calendar-race-teams", "/calendar/race-teams#m-2027-03"],
] as const;
const sizes = { laptop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } } as const;

for (const [name, path] of pages) {
  for (const [size, viewport] of Object.entries(sizes)) {
    test(`${name} at ${size}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(path);
      for (const img of await page.locator("img:not(dialog img)").all()) await img.scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `screenshots/${name}-${size}.png`, fullPage: true });
    });
  }
}

// Close-ups of each schedule at twice the size, to check its gaps and stripes.
const schedules = [
  ["summer-schedule", "/summer-camps", ".card:has(> .schedule-title)", ".card:has(.schedule-cell)"],
  ["summer-board", "/summer-camps", "#summary-board", "#summary-board"],
  [
    "adult-schedule",
    "/adult-sailing",
    ".card:has(> .schedule-title):has(.schedule-cell-class)",
    ".card:has(.schedule-cell-class)",
  ],
  [
    "race-schedule",
    "/opti-race-team",
    ".card:has(> .schedule-title):has(.schedule-cell-day)",
    ".card:has(.schedule-cell-day-tile)",
  ],
] as const;
for (const [name, path, laptop, phone] of schedules) {
  for (const [size, viewport] of Object.entries(sizes)) {
    test(`${name} close-up at ${size}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
      const page = await context.newPage();
      await page.goto(path);
      // On a phone, a group's schedule is each card's own weeks.
      const schedule = page.locator(size === "laptop" ? laptop : phone);
      await schedule.first().screenshot({ path: `screenshots/${name}-${size}.png` });
      await context.close();
    });
  }
}
