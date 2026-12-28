import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// Every address Wix redirected must still land on a page (cyc-seattle/platform#211). The list is Wix's export
// (Marketing & SEO > SEO > URL Redirect Manager > Export), read by its header, so a new export drops straight in.
// Locally and in CI this asks the Hosting emulator, which serves dist/ with firebase.json's rules. Set
// REDIRECTS_BASE_URL to ask the live site instead, whose pages come from prod's Directus, not the fixtures.
const base = process.env["REDIRECTS_BASE_URL"] ?? "http://localhost:4330";

/** Splits CSV text into rows of fields, with RFC 4180's quoting, leaving out blank lines. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const endRow = () => {
    row.push(field);
    if (row.some((f) => f.trim())) rows.push(row);
    row = [];
    field = "";
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted && c === '"' && text[i + 1] === '"') {
      field += '"';
      i++;
    } else if (c === '"') {
      quoted = !quoted;
    } else if (quoted) {
      field += c;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      endRow();
    } else if (c !== "\r") {
      field += c;
    }
  }
  endRow();
  return rows;
}

/** Each old address in Wix's export, as a path with its query. Wix writes a full URL or a path. */
function wixOldPaths(csv: string): string[] {
  const [header, ...rows] = parseCsv(csv.replace(/^\uFEFF/, ""));
  const column = header!.findIndex((name) => /old|from|source/i.test(name));
  if (column < 0) throw new Error(`Wix's export has no old-address column: ${header!.join(", ")}`);
  return rows.map((row) => {
    const url = new URL(row[column]!.trim(), "https://cyccommunitysailing.org");
    return url.pathname + url.search;
  });
}

// Old addresses Wix's export left out, in a file of their own so a new export doesn't drop them.
const files = ["test/wix-redirects.csv", "test/old-addresses.csv"];
const paths = [...new Set(files.flatMap((file) => wixOldPaths(readFileSync(file, "utf8"))))];

test("Wix's export lists addresses", () => {
  expect(paths.length).toBeGreaterThan(0);
});

for (const path of paths) {
  test(`${path} lands on a page`, async ({ request }) => {
    const response = await request.get(new URL(path, base).href, { maxRedirects: 0 });
    // Some old addresses, such as /summer-camps, are pages of their own on the new site.
    if (response.status() === 200) return;
    const location = new URL(response.headers()["location"]!, base);
    // The old page of links goes to Sail Team for now, so its redirect is temporary and leaves the site.
    if (path === "/resources") {
      expect(response.status(), path).toBe(302);
      expect(location.origin, path).toBe("https://cycsail.team");
      return;
    }
    expect(response.status(), path).toBe(301);

    expect(location.origin, path).toBe(new URL(base).origin);
    // Straight to the page: a second redirect is a slower hop for visitors and search engines.
    const page = await request.get(location.href, { maxRedirects: 0 });
    expect(page.status(), `${path} → ${location.pathname}`).toBe(200);
  });
}
