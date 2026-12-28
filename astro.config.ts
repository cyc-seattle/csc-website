import { createReadStream, existsSync } from "node:fs";
import { cp, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import type { AstroIntegration } from "astro";
import { defineConfig } from "astro/config";
import { addressList, oldPaths } from "./src/lib/addresses.ts";
import { redirectFor } from "./src/lib/redirects.ts";
import { resultPages } from "./src/lib/result-pages.ts";

/** Serves the snapshot's videos, .content/media/, at /media: from the dev server, and copied into dist/media/. */
const media: AstroIntegration = {
  name: "media",
  hooks: {
    "astro:server:setup": ({ server }) => {
      server.middlewares.use("/media", (req, res, next) => {
        const path = join(".content/media", basename(decodeURIComponent(req.url ?? "")));
        if (!existsSync(path)) return next();
        res.setHeader("Content-Type", "video/mp4");
        createReadStream(path).pipe(res);
      });
    },
    "astro:build:done": async ({ dir }) => {
      if (existsSync(".content/media"))
        await cp(".content/media", join(fileURLToPath(dir), "media"), { recursive: true });
    },
  },
};

/**
 * Stops the build when a page links to an address the site redirects, such as Wix's `/program-category/*`. It still
 * works, but a menu item never shows as the current page, and it's a second request for every click.
 */
const directLinks: AstroIntegration = {
  name: "direct-links",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const root = fileURLToPath(dir);
      const pages = (await readdir(root, { recursive: true })).filter((f) => f.endsWith(".html"));
      const pagesByLink = new Map<string, Set<string>>();
      for (const page of pages) {
        const html = await readFile(join(root, page), "utf8");
        for (const [, href] of html.matchAll(/\bhref="(?:https:\/\/cyccommunitysailing\.org)?(\/[^"#?]*)/g))
          if (redirectFor(href!)) pagesByLink.set(href!, (pagesByLink.get(href!) ?? new Set()).add(`/${page}`));
      }
      if (pagesByLink.size > 0) {
        const lines = [...pagesByLink].map(([href, on]) => {
          const where = [...on].slice(0, 3).join(", ") + (on.size > 3 ? ` and ${on.size - 3} more` : "");
          return `${href} redirects to ${redirectFor(href)}. It's on ${where}.`;
        });
        throw new Error(`Link straight to each page, not through a redirect:\n${lines.join("\n")}`);
      }
    },
  },
};

const site = "https://cyccommunitysailing.org";

/** Publishes the site's addresses at /addresses.json. platform's Directus keeps them, and checks that each still works. */
const addresses: AstroIntegration = {
  name: "addresses",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const root = fileURLToPath(dir);
      const files = ["test/wix-redirects.csv", "test/old-addresses.csv"];
      const old = (await Promise.all(files.map((file) => readFile(file, "utf8")))).flatMap((csv) =>
        oldPaths(csv, site),
      );
      await writeFile(join(root, "addresses.json"), JSON.stringify(await addressList(root, site, old, new Date())));
    },
  },
};

export default defineConfig({
  site,
  output: "static",
  // Every page is a file, such as /donate.html, so Firebase Hosting's clean URLs keep Wix's paths: /donate.
  trailingSlash: "never",
  build: { format: "file" },
  integrations: [
    sitemap({ filter: (page) => !resultPages.includes(new URL(page).pathname) }),
    media,
    directLinks,
    addresses,
  ],
  // A script or font stays a file, which the security headers allow from 'self', not inlined, which they would block.
  vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
});
