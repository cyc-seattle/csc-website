#!/usr/bin/env bash
# Requests every page in the live site's sitemap, and every file and address of the site's that they name, and fails if
# any doesn't answer. It opens no browser, so it adds no visits and no error reports. `mise run deploy` ends with it.
set -euo pipefail

site="${1:-https://cyccommunitysailing.org}"

check() {
  # Other sites are skipped: one that's down, or that turns robots away, isn't a failed publish.
  # platform's monitoring knows a bot by a name with `bot/` in it.
  pnpm exec linkinator "$site" --recurse --sitemap-url "$site/sitemap-index.xml" --check-css \
    --skip "^https?://(?!${site#*://}(/|$))" --concurrency 12 --timeout 20000 --retry-errors --retry-errors-count 3 \
    --user-agent "cyc-website-check-bot/1.0" --verbosity error
}

echo "Checking every page and file on $site"
if check; then exit 0; fi

# Hosting can take a moment to serve a new release everywhere, so only a second failure counts.
echo "Something didn't answer. Checking again in ${RECHECK_SECONDS:=60} seconds." >&2
sleep "$RECHECK_SECONDS"
if check; then exit 0; fi

echo "::error::The site is live, but the addresses above are broken. Fix the content or code that names them." >&2
exit 1
