// The calendar (cyc-seattle/platform#124): our own sessions, from the catalog's activities, and the events of the
// regional calendars on the website. Each program and group with a page has a calendar of its own, which shows its
// sessions and the calendars it, a group above it or a group in it follows.

import { groupParents } from "./model.ts";
import type { Id, Snapshot } from "./snapshot.ts";

/** One thing on the calendar: a program's sessions on one day, or one event. */
export interface CalendarItem {
  /** Stable across builds, for a feed's UID. */
  uid: string;
  title: string;
  /** The program's page for a session, the event's own page for an event. */
  href: string | undefined;
  startsOn: string;
  /** The same as `startsOn` for one day. */
  endsOn: string;
  /** Both undefined: all day. */
  startTime: string | undefined;
  endTime: string | undefined;
  where: string | undefined;
  address: string | undefined;
  /** The regional calendar it's from, or undefined for our own. */
  calendar: string | undefined;
  color: string;
  cancelled: boolean;
  links: { label: string; href: string }[];
  note: string;
  boatClasses: string[];
  /** The keys of the calendars it shows on, besides everything's. */
  shows: Set<string>;
  /** A session's block: the sessions on one day that show as one item (`blocks`). */
  block: { id: Id; title: string; href: string | undefined } | undefined;
}

/** What a calendar can be narrowed to: a group or program with a page. */
export interface CalendarFilter {
  /** The group's slug, or `program/<slug>`. */
  key: string;
  title: string;
  /** Its calendar's page, such as `/calendar/race-teams`. */
  href: string;
  /** The nearest group above it with a calendar, or undefined at the top. */
  parent: string | undefined;
}

export interface Calendar {
  items: CalendarItem[];
  /** Every filter with something on it, parents before what's in them, in the groups' order. */
  filters: CalendarFilter[];
}

/** Our own sessions' color; a regional calendar has its own. */
export const OUR_COLOR = "#232a5c";
const OTHER_COLOR = "#64748b";

const last = Number.MAX_SAFE_INTEGER;
const bySort = (a: { sort: number | null }, b: { sort: number | null }) => (a.sort ?? last) - (b.sort ?? last);

export function buildCalendar(
  snapshot: Pick<
    Snapshot,
    | "programs"
    | "program_groups"
    | "offerings"
    | "activities"
    | "calendars"
    | "calendar_program_groups"
    | "events"
    | "event_boat_classes"
    | "venues"
    | "boat_classes"
  >,
  today: string,
): Calendar {
  const parents = groupParents(snapshot.program_groups);
  const groups = new Map(snapshot.program_groups.map((g) => [g.id, g]));
  const ancestors = (id: Id | null | undefined): Id[] => {
    const out: Id[] = [];
    for (let at = id ?? undefined; at !== undefined && groups.has(at); at = parents.get(at)) out.push(at);
    return out;
  };
  const groupKey = (id: Id) => groups.get(id)?.website_slug ?? undefined;
  const programKey = (slug: string | null) => (slug ? `program/${slug}` : undefined);

  // --- Our sessions: a program's activities, one item per day ---
  const programByProduct = new Map(snapshot.programs.map((p) => [p.product_id, p]));
  const programOf = new Map(
    snapshot.offerings.flatMap((o) => {
      const p = programByProduct.get(o.product_id);
      return p ? [[o.id, p] as const] : [];
    }),
  );
  const days = new Map<
    string,
    { program: (typeof snapshot.programs)[number]; date: string; times: [string, string][] }
  >();
  for (const a of snapshot.activities) {
    const program = programOf.get(a.offering_id);
    if (!program || a.date < today) continue;
    const key = `${program.id}/${a.date}`;
    const day = days.get(key) ?? { program, date: a.date, times: [] };
    if (a.start_time && a.end_time) day.times.push([a.start_time, a.end_time]);
    days.set(key, day);
  }
  const sessions = [...days.values()].map(({ program, date, times }): CalendarItem => {
    const chain = ancestors(program.program_group_id);
    const home = chain.find((g) => groupKey(g) !== undefined);
    const page = program.website_slug ? `/program/${program.website_slug}` : home && `/${groupKey(home)}`;
    // A program's block is the nearest group with a page, such as Opti Race Team, whose programs practice together.
    const group = home ? groups.get(home)! : undefined;
    const block = group
      ? {
          id: group.id,
          title: group.kind === "race_team" ? `${group.name} Practice` : group.name,
          href: `/${group.website_slug}`,
        }
      : { id: program.id, title: program.name, href: page };
    // Two sections of a program on one day show as one, from the first start to the last end.
    const starts = times.map((t) => t[0]).sort();
    const ends = times.map((t) => t[1]).sort();
    return {
      uid: `program-${program.id}-${date}`,
      title: program.name,
      href: page,
      startsOn: date,
      endsOn: date,
      startTime: starts[0],
      endTime: ends.at(-1),
      where: undefined,
      address: undefined,
      calendar: undefined,
      color: OUR_COLOR,
      cancelled: false,
      links: [],
      note: "",
      boatClasses: [],
      shows: new Set(
        [programKey(program.website_slug), ...chain.map(groupKey)].filter((k): k is string => k !== undefined),
      ),
      block,
    };
  });

  // --- The regional calendars' events ---
  const venues = new Map(snapshot.venues.map((v) => [v.id, v]));
  const classNames = new Map(snapshot.boat_classes.map((c) => [c.id, c.name]));
  const below = (id: Id): string[] =>
    [
      ...snapshot.program_groups.filter((g) => ancestors(g.id).includes(id)).map((g) => groupKey(g.id)),
      ...snapshot.programs
        .filter((p) => ancestors(p.program_group_id).includes(id))
        .map((p) => programKey(p.website_slug)),
    ].filter((k): k is string => k !== undefined);
  const calendars = new Map(
    snapshot.calendars.map((c) => {
      const followers = snapshot.calendar_program_groups.filter((f) => f.calendar_id === c.id);
      const shows = new Set(
        followers.flatMap((f) => [...ancestors(f.program_group_id).map(groupKey), ...below(f.program_group_id)]),
      );
      shows.delete(undefined);
      return [c.id, { row: c, shows: shows as Set<string> }];
    }),
  );
  const events = snapshot.events.flatMap((e): CalendarItem[] => {
    const cal = calendars.get(e.calendar_id);
    const endsOn = e.ends_on ?? e.starts_on;
    if (!cal || endsOn < today) return [];
    const venue = e.venue_id ? venues.get(e.venue_id) : undefined;
    return [
      {
        uid: `events-${e.id}`,
        title: e.name,
        href: e.event_url ?? undefined,
        startsOn: e.starts_on,
        endsOn,
        startTime: e.start_time ?? undefined,
        endTime: e.end_time ?? undefined,
        where: venue?.name,
        address: venue?.address ?? undefined,
        calendar: cal.row.name,
        color: cal.row.color ?? OTHER_COLOR,
        cancelled: e.archived_at !== null,
        links: [
          e.notice_of_race_url && { label: "Notice of race", href: e.notice_of_race_url },
          e.registration_url && { label: "Register", href: e.registration_url },
        ].filter((l) => !!l),
        note: e.note ?? "",
        boatClasses: snapshot.event_boat_classes
          .filter((b) => b.event_id === e.id)
          .map((b) => classNames.get(b.boat_class_id))
          .filter((n) => n !== undefined)
          .sort(),
        shows: cal.shows,
        block: undefined,
      },
    ];
  });

  const items = [...sessions, ...events].sort(byStart);

  // --- Filters: each group and program with a page and something on its calendar, in the tree's order ---
  const used = new Set(items.flatMap((i) => [...i.shows]));
  const filters: CalendarFilter[] = [];
  const nearest = (id: Id | null | undefined) => ancestors(id).map(groupKey).find(Boolean);
  const visit = (parent: Id | undefined) => {
    const children = [
      ...snapshot.program_groups.filter((g) => parents.get(g.id) === parent).map((g) => ({ g, sort: g.sort })),
      ...(parent === undefined ? [] : snapshot.programs.filter((p) => p.program_group_id === parent)).map((p) => ({
        p,
        sort: p.sort,
      })),
    ].toSorted(bySort);
    for (const c of children) {
      if ("g" in c && c.g) {
        const key = c.g.website_slug;
        if (key && used.has(key))
          filters.push({ key, title: c.g.name, href: `/calendar/${key}`, parent: nearest(parents.get(c.g.id)) });
        visit(c.g.id);
      } else if ("p" in c && c.p) {
        const key = programKey(c.p.website_slug);
        if (key && used.has(key))
          filters.push({ key, title: c.p.name, href: `/calendar/${key}`, parent: nearest(c.p.program_group_id) });
      }
    }
  };
  visit(undefined);
  return { items, filters };
}

/**
 * Joins the sessions of a block on one day into one item, from the first start to the last end, such as Opti Race
 * Team Practice for each of the team's programs. Its UID is the block's and the day's, so it's the same in every feed.
 */
export function blocks(items: CalendarItem[]): CalendarItem[] {
  const out: CalendarItem[] = [];
  const open = new Map<string, CalendarItem>();
  for (const item of items) {
    if (!item.block) {
      out.push(item);
      continue;
    }
    const key = `${item.block.id}/${item.startsOn}`;
    const merged = open.get(key);
    if (merged) {
      if (item.startTime && (!merged.startTime || item.startTime < merged.startTime)) merged.startTime = item.startTime;
      if (item.endTime && (!merged.endTime || item.endTime > merged.endTime)) merged.endTime = item.endTime;
      continue;
    }
    const fresh = {
      ...item,
      uid: `block-${item.block.id}-${item.startsOn}`,
      title: item.block.title,
      href: item.block.href,
    };
    open.set(key, fresh);
    out.push(fresh);
  }
  return out.sort(byStart);
}

const byStart = (a: CalendarItem, b: CalendarItem) =>
  a.startsOn.localeCompare(b.startsOn) ||
  (a.startTime ?? "").localeCompare(b.startTime ?? "") ||
  a.title.localeCompare(b.title);

/** A day an item is on, for a list or a grid: a multi-day event is on each of its days. */
export function itemDays(item: CalendarItem): string[] {
  const out: string[] = [];
  for (let d = item.startsOn; d <= item.endsOn; d = addDays(d, 1)) out.push(d);
  return out;
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 1 is Monday, 7 is Sunday. */
export const isoWeekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay() || 7;

/** A run of a program's sessions on consecutive days at the same times, such as a camp's week, as a list shows it. */
export interface Run extends CalendarItem {
  days: string[];
}

/** Joins a program's sessions on consecutive days at the same times into one run; an event is a run of its own. */
export function runs(items: CalendarItem[]): Run[] {
  const out: Run[] = [];
  const open = new Map<string, Run>();
  for (const item of items) {
    if (item.calendar !== undefined) {
      out.push({ ...item, days: itemDays(item) });
      continue;
    }
    const key = `${item.title}|${item.startTime}|${item.endTime}`;
    const run = open.get(key);
    if (run && addDays(run.endsOn, 1) === item.startsOn) {
      run.endsOn = item.startsOn;
      run.days.push(item.startsOn);
    } else {
      const fresh = { ...item, days: [item.startsOn] };
      open.set(key, fresh);
      out.push(fresh);
    }
  }
  return out;
}

/** "9 AM – 4 PM", "4:15–7:30 PM", or "All day". */
export function timeRange(start: string | undefined, end: string | undefined): string {
  if (!start) return "All day";
  const part = (t: string) => {
    const [h, m] = t.split(":").map(Number) as [number, number];
    return { text: m === 0 ? `${h % 12 || 12}` : `${h % 12 || 12}:${String(m).padStart(2, "0")}`, pm: h >= 12 };
  };
  const a = part(start);
  if (!end) return `${a.text} ${a.pm ? "PM" : "AM"}`;
  const b = part(end);
  return a.pm === b.pm
    ? `${a.text}–${b.text} ${b.pm ? "PM" : "AM"}`
    : `${a.text} ${a.pm ? "PM" : "AM"} – ${b.text} ${b.pm ? "PM" : "AM"}`;
}

/** "2027-06". */
export type CalendarMonth = string;

/** The months from the first item's to the last's, each with the runs that start in it. */
export function runsByMonth(items: CalendarItem[]): { month: CalendarMonth; runs: Run[] }[] {
  const all = runs(items);
  if (all.length === 0) return [];
  const out: { month: CalendarMonth; runs: Run[] }[] = [];
  const lastMonth = all
    .map((r) => r.endsOn.slice(0, 7))
    .sort()
    .at(-1)!;
  for (let m = all[0]!.startsOn.slice(0, 7); m <= lastMonth; m = addDays(`${m}-28`, 7).slice(0, 7))
    out.push({ month: m, runs: all.filter((r) => r.startsOn.slice(0, 7) === m) });
  return out;
}

/** A month's weeks, Monday to Sunday, each day's date or undefined outside the month. */
export function monthWeeks(month: CalendarMonth): (string | undefined)[][] {
  const first = `${month}-01`;
  const weeks: (string | undefined)[][] = [];
  let day = addDays(first, 1 - isoWeekday(first));
  while (day.slice(0, 7) <= month) {
    const week: (string | undefined)[] = [];
    for (let i = 0; i < 7; i++, day = addDays(day, 1)) week.push(day.slice(0, 7) === month ? day : undefined);
    weeks.push(week);
  }
  return weeks;
}

/** "June 2027". */
export const monthTitle = (month: CalendarMonth) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
