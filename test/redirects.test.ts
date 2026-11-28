import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface Redirect {
  source: string;
  destination: string;
}
const redirects = (JSON.parse(readFileSync("firebase.json", "utf8")) as { hosting: { redirects: Redirect[] } }).hosting
  .redirects;

/** A Firebase Hosting glob, such as `/event-details/**` or `/a{,/**}`, as a regular expression. */
function glob(source: string): RegExp {
  const pattern = source
    .replace(/[.+?^$()|[\]\\]/g, "\\$&")
    .replace(/\{([^}]*)\}/g, (_, options: string) => `(${options.split(",").join("|")})`)
    .replace(/\*\*/g, "\0")
    .replace(/\*/g, "[^/]*")
    .replace(/\0/g, ".*");
  return new RegExp(`^${pattern}$`);
}

describe("the site's redirects", () => {
  it("send each old address straight to its last, never through another redirect", () => {
    const chained = redirects.filter((r) => redirects.some((s) => glob(s.source).test(r.destination)));
    expect(chained).toEqual([]);
  });

  it("read the globs they use", () => {
    expect(glob("/event-details/**").test("/event-details/summer-camp/2027")).toBe(true);
    expect(glob("/a{,/**}").test("/a")).toBe(true);
    expect(glob("/a{,/**}").test("/a/b")).toBe(true);
    expect(glob("/program/opti-race-team").test("/opti-race-team")).toBe(false);
  });
});
