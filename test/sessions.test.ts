import { describe, expect, it } from "vitest";
import { throughSessions, type OfferingRow, type PulledSnapshot, type SessionRow } from "../src/lib/snapshot.ts";

const offering: OfferingRow = {
  id: "guppies-week-8",
  product_id: "guppies",
  session_id: "week-8",
  price_cents: 67_500,
  capacity: 12,
  confirmed_count: 0,
};

const week8: SessionRow = {
  id: "week-8",
  name: "Week 8",
  starts_on: "2026-08-10",
  ends_on: "2026-08-14",
  registration_form_id: "summer-camps",
  sort: 8,
};

const pulled = (sessions: SessionRow[]) => ({ offerings: [offering], sessions }) as unknown as PulledSnapshot;

describe("an offering's session", () => {
  it("gives the offering its name, dates and form", () => {
    const { offerings } = throughSessions(pulled([week8]));
    expect(offerings[0]).toEqual({
      ...offering,
      name: "Week 8",
      starts_on: "2026-08-10",
      ends_on: "2026-08-14",
      registration_form_id: "summer-camps",
    });
  });

  it("leaves an offering whose session the snapshot lacks with no name, dates or form, so no page shows it", () => {
    const { offerings } = throughSessions(pulled([]));
    expect(offerings[0]).toMatchObject({ name: null, starts_on: null, ends_on: null, registration_form_id: null });
  });
});
