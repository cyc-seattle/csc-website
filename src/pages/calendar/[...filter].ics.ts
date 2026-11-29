// Each filter's calendar, such as /calendar/race-teams.ics, for a calendar app to subscribe to.
import type { APIRoute, GetStaticPaths } from "astro";
import { calendar, settings, type CalendarFilter } from "../../lib/content.ts";
import { feed } from "../../lib/feed.ts";

export const getStaticPaths = (() =>
  calendar.filters.map((f) => ({ params: { filter: f.key }, props: { filter: f } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props, site }) => {
  const { filter } = props as { filter: CalendarFilter };
  const items = calendar.items.filter((i) => i.shows.has(filter.key));
  return new Response(feed(items, `${settings.name}: ${filter.title}`, site!), {
    headers: { "Content-Type": "text/calendar; charset=utf-8" },
  });
};
