import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildCalendar, monthWeeks, runs, runsByMonth, timeRange } from "../src/lib/calendar.ts";
import { feed } from "../src/lib/feed.ts";
import { type PulledSnapshot, throughSessions } from "../src/lib/snapshot.ts";

const fixtures = throughSessions(JSON.parse(readFileSync("test/fixtures/content.json", "utf8")) as PulledSnapshot);
const calendar = buildCalendar(fixtures, "2026-11-28");
const titled = (title: string) => calendar.items.filter((i) => i.title === title);

describe("buildCalendar", () => {
  it("makes one item per program per day, whatever its sections", () => {
    const camp = titled("Learn to Sail");
    expect(camp.map((i) => i.startsOn)).toEqual([...new Set(camp.map((i) => i.startsOn))].sort());
    expect(camp[0]).toMatchObject({
      uid: "program-00000000-0000-4000-8009-000000000001-2027-06-21",
      href: "/program/learn-to-sail",
      startTime: "09:00:00",
      endTime: "16:00:00",
    });
  });

  it("leaves out days before today", () => {
    expect(calendar.items.every((i) => i.endsOn >= "2026-11-28")).toBe(true);
  });

  it("links a program with no page to its nearest group's page", () => {
    expect(titled("Doublehanded J Pod")[0]!.href).toBe("/doublehanded-race-team");
  });

  it("keeps a cancelled event, marked", () => {
    expect(titled("Frostbite Regatta")[0]).toMatchObject({
      uid: "events-00000000-0000-4000-801e-000000000001",
      cancelled: true,
      startsOn: "2026-12-12",
      endsOn: "2026-12-13",
      where: "Example Yacht Club",
    });
  });

  it("shows a calendar under the groups that follow it, the groups above them, and what's in them", () => {
    const regatta = titled("Spring Championship")[0]!;
    expect([...regatta.shows].sort()).toEqual(
      [
        "doublehanded-race-team",
        "opti-race-team",
        "program/opti-development",
        "program/opti-race",
        "program/opti-regional",
        "race-teams",
      ].sort(),
    );
    expect(regatta.shows.has("ilca-race-team")).toBe(false);
  });

  it("lists filters with something on them, parents first", () => {
    const keys = calendar.filters.map((f) => f.key);
    expect(keys.indexOf("race-teams")).toBeLessThan(keys.indexOf("opti-race-team"));
    expect(calendar.filters.find((f) => f.key === "program/opti-race")?.parent).toBe("opti-race-team");
    expect(keys).not.toContain("community-boating");
  });
});

describe("feed", () => {
  const ics = feed(
    calendar.items.filter((i) => i.shows.has("opti-race-team")),
    "Opti Race Team",
    new URL("https://cyccommunitysailing.org"),
  );

  it("gives each program's day and each event a stable UID", () => {
    expect(ics).toContain("UID:events-00000000-0000-4000-801e-000000000001@cyccommunitysailing.org");
    expect(ics.replace(/\r\n /g, "")).toContain(
      "UID:program-00000000-0000-4000-8009-000000000004-2027-03-01@cyccommunitysailing.org",
    );
  });

  it("writes Seattle's times with the zone's rules, and DTSTAMP in UTC", () => {
    expect(ics).toContain("BEGIN:VTIMEZONE\r\nTZID:America/Los_Angeles");
    expect(ics).toContain("DTSTART;TZID=America/Los_Angeles:20270301T161500");
    expect(ics).toMatch(/DTSTAMP:\d{8}T\d{6}Z/);
  });

  it("marks a cancelled event, and ends an all-day event the day after", () => {
    const frostbite = ics.slice(ics.indexOf("SUMMARY:Frostbite") - 400, ics.indexOf("SUMMARY:Frostbite") + 400);
    expect(frostbite).toContain("DTSTART;VALUE=DATE:20261212");
    expect(frostbite).toContain("DTEND;VALUE=DATE:20261214");
    expect(frostbite).toContain("STATUS:CANCELLED");
  });
});

describe("runs", () => {
  it("joins a camp's week into one run", () => {
    const week = runs(titled("Learn to Sail"))[0]!;
    expect(week.days).toEqual(["2027-06-21", "2027-06-22", "2027-06-23", "2027-06-24", "2027-06-25"]);
  });

  it("keeps practices on separate days apart", () => {
    expect(runs(titled("Opti Development Race Team")).every((r) => r.days.length === 1)).toBe(true);
  });
});

describe("runsByMonth", () => {
  it("includes the empty months between", () => {
    expect(runsByMonth(calendar.items.filter((i) => i.calendar)).map((m) => m.month)).toContain("2027-06");
  });
});

describe("monthWeeks", () => {
  it("starts each week on Monday", () => {
    const weeks = monthWeeks("2027-06");
    expect(weeks[0]).toEqual([
      undefined,
      "2027-06-01",
      "2027-06-02",
      "2027-06-03",
      "2027-06-04",
      "2027-06-05",
      "2027-06-06",
    ]);
    expect(weeks.at(-1)![1]).toBe("2027-06-29");
  });
});

describe("timeRange", () => {
  it.each([
    ["09:00:00", "16:00:00", "9 AM – 4 PM"],
    ["16:15:00", "19:30:00", "4:15–7:30 PM"],
    [undefined, undefined, "All day"],
  ])("%s to %s is %s", (a, b, text) => expect(timeRange(a, b)).toBe(text));
});
