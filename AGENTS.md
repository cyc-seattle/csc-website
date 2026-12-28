# AGENTS.md

Guidance for coding agents working in this repository.

Follow `cyc:conventions` (the rules shared by every cyc-seattle repo).

## Overview

`csc-website` is CYC Community Sailing Center's public website, `cyccommunitysailing.org`. It replaces the Wix site
([cyc-seattle/platform#150](https://github.com/cyc-seattle/platform/issues/150)). It's a static Astro site with
Tailwind: the build reads the `website_*` collections and the catalog's programs and program groups from the platform's Directus
([cyc-seattle/platform](https://github.com/cyc-seattle/platform)), resizes the pictures, and writes plain HTML that
Firebase Hosting serves. Visitors never call Directus, and the pages run next to no JavaScript: the menus open with
`<details>` and CSS. The newsletter form's few lines, `src/scripts/join-name.js`, run inline, which the security header
allows by their hash. The photo albums' script, `src/scripts/album.js`, and the calendar's, `src/scripts/calendar.js`,
are files of their own (Astro would inline a small one, and the header would block it). The albums and the
calendar work without them. The two forms need `src/scripts/puzzle.js`, and without it they say to email instead.

The live site counts visits in the club's Google Analytics property
([cyc-seattle/csc-website#10](https://github.com/cyc-seattle/csc-website/issues/10)): `Base.astro` loads Google's
`gtag.js` and `src/scripts/analytics.js` when `PUBLIC_GA_MEASUREMENT_ID` is set, which `mise.toml` does only on prod, so
previews, tests and local builds count nothing. The security header allows Google's tag domains, and no other third
party's script. The tag sets Google's first-party cookies, with no consent banner.

Every page also reports what breaks in the visitor's browser, with no other service: `src/scripts/errors.js` requests
`/client-error.txt` with the error in its query, which Hosting logs and platform's `infra` stack alerts on
([platform's docs](https://cyc-seattle.github.io/platform/website/#errors)). It reports only the site's own scripts and
what the security header blocks, never a page's query. It leaves out files that don't load, because bots skip them. The 404
page reports itself the same way, with `src/scripts/not-found.js`, once one of its pictures has loaded.

Staff don't edit the site. Coding agents change its content in Directus and its code here.

This repo held the Wix site's synced code until the move. It's in the git history.

## Tasks

mise provides the tools. Run `mise trust`, then `mise run install`.

- `mise run ci`: `check`, `test`, then `smoke`
- `mise run check`: `pull`, then `astro check` (types, `.astro` files too), Prettier check, ESLint
- `mise run pull`: write the content snapshot to `.content/` (below)
- `mise run dev`: `pull`, then serve the site locally, reloading on change
- `mise run build`: `pull`, then build the site into `dist/`
- `mise run preview`: serve `dist/`
- `mise run format`: fix formatting and lint
- `mise run test`: run the unit tests with Vitest
- `mise run smoke`: `build`, then visit every page in the sitemap in Chromium: each loads with a heading and its
  pictures, and every link on the site works
- `mise run deploy`: build from prod's Directus and deploy the live site, then `check-live` (below)
- `mise run check-live`: request every page in the live site's sitemap, and every file and address of the site's they
  name, and fail if any doesn't answer
- `mise run screenshots`: save the main pages at laptop and phone sizes to `screenshots/`, from `dist/`

Playwright downloads a Chromium that runs on most Linux, macOS, and Windows machines. Where it can't, such as on NixOS,
point `PLAYWRIGHT_BROWSERS_PATH` at a matching set of browsers in a git-ignored `mise.local.toml`.

## Content

Every word and picture on the site comes from Directus. Change content there, not here.

**Before you write or change any text visitors read, follow [docs/content-style.md](docs/content-style.md).** Above all,
never type a date, time or price into text: the site shows them from the catalog.

- `scripts/pull-content.ts` writes a snapshot to `.content/` before every build: `content.json`, the rows of each
  collection it reads as Directus returns them, and `files/`, the pictures. Astro has to find the pictures on disk to
  resize them, so the pull runs first, not during the build.
- `CONTENT_SOURCE` picks where it comes from. `fixtures`, the default, copies `test/fixtures/`. `directus` reads
  `DIRECTUS_URL` (dev is `https://directus.dev.cycsail.team`, prod `https://directus.cycsail.team`) with
  `DIRECTUS_TOKEN`, the Website Build user's token, which can read only the `website_*` collections, the catalog's
  programs and the program groups that aren't archived, with their pages, what's on sale from the catalog, crew on the website with their current terms and names and the lists they're on, upcoming activities, the calendars on the website with their events, and the Website folder's files. Its value is in Secret Manager as `dev-csc-website-directus-token` and `csc-website-directus-token`.
  Never print it.
- `src/lib/content.ts` is the only module pages import content from. It reads the snapshot and hands it to
  `src/lib/model.ts`, which turns the rows into what the pages show: program and group pages with their cards, FAQ
  topics and crew, Our Crew's lists from Crew (a crew member shows by first name unless staff chose their full name),
  the policy version in effect, and where each Register button goes. `src/lib/snapshot.ts` types the rows.
- Programs and program groups carry their own pages
  ([platform's docs](https://cyc-seattle.github.io/platform/website/#program-and-group-pages)): a page exists when its
  `website_slug` is set, and its title is the row's name. A program with a `website_summary` and no address has a card
  in its group and no page. Groups form a tree. Home shows a card for each top-level
  group with a page and a program somewhere in it. A group's page shows what's directly in it, in `sort` order: a
  program or group with a page as its card, and a group with no page, such as Youth Sailing, as a section of the cards
  in it. A race team's programs, and the pods it groups them in, have cards and no pages, all in one section, with a
  practice schedule per season below. What's on sale of the programs in it that no card covers is listed as a
  program's page lists its own. A group's card links to its page, never to Clubspot, and gives the
  dates of the season now or next. A group's ages and notice come from its programs. A page says "Coming soon" when
  everything it covers waits for registration to open, and its Register buttons go to Clubspot while something takes
  registrations. Staff put each crew member on the lists that show them, in `website_crew`
  ([cyc-seattle/platform#464](https://github.com/cyc-seattle/platform/issues/464)): a list on Our Crew, such as
  Doublehanded Coaches, or a group's Meet Our Crew. A group with none shows the nearest group's above it with any, and
  a program's page shows its group's. Crew show while they hold a position, by name, titled by every position they
  hold, on group pages and in each of Our Crew's lists alike.
- `test/fixtures/` is made-up content in the same shape, with drawn pictures. CI, the smoke test and screenshots use
  it. Never put real content or photos there: the repo is public.
- Prices are hidden while `PRICES_SHOWN` in `src/lib/content.ts` is false, as until a season's are final. It hides only
  the catalog's prices, not any written in a program's text.
- A banner crops its picture around the file's focal point in Directus, or its middle when it has none. Set one on any
  picture whose subject isn't in the middle, such as a face near the top, or a wide screen cuts it off.
- Text fields are Markdown, rendered as trusted HTML (`src/components/Markdown.astro`, `src/lib/markdown.ts`). A quote
  is a notice, its first line in bold its title: `> **Spring registration is open**`. Markdown names a picture or
  video in the Website folder by its file ID: `![A boat](<id>)`, or
  `<video controls preload="none" src="<video id>" poster="<picture id>"></video>`. The build swaps each ID for the
  file's URL on the site, and stops if the ID isn't a picture or video it pulled, or if a picture or video is named by
  any other address. Pictures are resized like any other. Videos go to `.content/media/` and are copied as they are
  into `dist/media/`, so keep them small. Never link to files hosted elsewhere, such as Wix's: the security headers
  block them (`firebase.json`).
- Links go straight to a page's address. The build stops when a page, menu included, links to an address
  `firebase.json` redirects, such as `/program-category/summer-camp` (`astro.config.ts`).

## Layout

- `src/pages/` holds the pages. A file's path is its URL, and Astro writes each as a file (`/donate.html`), which
  Firebase Hosting serves as `/donate`, the path Wix used. `[page].astro` is the fixed pages from `website_pages`
  except the calendar, such as Contact Us and Donate (`FixedPage.astro`), each with any list it adds from another collection, and each program
  group's page (`GroupPage.astro`): the two share the site's root, and the build stops when a group's address is a
  fixed page's, or when groups are in a loop. A program's page is at `/program/<slug>`.
- `src/pages/calendar/` is the calendar ([cyc-seattle/platform#124](https://github.com/cyc-seattle/platform/issues/124)):
  `/calendar`, and one page per group and program with something on it, such as `/calendar/race-teams`, so its filter
  needs no JavaScript. `src/lib/calendar.ts` makes it from the catalog's activities and the regional calendars on the
  website. A group's calendar shows the calendars it, a group above it, or a group in it follows. A program shows once a
  day, under its own name, from its first start to its last end. Each page has an iCal feed beside it, `/calendar.ics`
  and `/calendar/<filter>.ics` (`src/lib/feed.ts`), with UIDs that stay the same between builds. `firebase.json` serves the feeds as `text/calendar`
  and caches them for five minutes.
- `src/lib/forms.ts` says where the two forms post, both under `mail.cyccommunitysailing.org`
  ([cyc-seattle/csc-website#9](https://github.com/cyc-seattle/csc-website/issues/9)). Contact Us posts to the
  platform's Directus at `/forms/contact`, which emails info@ and keeps nothing. The newsletter form posts to
  Listmonk's signup form, which sends a confirmation email. Each sends the visitor back to a page here, such as
  `/contact-us/sent`, which search engines and the sitemap leave out. To keep bots out, both servers take a form only
  with an ALTCHA puzzle solved, which `src/scripts/puzzle.js` does in the visitor's browser with nothing for them to do
  ([platform's docs](https://cyc-seattle.github.io/platform/newsletter/)). A change to `src/scripts/join-name.js` changes
  its hash in `firebase.json` too; `test/forms.test.ts` checks the two match.
- Donate's "Donate Assets" button, for stock or crypto, is a plain link to every.org, set in Directus, with no
  every.org script. Its `success_url` brings the donor back to `/donate/thank-you`, which search engines and the
  sitemap leave out too.
- Contact Us shows OpenStreetMap's own map (`MapEmbed.astro`), the one frame the security header allows. Its pin and
  the notes on the Email, Call and Visit cards (`ContactCards.astro`) are in the code, not Directus.
- `src/components/` holds the parts pages share, such as `Header.astro` with the menu, `Footer.astro`,
  `SectionHeading.astro`, `Card.astro` (programs, groups and page sections), `NoticeCard.astro` (every short message, such as `Notice.astro`'s
  Coming soon and Docked for the season), `Panel.astro` (the white panel long text sits on; never put text straight on
  the grey page), `Person.astro`, and `Album.astro`, the pop-up album a gallery's photos and a crew list's cards open. Every page uses the same one, so a repeated piece is never drawn twice
  ([cyc-seattle/csc-website#18](https://github.com/cyc-seattle/csc-website/issues/18)). `src/layouts/Base.astro` holds
  each page's frame and its search and link-preview tags. `src/styles/global.css` holds the colors and the card and
  button styles.
- `public/` holds the site's icons. Browsers and phones ask for `/favicon.ico` and `/apple-touch-icon.png` whether or not
  a page names them, so each has to be there or it's a 404 on platform's Monitoring page.
- `test/` holds the unit tests, `*.test.ts`, and `test/smoke/` the Playwright tests, run against `dist/`.

## Deploys

Firebase Hosting serves the site from the `csc-website` site in `cyc-admin-scripts`, which platform declares
([cyc-seattle/platform#189](https://github.com/cyc-seattle/platform/pull/189)). `firebase.json` holds its redirects,
such as Wix's `/event-details/*` pages and the old `/program-category/*` addresses, each straight to the page it ends at
(`test/redirects.test.ts`), its security headers, and its clean URLs. Every old address in Wix's redirect export,
`test/wix-redirects.csv`, and those it left out, `test/old-addresses.csv`, must be a page that loads or redirect straight to one: `test/smoke/wix-redirects.spec.ts` asks Hosting's emulator,
which serves `dist/` with `firebase.json`, and `REDIRECTS_BASE_URL=https://csc-website.web.app` asks the live site instead. Every deploy goes through the org's
`deploy.yml`, which signs in as `deploy-website` without a key and runs `mise run deploy` (`scripts/deploy.sh`). It
reads the Directus token from Secret Manager, builds with `CONTENT_SOURCE=directus`, and deploys.

- **A PR** (`pull-request.yml`): runs CI and doesn't deploy. `deploy-website` can deploy the live site, so only `main`
  gets its credentials ([cyc-seattle/platform#280](https://github.com/cyc-seattle/platform/issues/280)). Review a
  change from its PR's screenshots, and see it live after the prod deploy.
- **A push to `main`** (`pull-request.yml`, environment `prod`): deploys the live site from prod's Directus, once a
  maintainer approves.
- **A content change** (`publish.yml`, environment `publish`): prod's Directus starts the workflow when website
  content changes, about 30 seconds after the last edit
  ([platform's docs](https://cyc-seattle.github.io/platform/website/#publishing)), and a nightly run catches anything
  it missed. Both build `main` from prod's Directus and deploy live with no reviewer. `gh workflow run publish.yml`
  publishes by hand.

Every deploy ends by checking the live site with Linkinator (`scripts/check-live.sh`). It finds a missing page, picture,
stylesheet, script or font, and a mistyped link to the site's own pages. It skips links to other sites, and opens no
browser. A failed check fails the run, but the new version stays live: fix what it names and publish again.

Each build also publishes the site's pages, calendar feeds and redirects at `/addresses.json` (`src/lib/addresses.ts`).
Prod's Directus keeps every address it has ever listed, and emails an alert when one stops working
([platform's docs](https://cyc-seattle.github.io/platform/website/#known-addresses)). So a page that goes needs a redirect
in `firebase.json`, and an old address that only a pattern there covers goes in `test/old-addresses.csv`.

`PULUMI_STACK` picks the Directus (`mise.toml`). `deploy.yml` sets `prod`. Locally it defaults to `dev`, and
`mise run deploy` refuses to run unless it's `prod`.

## Pull requests

PR titles are conventional commits. Never push to `main`. Never force-push: to bring a branch up to date, merge
`origin/main` into it. CI (`.github/workflows/pull-request.yml`) runs `mise run ci` through the org's `ci.yml`, and
`pr-title.yml` checks the title. `main` requires both.

### Pull requests that change what people see

The maintainer reviews a UI change from screenshots in its PR description, not by checking out the branch. Every PR
that changes a page or component shows them there:

- Both review sizes from `cyc:conventions`, laptop and phone. Before and after, when it changes an existing page.
- Made-up content only, never real people's names or photos.
- Host them on the `screenshots` branch, which is never merged: commit them to `pr-<number>/` on it, push, and embed
  each with `https://raw.githubusercontent.com/cyc-seattle/csc-website/<commit>/pr-<number>/<name>.png`, using that
  commit's SHA so the link never changes. Never put them on the PR's own branch.

## Code style

TypeScript with ESLint and Prettier from `@cyc-seattle/ts-config`. ESM: relative import paths carry the `.ts`
extension.

### Comments

Comments explain **why**, not what. Keep them to a line or two. Write one where a reader would otherwise get it wrong: a
non-obvious constraint, a surprising API behavior, or a decision that looks arbitrary but isn't.

- Don't narrate the code, restate the diff, or argue for the approach you chose.
- Cite an issue instead of recounting its discussion.
- Don't cite a local plan file. A `docs/` reference is fine.

The same applies to docs: record the outcome, not the path to it.
