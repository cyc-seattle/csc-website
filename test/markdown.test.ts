import { describe, expect, it } from "vitest";
import { isLead, markdown } from "../src/lib/markdown.ts";

describe("markdown", () => {
  it("draws a quote as a notice, its bold first line as the title", async () => {
    const html = await markdown.parse("> **Spring registration is open**\n>\n> Sign up by March 1.");
    expect(html).toContain('class="not-prose notice notice-navy"');
    expect(html).toContain('<p class="notice-title">Spring registration is open</p>');
    expect(html).toContain("<p>Sign up by March 1.</p>");
  });

  it("draws a quote with no bold first line as a notice with no title", async () => {
    const html = await markdown.parse("> Sign up by March 1.");
    expect(html).not.toContain("notice-title");
    expect(html).toContain("<p>Sign up by March 1.</p>");
  });
});

describe("isLead", () => {
  it("is one short paragraph or heading", () => {
    expect(isLead("Members check out a dinghy for the afternoon.")).toBe(true);
    expect(isLead("#### Ages 6 to 16")).toBe(true);
  });

  it("isn't several blocks or a long paragraph", () => {
    expect(isLead("One.\n\nTwo.")).toBe(false);
    expect(isLead("word ".repeat(80))).toBe(false);
  });
});
