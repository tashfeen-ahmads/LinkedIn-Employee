import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Upcoming is read from now forwards, never carved out of the oldest rows.
 *
 * The page read the oldest two hundred meetings and split them, so once a
 * workspace had two hundred behind it every row read was in the past and the
 * Upcoming tab said "Nothing booked yet" on the morning of a call.
 */
const page = readFileSync(join(__dirname, "../src/app/app/meetings/page.tsx"), "utf8");

describe("meetings reads", () => {
  it("asks for the future from now, soonest first", () => {
    expect(page).toMatch(/\.gte\("starts_at", now\.toISOString\(\)\)\s*\.order\("starts_at", \{ ascending: true \}\)/);
  });

  it("asks for the past separately, most recent first", () => {
    expect(page).toMatch(/\.lt\("starts_at", now\.toISOString\(\)\)\s*\.order\("starts_at", \{ ascending: false \}\)/);
  });
});

/**
 * A meeting booked where no time reached us is on this page too (rule 76).
 *
 * The prospect said they booked on the rep's own link, or the rep pressed "I
 * have booked it" on a hold with no time: the funnel counted it from the
 * campaign row and this page, reading only `meetings`, said "Nothing booked
 * yet" (audit 14 Dec 2026, P1-2). Read from the event, never a `meetings`
 * row with an invented time (rule 18).
 */
describe("meetings booked elsewhere", () => {
  it("reads meeting.booked events and keeps only the ones with no time", () => {
    expect(page).toMatch(/\.eq\("name", "meeting\.booked"\)/);
    expect(page).toMatch(/isBookedElsewhere\(e\.payload\)/);
    expect(page).toContain('title="Booked elsewhere"');
  });

  it("does not call the page empty while somebody is booked elsewhere", () => {
    expect(page).toMatch(/shown\.length === 0 && \(tab !== "upcoming" \|\| elsewhere\.length === 0\)/);
  });

  it("never writes a meetings row from this screen", () => {
    expect(page).not.toMatch(/from\("meetings"\)\s*\.insert/);
  });

  it("says whether the booking page Nora sends is used, as counts and never tokens", () => {
    expect(page).toMatch(/from\("booking_links"\)\s*\.select\("id", \{ count: "exact", head: true \}\)/);
    expect(page).not.toMatch(/booking_links"\)\s*\.select\("[^"]*token/);
  });
});
