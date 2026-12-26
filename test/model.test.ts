import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ages,
  buildContent,
  crewName,
  checkAddresses,
  groupParents,
  pageStatus,
  datesSummary,
  dayRange,
  spotsLeft,
  classCalendar,
  daySchedule,
  hasSchedule,
  looseSeasons,
  unscheduled,
  scheduleYear,
  seasonDetail,
  sellsClasses,
  sharedSeason,
  bySeason,
  seasonTitle,
  classKind,
  clock,
  monthName,
  monthSpan,
  meetingTimes,
  weekDays,
  weekPrice,
  weekHours,
  groupFacts,
  scheduleWeeks,
  weekSchedule,
  weeksByMonth,
  weekSpots,
  currentVersion,
  dollars,
  focus,
  faqTopics,
  registerHref,
  pastYear,
  resolveFileReferences,
  type DateGroup,
  type DateRow,
  type SeasonRow,
  type Policy,
  type Program,
} from "../src/lib/model.ts";
import { fileKind, type PulledSnapshot, referencedFiles, throughSessions } from "../src/lib/snapshot.ts";

const fixtures = throughSessions(JSON.parse(readFileSync("test/fixtures/content.json", "utf8")) as PulledSnapshot);
const content = buildContent(fixtures, "2026-11-21");
/** A program's or group's page, by its address. */
const card = (at: ReturnType<typeof buildContent>, slug: string): Program =>
  [...at.programs, ...at.groups].find((p) => p.slug === slug)!;

describe("currentVersion", () => {
  const policy: Policy = {
    slug: "cancellation-policy",
    title: "Cancellation Policy",
    inFooter: true,
    versions: [
      { title: "First", effective: "2024-01-01", body: "" },
      { title: "Second", effective: "2025-03-01", body: "" },
      { title: "Next year's", effective: "2099-01-01", body: "" },
    ],
  };

  it("is the latest version that has started", () => {
    expect(currentVersion(policy, "2026-11-09")?.title).toBe("Second");
  });

  it("starts on its effective date", () => {
    expect(currentVersion(policy, "2025-03-01")?.title).toBe("Second");
    expect(currentVersion(policy, "2025-02-28")?.title).toBe("First");
  });

  it("is the first version when none has started yet", () => {
    expect(currentVersion(policy, "2020-01-01")?.title).toBe("First");
  });

  it("is undefined for a policy with no versions", () => {
    expect(currentVersion({ ...policy, versions: [] }, "2026-11-09")).toBeUndefined();
  });

  it("finds versions in date order whatever order Directus returns them in", () => {
    const cancellation = content.policies.find((p) => p.slug === "cancellation-policy")!;
    expect(currentVersion(cancellation, "2026-11-09")?.effective).toBe("2025-03-01");
  });
});

describe("registerHref", () => {
  const open = {
    camp: "2027 Spring",
    registerUrl: "https://theclubspot.com/register/camp/c1/class",
    opensOn: undefined,
    ended: false,
    rows: [],
  };

  it("goes to the Clubspot camp taking registrations", () => {
    expect(registerHref([{ ...open, registerUrl: undefined }, open])).toBe(open.registerUrl);
  });

  it("is greyed when nothing on sale takes registrations, and absent when nothing is on sale", () => {
    expect(registerHref([{ ...open, registerUrl: undefined }])).toBeNull();
    expect(registerHref([])).toBeUndefined();
  });
});

describe("what's on sale", () => {
  const today = "2026-11-21";
  const at = buildContent(fixtures, today);
  const program = (slug: string) => card(at, slug);

  it("shows a page's offerings that aren't over, by camp, with their price", () => {
    const camp = program("learn-to-sail");
    expect(camp.dates.map((g) => [g.camp, g.rows.map((r) => [r.label, r.startsOn, r.priceCents])])).toEqual([
      [
        "2027 Summer Sailing Camps",
        [
          ["Week 1", "2027-06-21", 67500],
          ["Week 2", "2027-06-28", 67500],
        ],
      ],
    ]);
  });

  it("says when registration opens, before a scheduled camp's window", () => {
    const camp = program("learn-to-sail");
    expect(camp.registration).toBe("coming");
    expect(camp.dates[0]).toMatchObject({ registerUrl: undefined, opensOn: "2027-02-22" });
  });

  it("follows a class's own window, and says when its registration has closed", () => {
    const week = fixtures.offerings.find((o) => o.name === "Week 1")!;
    const withClass = (open: boolean, closes: string | null) => ({
      ...fixtures,
      offerings: fixtures.offerings.map((o) => (o.id === week.id ? { ...o, clubspot_class_id: "guppies" } : o)),
      clubspot_classes: [
        { id: "guppies", registration_open: open, registration_opens_at: null, registration_closes_at: closes },
      ],
      clubspot_camps: fixtures.clubspot_camps.map((c) => (c.id === "summer2027" ? { ...c, public: true } : c)),
    });
    const rows = (snapshot: typeof fixtures) =>
      buildContent(snapshot, today).programs.find((p) => p.slug === "learn-to-sail")!.dates[0]!.rows;
    // Its own window is open while its camp's isn't yet.
    expect(rows(withClass(true, null)).map((r) => [r.name, r.registerUrl !== undefined])).toEqual([
      ["Week 1", true],
      ["Week 2", false],
    ]);
    expect(rows(withClass(false, "2026-11-01T00:00:00.000Z"))[0]).toMatchObject({
      spots: "Registration closed",
      registerUrl: undefined,
    });
  });

  it("shows a season in no Clubspot camp yet, coming soon, by its year", () => {
    // Sync from plan made the sessions before anyone made their camp in Clubspot.
    const planned = {
      ...fixtures,
      offerings: fixtures.offerings.map((o) =>
        o.clubspot_camp_id === "summer2027" ? { ...o, clubspot_camp_id: null } : o,
      ),
    };
    const camp = card(buildContent(planned, today), "learn-to-sail");
    expect(camp.registration).toBe("coming");
    expect(camp.status).toBe("coming_soon");
    expect(camp.dates.map((g) => [g.camp, g.registerUrl, g.opensOn])).toEqual([["2027 season", undefined, undefined]]);
    expect(camp.dates[0]!.rows.map((r) => [r.label, r.startsOn, r.priceCents, r.spots, r.left])).toEqual([
      ["Week 1", "2027-06-21", 67500, "", null],
      ["Week 2", "2027-06-28", 67500, "", null],
    ]);
    expect(camp.dates[0]!.rows[0]!.schedule.length).toBeGreaterThan(0);
  });

  it("drops a season in no Clubspot camp once it's over", () => {
    const old = {
      ...fixtures,
      offerings: fixtures.offerings.map((o) =>
        o.clubspot_camp_id === "summer2027" ? { ...o, clubspot_camp_id: null } : o,
      ),
    };
    const camp = card(buildContent(old, "2027-09-01"), "learn-to-sail");
    expect(camp.dates.map((g) => g.camp)).toEqual(["2026 Summer Sailing Camps"]);
  });

  it("takes no registrations, and shows no spots left, in a camp Clubspot doesn't list", () => {
    const listed = fixtures.clubspot_camps.find((c) => c.id === "springOpti")!;
    const unlisted = {
      ...fixtures,
      clubspot_camps: fixtures.clubspot_camps.map((c) => (c === listed ? { ...c, public: false } : c)),
    };
    const opti = card(buildContent(unlisted, today), "opti-race-team");
    expect(opti.dates[0]).toMatchObject({ camp: listed.name, registerUrl: undefined });
    expect(opti.dates[0]!.rows.map((r) => [r.spots, r.left])).toEqual([
      ["", null],
      ["", null],
      ["", null],
    ]);
  });

  it("names each program on a race team's page, and links to the camp taking registrations", () => {
    const opti = program("opti-race-team");
    expect(opti.registration).toBe("open");
    expect(opti.ages).toBe("Ages 8–15");
    expect(opti.dates).toMatchObject([
      {
        camp: "2027 Spring Singlehanded Race Teams",
        registerUrl: "https://theclubspot.com/register/camp/springOpti/class",
        rows: [
          {
            label: "Opti Development Race Team",
            startsOn: "2027-03-01",
            endsOn: "2027-05-23",
            priceCents: 67500,
            spots: "1 spot left",
            left: 1,
          },
          {
            label: "Opti Race Team",
            startsOn: "2027-03-01",
            endsOn: "2027-05-23",
            priceCents: 75000,
            spots: "Full. Join the waitlist.",
            left: 0,
          },
          {
            label: "Opti Regional Race Team",
            startsOn: "2027-03-01",
            endsOn: "2027-05-23",
            priceCents: 140000,
            spots: "8 spots left",
            left: 8,
          },
        ],
      },
    ]);
  });

  it("reads each offering's schedule, Monday first", () => {
    const regional = program("opti-race-team").dates[0]!.rows.find((r) => r.label === "Opti Regional Race Team")!;
    expect(regional.schedule).toEqual([
      { weekday: 1, startTime: "16:15", endTime: "19:30" },
      { weekday: 3, startTime: "16:15", endTime: "19:30" },
      { weekday: 6, startTime: "09:30", endTime: "13:30" },
      { weekday: 7, startTime: "10:00", endTime: "14:00" },
    ]);
  });

  it("isn't coming soon when its season is already under way", () => {
    const started = buildContent(fixtures, "2027-06-22").programs.find((p) => p.slug === "learn-to-sail")!;
    expect(started.dates.flatMap((g) => g.rows.map((r) => r.label))).toEqual(["Week 1", "Week 2"]);
    expect(started.registration).toBe("coming");
    const under = buildContent(fixtures, "2027-06-29").programs.find((p) => p.slug === "learn-to-sail")!;
    expect(under.registration).toBe("none");
  });

  it("leaves out an offering with no end date", () => {
    const undated = {
      ...fixtures,
      offerings: fixtures.offerings.map((o) => (o.name === "Week 2" ? { ...o, ends_on: null } : o)),
    };
    const camp = buildContent(undated, today).programs.find((p) => p.slug === "learn-to-sail")!;
    expect(camp.dates[0]!.rows.map((r) => r.label)).toEqual(["Week 1"]);
  });

  it("has nothing for a page with no programs in the catalog", () => {
    expect(program("ilca-race-team")).toMatchObject({ dates: [], registration: "none", ages: "" });
  });

  it("opens a page when something on it takes registrations, and says when the rest open", () => {
    expect(program("race-teams").status).toBe("open");
    expect(program("summer-camps")).toMatchObject({ status: "coming_soon", opensOn: "2027-02-22" });
    expect(program("doublehanded-race-team")).toMatchObject({ status: "coming_soon", opensOn: "2027-01-10" });
    expect(pageStatus(["coming", "coming"])).toBe("coming_soon");
    expect(pageStatus(["coming", "none"])).toBe("open");
    expect(pageStatus([])).toBe("open");
  });

  it("shows a program's last season, over, until a newer one is on sale", () => {
    const clinics = program("opti-clinics");
    expect(clinics.dates.map((g) => [g.camp, g.ended, g.registerUrl])).toEqual([
      ["2026 Summer Performance Clinics", true, undefined],
    ]);
    expect(clinics.dates[0]!.rows.map((r) => [r.label, r.ended, r.spots, r.left])).toEqual([
      ["Week 1", true, "", null],
      ["Week 2", true, "", null],
    ]);
    expect(pastYear(clinics.dates)).toBe("2026");
    expect(datesSummary(card(at, "performance-clinics"))).toBe("Aug 3–14, 2026 · $450");
    expect(registerHref(clinics.dates)).toBeNull();
    // Learn to Sail's 2026 week is over too, but its 2027 weeks are on sale.
    expect(program("learn-to-sail").dates.map((g) => g.camp)).toEqual(["2027 Summer Sailing Camps"]);
    expect(pastYear(program("learn-to-sail").dates)).toBeUndefined();
  });

  it("passes over an offering whose camp it doesn't read, which isn't on sale", () => {
    const week = fixtures.offerings.find((o) => o.name === "Week 2")!;
    // The build reads a program's offerings off sale too, for the calendar (cyc-seattle/platform#124).
    const offSale = {
      ...fixtures,
      offerings: [
        ...fixtures.offerings,
        { ...week, id: "off-sale", name: "Practice", ends_on: "2027-12-31", clubspot_camp_id: "archived-camp" },
      ],
    };
    const camp = buildContent(offSale, "2027-07-05").programs.find((p) => p.slug === "learn-to-sail")!;
    expect(camp.dates.map((g) => [g.camp, g.ended])).toEqual([["2027 Summer Sailing Camps", true]]);
  });

  it("shows a season that's over once nothing newer is, until its program's next is on sale", () => {
    const after = buildContent(fixtures, "2027-07-05");
    const camp = after.programs.find((p) => p.slug === "learn-to-sail")!;
    expect(camp.dates.map((g) => [g.camp, g.ended])).toEqual([["2027 Summer Sailing Camps", true]]);
    expect(pastYear(camp.dates)).toBe("2027");
  });

  it("gives a program with nothing coming up its group's notice", () => {
    expect(program("adult-racing-clinic")).toMatchObject({ registration: "coming", status: "coming_soon" });
    expect(program("opti-clinics")).toMatchObject({ registration: "none", status: "open" });
  });
});

describe("ages", () => {
  it("says the youngest and oldest, either alone, or nothing", () => {
    expect(ages(6, 8)).toBe("Ages 6–8");
    expect(ages(18, null)).toBe("Ages 18 and up");
    expect(ages(null, 12)).toBe("Up to age 12");
    expect(ages(10, 10)).toBe("Age 10");
    expect(ages(null, null)).toBe("");
  });
});

describe("spotsLeft", () => {
  it("shows every count, and full at none", () => {
    expect(spotsLeft(12, 0, false)).toBe("12 spots left");
    expect(spotsLeft(12, 7, false)).toBe("5 spots left");
    expect(spotsLeft(12, 11, false)).toBe("1 spot left");
    expect(spotsLeft(12, 12, false)).toBe("Full. Join the waitlist.");
    expect(spotsLeft(12, 13, false)).toBe("Full. Join the waitlist.");
  });

  it("shows nothing when Clubspot hides spots left, or there's no limit", () => {
    expect(spotsLeft(12, 12, true)).toBe("");
    expect(spotsLeft(null, 3, false)).toBe("");
  });
});

describe("program groups", () => {
  const at = buildContent(fixtures, "2026-11-21");
  const group = (slug: string) => at.groups.find((g) => g.slug === slug)!;
  const sections = (slug: string) => group(slug).groups.map((g) => [g.title, g.ages, g.programs.map((p) => p.href)]);

  it("shows a card on Home for each top-level group with a program in it, in order", () => {
    expect(at.groups.filter((g) => g.home).map((g) => g.href)).toEqual([
      "/summer-camps",
      "/race-teams",
      "/adult-sailing",
    ]);
    expect(group("community-boating")).toMatchObject({ home: false, programs: [], loose: [] });
  });

  it("shows a card with no link for a program with card text and no address, and makes it no page", () => {
    const clinic = fixtures.programs.find((p) => p.website_slug === "adult-racing-clinic")!;
    const at = buildContent(
      { ...fixtures, programs: fixtures.programs.map((p) => (p === clinic ? { ...p, website_slug: null } : p)) },
      "2026-11-09",
    );
    const shown = at.groups.find((g) => g.slug === "adult-sailing")!;
    const card = shown.programs.find((p) => p.title === clinic.name)!;
    expect(card).toMatchObject({ href: undefined, isGroup: false, summary: clinic.website_summary });
    expect(card.dates.length).toBeGreaterThan(0);
    expect(shown.loose).toEqual([]);
    expect(at.programs.map((p) => p.title)).not.toContain(clinic.name);
  });

  it("makes a section of each group in it with no page, with ages from its programs", () => {
    expect(sections("summer-camps")).toEqual([
      ["Youth Sailing", "Ages 8–12", ["/program/learn-to-sail"]],
      ["Teen Sailing", "Ages 12–16", ["/program/adventure-camp"]],
    ]);
  });

  it("shows a group in it with a page as a card, in order with its programs", () => {
    expect(sections("race-teams")).toEqual([
      ["", "Ages 8–18", ["/opti-race-team", "/doublehanded-race-team", "/ilca-race-team", "/performance-clinics"]],
    ]);
    expect(group("doublehanded-race-team")).toMatchObject({ ages: "Ages 12–18", parent: { href: "/race-teams" } });
    expect(sections("opti-race-team")).toEqual([
      ["", "Ages 8–15", ["/program/opti-development", "/program/opti-race", "/program/opti-regional"]],
    ]);
  });

  it("puts a race team's pods side by side, though each is a group with no page", () => {
    const pods = group("doublehanded-race-team");
    expect(pods.groups.map((s) => [s.title, s.programs.map((p) => p.title)])).toEqual([
      ["", ["Doublehanded J Pod", "Doublehanded K Pod"]],
    ]);
    expect(pods.loose).toEqual([]);
  });

  it("lists what's on sale of the programs in it with no card", () => {
    const cardless = {
      ...fixtures,
      programs: fixtures.programs.map((p) => (p.website_slug ? p : { ...p, website_summary: null })),
    };
    const pods = buildContent(cardless, "2026-11-21").groups.find((g) => g.slug === "doublehanded-race-team")!;
    expect(pods.programs).toEqual([]);
    expect(pods.loose.flatMap((g) => g.rows.map((r) => r.label))).toEqual(["Doublehanded J Pod", "Doublehanded K Pod"]);
    expect(group("summer-camps").loose).toEqual([]);
  });

  it("links a page to the nearest group above it with a page", () => {
    expect(card(at, "learn-to-sail").parent).toEqual({ label: "Summer Camps", href: "/summer-camps" });
    expect(card(at, "opti-clinics").parent).toEqual({ label: "Performance Clinics", href: "/performance-clinics" });
    expect(group("summer-camps").parent).toBeUndefined();
  });

  it("puts a group whose parent the build can't read, such as an archived one, at the top", () => {
    const orphaned = {
      ...fixtures,
      program_groups: fixtures.program_groups.filter((g) => g.name !== "Junior Race Teams"),
    };
    const teams = buildContent(orphaned, "2026-11-21").groups.filter((g) => g.home);
    expect(teams.map((g) => g.href)).toEqual([
      "/opti-race-team",
      "/summer-camps",
      "/doublehanded-race-team",
      "/performance-clinics",
      "/adult-sailing",
    ]);
  });

  it("refuses groups in a loop", () => {
    const loop = fixtures.program_groups.map((g) =>
      g.name === "Summer Camps"
        ? { ...g, parent_id: fixtures.program_groups.find((x) => x.name === "Youth Sailing")!.id }
        : g,
    );
    expect(() => groupParents(loop)).toThrow(
      "Program groups are in a loop: Summer Camps is in Youth Sailing is in Summer Camps. Change one's parent in Directus.",
    );
    expect(() => buildContent({ ...fixtures, program_groups: loop }, "2026-11-21")).toThrow("loop");
  });

  it("refuses a group's page at a fixed page's address, or one of the site's folders", () => {
    const at = (slug: string) =>
      fixtures.program_groups.map((g) => (g.name === "Community Boating" ? { ...g, website_slug: slug } : g));
    expect(() => checkAddresses(at("donate"), fixtures.website_pages)).toThrow(
      "Program group Community Boating's page is at /donate, which is the Donate page's. Change its address in Directus.",
    );
    expect(() => checkAddresses(at("program"), fixtures.website_pages)).toThrow("one of the site's own");
    expect(() => buildContent({ ...fixtures, program_groups: at("calendar") }, "2026-11-21")).toThrow("/calendar");
  });
});

describe("weekSchedule", () => {
  const at = buildContent(fixtures, "2026-11-21");
  const program = (slug: string) => card(at, slug);

  it("lays a group's camps out by week, with a gap where a camp doesn't run", () => {
    const schedule = weekSchedule([program("learn-to-sail"), program("adventure-camp")])!;
    expect(schedule.weeks.map((w) => w.startsOn)).toEqual(["2027-06-21", "2027-06-28", "2027-07-12"]);
    expect(schedule.rows.map((r) => [r.program.slug, r.cells.map((c) => c?.label)])).toEqual([
      ["learn-to-sail", ["Week 1", "Week 2", undefined]],
      ["adventure-camp", [undefined, undefined, "Week 4"]],
    ]);
  });

  it("knows each week's spots once the form has a Clubspot camp, even before it takes registrations", () => {
    const schedule = weekSchedule([program("learn-to-sail"), program("adventure-camp")])!;
    expect(schedule.rows.map((r) => r.cells.map((c) => c?.left))).toEqual([
      [3, 0, undefined],
      [undefined, undefined, 6],
    ]);
    expect(program("learn-to-sail").registration).toBe("coming");
  });

  it("has none for a season longer than a week, and no row for a program with nothing on sale", () => {
    expect(weekSchedule([program("opti-race-team")])).toBeUndefined();
    expect(weekSchedule([program("ilca-race-team")])).toBeUndefined();
    expect(weekSchedule([program("learn-to-sail"), program("ilca-race-team")])!.rows).toHaveLength(1);
  });

  it("gives a section the page's weeks, so every section lines up", () => {
    const weeks = scheduleWeeks([program("learn-to-sail"), program("adventure-camp")])!;
    const teen = weekSchedule([program("adventure-camp")], weeks)!;
    expect(teen.weeks).toHaveLength(3);
    expect(teen.rows[0]!.cells.map((c) => c?.label)).toEqual([undefined, undefined, "Week 4"]);
  });

  it("groups weeks by the month they start in, and names their days", () => {
    const weeks = weekSchedule([program("learn-to-sail"), program("adventure-camp")])!.weeks;
    expect(weeksByMonth(weeks).map((m) => [m.month, m.weeks.map(weekDays)])).toEqual([
      ["June", ["21–25", "28–2"]],
      ["July", ["12–16"]],
    ]);
  });

  it("says each week's spots and the price", () => {
    const row = {
      label: "Week 1",
      name: "Week 1",
      ended: false,
      registerUrl: undefined,
      startsOn: "2027-06-21",
      endsOn: "2027-06-25",
      priceCents: 67500,
      spots: "",
      product: "p",
      schedule: [],
    };
    expect(weekSpots({ ...row, left: 3 })).toBe("3 left");
    expect(weekSpots({ ...row, left: 0 })).toBe("Full");
    expect(weekSpots({ ...row, left: null })).toBe("");
    expect(weekPrice(program("learn-to-sail"))).toBe("$675 a week");
  });

  it("says the usual price, and a short week's beside it", () => {
    const camp = program("learn-to-sail");
    const week = camp.dates[0]!.rows[0]!;
    const priced = (...cents: (number | null)[]) =>
      weekPrice({ ...camp, dates: [{ ...camp.dates[0]!, rows: cents.map((c) => ({ ...week, priceCents: c })) }] });
    expect(priced(50000, 60000, 60000)).toBe("$600 a week, $500 for Jun 21–25");
    expect(priced(50000, 60000)).toBe("$600 a week, $500 for Jun 21–25");
    expect(priced(50000, 55000, 60000)).toBe("$500–$600 a week");
    expect(priced(null, null)).toBe("");
  });

  it("says the year its weeks and months are in", () => {
    const at = (startsOn: string | null) => ({ startsOn });
    expect(scheduleYear([at("2027-06-21"), at("2027-06-28"), at(null)])).toBe("2027");
    expect(scheduleYear([at("2027-01-05"), at("2026-12-01")])).toBe("2026–2027");
    expect(scheduleYear([])).toBe("");
    expect(monthSpan(["2027-04", "2027-05"])).toBe("Apr – May 2027");
    expect(monthSpan(["2026-12", "2027-01"])).toBe("Dec 2026 – Jan 2027");
    expect(monthSpan(["2027-04"])).toBe("Apr 2027");
  });
});

describe("weekHours", () => {
  const program = (slug: string) => card(content, slug);

  it("says the days and times every week meets", () => {
    expect(weekHours([program("learn-to-sail"), program("adventure-camp")])).toBe("Mon–Fri, 9–4");
    expect(weekHours([program("opti-development")])).toBe("Tue & Thu, 4:15–7:30");
  });

  it("says nothing when the weeks meet differently", () => {
    expect(weekHours([program("learn-to-sail"), program("opti-development")])).toBe("");
  });
});

describe("groupFacts", () => {
  const group = (slug: string) => content.groups.find((g) => g.slug === slug)!;

  it("gives a group of camps their hours and prices", () => {
    expect(groupFacts(group("summer-camps").programs)).toEqual({
      hours: "Mon–Fri, 9–4",
      price: "$675 a week, $850 for Jul 12–16",
    });
  });

  it("gives a group of classes its prices", () => {
    expect(groupFacts(group("adult-sailing").programs)).toEqual({ hours: "", price: "$450–$650 a class" });
  });

  it("says nothing for race teams, whose seasons differ", () => {
    expect(groupFacts(group("race-teams").programs)).toEqual({ hours: "", price: "" });
  });
});

describe("clock", () => {
  it("writes times with no am or pm", () => {
    expect(["16:15", "09:00", "12:00", "13:30", "00:30"].map(clock)).toEqual(["4:15", "9", "12", "1:30", "12:30"]);
    expect(meetingTimes({ weekday: 6, startTime: "09:30", endTime: "13:30" })).toEqual(["9:30", "1:30"]);
  });
});

describe("classCalendar", () => {
  const at = buildContent(fixtures, "2026-11-21");
  const program = (slug: string) => card(at, slug);
  const calendar = classCalendar([program("adult-learn-to-sail"), program("adult-racing-clinic")])!;

  it("has a column for every month from the first class to the last", () => {
    expect(calendar.months).toEqual(["2027-05", "2027-06", "2027-07", "2027-08", "2027-09"]);
    expect(calendar.months.map(monthName)).toEqual(["May", "Jun", "Jul", "Aug", "Sep"]);
  });

  it("has a row per program and kind of class, Tue & Thu before Sat & Sun, each class in the month it starts", () => {
    expect(calendar.rows.map((r) => [r.program.slug, r.kind, r.cells.map((c) => c.map((x) => x.startsOn))])).toEqual([
      ["adult-learn-to-sail", "Tue & Thu", [["2027-05-11"], ["2027-06-08"], [], ["2027-08-03"], ["2027-09-14"]]],
      ["adult-learn-to-sail", "Sat & Sun", [[], ["2027-06-05"], [], ["2027-08-07"], ["2027-09-18"]]],
      ["adult-racing-clinic", "Wednesdays", [[], ["2027-06-02"], [], ["2027-08-04"], []]],
    ]);
  });

  it("has none for race teams' seasons", () => {
    expect(classCalendar([program("opti-race-team")])).toBeUndefined();
    expect(
      classKind([
        { weekday: 1, startTime: "", endTime: "" },
        { weekday: 3, startTime: "", endTime: "" },
        { weekday: 5, startTime: "", endTime: "" },
      ]),
    ).toBe("Mon, Wed & Fri");
  });
});

describe("daySchedule", () => {
  const at = buildContent(fixtures, "2026-11-21");
  const program = (slug: string) => card(at, slug);
  const teams = ["opti-development", "opti-race", "opti-regional"].map(program);

  it("has a row per season, under its program, as a race team's teams have", () => {
    const rows = daySchedule(teams)!;
    expect(rows.map(({ title, offering, row }) => [title, offering, row.schedule.map((m) => m.weekday)])).toEqual([
      ["Opti Development Race Team", "", [2, 4]],
      ["Opti Race Team", "", [1, 3, 6]],
      ["Opti Regional Race Team", "", [1, 3, 6, 7]],
    ]);
    expect(sharedSeason(rows)).toBe("Mar 1 – May 23");
    expect(rows.map(({ row }) => seasonDetail(row, false))).toEqual([
      "$675 · 1 left",
      "$750 · Full",
      "$1,400 · 8 left",
    ]);
    expect(seasonDetail(rows[0]!.row, true)).toBe("$675 · Mar 1 – May 23 · 1 left");
  });

  it("has none for programs that sell classes, or for a group's card, which stands for several programs", () => {
    expect(daySchedule([program("adult-learn-to-sail"), program("adult-racing-clinic")])).toBeUndefined();
    expect(daySchedule([program("opti-race-team")])).toBeUndefined();
  });

  it("tells classes from seasons: classes run six weeks or less, and none overlaps another on the same days", () => {
    const base = card(at, "opti-race");
    const sells = (...spans: [string, string, number][]) =>
      sellsClasses({
        ...base,
        dates: [
          {
            ...base.dates[0]!,
            rows: spans.map(([startsOn, endsOn, weekday]) => ({
              ...base.dates[0]!.rows[0]!,
              startsOn,
              endsOn,
              schedule: [{ weekday, startTime: "18:00", endTime: "20:00" }],
            })),
          },
        ],
      });
    expect(sells(["2027-06-02", "2027-07-14", 3])).toBe(true);
    expect(sells(["2027-06-02", "2027-07-15", 3])).toBe(false);
    expect(sells(["2027-06-02", "2027-06-23", 3], ["2027-06-16", "2027-07-07", 3])).toBe(false);
    expect(sells(["2027-06-02", "2027-06-23", 3], ["2027-06-16", "2027-07-07", 6])).toBe(true);
    expect(sellsClasses(base)).toBe(false);
  });
});

describe("looseSeasons", () => {
  const row = (label: string, name: string, weekdays: number[]): DateRow => ({
    label,
    name,
    startsOn: "2026-12-01",
    endsOn: "2027-02-28",
    priceCents: 50000,
    spots: "",
    left: null,
    product: "p",
    schedule: weekdays.map((weekday) => ({ weekday, startTime: "12:00", endTime: "16:00" })),
    ended: false,
    registerUrl: undefined,
  });
  const dates: DateGroup[] = [
    {
      camp: "2027 Winter Singlehanded Race Teams",
      registerUrl: undefined,
      opensOn: undefined,
      ended: false,
      rows: [
        row("Opti Race Team", "Entire Program", [3, 6]),
        row("Opti Race Team", "Saturday Drop-Ins", [6]),
        row("ILCA Race Team", "Entire Program", [7]),
        row("Opti Regatta Support", "Regatta Support", []),
      ],
    },
  ];

  it("has a row per scheduled season, naming the offering where a program has several", () => {
    expect(looseSeasons(dates)!.map(({ title, offering }) => [title, offering])).toEqual([
      ["Opti Race Team", "Entire Program"],
      ["Opti Race Team", "Saturday Drop-Ins"],
      ["ILCA Race Team", ""],
    ]);
  });

  it("leaves what has no schedule to the dates table", () => {
    expect(unscheduled(dates).flatMap((g) => g.rows.map((r) => r.label))).toEqual(["Opti Regatta Support"]);
    expect(looseSeasons(unscheduled(dates))).toBeUndefined();
  });
});

describe("hasSchedule", () => {
  const at = buildContent(fixtures, "2026-11-21");

  it("is a program's own weeks, classes or seasons, and never a group's", () => {
    const has = (slug: string) => hasSchedule(card(at, slug));
    expect(["learn-to-sail", "adult-learn-to-sail", "opti-race"].map(has)).toEqual([true, true, true]);
    expect(["opti-race-team", "doublehanded-race-team"].map(has)).toEqual([false, false]);
  });
});

describe("dayRange", () => {
  it("writes a span as short as it can be read", () => {
    expect(dayRange("2027-06-21", "2027-06-25")).toBe("Jun 21–25");
    expect(dayRange("2027-06-28", "2027-07-02")).toBe("Jun 28 – Jul 2");
    expect(dayRange("2026-12-01", "2027-02-28")).toBe("Dec 1, 2026 – Feb 28, 2027");
    expect(dayRange("2027-06-21", null)).toBe("Jun 21, 2027");
    expect(dayRange("2027-08-03", "2027-08-03")).toBe("Aug 3");
  });
});

/** The fixtures with the ILCA Race Team's seasons: two programs with no page, sold together from 2026 to 2027. */
function withSeasons(seasons: { program: "dev" | "regional"; name: string; startsOn: string; endsOn: string }[]) {
  const program = fixtures.programs[0]!;
  const offering = fixtures.offerings[0]!;
  const ilca = fixtures.program_groups.find((g) => g.website_slug === "ilca-race-team")!;
  return {
    ...fixtures,
    programs: [
      ...fixtures.programs,
      ...["dev", "regional"].map((id) => ({
        ...program,
        id,
        product_id: id,
        name: id,
        program_group_id: ilca.id,
        website_slug: null,
      })),
    ],
    offerings: [
      ...fixtures.offerings,
      ...seasons.map((s, i) => ({
        ...offering,
        id: `season-${i}`,
        product_id: s.program,
        name: s.name,
        starts_on: s.startsOn,
        ends_on: s.endsOn,
        clubspot_camp_id: s.startsOn < "2027" ? fixtures.clubspot_camps[0]!.id : null,
      })),
    ],
  };
}

describe("a race team's seasons", () => {
  const fall = { program: "dev", name: "Fall", startsOn: "2026-09-07", endsOn: "2026-11-22" } as const;
  const winter = { program: "regional", name: "Winter", startsOn: "2026-12-01", endsOn: "2027-02-28" } as const;
  const spring = { program: "dev", name: "Spring", startsOn: "2027-03-01", endsOn: "2027-05-28" } as const;
  const names = (content: ReturnType<typeof buildContent>) =>
    card(content, "ilca-race-team").dates.flatMap((g) => g.rows.map((r) => r.name));

  it("leaves out a program's last season while another program in the group has a current one", () => {
    const at = buildContent(withSeasons([fall, winter]), "2026-12-24");
    expect(names(at)).toEqual(["Winter"]);
    expect(datesSummary(card(at, "ilca-race-team"))).toMatch(/^Dec 1, 2026 – Feb 28, 2027/);
    expect(names(buildContent(withSeasons([fall]), "2026-12-24"))).toEqual(["Fall"]);
  });

  it("drops a card's last season once another card on the page has a current one", () => {
    const cards = (seasons: Parameters<typeof withSeasons>[0]) => {
      const content = withSeasons(seasons);
      const programs = content.programs.map((p) =>
        p.name === "dev" || p.name === "regional" ? { ...p, website_summary: "Race." } : p,
      );
      const ilca = buildContent({ ...content, programs }, "2026-12-24").groups.find(
        (g) => g.slug === "ilca-race-team",
      )!;
      return ilca.programs.map((p) => [p.title, p.dates.flatMap((g) => g.rows.map((r) => r.name))]);
    };
    expect(cards([fall, winter])).toEqual([
      ["dev", []],
      ["regional", ["Winter"]],
    ]);
    expect(cards([fall])).toEqual([
      ["dev", ["Fall"]],
      ["regional", []],
    ]);
  });

  it("gives a card only the season now or next, not the span of them all", () => {
    const seasons = withSeasons([winter, spring, { ...spring, program: "regional", endsOn: "2027-05-30" }]);
    expect(datesSummary(card(buildContent(seasons, "2026-12-24"), "ilca-race-team"))).toMatch(
      /^Dec 1, 2026 – Feb 28, 2027/,
    );
    expect(datesSummary(card(buildContent(seasons, "2027-03-05"), "ilca-race-team"))).toMatch(/^Mar 1 – May 30, 2027/);
  });

  it("splits seasons where the dates don't overlap, and titles each with its year", () => {
    const split = bySeason([spring, winter, { ...winter, startsOn: "2027-01-10" }], (r) => r);
    expect(split.map((s) => s.map((r) => r.name))).toEqual([["Winter", "Winter"], ["Spring"]]);
    const row = (r: { startsOn: string; endsOn: string }) => ({ row: r }) as SeasonRow;
    expect(seasonTitle([row(spring)])).toBe("Mar 1 – May 28, 2027");
    expect(seasonTitle([row(winter)])).toBe("Dec 1, 2026 – Feb 28, 2027");
    expect(seasonTitle([row(spring), row({ ...spring, endsOn: "2027-05-30" })])).toBe("2027");
    const next = { ...winter, startsOn: "2027-12-01", endsOn: "2028-02-28" };
    expect(seasonTitle([row(winter), row(spring), row(next)])).toBe("2026–2028");
  });
});

describe("datesSummary", () => {
  it("gives the first and last day, and the price, from the lowest when they differ", () => {
    const at = buildContent(fixtures, "2026-11-21");
    expect(datesSummary(at.programs.find((p) => p.slug === "learn-to-sail")!)).toBe("Jun 21 – Jul 2, 2027 · $675");
    expect(datesSummary(card(at, "opti-race-team"))).toBe("Mar 1 – May 23, 2027 · from $675");
  });
});

describe("faqTopics", () => {
  const topics = faqTopics({
    website_faq_topics: [
      { id: "t1", title: "Camp Registration", heading: "Registration Questions" },
      { id: "t2", title: "Camp Other Questions", heading: null },
      { id: "t3", title: "Nothing yet", heading: null },
    ],
    website_faqs: [
      { id: "q1", topic_id: "t1", sort: 2, question: "Second?", answer: "Yes." },
      { id: "q2", topic_id: "t2", sort: 1, question: "Rain?", answer: null },
      { id: "q3", topic_id: "t1", sort: 1, question: "First?", answer: "Yes." },
      { id: "q4", topic_id: "t1", sort: null, question: "Unsorted?", answer: "Last." },
    ],
  });

  it("puts each question under its topic, in sort order, unsorted last", () => {
    expect(topics.get("t1")?.questions.map((q) => q.question)).toEqual(["First?", "Second?", "Unsorted?"]);
    expect(topics.get("t2")?.questions).toEqual([{ question: "Rain?", answer: "" }]);
  });

  it("shows a topic's heading, or its title when it has none", () => {
    expect(topics.get("t1")?.heading).toBe("Registration Questions");
    expect(topics.get("t2")?.heading).toBe("Camp Other Questions");
  });

  it("leaves out a topic with no questions", () => {
    expect(topics.has("t3")).toBe(false);
  });

  it("gives a page its topics in the order the page lists them", () => {
    const camp = card(content, "summer-camps");
    expect(camp.faqTopics.map((t) => t.heading)).toEqual(["Registration Questions", "Summer Camp Other Questions"]);
    expect(card(content, "learn-to-sail").faqTopics.map((t) => t.heading)).toEqual(["Scholarship Questions"]);
    const scholarships = content.pages.find((p) => p.slug === "scholarships")!;
    expect(scholarships.faqTopics.map((t) => t.heading)).toEqual(["Scholarship Questions"]);
  });
});

describe("buildContent", () => {
  it("makes a page only for a program or group with an address", () => {
    expect(content.programs.map((p) => p.title)).not.toContain("A Program With No Page");
    expect(content.groups.map((g) => g.title)).not.toContain("Youth Sailing");
  });

  it("sorts groups, parents first, and a group's crew and photos, as Directus does", () => {
    expect(content.groups.map((g) => g.slug)).toEqual([
      "summer-camps",
      "race-teams",
      "opti-race-team",
      "doublehanded-race-team",
      "ilca-race-team",
      "performance-clinics",
      "community-boating",
      "adventure-sailing",
      "adult-sailing",
    ]);
    const camp = content.groups[0]!;
    expect(camp.profiles.map((p) => p.name)).toEqual(["Morgan", "Riley Placeholder"]);
    expect(camp.gallery).toHaveLength(5);
    expect(card(content, "learn-to-sail").gallery).toHaveLength(2);
  });

  it("shows the crew picked on a page's group, or on the nearest group above it", () => {
    expect(card(content, "race-teams").profiles.map((p) => `${p.name}: ${p.title}`)).toEqual([
      "Riley Placeholder: Head Coach, Sailing Instructor",
    ]);
    expect(card(content, "opti-race-team").profiles.map((p) => p.name)).toEqual(["Riley Placeholder"]);
    expect(card(content, "learn-to-sail").profiles.map((p) => p.name)).toEqual(["Morgan", "Riley Placeholder"]);
    expect(card(content, "community-boating").profiles).toEqual([]);
  });

  it("leaves out picked crew who hold no position today", () => {
    expect(card(content, "summer-camps").profiles.map((p) => p.name)).not.toContain("Avery Former");
    const then = buildContent(fixtures, "2021-01-01");
    expect(card(then, "summer-camps").profiles.map((p) => p.name)).toContain("Avery Former");
  });

  it("builds Our Crew's lists in order, each of the crew on it by name, with every position each holds", () => {
    expect(content.crewLists.map((l) => [l.title, l.profiles.map((p) => `${p.name}: ${p.title}`)])).toEqual([
      ["Staff", ["Casey Example: Program Director", "Riley Placeholder: Head Coach, Sailing Instructor"]],
      ["Doublehanded Coaches", ["Quinn: Coach"]],
      ["Singlehanded Coaches", ["Riley Placeholder: Head Coach, Sailing Instructor"]],
      ["Instructors", ["Morgan: Sailing Instructor"]],
      ["Volunteers", ["Jordan Sample: Board Chair"]],
    ]);
  });

  it("shows a crew member only on the lists they're on, whatever their position", () => {
    const quinn = "00000000-0000-4000-8007-000000000006";
    const off = { ...fixtures, website_crew: fixtures.website_crew.filter((r) => r.crew_member_id !== quinn) };
    const lists = buildContent(off, "2026-11-21").crewLists;
    expect(lists.find((l) => l.title === "Doublehanded Coaches")!.profiles).toEqual([]);
    expect(lists.flatMap((l) => l.profiles.map((p) => p.name))).not.toContain("Quinn");
  });

  it("shows the first name alone, unless staff chose the full name", () => {
    const person = { first_name: "Casey", last_name: "Example" };
    expect(crewName(person, false)).toBe("Casey");
    expect(crewName(person, true)).toBe("Casey Example");
    expect(crewName({ first_name: "Casey", last_name: null }, true)).toBe("Casey");
  });

  it("leaves out a term that has ended, or hasn't started", () => {
    const names = (today: string) =>
      buildContent(fixtures, today).crewLists.flatMap((l) => l.profiles.map((p) => p.name));
    expect(names("2026-11-22")).not.toContain("Avery Former");
    expect(names("2021-01-01")).toContain("Avery Former");
    expect(names("2024-01-01")).not.toContain("Casey Example");
  });

  it("splits the address into lines", () => {
    expect(content.settings.address).toEqual(["100 Example Way NW", "Seattle, WA 98000"]);
  });

  it("names each sponsor's level", () => {
    expect(content.sponsors).toEqual([expect.objectContaining({ name: "Example Co.", level: "Test Level Two" })]);
  });

  it("makes an action only when it has both a label and a link", () => {
    const donate = content.pages.find((p) => p.slug === "donate")!;
    expect(donate.sections.map((s) => s.action?.href)).toEqual([
      "https://give.example.org",
      expect.stringMatching(/^https:\/\/www\.every\.org\//),
      undefined,
    ]);
  });
});

describe("dollars", () => {
  it("shows whole dollars without cents", () => {
    expect(dollars(150000)).toBe("$1,500");
  });

  it("shows cents when there are some", () => {
    expect(dollars(25050)).toBe("$250.50");
  });
});

describe("resolveFileReferences", () => {
  const video = "00000000-0000-4000-8000-000000000011";
  const poster = "00000000-0000-4000-8000-000000000004";
  const url = async (id: string) => `/url-for/${id}`;

  it("swaps a video's and its poster's file IDs for their URLs", async () => {
    expect(await resolveFileReferences(`<video controls src="${video}" poster="${poster}"></video>`, url)).toBe(
      `<video controls src="/url-for/${video}" poster="/url-for/${poster}"></video>`,
    );
  });

  it("swaps a Markdown picture's file ID", async () => {
    expect(await resolveFileReferences(`<p><img src="${poster}" alt="A boat"></p>`, url)).toBe(
      `<p><img src="/url-for/${poster}" alt="A boat"></p>`,
    );
  });

  it("leaves links alone", async () => {
    const html = `<a href="${poster}">link</a>`;
    expect(await resolveFileReferences(html, url)).toBe(html);
  });

  it("refuses a picture named by its address", async () => {
    await expect(resolveFileReferences(`<img src="/media/7e9850_a_mv2.jpg">`, url)).rejects.toThrow(
      "/media/7e9850_a_mv2.jpg",
    );
    await expect(resolveFileReferences(`<img src="https://example.org/a.jpg">`, url)).rejects.toThrow();
  });
});

describe("referencedFiles", () => {
  it("finds every picture the fixtures name, and the fixtures have each one", () => {
    const ids = referencedFiles(fixtures);
    expect(ids.size).toBeGreaterThan(5);
    const files = new Set(fixtures.files.map((f) => f.id));
    expect([...ids].filter((id) => !files.has(id))).toEqual([]);
  });
});

describe("focus", () => {
  const size = { width: 2000, height: 1000 };
  it("is the focal point as a share of the picture", () => {
    expect(focus({ ...size, focal_point_x: 960, focal_point_y: 270 })).toBe("48% 27%");
    expect(focus({ ...size, focal_point_x: 0, focal_point_y: 0 })).toBe("0% 0%");
  });
  it("is the middle without one, or without the picture's size", () => {
    expect(focus({ ...size, focal_point_x: null, focal_point_y: null })).toBeUndefined();
    expect(focus({ width: null, height: null, focal_point_x: 960, focal_point_y: 270 })).toBeUndefined();
  });
});

describe("fileKind", () => {
  it("goes by the file's type", () => {
    expect(fileKind({ type: "image/jpeg", filename_download: "a.bin" })).toBe("picture");
    expect(fileKind({ type: "video/mp4", filename_download: "a.bin" })).toBe("video");
    expect(fileKind({ type: "application/pdf", filename_download: "a.jpg" })).toBeUndefined();
  });

  it("goes by the extension when Directus has no real type", () => {
    expect(fileKind({ type: "application/octet-stream", filename_download: "Boat.JPEG" })).toBe("picture");
    expect(fileKind({ type: null, filename_download: "practice.mp4" })).toBe("video");
    expect(fileKind({ type: "application/octet-stream", filename_download: "notes.txt" })).toBeUndefined();
  });
});
