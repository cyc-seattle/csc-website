import { describe, expect, it } from "vitest";
import { glob, redirects } from "../src/lib/redirects.ts";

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
