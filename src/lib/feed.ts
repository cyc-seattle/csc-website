// The calendar's iCal feeds (cyc-seattle/platform#124): what a calendar page shows, for Google, Apple and Outlook to
// subscribe to. Times are Seattle's, with the zone's rules in the feed.

import { ICalCalendar, ICalEventStatus } from "ical-generator";
import { tzlib_get_ical_block } from "timezones-ical-library";
import { addDays, blocks, type CalendarItem } from "./calendar.ts";

const ZONE = "America/Los_Angeles";
const DOMAIN = "cyccommunitysailing.org";

/**
 * ical-generator writes a native Date's local hours under the feed's zone, so a date built from its parts reads the
 * same on any machine.
 */
function local(date: string, time = "00:00:00"): Date {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const [h, min] = time.split(":").map(Number) as [number, number];
  return new Date(y, m - 1, d, h, min);
}

export function feed(items: CalendarItem[], name: string, site: URL): string {
  const cal = new ICalCalendar({ name, prodId: { company: DOMAIN, product: "calendar" }, ttl: 60 * 60 });
  cal.x("X-WR-TIMEZONE", ZONE);
  const stamp = new Date();
  for (const item of blocks(items)) {
    const allDay = !item.startTime;
    const details = [
      item.calendar,
      item.boatClasses.join(", "),
      item.note,
      ...item.links.map((l) => `${l.label}: ${l.href}`),
    ].filter(Boolean);
    cal.createEvent({
      id: `${item.uid}@${DOMAIN}`,
      summary: item.title,
      start: allDay ? local(item.startsOn) : local(item.startsOn, item.startTime),
      // An all-day event ends the morning after its last day.
      end: allDay ? local(addDays(item.endsOn, 1)) : local(item.endsOn, item.endTime ?? item.startTime),
      allDay,
      timezone: allDay ? null : ZONE,
      location: [item.where, item.address].filter(Boolean).join(", ") || null,
      description: details.join("\n") || null,
      url: item.href ? new URL(item.href, site).href : null,
      status: item.cancelled ? ICalEventStatus.CANCELLED : ICalEventStatus.CONFIRMED,
      stamp,
    });
  }
  // A calendar-wide zone would make ical-generator write DTSTAMP in local time, which must be UTC, so the zone's rules
  // go in by hand, before the first event.
  const text = cal.toString();
  const at = text.search(/BEGIN:VEVENT|END:VCALENDAR/);
  return text.slice(0, at) + tzlib_get_ical_block(ZONE)[0]!.replace(/\r?\n/g, "\r\n") + "\r\n" + text.slice(at);
}
