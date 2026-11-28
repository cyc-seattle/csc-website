import { readFileSync } from "node:fs";

interface Redirect {
  source: string;
  destination: string;
}

export const redirects = (JSON.parse(readFileSync("firebase.json", "utf8")) as { hosting: { redirects: Redirect[] } })
  .hosting.redirects;

/** A Firebase Hosting glob, such as `/event-details/**` or `/a{,/**}`, as a regular expression. */
export function glob(source: string): RegExp {
  const pattern = source
    .replace(/[.+?^$()|[\]\\]/g, "\\$&")
    .replace(/\{([^}]*)\}/g, (_, options: string) => `(${options.split(",").join("|")})`)
    .replace(/\*\*/g, "\0")
    .replace(/\*/g, "[^/]*")
    .replace(/\0/g, ".*");
  return new RegExp(`^${pattern}$`);
}

/** Where a path on the site redirects to, or undefined when it's served as it is. */
export function redirectFor(path: string): string | undefined {
  return redirects.find((r) => glob(r.source).test(path))?.destination;
}
