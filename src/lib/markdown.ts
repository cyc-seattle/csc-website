import { Marked, type Tokens } from "marked";
import { icons } from "./icons.ts";

/**
 * Markdown as the site draws it. A quote is a notice, the same as `NoticeCard`'s navy one; a first line that's all bold,
 * such as `> **Spring Registration Open Now**`, is its title.
 */
export const markdown = new Marked({
  renderer: {
    blockquote({ tokens }) {
      const [first, ...rest] = tokens.filter((t) => t.type !== "space");
      const strong = first?.type === "paragraph" ? (first as Tokens.Paragraph).tokens : [];
      const titled = strong.length === 1 && strong[0]!.type === "strong";
      const title = titled
        ? `<p class="notice-title">${this.parser.parseInline((strong[0] as Tokens.Strong).tokens)}</p>`
        : "";
      const body = this.parser.parse(titled ? rest : tokens);
      return `<div class="not-prose notice notice-navy"><span class="notice-icon">${icons.info}</span><div class="notice-body">${title}${body}</div></div>`;
    },
  },
});

/** Whether a body is one short paragraph or heading, a lead that reads fine on the page without a panel around it. */
export function isLead(source: string): boolean {
  const blocks = markdown.lexer(source).filter((t) => t.type !== "space");
  return blocks.length === 1 && ["paragraph", "heading"].includes(blocks[0]!.type) && blocks[0]!.raw.length <= 300;
}
