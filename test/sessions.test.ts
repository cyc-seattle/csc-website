import { describe, expect, it } from "vitest";
import { throughSessions, type OfferingRow, type SessionRow } from "../src/lib/snapshot.ts";

const offering = (fields: Partial<OfferingRow>): OfferingRow => ({
  id: "guppies-week-8",
  product_id: "guppies",
  name: "August 10 - August 16",
  registration_form_id: null,
  starts_on: "2026-08-10",
  ends_on: "2026-08-16",
  price_cents: 67_500,
  capacity: 12,
  confirmed_count: 0,
  ...fields,
});

const week8: SessionRow = {
  id: "week-8",
  name: "Week 8",
  starts_on: "2026-08-10",
  ends_on: "2026-08-14",
  registration_form_id: "summer-camps",
  sort: 8,
};

describe("an offering's session", () => {
  it("gives the offering its name, dates and form", () => {
    const { offerings } = throughSessions({ offerings: [offering({ session_id: "week-8" })], sessions: [week8] });
    expect(offerings[0]).toMatchObject({
      name: "Week 8",
      starts_on: "2026-08-10",
      ends_on: "2026-08-14",
      registration_form_id: "summer-camps",
    });
  });

  it("leaves an offering with no session as it is", () => {
    const { offerings } = throughSessions({ offerings: [offering({})], sessions: [week8] });
    expect(offerings[0]).toEqual(offering({}));
  });
});
