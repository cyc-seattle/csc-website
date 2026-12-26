// The content snapshot: the website_* rows as Directus returns them, the catalog's programs and groups with their
// pages, what's on sale, the calendar's sessions and regional calendars, plus the Website folder's files.
// scripts/pull-content.ts writes it, from Directus or from test/fixtures/. Only the fields the site reads are typed.

export type Id = string;

export interface SettingsRow {
  name: string;
  description: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  map_url: string | null;
  ein: string | null;
  social: { label: string; url: string }[] | null;
  announcement: string | null;
  logo: Id | null;
  badge: Id | null;
  menu: { label: string; items: { label: string; href: string }[] }[] | null;
}

export interface PageRow {
  id: Id;
  slug: string;
  title: string;
  description: string | null;
  banner: Id | null;
  image: Id | null;
  body: string | null;
  action_label: string | null;
  action_url: string | null;
}

export interface PageSectionRow {
  id: Id;
  page_id: Id;
  sort: number | null;
  title: string;
  image: Id | null;
  body: string | null;
  action_label: string | null;
  action_url: string | null;
}

/**
 * A page on a program or a program group: the same fields on each (cyc-seattle/platform#404). The page exists only when
 * `website_slug` is set, and its title is the row's name. Its gallery and FAQ topics are sorted lists of their own.
 */
export interface PageFields {
  website_slug: string | null;
  /** The card's text. */
  website_summary: string | null;
  website_card_image: Id | null;
  website_banner: Id | null;
  /** Markdown, above what's in it. */
  website_body: string | null;
  /** Markdown, below what's in it. */
  website_bottom: string | null;
  website_testimonial: string | null;
}

/** A catalog program, as much of it as the Website Build reads. */
export interface ProgramRow extends PageFields {
  id: Id;
  /** The product it's a program of, which its offerings belong to. */
  product_id: Id;
  name: string;
  min_age: number | null;
  max_age: number | null;
  sort: number | null;
  /** The group it's in, at any level of the tree, or none. */
  program_group_id: Id | null;
}

/**
 * A program group. Groups form a tree: a top-level group, such as Summer Camps, holds groups, such as Youth Sailing,
 * and programs. The Website Build reads only groups that aren't archived, so a group's parent may be missing.
 */
export interface ProgramGroupRow extends PageFields {
  id: Id;
  name: string;
  kind: "group" | "race_team";
  parent_id: Id | null;
  sort: number | null;
}

/** Which groups are race teams. The Website Build reads nothing else of a race team. */
export interface RaceTeamRow {
  id: Id;
  program_group_id: Id;
}

/**
 * What CSC sells: one product in one session, which gives it its name, dates and Clubspot camp (cyc-seattle/platform#430).
 * The Website Build reads only those not archived, in a session in a Clubspot camp that isn't archived.
 */
export interface OfferingRow {
  id: Id;
  product_id: Id;
  session_id: Id;
  price_cents: number | null;
  capacity: number | null;
  confirmed_count: number;
  /** Its Clubspot class, which says whether it takes registrations now. */
  clubspot_class_id: string | null;
}

/** An offering with its session's name, dates and Clubspot camp, or none when the snapshot lacks its session. */
export interface SessionOffering extends OfferingRow {
  name: string | null;
  clubspot_camp_id: string | null;
  starts_on: string | null;
  ends_on: string | null;
}

/** A session, such as Week 8 or Weekends only: what a family signs up for, with its dates, in one Clubspot camp. */
export interface SessionRow {
  id: Id;
  name: string;
  starts_on: string;
  ends_on: string;
  clubspot_camp_id: string | null;
  sort: number | null;
}

/** The snapshot as the pull wrote it, with each offering's name, dates and Clubspot camp its session's. */
export function throughSessions(pulled: PulledSnapshot): Snapshot {
  const sessions = new Map(pulled.sessions.map((s) => [s.id, s]));
  return {
    ...pulled,
    offerings: pulled.offerings.map((o) => {
      const session = sessions.get(o.session_id);
      return {
        ...o,
        name: session?.name ?? null,
        starts_on: session?.starts_on ?? null,
        ends_on: session?.ends_on ?? null,
        clubspot_camp_id: session?.clubspot_camp_id ?? null,
      };
    }),
  };
}

/** One weekday an offering meets, and its times: a row of the offering's schedule. */
export interface OfferingScheduleRow {
  id: Id;
  offering_id: Id;
  /** 1 is Monday, 7 is Sunday. */
  weekday: number;
  /** Such as "16:15:00". */
  start_time: string;
  end_time: string;
}

/**
 * A Clubspot camp: what families sign up in at once, such as 2027 Summer Sailing Camps. The Website Build reads those
 * that aren't archived.
 */
export interface CampRow {
  id: string;
  name: string;
  /** Whether Clubspot lists it. Only a public one takes registrations from the site. */
  public: boolean;
  registration_closed: boolean;
  hide_spots_left: boolean;
  /** `open`, `closed`, or `scheduled`, which takes registrations only within its window; null on an older camp. */
  registration_status: "open" | "closed" | "scheduled" | null;
  /** A scheduled camp's window, as ISO timestamps. */
  registration_opens_at: string | null;
  registration_closes_at: string | null;
  /** Whether it, or any of its classes, takes registrations now, as clubspot-sync worked out within the hour. */
  registration_open: boolean;
}

/** A Clubspot class's own registration window, when it has one, and whether it takes registrations now. */
export interface ClassRow {
  id: string;
  registration_opens_at: string | null;
  registration_closes_at: string | null;
  registration_open: boolean;
}

/** One day an offering meets (cyc-seattle/platform#124). The Website Build reads only upcoming ones that aren't cancelled. */
export interface ActivityRow {
  id: Id;
  offering_id: Id;
  date: string;
  start_time: string | null;
  end_time: string | null;
}

/** Another organization's calendar, such as regional regattas. The Website Build reads only those on the website. */
export interface CalendarRow {
  id: Id;
  name: string;
  /** Such as #0274c7. */
  color: string | null;
  organization_id: Id | null;
}

/** One of a calendar's events, from `starts_on` to `ends_on`, which is empty for a one-day event. */
export interface EventRow {
  id: Id;
  calendar_id: Id;
  name: string;
  starts_on: string;
  ends_on: string | null;
  /** Both empty: all day. */
  start_time: string | null;
  end_time: string | null;
  venue_id: Id | null;
  event_url: string | null;
  registration_url: string | null;
  notice_of_race_url: string | null;
  note: string | null;
  /** Set: cancelled. */
  archived_at: string | null;
}

export interface VenueRow {
  id: Id;
  name: string;
  address: string | null;
}

/** An organization, a boat class: the Website Build reads only their names. */
export interface NamedRow {
  id: Id;
  name: string;
}

export interface FaqTopicRow {
  id: Id;
  title: string;
  heading: string | null;
}

export interface FaqRow {
  id: Id;
  topic_id: Id;
  sort: number | null;
  question: string;
  answer: string | null;
}

/** A crew member, as the Website Build user may read one: only while they're on the website. */
export interface CrewMemberRow {
  id: Id;
  person_id: Id;
  show_full_name: boolean;
  website_bio: string | null;
  website_photo: Id | null;
}

/** A crew member's term in a position. The Website Build user reads only current ones. */
export interface CrewTermRow {
  id: Id;
  crew_member_id: Id;
  position_id: Id;
  starts_on: string | null;
  ends_on: string | null;
}

export interface CrewPositionRow {
  id: Id;
  name: string;
}

/** A crew member's person: only the name, and only of crew on the website. */
export interface PersonRow {
  id: Id;
  first_name: string | null;
  last_name: string | null;
}

/** A list on Our Crew, such as Instructors. */
export interface CrewSectionRow {
  id: Id;
  title: string;
  sort: number | null;
}

/** One crew member on one list: an Our Crew list or a group's page, never both. */
export interface WebsiteCrewRow {
  id: Id;
  crew_member_id: Id;
  section_id: Id | null;
  program_group_id: Id | null;
}

export interface PolicyRow {
  id: Id;
  slug: string;
  title: string;
  sort: number | null;
  in_footer: boolean;
}

export interface PolicyVersionRow {
  id: Id;
  policy_id: Id;
  title: string;
  effective: string;
  body: string | null;
}

export interface SponsorLevelRow {
  id: Id;
  name: string;
  amount_cents: number;
  sort: number | null;
  benefits: string | null;
}

export interface SponsorRow {
  id: Id;
  name: string;
  url: string | null;
  logo: Id | null;
  level_id: Id | null;
  sort: number | null;
}

/** A row of a sorted many-to-many list. */
export type Link<A extends string, B extends string> = { [K in A | B]: Id } & { sort: number | null };

export interface FileRow {
  id: Id;
  filename_download: string;
  type: string | null;
  title: string | null;
  description: string | null;
  width: number | null;
  height: number | null;
  /** The part of a picture to keep in view when it's cropped, in pixels from its top left corner. */
  focal_point_x: number | null;
  focal_point_y: number | null;
}

/** The content as the model reads it, each offering with its session's name, dates and form (`throughSessions`). */
export interface Snapshot {
  website_settings: SettingsRow;
  website_pages: PageRow[];
  website_page_sections: PageSectionRow[];
  website_pages_faq_topics: Link<"page_id", "topic_id">[];
  website_program_gallery: Link<"program_id", "file_id">[];
  website_program_faq_topics: Link<"program_id", "topic_id">[];
  website_program_group_gallery: Link<"program_group_id", "file_id">[];
  website_program_group_faq_topics: Link<"program_group_id", "topic_id">[];
  website_faq_topics: FaqTopicRow[];
  website_faqs: FaqRow[];
  website_crew_sections: CrewSectionRow[];
  /** Who's on each list: an Our Crew list, or a group's Meet Our Crew. Listed by name, so unsorted. */
  website_crew: WebsiteCrewRow[];
  crew_members: CrewMemberRow[];
  crew_terms: CrewTermRow[];
  crew_positions: CrewPositionRow[];
  people: PersonRow[];
  website_policies: PolicyRow[];
  website_policy_versions: PolicyVersionRow[];
  website_sponsor_levels: SponsorLevelRow[];
  website_sponsors: SponsorRow[];
  programs: ProgramRow[];
  program_groups: ProgramGroupRow[];
  race_teams: RaceTeamRow[];
  offerings: SessionOffering[];
  sessions: SessionRow[];
  offering_schedule: OfferingScheduleRow[];
  clubspot_camps: CampRow[];
  clubspot_classes: ClassRow[];
  activities: ActivityRow[];
  calendars: CalendarRow[];
  /** The program groups that follow each calendar. */
  calendar_program_groups: { id: Id; calendar_id: Id; program_group_id: Id }[];
  events: EventRow[];
  event_boat_classes: { id: Id; event_id: Id; boat_class_id: Id }[];
  venues: VenueRow[];
  organizations: NamedRow[];
  boat_classes: NamedRow[];
  files: FileRow[];
}

/** The content as the pull writes it to content.json. */
export type PulledSnapshot = Omit<Snapshot, "offerings"> & { offerings: OfferingRow[] };

/** The collections the pull reads, in the snapshot's order. website_settings is a singleton. */
export const collections = [
  "website_settings",
  "website_pages",
  "website_page_sections",
  "website_pages_faq_topics",
  "website_program_gallery",
  "website_program_faq_topics",
  "website_program_group_gallery",
  "website_program_group_faq_topics",
  "website_faq_topics",
  "website_faqs",
  "website_crew_sections",
  "website_crew",
  "crew_members",
  "crew_terms",
  "crew_positions",
  "people",
  "website_policies",
  "website_policy_versions",
  "website_sponsor_levels",
  "website_sponsors",
  "programs",
  "program_groups",
  "race_teams",
  "offerings",
  "sessions",
  "offering_schedule",
  "clubspot_camps",
  "clubspot_classes",
  "activities",
  "calendars",
  "calendar_program_groups",
  "events",
  "event_boat_classes",
  "venues",
  "organizations",
  "boat_classes",
] as const satisfies readonly Exclude<keyof Snapshot, "files">[];

/** The name the pull saves a file under: its ID, with the extension it was uploaded with. */
export function snapshotFilename(id: Id, filenameDownload: string): string {
  const dot = filenameDownload.lastIndexOf(".");
  return dot > 0 ? id + filenameDownload.slice(dot).toLowerCase() : id;
}

const fileFields = new Set([
  "logo",
  "badge",
  "banner",
  "image",
  "photo",
  "website_photo",
  "website_card_image",
  "website_banner",
  "file_id",
]);

/** Every file ID the content names in a picture field or a photo list. */
export function referencedFiles(snapshot: Omit<Snapshot, "files">): Set<Id> {
  const ids = new Set<Id>();
  for (const name of collections) {
    const rows: unknown = snapshot[name];
    for (const row of Array.isArray(rows) ? rows : [rows]) {
      for (const [field, value] of Object.entries(row as Record<string, unknown>)) {
        if (fileFields.has(field) && typeof value === "string") ids.add(value);
      }
    }
  }
  return ids;
}

const extensions: Record<string, "picture" | "video"> = {
  jpg: "picture",
  jpeg: "picture",
  png: "picture",
  webp: "picture",
  gif: "picture",
  avif: "picture",
  svg: "picture",
  mp4: "video",
  webm: "video",
  mov: "video",
};

/**
 * Whether a file is a picture or a video. Directus stores application/octet-stream for a file uploaded without a
 * type, so a generic or missing type falls back to the file's extension.
 */
export function fileKind(file: Pick<FileRow, "type" | "filename_download">): "picture" | "video" | undefined {
  if (file.type?.startsWith("image/")) return "picture";
  if (file.type?.startsWith("video/")) return "video";
  if (file.type && file.type !== "application/octet-stream") return undefined;
  return extensions[file.filename_download.split(".").pop()?.toLowerCase() ?? ""];
}
