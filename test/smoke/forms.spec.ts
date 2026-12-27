import { createHash } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const subscribe = "https://mail.cyccommunitysailing.org/subscription/form";

const newsletterPuzzle = "https://mail.cyccommunitysailing.org/api/public/captcha/altcha";
const contact = "https://mail.cyccommunitysailing.org/forms/contact";
const contactPuzzle = "https://mail.cyccommunitysailing.org/forms/challenge";
// Hosting's emulator, which serves the security header too. Its port is in firebase.json.
const hosting = "http://localhost:4330";

const salt = "0123456789abcdef01234567?expires=1800000000&";
const puzzle = {
  algorithm: "SHA-256",
  challenge: createHash("sha256").update(`${salt}1234`).digest("hex"),
  maxNumber: 300_000,
  salt,
  signature: "made-up",
};
const cors = { "access-control-allow-origin": "*" };

/** Answers for the server at `action`, and returns what the form posts there. */
async function serve(page: Page, action: string, puzzleUrl: string, puzzleStatus = 200): Promise<URLSearchParams[]> {
  const posts: URLSearchParams[] = [];
  await page.route(puzzleUrl, (route) => route.fulfill({ status: puzzleStatus, headers: cors, json: puzzle }));
  await page.route(action, async (route) => {
    posts.push(new URLSearchParams(route.request().postData() ?? ""));
    await route.fulfill({ status: 204 });
  });
  return posts;
}

/** Fills in the newsletter form and returns the fields it posts to Listmonk, without leaving the site. */
async function signUp(page: Page): Promise<URLSearchParams> {
  const posts = await serve(page, subscribe, newsletterPuzzle);
  await page.goto("/newsletter");
  await page.getByLabel("First name").fill("Pat");
  await page.getByLabel("Last name").fill("Example");
  await page.getByLabel("Email").fill("pat@example.com");
  await page.getByLabel("Yes, subscribe me").check();
  await page.getByRole("button", { name: "Subscribe" }).click();
  await expect.poll(() => posts.length).toBe(1);
  return posts[0]!;
}

test("the contact form posts to Directus on the public domain, with a hidden field for bots", async ({ page }) => {
  await page.goto("/contact-us");
  const form = page.locator("form", { has: page.getByRole("button", { name: "Send" }) });
  await expect(form).toHaveAttribute("method", "post");
  await expect(form).toHaveAttribute("action", "https://mail.cyccommunitysailing.org/forms/contact");
  await expect(page.getByRole("button", { name: "Send" })).toBeEnabled();
  await expect(form.locator('input[name="website"]')).not.toBeInViewport();
  await expect(page.getByText("isn't connected yet")).toHaveCount(0);
});

test("the newsletter form joins first and last name into Listmonk's one name", async ({ page }) => {
  const posted = await signUp(page);
  expect(posted.get("name")).toBe("Pat Example");
  expect(posted.get("email")).toBe("pat@example.com");
  expect(posted.get("l")).toMatch(/^[0-9a-f-]{36}$/);
  expect(posted.get("next")).toBe("https://cyccommunitysailing.org/newsletter/check-your-email");
  expect(posted.get("nonce")).toBe("");
});

/** The answer a form posted, read back. */
const answer = (posted: URLSearchParams) =>
  JSON.parse(Buffer.from(posted.get("altcha") ?? "", "base64").toString() || "null");
const solved = {
  algorithm: "SHA-256",
  challenge: puzzle.challenge,
  number: 1234,
  salt,
  signature: puzzle.signature,
};

async function sendMessage(page: Page) {
  await page.getByLabel("Email", { exact: true }).fill("pat@example.com");
  await page.getByLabel("Message").fill("Do you still have spots in the July adult class?");
  await page.getByRole("button", { name: "Send" }).click();
}

test("the newsletter form posts the puzzle's answer", async ({ page }) => {
  expect(answer(await signUp(page))).toEqual(solved);
});

test("the contact form posts the puzzle's answer, under the security header", async ({ page }) => {
  await page.route("https://www.openstreetmap.org/**", (route) => route.fulfill({ body: "" }));
  const posts = await serve(page, contact, contactPuzzle);
  await page.goto(`${hosting}/contact-us`);
  await sendMessage(page);
  await expect.poll(() => posts.length).toBe(1);
  expect(answer(posts[0]!)).toEqual(solved);
});

test("a form with no puzzle to solve still posts, for the server to decide", async ({ page }) => {
  const posts = await serve(page, contact, contactPuzzle, 404);
  await page.goto("/contact-us");
  await sendMessage(page);
  await expect.poll(() => posts.length).toBe(1);
  expect(posts[0]!.get("altcha")).toBe("");
});

test("without JavaScript, both forms say to email instead", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const path of ["/contact-us", "/newsletter"]) {
    await page.goto(path);
    const note = page.locator("form[data-puzzle] noscript p");
    await expect(note, path).toBeVisible();
    await expect(note, path).toContainText("This form needs JavaScript. You can email us at");
  }
  await context.close();
});

test("the pages a form sends a visitor to load, and stay out of search", async ({ page }) => {
  for (const [path, heading] of [
    ["/contact-us/sent", "Message Sent"],
    ["/contact-us/not-sent", "Message Not Sent"],
    ["/newsletter/check-your-email", "Check Your Email"],
    ["/donate/thank-you", "Thank You for Your Gift"],
  ] as const) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  }
  const sitemap = await (await page.request.get("/sitemap-0.xml")).text();
  expect(sitemap).not.toContain("/contact-us/");
  expect(sitemap).not.toContain("/newsletter/");
  expect(sitemap).not.toContain("/donate/");
});
