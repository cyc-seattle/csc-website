import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { redirectFor, redirects } from "./redirects.ts";

/** What the build publishes at /addresses.json, for platform's `website-addresses` hook to keep and check. */
export interface AddressList {
  built_at: string;
  pages: { url: string; title: string }[];
  feeds: { url: string }[];
  redirects: { url: string; target: string }[];
}

const entities: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

/** The old addresses in a file of old and new ones, as paths. Wix writes a full URL or a path. */
export function oldPaths(csv: string, site: string): string[] {
  return csv
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.split(",")[0]!.replaceAll('"', "").trim())
    .filter((old) => old !== "")
    .map((old) => new URL(old, site).pathname);
}

/** Every address of the built site in `dist`: its pages, its calendar feeds, and the old addresses it redirects. */
export async function addressList(dist: string, site: string, old: string[], builtAt: Date): Promise<AddressList> {
  const url = (path: string) => new URL(path, site).href;
  const files = (await readdir(dist, { recursive: true })).sort();
  const pages = await Promise.all(
    files
      .filter((file) => file.endsWith(".html") && file !== "404.html")
      .map(async (file) => {
        const title = /<title>([^<]*)<\/title>/.exec(await readFile(join(dist, file), "utf8"))?.[1] ?? "";
        return {
          url: url(`/${file.replace(/\.html$/, "").replace(/^index$/, "")}`),
          // Every page but home ends its title with the club's name.
          title: title
            .replace(/ \| CYC Community Sailing Center$/, "")
            .replace(/&(amp|lt|gt|quot|#39);/g, (entity) => entities[entity]!),
        };
      }),
  );
  // A redirect for a whole family of addresses, such as /event-details/**, shows as the ones in it people have.
  const paths = new Set([...redirects.map(({ source }) => source).filter((source) => !/[*{]/.test(source)), ...old]);
  return {
    built_at: builtAt.toISOString(),
    pages,
    feeds: files.filter((file) => file.endsWith(".ics")).map((file) => ({ url: url(`/${file}`) })),
    redirects: [...paths].flatMap((path) => {
      const target = redirectFor(path);
      return target === undefined ? [] : [{ url: url(path), target: url(target) }];
    }),
  };
}
