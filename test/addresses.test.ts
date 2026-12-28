import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addressList, oldPaths, type AddressList } from "../src/lib/addresses.ts";

const site = "https://cyccommunitysailing.org";
let dist: string;
let list: AddressList;

beforeAll(async () => {
  dist = await mkdtemp(join(tmpdir(), "addresses-"));
  await mkdir(join(dist, "program"));
  for (const [file, title] of [
    ["index.html", "Home"],
    ["404.html", "Page Not Found"],
    ["program/learn-to-sail.html", "Learn &amp; Sail | CYC Community Sailing Center"],
  ])
    await writeFile(join(dist, file!), `<html><head><title>${title}</title></head></html>`);
  await writeFile(join(dist, "calendar.ics"), "BEGIN:VCALENDAR");
  const old = ["/event-details/fall-regatta", "/program/learn-to-sail"];
  list = await addressList(dist, site, old, new Date("2026-01-01T00:00:00Z"));
});
afterAll(() => rm(dist, { recursive: true }));

describe("the list of the site's addresses", () => {
  it("holds each page with its title, but not the one for a missing page", () => {
    expect(list.pages).toEqual([
      { url: `${site}/`, title: "Home" },
      { url: `${site}/program/learn-to-sail`, title: "Learn & Sail" },
    ]);
  });

  it("holds each calendar feed, and when it was built", () => {
    expect(list.feeds).toEqual([{ url: `${site}/calendar.ics` }]);
    expect(list.built_at).toBe("2026-01-01T00:00:00.000Z");
  });

  it("holds each redirect with where it leads, and a pattern only as the old addresses it covers", () => {
    const targets = new Map(list.redirects.map(({ url, target }) => [url, target]));
    expect(targets.get(`${site}/donations`)).toBe(`${site}/donate`);
    expect(targets.get(`${site}/event-details/fall-regatta`)).toBe(`${site}/calendar`);
    expect(targets.has(`${site}/program/learn-to-sail`)).toBe(false);
    expect([...targets.keys()].filter((url) => /[*{]/.test(url))).toEqual([]);
  });

  it("reads the old addresses in a file, whether each is a path or a full address", () => {
    expect(oldPaths(`\uFEFFOld URL,New URL\r\n/crew,/our-crew\r\n"${site}/clinics",/\r\n`, site)).toEqual([
      "/crew",
      "/clinics",
    ]);
  });
});
