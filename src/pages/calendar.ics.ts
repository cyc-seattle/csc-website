// Everything on the calendar, for a calendar app to subscribe to.
import type { APIRoute } from "astro";
import { calendar, page } from "../lib/content.ts";
import { feed } from "../lib/feed.ts";

export const GET: APIRoute = ({ site }) =>
  new Response(feed(calendar.items, page("calendar").title, site!), {
    headers: { "Content-Type": "text/calendar; charset=utf-8" },
  });
