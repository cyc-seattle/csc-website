// Turns the snapshot's Directus rows into what the pages show. Pure, so the tests run it on the fixtures.

import type {
  CrewMemberRow,
  FileRow,
  Id,
  Link,
  ProgramGroupRow,
  ProgramRow,
  Snapshot,
  WebsiteCrewRow,
} from "./snapshot.ts";

/** A page's registration notice: none while it's open, or coming soon, with a link to the newsletter. */
export type Status = "open" | "coming_soon";

export interface Action {
  label: string;
  href: string;
}

export interface Settings {
  name: string;
  description: string;
  email: string;
  phone: string;
  address: string[];
  mapUrl: string;
  ein: string;
  social: { label: string; url: string }[];
  announcement: string;
  logo: Id | undefined;
  badge: Id | undefined;
  menu: { label: string; items: Action[] }[];
}

export interface FaqTopic {
  id: Id;
  heading: string;
  questions: { question: string; answer: string }[];
}

/** One crew member's card in one list: their name, and the positions they hold. */
export interface Profile {
  id: Id;
  name: string;
  title: string;
  bio: string;
  photo: Id | undefined;
}

/** A list on Our Crew, such as Instructors. */
export interface CrewList {
  id: Id;
  title: string;
  profiles: Profile[];
}

/** One offering on sale, as a program page lists it. */
export interface DateRow {
  /** The program's name on a page covering several programs, otherwise the offering's, such as Week 3. */
  label: string;
  /** The offering's own name, such as Entire Program. */
  name: string;
  startsOn: string | null;
  endsOn: string | null;
  priceCents: number | null;
  /** Such as "3 spots left", "Registration closed" once its window has shut, or empty when Clubspot doesn't say. */
  spots: string;
  /** How many spots are left, 0 when it's full, or null when Clubspot doesn't say. */
  left: number | null;
  /** The catalog product it sells, so a program's several offerings, such as classes, can be told apart from one season. */
  product: Id;
  /** The weekdays it meets, Monday first. */
  schedule: Meeting[];
  /** Whether it's over, shown because its program's next season isn't on sale yet. */
  ended: boolean;
  /** Its Clubspot camp's sign-up page, while its class takes registrations and it isn't over. */
  registerUrl: string | undefined;
}

/** One weekday an offering meets, from its schedule. */
export interface Meeting {
  /** 1 is Monday, 7 is Sunday. */
  weekday: number;
  /** Such as "16:15". */
  startTime: string;
  endTime: string;
}

/** A program's offerings in one Clubspot camp, such as 2027 Summer Sailing Camps. */
export interface DateGroup {
  /** The camp's name. */
  camp: string;
  /** Its Clubspot camp's sign-up page, while something on it takes registrations and isn't over. */
  registerUrl: string | undefined;
  /** When registration opens, as `YYYY-MM-DD`, while a scheduled camp's window for it is ahead. */
  opensOn: string | undefined;
  /** Whether all of it is over: a last season, shown until its program's next is on sale. */
  ended: boolean;
  rows: DateRow[];
}

/**
 * Where a program's registration stands, from its offerings: open when a camp takes registrations, coming when an
 * offering that hasn't started yet isn't taking them yet, and none otherwise, such as a season already under way.
 */
export type Registration = "open" | "coming" | "none";

/**
 * A page on a program or a program group, from the same fields on each (cyc-seattle/platform#404), and its card. A
 * group's card stands for everything in it, so its ages and dates are its programs'.
 */
export interface Program {
  /** Its page's address, or empty for a program with a card and no page. */
  slug: string;
  /** Its page: `/program/<slug>` for a program, `/<slug>` for a group. None for a program with a card and no page. */
  href: string | undefined;
  /** Whether it's a group's card, which stands for several programs and so has no schedule of its own. */
  isGroup: boolean;
  title: string;
  /** Such as "Ages 6–8", from the catalog programs it covers, or empty. */
  ages: string;
  /** The youngest and oldest the catalog programs it covers take, for its group's ages. */
  minAge: number | null;
  maxAge: number | null;
  summary: string;
  cardImage: Id | undefined;
  banner: Id | undefined;
  body: string;
  bottom: string;
  testimonial: string;
  /** What's on sale of the catalog programs it covers. */
  dates: DateGroup[];
  registration: Registration;
  /** Its notice (`pageStatus`). */
  status: Status;
  /** When registration opens, while it's coming soon and that's known. */
  opensOn: string | undefined;
  gallery: Id[];
  faqTopics: FaqTopic[];
  profiles: Profile[];
  /** The nearest group above it with a page, for its breadcrumb. */
  parent: Action | undefined;
}

/** A program group's page: what's in it, as cards, and the offerings of what's in it that has no page of its own. */
export interface Group extends Program {
  /** Every card on its page, in order. */
  programs: Program[];
  /** Its cards in their sections, in order: a group in it with no page is a section, and the cards between have none. */
  groups: ProgramGroup[];
  /** The offerings of the programs in it that no card covers, such as a race team's seasons. */
  loose: DateGroup[];
  /** Whether Home shows its card: it's at the top of the tree, with a program somewhere in it. */
  home: boolean;
}

/** A section of a group's page, such as Youth Sailing, with its cards. */
export interface ProgramGroup {
  /** Empty for the cards in no section. */
  title: string;
  /** Such as "Ages 8–12", from its programs' ages, never from the group itself. */
  ages: string;
  programs: Program[];
}

export interface Section {
  title: string;
  image: Id | undefined;
  body: string;
  action: Action | undefined;
}

export interface Page {
  slug: string;
  title: string;
  description: string;
  banner: Id | undefined;
  image: Id | undefined;
  body: string;
  action: Action | undefined;
  sections: Section[];
  faqTopics: FaqTopic[];
}

export interface PolicyVersion {
  title: string;
  /** An ISO date, such as 2026-05-01. */
  effective: string;
  body: string;
}

export interface Policy {
  slug: string;
  title: string;
  inFooter: boolean;
  versions: PolicyVersion[];
}

export interface Sponsor {
  name: string;
  url: string | undefined;
  logo: Id | undefined;
  /** The sponsor's level's name, if it has one. */
  level: string | undefined;
}

export interface SponsorLevel {
  name: string;
  amountCents: number;
  benefits: string;
}

export interface File {
  id: Id;
  filename: string;
  /** Its MIME type, such as image/jpeg or video/mp4. */
  type: string;
  alt: string;
  /** Where a cropped picture's subject is, as CSS's object-position. Undefined is the middle. */
  focus: string | undefined;
}

export interface Content {
  settings: Settings;
  pages: Page[];
  /** Every group with a page, parents before what's in them. */
  groups: Group[];
  /** Every program with a page. */
  programs: Program[];
  crewLists: CrewList[];
  policies: Policy[];
  sponsorLevels: SponsorLevel[];
  sponsors: Sponsor[];
  files: File[];
}

/** A file's focal point as CSS's object-position, which keeps that point in view however the picture is cropped. */
export function focus(f: Pick<FileRow, "width" | "height" | "focal_point_x" | "focal_point_y">): string | undefined {
  if (!f.width || !f.height || f.focal_point_x === null || f.focal_point_y === null) return undefined;
  return `${Math.round((f.focal_point_x / f.width) * 100)}% ${Math.round((f.focal_point_y / f.height) * 100)}%`;
}

const last = Number.MAX_SAFE_INTEGER;
const bySort = (a: { sort: number | null }, b: { sort: number | null }) => (a.sort ?? last) - (b.sort ?? last);

/** The rows a sorted many-to-many list links `id` to, in its order, skipping any the snapshot doesn't have. */
function linked<A extends string, B extends string, T>(
  links: Link<A, B>[],
  from: A,
  to: B,
  id: Id,
  rows: Map<Id, T>,
): T[] {
  return links
    .filter((l) => l[from] === id)
    .toSorted(bySort)
    .map((l) => rows.get(l[to]))
    .filter((r) => r !== undefined);
}

/** The name the site shows: the first name, or first and last when staff chose to show both. */
export function crewName(person: { first_name: string | null; last_name: string | null }, full: boolean): string {
  const first = person.first_name?.trim() ?? "";
  const last = person.last_name?.trim() ?? "";
  return full && last ? `${first} ${last}` : first;
}

type CrewSnapshot = Pick<Snapshot, "crew_members" | "crew_terms" | "crew_positions" | "people" | "website_crew">;

/** The crew on the website who hold a position on `today`, each with the positions they hold, by the name shown. */
function currentCrew(snapshot: CrewSnapshot, today: string) {
  const people = new Map(snapshot.people.map((p) => [p.id, p]));
  const held = new Map<Id, Set<Id>>();
  for (const t of snapshot.crew_terms) {
    if ((t.starts_on === null || t.starts_on <= today) && (t.ends_on === null || t.ends_on >= today))
      held.set(t.crew_member_id, (held.get(t.crew_member_id) ?? new Set()).add(t.position_id));
  }
  return new Map(
    snapshot.crew_members
      .flatMap((member) => {
        const person = people.get(member.person_id);
        const name = person ? crewName(person, member.show_full_name) : "";
        const positions = held.get(member.id);
        return name && positions ? [{ member, name, positions }] : [];
      })
      .toSorted((a, b) => a.name.localeCompare(b.name))
      .map((c) => [c.member.id, c]),
  );
}

function profile(c: { member: CrewMemberRow; name: string }, titles: string[]): Profile {
  return {
    id: c.member.id,
    name: c.name,
    title: titles.join(", "),
    bio: c.member.website_bio ?? "",
    photo: c.member.website_photo ?? undefined,
  };
}

/**
 * The crew on each list, keyed by the list `on` names, who hold a position on `today`, by the name shown, each with
 * every position they hold.
 */
function listedCrew(snapshot: CrewSnapshot, today: string, on: (row: WebsiteCrewRow) => Id | null): Map<Id, Profile[]> {
  const positions = new Map(snapshot.crew_positions.map((p) => [p.id, p.name]));
  const crew = currentCrew(snapshot, today);
  const listed = new Map<Id, Set<Id>>();
  for (const row of snapshot.website_crew) {
    const list = on(row);
    if (list) listed.set(list, (listed.get(list) ?? new Set()).add(row.crew_member_id));
  }
  return new Map(
    [...listed].map(([list, members]) => [
      list,
      [...crew.values()]
        .filter((c) => members.has(c.member.id))
        .map((c) =>
          profile(
            c,
            [...c.positions]
              .map((id) => positions.get(id))
              .filter((n) => n !== undefined)
              .toSorted(),
          ),
        ),
    ]),
  );
}

/** Each list on Our Crew, in order, with its crew who hold a position on `today`. */
export function crewLists(snapshot: Pick<Snapshot, "website_crew_sections"> & CrewSnapshot, today: string): CrewList[] {
  const listed = listedCrew(snapshot, today, (row) => row.section_id);
  return snapshot.website_crew_sections
    .toSorted(bySort)
    .map((section): CrewList => ({ id: section.id, title: section.title, profiles: listed.get(section.id) ?? [] }));
}

/** The crew on each group's page who hold a position on `today`. */
export function groupCrew(snapshot: CrewSnapshot, today: string): Map<Id, Profile[]> {
  return listedCrew(snapshot, today, (row) => row.program_group_id);
}

function action(label: string | null, url: string | null): Action | undefined {
  return label && url ? { label, href: url } : undefined;
}

/** Each topic's questions, in order. A topic with none is left out. */
export function faqTopics(snapshot: Pick<Snapshot, "website_faq_topics" | "website_faqs">): Map<Id, FaqTopic> {
  const topics = new Map<Id, FaqTopic>();
  for (const t of snapshot.website_faq_topics) {
    const questions = snapshot.website_faqs
      .filter((q) => q.topic_id === t.id)
      .toSorted(bySort)
      .map((q) => ({ question: q.question, answer: q.answer ?? "" }));
    if (questions.length > 0) topics.set(t.id, { id: t.id, heading: t.heading || t.title, questions });
  }
  return topics;
}

/** A policy's version in effect on `today`: the latest that has started, or the first if none has. */
export function currentVersion(policy: Policy, today: string): PolicyVersion | undefined {
  const started = policy.versions.filter((v) => v.effective <= today);
  return started.at(-1) ?? policy.versions[0];
}

/**
 * Where Register goes: the Clubspot sign-up while something in `dates` takes registrations, null when nothing does, as
 * when Clubspot's online sign-ups are off or the season is over, so Register shows greyed, and undefined when there's
 * nothing on sale.
 */
export function registerHref(dates: DateGroup[]): string | null | undefined {
  if (dates.length === 0) return undefined;
  return dates.find((g) => g.registerUrl !== undefined)?.registerUrl ?? null;
}

/** The year of the last season a page shows, such as "2026", when everything on it is over. */
export function pastYear(dates: DateGroup[]): string | undefined {
  if (dates.length === 0 || !dates.every((g) => g.ended)) return undefined;
  return dates
    .flatMap((g) => g.rows.map((r) => r.startsOn ?? ""))
    .sort()
    .at(-1)
    ?.slice(0, 4);
}

/**
 * A page's notice, from what's on sale of what it covers: open when something takes registrations, coming soon when
 * everything waits to open, and otherwise open, as when a season is under way, with no notice.
 */
export function pageStatus(registrations: Registration[]): Status {
  if (registrations.includes("open")) return "open";
  if (registrations.length > 0 && registrations.every((r) => r === "coming")) return "coming_soon";
  return "open";
}

/** "Ages 6–8", "Ages 18 and up", "Up to age 12", or empty, from the youngest and oldest a program takes. */
export function ages(min: number | null, max: number | null): string {
  if (min !== null && max !== null) return min === max ? `Age ${min}` : `Ages ${min}–${max}`;
  if (min !== null) return `Ages ${min} and up`;
  if (max !== null) return `Up to age ${max}`;
  return "";
}

/**
 * How many spots are left, or null when Clubspot hides them or there's no limit. The site republishes when offerings
 * change (cyc-seattle/platform#350), so it shows every count, not only a low one.
 */
export function left(capacity: number | null, confirmed: number, hidden: boolean): number | null {
  return hidden || capacity === null ? null : Math.max(capacity - confirmed, 0);
}

/** "3 spots left", "1 spot left", "Full. Join the waitlist." at none, or nothing when the count isn't known. */
export function spotsLeft(capacity: number | null, confirmed: number, hidden: boolean): string {
  const n = left(capacity, confirmed, hidden);
  if (n === null) return "";
  if (n === 0) return "Full. Join the waitlist.";
  return n === 1 ? "1 spot left" : `${n} spots left`;
}

const clubspot = (campId: string) => `https://theclubspot.com/register/camp/${campId}/class`;

/**
 * The offerings a page covering `programIds` shows, grouped by their Clubspot camp in the order they start, each row
 * by the day it starts, then its name. A program shows those not over by `today`. When no program the page covers has any, each shows
 * its last season's: those in the camp whose offerings of it ended last (cyc-seattle/csc-website#30).
 */
export function programDates(
  snapshot: Pick<Snapshot, "programs" | "offerings" | "offering_schedule" | "clubspot_camps" | "clubspot_classes">,
  programIds: Id[],
  today: string,
): DateGroup[] {
  const several = programIds.length > 1;
  // An offering belongs to a product, and a product is one program at most.
  const programName = new Map(snapshot.programs.map((p) => [p.product_id, p.name]));
  const camps = new Map(snapshot.clubspot_camps.map((c) => [c.id, c]));
  const classes = new Map(snapshot.clubspot_classes.map((c) => [c.id, c]));
  // One with no end date, such as an old season Clubspot never dated, can't be placed in time. The build also reads
  // offerings that aren't on sale, for the calendar (cyc-seattle/platform#124); one is on sale only in a camp it reads.
  // One in no camp yet, such as a season Sync from plan made before its camp is in Clubspot, shows until it's over.
  const dated = snapshot.offerings.filter(
    (o) => o.ends_on !== null && (o.clubspot_camp_id === null ? o.ends_on >= today : camps.has(o.clubspot_camp_id)),
  );
  const covered = snapshot.programs.filter((p) => programIds.includes(p.id));
  const isCurrent = (o: (typeof dated)[number]) => o.ends_on! >= today;
  const anyCurrent = dated.some((o) => isCurrent(o) && covered.some((p) => p.product_id === o.product_id));
  const offerings = covered
    .flatMap((p) => {
      const mine = dated.filter((o) => o.product_id === p.product_id);
      if (anyCurrent) return mine.filter(isCurrent);
      const latest = mine.reduce<(typeof mine)[number] | undefined>(
        (a, o) => (a === undefined || o.ends_on! > a.ends_on! ? o : a),
        undefined,
      );
      return latest ? mine.filter((o) => o.clubspot_camp_id === latest.clubspot_camp_id) : [];
    })
    // Then by name, so a program that sells the same days each season lists them in one order.
    .toSorted(
      (a, b) => (a.starts_on ?? "").localeCompare(b.starts_on ?? "") || (a.name ?? "").localeCompare(b.name ?? ""),
    );
  const groups = new Map<string, DateGroup>();
  for (const o of offerings) {
    if (o.clubspot_camp_id === null) {
      plannedRow(groups, o, snapshot.offering_schedule, several ? programName.get(o.product_id) : undefined);
      continue;
    }
    const camp = camps.get(o.clubspot_camp_id);
    if (camp === undefined) continue;
    const ended = o.ends_on! < today;
    // A class with no window of its own follows its camp's (cyc-seattle/platform#430).
    const own = o.clubspot_class_id ? classes.get(o.clubspot_class_id) : undefined;
    const open = own?.registration_open ?? camp.registration_open;
    const scheduled = camp.registration_status === "scheduled" && !open && !ended;
    const opens = (own?.registration_opens_at ?? camp.registration_opens_at)?.slice(0, 10);
    const closes = (own?.registration_closes_at ?? camp.registration_closes_at)?.slice(0, 10);
    const opensOn = scheduled && opens !== undefined && opens >= today ? opens : undefined;
    const shut = scheduled && closes !== undefined && closes <= today;
    // A camp can hold one program's last season beside another's current one.
    const registerUrl = camp.public && open && !ended ? clubspot(camp.id) : undefined;
    let group = groups.get(camp.id);
    if (group === undefined) {
      group = { camp: camp.name, registerUrl, opensOn, ended, rows: [] };
      groups.set(camp.id, group);
    }
    group.rows.push({
      label: (several ? programName.get(o.product_id) : o.name) ?? o.name ?? "",
      name: o.name ?? "",
      startsOn: o.starts_on,
      endsOn: o.ends_on,
      priceCents: o.price_cents,
      // Spots left mean nothing once it's over, or in a camp Clubspot doesn't list.
      spots:
        camp.public && !ended
          ? shut
            ? "Registration closed"
            : spotsLeft(o.capacity, o.confirmed_count, camp.hide_spots_left)
          : "",
      left: camp.public && !ended ? left(o.capacity, o.confirmed_count, camp.hide_spots_left) : null,
      product: o.product_id,
      schedule: meetings(snapshot.offering_schedule, o.id),
      ended,
      registerUrl,
    });
    group.registerUrl ??= registerUrl;
    if (opensOn !== undefined && (group.opensOn === undefined || opensOn < group.opensOn)) group.opensOn = opensOn;
    group.ended &&= ended;
  }
  return [...groups.values()];
}

/** An offering's weekdays and times, Monday first. */
const meetings = (schedule: Snapshot["offering_schedule"], offeringId: Id): Meeting[] =>
  schedule
    .filter((m) => m.offering_id === offeringId)
    .map((m) => ({ weekday: m.weekday, startTime: m.start_time.slice(0, 5), endTime: m.end_time.slice(0, 5) }))
    .toSorted((a, b) => a.weekday - b.weekday);

/**
 * Adds an offering in no Clubspot camp yet to its year's group, such as "2027 season": its dates and price are set, but
 * it takes no registrations until its camp is made in Clubspot, so it has no Register and no spots.
 */
function plannedRow(
  groups: Map<string, DateGroup>,
  o: Snapshot["offerings"][number],
  schedule: Snapshot["offering_schedule"],
  program: string | undefined,
) {
  const year = (o.starts_on ?? o.ends_on!).slice(0, 4);
  const key = `planned:${year}`;
  let group = groups.get(key);
  if (group === undefined) {
    group = { camp: `${year} season`, registerUrl: undefined, opensOn: undefined, ended: false, rows: [] };
    groups.set(key, group);
  }
  group.rows.push({
    label: program ?? o.name ?? "",
    name: o.name ?? "",
    startsOn: o.starts_on,
    endsOn: o.ends_on,
    priceCents: o.price_cents,
    spots: "",
    left: null,
    product: o.product_id,
    schedule: meetings(schedule, o.id),
    ended: false,
    registerUrl: undefined,
  });
}

const shortDay = (date: string, withYear: boolean) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(withYear && { year: "numeric" }),
    timeZone: "UTC",
  });

/** "Jun 21–25", "Jun 28 – Jul 2", "Aug 3" for one day, or "Dec 1, 2026 – Feb 28, 2027" when it crosses a year. */
export function dayRange(from: string | null, to: string | null): string {
  if (from === null || to === null) return from ? shortDay(from, true) : to ? shortDay(to, true) : "";
  if (from === to) return shortDay(from, false);
  if (from.slice(0, 4) !== to.slice(0, 4)) return `${shortDay(from, true)} – ${shortDay(to, true)}`;
  if (from.slice(0, 7) === to.slice(0, 7)) return `${shortDay(from, false)}–${Number(to.slice(8))}`;
  return `${shortDay(from, false)} – ${shortDay(to, false)}`;
}

/** "February 22, 2027". */
export const longDay = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

/** The longest a class or camp runs, in days. Anything longer is a season, as a race team's is. */
const LONGEST_CLASS = 42;

/** Rows by season, in order: those whose dates overlap are in one season, such as a race team's spring. */
export function bySeason<T>(rows: T[], dates: (row: T) => Pick<DateRow, "startsOn" | "endsOn">): T[][] {
  const seasons: { endsOn: string; rows: T[] }[] = [];
  const start = (r: T) => dates(r).startsOn ?? dates(r).endsOn ?? "";
  for (const row of rows.toSorted((a, b) => start(a).localeCompare(start(b)))) {
    const endsOn = dates(row).endsOn ?? start(row);
    const season = seasons.at(-1);
    if (season && start(row) <= season.endsOn) {
      season.rows.push(row);
      if (endsOn > season.endsOn) season.endsOn = endsOn;
    } else seasons.push({ endsOn, rows: [row] });
  }
  return seasons.map((s) => s.rows);
}

/**
 * A card's line: the first and last day of what's coming, and the price, "from" the lowest when they differ. A race
 * team sells several seasons at once, so its card gives only the first, now or next. It says its year, so one that's
 * over isn't read as the next.
 */
export function datesSummary(program: Program): string {
  const all = program.dates.flatMap((g) => g.rows);
  const seasonal = all.some((r) => r.startsOn && r.endsOn && days(r.startsOn, r.endsOn) > LONGEST_CLASS);
  const rows = seasonal ? bySeason(all, (r) => r)[0]! : all;
  if (rows.length === 0) return "";
  const starts = rows
    .map((r) => r.startsOn)
    .filter((d) => d !== null)
    .sort();
  const ends = rows
    .map((r) => r.endsOn)
    .filter((d) => d !== null)
    .sort();
  const prices = [...new Set(rows.map((r) => r.priceCents).filter((c) => c !== null))].sort((a, b) => a - b);
  const span = dayRange(starts[0] ?? null, ends.at(-1) ?? null);
  const year = (starts[0] ?? ends.at(-1))?.slice(0, 4);
  const dated = year && !span.includes(year) ? `${span}, ${year}` : span;
  const price = prices.length === 0 ? "" : prices.length === 1 ? dollars(prices[0]!) : `from ${dollars(prices[0]!)}`;
  return [dated, price].filter(Boolean).join(" · ");
}

/** A week a group's camps run in: one column of its schedule. */
export interface Week {
  startsOn: string;
  endsOn: string;
}

/** A group's camps by week: one row per program, with its offering in each week, or none that week. */
export interface WeekSchedule {
  weeks: Week[];
  rows: { program: Program; cells: (DateRow | undefined)[] }[];
}

const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

/** The weeks every dated offering of the programs runs in, when each is a week or less; none otherwise. */
export function scheduleWeeks(programs: Program[]): Week[] | undefined {
  const all = programs.flatMap((p) => p.dates.flatMap((g) => g.rows)).filter((r) => r.startsOn && r.endsOn);
  if (all.length === 0 || all.some((r) => days(r.startsOn!, r.endsOn!) > 6)) return undefined;
  return [...new Map(all.map((r) => [r.startsOn!, { startsOn: r.startsOn!, endsOn: r.endsOn! }])).values()].sort(
    (a, b) => a.startsOn.localeCompare(b.startsOn),
  );
}

/**
 * The programs' offerings by week, when every dated offering is a week or less, as summer camps are. A program with
 * no offerings has no row. There's none for programs that sell longer offerings, such as a race team's season.
 * `weeks` gives every section on a group's page the same columns, the page's weeks.
 */
export function weekSchedule(programs: Program[], weeks = scheduleWeeks(programs)): WeekSchedule | undefined {
  if (weeks === undefined || scheduleWeeks(programs) === undefined) return undefined;
  const rows = programs.map((program) => ({
    program,
    rows: program.dates.flatMap((g) => g.rows).filter((r) => r.startsOn !== null && r.endsOn !== null),
  }));
  return {
    weeks,
    rows: rows
      .filter((d) => d.rows.length > 0)
      .map(({ program, rows }) => ({ program, cells: weeks.map((w) => rows.find((r) => r.startsOn === w.startsOn)) })),
  };
}

/** The year or years a schedule's rows or weeks start in, such as "2027" or "2026–2027", or empty with no dates. */
export function scheduleYear(dated: { startsOn: string | null }[]): string {
  const years = dated.flatMap((d) => (d.startsOn ? [d.startsOn.slice(0, 4)] : [])).sort();
  if (years.length === 0) return "";
  return years[0] === years.at(-1) ? years[0]! : `${years[0]}–${years.at(-1)}`;
}

/** The weeks in each month, by the month each week starts in, such as June's two weeks. */
export function weeksByMonth(weeks: Week[]): { month: string; weeks: Week[] }[] {
  const months: { month: string; weeks: Week[] }[] = [];
  for (const week of weeks) {
    const month = new Date(`${week.startsOn}T00:00:00Z`).toLocaleDateString("en-US", {
      month: "long",
      timeZone: "UTC",
    });
    if (months.at(-1)?.month === month) months.at(-1)!.weeks.push(week);
    else months.push({ month, weeks: [week] });
  }
  return months;
}

/** A week's days, such as "21–25", or "28–2" for one that runs into the next month. */
export const weekDays = (week: Week) => `${Number(week.startsOn.slice(8))}–${Number(week.endsOn.slice(8))}`;

/** A week's cell: "3 left", "Full", or nothing when Clubspot doesn't say yet. */
export function weekSpots(row: DateRow): string {
  if (row.left === null) return "";
  return row.left === 0 ? "Full" : `${row.left} left`;
}

/** What a program's weeks cost, such as "$675 a week" (`price`). */
export function weekPrice(program: Program): string {
  return price([program], "a week");
}

/**
 * What the programs' offerings cost, or empty with no prices: "$675 a week", "$675 a week, $540 for Jun 22–25" when
 * only one differs from the usual, as a short week does, or "$450–$650 a class". Never "from" the lowest, which reads
 * as the usual price when it's only the short week's.
 */
function price(programs: Pick<Program, "dates">[], unit: string): string {
  const rows = programs
    .flatMap((p) => p.dates)
    .flatMap((g) => g.rows)
    .flatMap((r) => (r.priceCents === null ? [] : [{ ...r, priceCents: r.priceCents }]));
  if (rows.length === 0) return "";
  const count = (cents: number) => rows.filter((r) => r.priceCents === cents).length;
  const prices = [...new Set(rows.map((r) => r.priceCents))].sort((a, b) => a - b);
  // On a tie, the higher.
  const usual = prices.reduce((a, b) => (count(b) >= count(a) ? b : a));
  const others = rows.filter((r) => r.priceCents !== usual);
  if (others.length === 0) return `${dollars(usual)} ${unit}`;
  const [other] = others;
  if (others.length === 1 && other!.startsOn !== null)
    return `${dollars(usual)} ${unit}, ${dollars(other!.priceCents)} for ${dayRange(other!.startsOn, other!.endsOn)}`;
  return `${dollars(prices[0]!)}–${dollars(prices.at(-1)!)} ${unit}`;
}

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const EVERY = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"] as const;

/** A clock time with no am or pm, as a day cell shows it: "4:15", "9", "12", "1:30". */
export function clock(time: string): string {
  const [h, m] = time.split(":").map(Number) as [number, number];
  const hour = h % 12 || 12;
  return m === 0 ? `${hour}` : `${hour}:${String(m).padStart(2, "0")}`;
}

/** A meeting's times, such as ["4:15", "7:30"]; a cell joins them with a dash it may break after. */
export const meetingTimes = (m: Meeting): [string, string] => [clock(m.startTime), clock(m.endTime)];

/** The kind of class an offering is, by the weekdays it meets: "Tue & Thu", "Wednesdays", "Mon, Wed & Fri". */
export function classKind(schedule: Meeting[]): string {
  const days = schedule.map((m) => WEEKDAYS[m.weekday - 1]!);
  if (days.length === 1) return EVERY[schedule[0]!.weekday - 1]!;
  return days.length === 2 ? days.join(" & ") : `${days.slice(0, -1).join(", ")} & ${days.at(-1)}`;
}

/** A month a group's classes start in, as "2027-05". */
export type Month = string;

/** One kind of class of one program, with its classes by the month each starts in. */
export interface ClassRow {
  program: Program;
  kind: string;
  /** The classes starting in each of the calendar's months, in its order. */
  cells: DateRow[][];
}

/** A group's classes by month, when one of its programs sells several dated classes, as Adult Learn to Sail does. */
export interface ClassCalendar {
  months: Month[];
  rows: ClassRow[];
}

const monthOf = (date: string): Month => date.slice(0, 7);

/** A program's dated offerings with a schedule, the ones a class calendar or practice days can show. */
const scheduled = (program: Program) =>
  program.isGroup
    ? []
    : program.dates
        .flatMap((g) => g.rows)
        .filter((r) => r.schedule.length > 0 && r.startsOn !== null && r.endsOn !== null);

/**
 * Whether a program's offerings are classes, as Adult Learn to Sail's are: each runs six weeks or less, and none
 * overlaps another on the same weekdays. Otherwise each is a season, as a race team's is.
 */
export function sellsClasses(program: Program): boolean {
  const rows = scheduled(program);
  if (rows.length === 0 || rows.some((r) => days(r.startsOn!, r.endsOn!) > LONGEST_CLASS)) return false;
  return !rows.some((a, i) =>
    rows
      .slice(i + 1)
      .some(
        (b) => classKind(a.schedule) === classKind(b.schedule) && a.startsOn! <= b.endsOn! && b.startsOn! <= a.endsOn!,
      ),
  );
}

/** One season's practice days, as a race team's: who it's for and its offering, whose schedule fills the weekdays. */
export interface SeasonRow {
  /** Its program's card, or undefined for a program with no page, listed on its group's (`looseSeasons`). */
  program: Program | undefined;
  title: string;
  /** The offering's name where its program sells several seasons, such as Saturday Drop-Ins, or empty. */
  offering: string;
  row: DateRow;
}

/** Whether a season can show as practice days: it's dated and has a schedule. */
const meets = (r: DateRow) => r.schedule.length > 0 && r.startsOn !== null && r.endsOn !== null;

/** Names each row's offering where another row has the same title. */
export function nameOfferings(rows: Omit<SeasonRow, "offering">[]): SeasonRow[] {
  return rows.map((r) => ({
    ...r,
    offering: rows.filter((o) => o.title === r.title).length > 1 ? r.row.name : "",
  }));
}

/** The programs' seasons, a row each, for practice days Monday to Sunday. None when no program sells a season. */
export function daySchedule(programs: Program[]): SeasonRow[] | undefined {
  const rows = programs
    .filter((p) => !sellsClasses(p))
    .flatMap((program) => scheduled(program).map((row) => ({ program, title: program.title, row })));
  return rows.length > 0 ? nameOfferings(rows) : undefined;
}

/**
 * The practice days of what's on sale on a group's page with no cards, such as a race team's, whose programs have no
 * pages. None when nothing on sale has a schedule; what has none stays in the dates table.
 */
export function looseSeasons(dates: DateGroup[]): SeasonRow[] | undefined {
  const rows = dates
    .flatMap((g) => g.rows)
    .filter(meets)
    .map((row) => ({ program: undefined, title: row.label, row }));
  return rows.length > 0 ? nameOfferings(rows) : undefined;
}

/** What's on sale with no schedule, for the dates table beside practice days. */
export const unscheduled = (dates: DateGroup[]): DateGroup[] =>
  dates.map((g) => ({ ...g, rows: g.rows.filter((r) => !meets(r)) })).filter((g) => g.rows.length > 0);

/** The dates every season shares, such as "Mar 1 – May 23", or undefined when they differ. */
export function sharedSeason(rows: SeasonRow[]): string | undefined {
  const spans = new Set(rows.map(({ row }) => dayRange(row.startsOn, row.endsOn)));
  return spans.size === 1 ? [...spans][0] : undefined;
}

/** A season's dates and year, such as "Mar 1 – May 23, 2027", or only its year when its rows' dates differ. */
export function seasonTitle(rows: SeasonRow[]): string {
  const years = [...new Set(rows.flatMap(({ row }) => [row.startsOn!, row.endsOn!]).map((d) => d.slice(0, 4)))].sort();
  const shared = sharedSeason(rows);
  if (shared === undefined) return [...new Set([years[0], years.at(-1)])].join("–");
  return years.length > 1 ? shared : `${shared}, ${years[0]}`;
}

/** A season's line: its price, its dates where nothing above says them, and its spots, such as "$750 · Full". */
export function seasonDetail(row: DateRow, withDates: boolean): string {
  return [
    row.priceCents === null ? "" : dollars(row.priceCents),
    withDates ? dayRange(row.startsOn, row.endsOn) : "",
    weekSpots(row),
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * A group's classes as a month calendar: one row per program and kind of class, Tue & Thu (or Wednesdays) before
 * Sat & Sun, and each class in the month it starts. Every month from the first class to the last is a column, so a
 * month with no class of a kind shows as empty. None unless some program sells classes (`sellsClasses`).
 */
export function classCalendar(programs: Program[], within?: Month[]): ClassCalendar | undefined {
  programs = programs.filter(sellsClasses);
  const rows = programs.flatMap((program) => scheduled(program).map((row) => ({ program, row })));
  if (rows.length === 0) return undefined;
  const starts = rows.map(({ row }) => monthOf(row.startsOn!)).sort();
  // A card in a group takes the group's months, so its boxes line up with the group's calendar.
  const months: Month[] = within ? [...within] : [];
  for (let m = starts[0]!; !within && m <= starts.at(-1)!;) {
    months.push(m);
    const [y, mo] = m.split("-").map(Number) as [number, number];
    m = mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`;
  }
  const first = (row: DateRow) => row.schedule[0]!.weekday;
  return {
    months,
    rows: programs.flatMap((program) => {
      const mine = rows.filter((r) => r.program === program).map((r) => r.row);
      const kinds = [
        ...new Map(mine.toSorted((a, b) => first(a) - first(b)).map((r) => [classKind(r.schedule), r])).keys(),
      ];
      return kinds.map((kind): ClassRow => ({
        program,
        kind,
        cells: months.map((m) => mine.filter((r) => classKind(r.schedule) === kind && monthOf(r.startsOn!) === m)),
      }));
    }),
  };
}

/** What a program's classes cost, such as "$650 a class" (`price`). */
export function classPrice(program: Program): string {
  return price([program], "a class");
}

/**
 * The days and times the programs' weeks meet, such as "Mon–Fri, 9–4", when every week with a schedule meets the same,
 * or empty.
 */
export function weekHours(programs: Program[]): string {
  const meetings = programs
    .flatMap((p) => p.dates)
    .flatMap((g) => g.rows)
    .map((r) => r.schedule)
    .filter((s) => s.length > 0);
  if (meetings.length === 0 || new Set(meetings.map((m) => JSON.stringify(m))).size > 1) return "";
  const week = meetings[0]!;
  const days = week.map((m) => m.weekday);
  const run = days.length >= 3 && days.every((d, i) => i === 0 || d === days[i - 1]! + 1);
  const when = run ? `${WEEKDAYS[days[0]! - 1]}–${WEEKDAYS[days.at(-1)! - 1]}` : classKind(week);
  const times = new Set(week.map((m) => meetingTimes(m).join("–")));
  return times.size === 1 ? `${when}, ${[...times][0]}` : when;
}

/** What a group's page says about all of its camps or classes at once: their days and times and their price. */
export function groupFacts(programs: Program[]): { hours: string; price: string } {
  if (programs.length > 0 && programs.every((p) => (weekSchedule([p])?.rows.length ?? 0) > 0))
    return { hours: weekHours(programs), price: price(programs, "a week") };
  if (programs.length > 0 && programs.every((p) => classCalendar([p]) !== undefined))
    return { hours: "", price: price(programs, "a class") };
  return { hours: "", price: "" };
}

/** Whether a program has a schedule of its own, as its card shows on a phone: its weeks, its classes or its seasons. */
export function hasSchedule(program: Program): boolean {
  return (
    !program.isGroup &&
    ((weekSchedule([program])?.rows.length ?? 0) > 0 ||
      classCalendar([program]) !== undefined ||
      daySchedule([program]) !== undefined)
  );
}

/** A month's short name, such as "May", for a calendar's columns. */
export const monthName = (month: Month) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });

/** A class calendar's months, such as "Apr – Sep 2027", or "Nov 2026 – Feb 2027" when it crosses a year. */
export function monthSpan(months: Month[]): string {
  const [first, last] = [months[0]!, months.at(-1)!];
  const year = (m: Month) => m.slice(0, 4);
  if (first === last) return `${monthName(first)} ${year(first)}`;
  return `${monthName(first)}${year(first) === year(last) ? "" : ` ${year(first)}`} – ${monthName(last)} ${year(last)}`;
}

/** A group's ages: from its youngest program's youngest to its oldest program's oldest. */
export function groupAges(programs: Pick<Program, "minAge" | "maxAge">[]): string {
  const mins = programs.map((p) => p.minAge).filter((a) => a !== null);
  const maxes = programs.map((p) => p.maxAge).filter((a) => a !== null);
  return ages(mins.length > 0 ? Math.min(...mins) : null, maxes.length > 0 ? Math.max(...maxes) : null);
}

/** Whole dollars when it's even, such as $1,500, and cents only when there are some. */
export function dollars(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  });
}

const fileReference = /\b(src|poster)="([^"]*)"/g;
const fileId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Markdown names a Website-folder file by its ID, as in `<video src="<id>" poster="<id>">` or `![](<id>)`. This
 * swaps each ID in the rendered HTML for the URL `url` gives it. Any other address is refused: one copied from Wix
 * is missing, and the security headers block any other site's (firebase.json).
 */
export async function resolveFileReferences(html: string, url: (id: Id) => Promise<string>): Promise<string> {
  const addresses = [...html.matchAll(fileReference)].map((m) => m[2]!);
  const other = addresses.find((a) => !fileId.test(a));
  if (other !== undefined)
    throw new Error(
      `Markdown shows ${other}, which isn't a file ID. Name a picture or video in the Website folder by its ID.`,
    );
  const ids = new Set(addresses);
  const urls = new Map(await Promise.all([...ids].map(async (id) => [id, await url(id)] as const)));
  return html.replace(fileReference, (_, attribute: string, id: string) => `${attribute}="${urls.get(id)}"`);
}

const byOrder = (a: { sort: number | null; name: string }, b: { sort: number | null; name: string }) =>
  bySort(a, b) || a.name.localeCompare(b.name);

/**
 * Each program group's parent, or undefined at the top of the tree. A group whose parent the build can't read, such as
 * an archived one, is at the top. Directus can't stop a group being in itself, so this refuses a loop.
 */
export function groupParents(groups: ProgramGroupRow[]): Map<Id, Id | undefined> {
  const byId = new Map(groups.map((g) => [g.id, g]));
  const parents = new Map(
    groups.map((g) => [g.id, g.parent_id !== null && byId.has(g.parent_id) ? g.parent_id : undefined]),
  );
  for (const g of groups) {
    const path: Id[] = [];
    for (let at: Id | undefined = g.id; at !== undefined; at = parents.get(at)) {
      const seen = path.indexOf(at);
      if (seen >= 0) {
        const loop = [...path.slice(seen), at].map((id) => byId.get(id)!.name);
        throw new Error(`Program groups are in a loop: ${loop.join(" is in ")}. Change one's parent in Directus.`);
      }
      path.push(at);
    }
  }
  return parents;
}

/** The site's own folders at its root, beside the group and fixed pages. */
const folders = ["program", "policy", "404"];

/**
 * Groups' pages share the site's root with the fixed pages, and Directus can't check one collection's addresses against
 * another's, so this refuses a group page at an address that's taken.
 */
export function checkAddresses(groups: ProgramGroupRow[], pages: { slug: string; title: string }[]): void {
  for (const g of groups) {
    if (g.website_slug === null) continue;
    const page = pages.find((p) => p.slug === g.website_slug);
    const taken = page ? `the ${page.title} page's` : folders.includes(g.website_slug) ? "one of the site's own" : "";
    if (taken)
      throw new Error(
        `Program group ${g.name}'s page is at /${g.website_slug}, which is ${taken}. Change its address in Directus.`,
      );
  }
}

/** The programs' and groups' pages: each group's cards, in order, and every program and group with a page. */
export function programPages(
  snapshot: Pick<
    Snapshot,
    | "programs"
    | "program_groups"
    | "offerings"
    | "offering_schedule"
    | "clubspot_camps"
    | "clubspot_classes"
    | "website_program_gallery"
    | "website_program_faq_topics"
    | "website_program_group_gallery"
    | "website_program_group_faq_topics"
  >,
  today: string,
  topics: Map<Id, FaqTopic>,
  crew: Map<Id, Profile[]>,
): { groups: Group[]; programs: Program[] } {
  const parents = groupParents(snapshot.program_groups);
  const groupOf = (p: ProgramRow) =>
    p.program_group_id !== null && parents.has(p.program_group_id) ? p.program_group_id : undefined;
  const childGroups = (id: Id) => snapshot.program_groups.filter((g) => parents.get(g.id) === id);
  const childPrograms = (id: Id) => snapshot.programs.filter((p) => groupOf(p) === id);
  /** Every catalog program in a group, at any level. */
  const below = (id: Id): ProgramRow[] => [...childPrograms(id), ...childGroups(id).flatMap((g) => below(g.id))];
  const contents = (id: Id) =>
    [
      ...childGroups(id).map((row) => ({ row, group: true })),
      ...childPrograms(id).map((row) => ({ row, group: false })),
    ].toSorted((a, b) => byOrder(a.row, b.row));
  /** The nearest group with a page, from `id` up. */
  const pageAbove = (id: Id | undefined): ProgramGroupRow | undefined => {
    for (let at = id; at !== undefined; at = parents.get(at)) {
      const g = snapshot.program_groups.find((x) => x.id === at);
      if (g?.website_slug) return g;
    }
    return undefined;
  };

  /** The crew picked on the nearest group with any, from `id` up. */
  const crewAbove = (id: Id | undefined): Profile[] => {
    for (let at = id; at !== undefined; at = parents.get(at)) {
      const picked = crew.get(at);
      if (picked && picked.length > 0) return picked;
    }
    return [];
  };

  const page = (
    row: ProgramRow | ProgramGroupRow,
    href: string | undefined,
    isGroup: boolean,
    covered: ProgramRow[],
    gallery: Id[],
    faqs: Id[],
    parent: ProgramGroupRow | undefined,
    profiles: Profile[],
  ): Program => {
    const mins = covered.map((c) => c.min_age).filter((a) => a !== null);
    const maxes = covered.map((c) => c.max_age).filter((a) => a !== null);
    const minAge = mins.length > 0 ? Math.min(...mins) : null;
    const maxAge = maxes.length > 0 ? Math.max(...maxes) : null;
    const dates = programDates(
      snapshot,
      covered.map((c) => c.id),
      today,
    );
    return {
      slug: row.website_slug ?? "",
      href,
      isGroup,
      title: row.name,
      ages: ages(minAge, maxAge),
      minAge,
      maxAge,
      summary: row.website_summary ?? "",
      cardImage: row.website_card_image ?? undefined,
      banner: row.website_banner ?? undefined,
      body: row.website_body ?? "",
      bottom: row.website_bottom ?? "",
      testimonial: row.website_testimonial ?? "",
      dates,
      registration: registration(dates, today),
      status: "open",
      opensOn: undefined,
      gallery,
      faqTopics: faqs.map((id) => topics.get(id)).filter((t) => t !== undefined),
      profiles,
      parent: parent && { label: parent.name, href: `/${parent.website_slug}` },
    };
  };
  const sorted = <T extends { sort: number | null }>(links: T[], key: (l: T) => Id) => links.toSorted(bySort).map(key);

  const programs = new Map(
    snapshot.programs
      // One with card text and no address has a card in its group, and no page.
      .filter((p) => p.website_slug || p.website_summary)
      .toSorted(byOrder)
      .map((p) => [
        p.id,
        page(
          p,
          p.website_slug ? `/program/${p.website_slug}` : undefined,
          false,
          [p],
          sorted(
            snapshot.website_program_gallery.filter((l) => l.program_id === p.id),
            (l) => l.file_id,
          ),
          sorted(
            snapshot.website_program_faq_topics.filter((l) => l.program_id === p.id),
            (l) => l.topic_id,
          ),
          pageAbove(groupOf(p)),
          crewAbove(groupOf(p)),
        ),
      ]),
  );
  const groupRows = snapshot.program_groups.filter((g) => g.website_slug);
  const cards = new Map(
    groupRows.map((g) => [
      g.id,
      page(
        g,
        `/${g.website_slug}`,
        true,
        below(g.id),
        sorted(
          snapshot.website_program_group_gallery.filter((l) => l.program_group_id === g.id),
          (l) => l.file_id,
        ),
        sorted(
          snapshot.website_program_group_faq_topics.filter((l) => l.program_group_id === g.id),
          (l) => l.topic_id,
        ),
        pageAbove(parents.get(g.id)),
        crewAbove(g.id),
      ),
    ]),
  );
  const cardOf = ({ row, group }: { row: ProgramRow | ProgramGroupRow; group: boolean }) =>
    group ? cards.get(row.id) : programs.get(row.id);

  // Parents first, so a program can follow its group's notice.
  const order: ProgramGroupRow[] = [];
  const visit = (id: Id | undefined) =>
    snapshot.program_groups
      .filter((g) => parents.get(g.id) === id)
      .toSorted(byOrder)
      .forEach((g) => {
        order.push(g);
        visit(g.id);
      });
  visit(undefined);

  const groups = order
    .filter((g) => g.website_slug)
    .map((g): Group => {
      const loose: ProgramRow[] = [];
      // A group with no page lends its cards to the section it makes, and its programs with no page to `loose`.
      const collect = (id: Id): Program[] =>
        contents(id).flatMap((item) => {
          const card = cardOf(item);
          if (card) return [card];
          if (!item.group) loose.push(item.row as ProgramRow);
          return item.group ? collect(item.row.id) : [];
        });
      const sections: ProgramGroup[] = [];
      for (const item of contents(g.id)) {
        const card = cardOf(item);
        if (!card && !item.group) {
          loose.push(item.row as ProgramRow);
          continue;
        }
        const cardsIn = card ? [card] : collect(item.row.id);
        // A race team's pods are its programs, so their cards sit side by side, not in a section each.
        if (card || (item.row as ProgramGroupRow).kind === "race_team") {
          if (sections.at(-1)?.title === "") sections.at(-1)!.programs.push(...cardsIn);
          else sections.push({ title: "", ages: "", programs: cardsIn });
        } else {
          sections.push({
            title: item.row.name,
            ages: groupAges(below(item.row.id).map((r) => ({ minAge: r.min_age, maxAge: r.max_age }))),
            programs: cardsIn,
          });
        }
      }
      const shown = sections
        .filter((s) => s.programs.length > 0)
        .map((s) => (s.title ? s : { ...s, ages: groupAges(s.programs) }));
      const looseDates = programDates(
        snapshot,
        loose.map((p) => p.id),
        today,
      );
      const card = cards.get(g.id)!;
      const all = shown.flatMap((s) => s.programs);
      // As `programDates` does for a group: a card with no page drops its last season once another has a current one.
      const over = (p: Program) => p.dates.length > 0 && p.dates.every((d) => d.ended);
      if (all.some((p) => p.dates.length > 0 && !over(p))) {
        for (const p of all.filter((p) => !p.href && over(p))) Object.assign(p, { dates: [], registration: "none" });
      }
      card.status = pageStatus([
        ...all.map((p) => p.registration),
        ...(looseDates.length > 0 ? [registration(looseDates, today)] : []),
      ]);
      card.opensOn = card.status === "coming_soon" ? firstOpening(card.dates) : undefined;
      return Object.assign(card, {
        programs: all,
        groups: shown,
        loose: looseDates,
        home: parents.get(g.id) === undefined && below(g.id).length > 0,
      });
    });

  for (const p of snapshot.programs) {
    const program = programs.get(p.id);
    if (!program) continue;
    const parent = pageAbove(groupOf(p));
    program.status =
      program.registration === "open"
        ? "open"
        : program.registration === "coming"
          ? "coming_soon"
          : ((parent && cards.get(parent.id)?.status) ?? "open");
    program.opensOn = program.status === "coming_soon" ? firstOpening(program.dates) : undefined;
  }
  return { groups, programs: [...programs.values()].filter((p) => p.href) };
}

/** The first day registration opens for any of `dates`, as `YYYY-MM-DD`. */
const firstOpening = (dates: DateGroup[]) =>
  dates
    .map((g) => g.opensOn)
    .filter((d) => d !== undefined)
    .sort()[0];

/** Where offerings' registration stands (`Registration`). */
function registration(dates: DateGroup[], today: string): Registration {
  if (dates.some((g) => g.registerUrl)) return "open";
  return dates.some((g) => g.rows.some((r) => r.startsOn !== null && r.startsOn > today)) ? "coming" : "none";
}

export function buildContent(snapshot: Snapshot, today: string): Content {
  const s = snapshot.website_settings;
  const settings: Settings = {
    name: s.name,
    description: s.description ?? "",
    email: s.email ?? "",
    phone: s.phone ?? "",
    address: (s.address ?? "").split("\n").filter(Boolean),
    mapUrl: s.map_url ?? "",
    ein: s.ein ?? "",
    social: s.social ?? [],
    announcement: s.announcement ?? "",
    logo: s.logo ?? undefined,
    badge: s.badge ?? undefined,
    menu: s.menu ?? [],
  };

  const topics = faqTopics(snapshot);

  const lists = crewLists(snapshot, today);

  const { groups, programs } = programPages(snapshot, today, topics, groupCrew(snapshot, today));
  checkAddresses(snapshot.program_groups, snapshot.website_pages);

  const pages = snapshot.website_pages.map((p): Page => ({
    slug: p.slug,
    title: p.title,
    description: p.description ?? "",
    banner: p.banner ?? undefined,
    image: p.image ?? undefined,
    body: p.body ?? "",
    action: action(p.action_label, p.action_url),
    sections: snapshot.website_page_sections
      .filter((x) => x.page_id === p.id)
      .toSorted(bySort)
      .map((x) => ({
        title: x.title,
        image: x.image ?? undefined,
        body: x.body ?? "",
        action: action(x.action_label, x.action_url),
      })),
    faqTopics: linked(snapshot.website_pages_faq_topics, "page_id", "topic_id", p.id, topics),
  }));

  const policies = snapshot.website_policies.toSorted(bySort).map((p): Policy => ({
    slug: p.slug,
    title: p.title,
    inFooter: p.in_footer,
    versions: snapshot.website_policy_versions
      .filter((v) => v.policy_id === p.id)
      .map((v) => ({ title: v.title, effective: v.effective, body: v.body ?? "" }))
      .toSorted((a, b) => a.effective.localeCompare(b.effective)),
  }));

  const sponsorLevels = snapshot.website_sponsor_levels
    .toSorted(bySort)
    .map((l): SponsorLevel => ({ name: l.name, amountCents: l.amount_cents, benefits: l.benefits ?? "" }));
  const levelName = new Map(snapshot.website_sponsor_levels.map((l) => [l.id, l.name]));
  const sponsors = snapshot.website_sponsors.toSorted(bySort).map((r): Sponsor => ({
    name: r.name,
    url: r.url ?? undefined,
    logo: r.logo ?? undefined,
    level: r.level_id ? levelName.get(r.level_id) : undefined,
  }));

  const files = snapshot.files.map((f): File => ({
    id: f.id,
    filename: f.filename_download,
    type: f.type ?? "",
    alt: f.description ?? "",
    focus: focus(f),
  }));

  return {
    settings,
    pages,
    groups,
    programs,
    crewLists: lists,
    policies,
    sponsorLevels,
    sponsors,
    files,
  };
}
