import { expect, test } from "@playwright/test";

// Hosting's emulator, which serves the site's redirects. Its port is in firebase.json.
const hosting = "http://localhost:4330";

// What browsers and phones ask for without a page naming it. One that's missing is a 404 on every visit.
for (const [path, type] of [
  ["/favicon.ico", /^image\//],
  ["/apple-touch-icon.png", /^image\/png/],
  ["/apple-touch-icon-precomposed.png", /^image\/png/],
] as const) {
  test(`${path} is there`, async ({ request }) => {
    const response = await request.get(hosting + path);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(type);
  });
}
