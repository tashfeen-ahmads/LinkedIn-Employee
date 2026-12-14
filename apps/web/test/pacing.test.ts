import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describePacing } from "../src/lib/pacing";
import type { AccountRecord } from "@le/linkedin";

/**
 * What a launched campaign says about itself.
 *
 * Every state below used to render the same page: status "running", nobody
 * invited, nothing changed. A worker that is not running, working hours that
 * ended an hour ago, and a campaign correctly waiting out the gap between two
 * invitations were one screen with one meaning — "it did not work" — and the
 * first live launch was spent on the difference.
 */

const NOW = new Date("2026-09-17T16:30:00Z"); // A Thursday.

function account(overrides: Partial<AccountRecord> = {}): AccountRecord {
  return {
    id: "a1",
    workspace_id: "w1",
    user_id: "u1",
    provider_account_id: "acct",
    status: "active",
    connected_at: "2026-09-01T09:00:00Z",
    first_action_at: null,
    invites_today: 0,
    invites_this_week: 0,
    messages_today: 0,
    counters_reset_on: "2026-09-17",
    last_action_at: null,
    working_hours: { start: 8, end: 18, days: [1, 2, 3, 4, 5] },
    ...overrides,
  };
}

const live = {
  status: "running",
  queued: 5,
  account: account(),
  timezone: "UTC",
  lastBeatAt: "2026-09-17T16:28:00Z",
  now: NOW,
};

describe("describePacing", () => {
  it("says a running campaign is waiting for a plan when the plan stops sending", () => {
    // Audit 14 Dec 2026: an expired trial's campaign read "Sending" while every
    // tick skipped the workspace for the plan.
    const state = describePacing({ ...live, planStopped: true });
    expect(state?.title).toBe("Waiting for a plan.");
    expect(state?.tone).toBe("danger");
    expect(state?.body).toContain("billing");
  });

  it("says a campaign is sending, and how slowly", () => {
    const state = describePacing(live);
    expect(state?.tone).toBe("accent");
    // The number whose absence makes a working campaign look broken: somebody
    // opens LinkedIn a minute after Launch, finds nothing, and concludes the
    // product does not work.
    expect(state?.body).toMatch(/minutes apart/);
    expect(state?.title).toContain("5 people");
  });

  it("quotes the day's pace, not the two-minute floor", () => {
    /*
     * Rule 21, one layer down. The loop spreads a day's allowance across the
     * working day; `checkAction` knows only the gap between two actions. Read
     * off the limiter alone this screen promised the next invitation in three
     * minutes while the loop had placed it three quarters of an hour out — and
     * the screen's number is the one somebody believes, so what they conclude
     * forty minutes later is that the product does not work.
     */
    const state = describePacing({
      ...live,
      // Ten in the morning, a day to six: eight hours for ten invitations.
      now: new Date("2026-09-17T10:00:00Z"),
      queued: 10,
      dailyCap: 10,
      lastBeatAt: "2026-09-17T09:58:00Z",
      account: account({ first_action_at: "2026-07-01T09:00:00Z" }),
    });

    expect(state?.body).toMatch(/about \d+ minutes apart/);
    expect(state?.body).toContain("spread across the rest of your sending hours");
    // Tens of minutes, not the old two-to-nine.
    const quoted = Number(/about (\d+) minutes apart/.exec(state?.body ?? "")?.[1]);
    expect(quoted).toBeGreaterThan(20);
  });

  it("quotes the pace the loop keeps however few people are left", () => {
    /*
     * Rule 48: the loop divides the day by the allowance, never by however
     * many people happen to be eligible, so two people left are placed a tenth
     * of the day apart — exactly as ten would be. This screen used to divide
     * by the list instead and promised the second of them within the hour
     * while the loop had placed it that afternoon. One definition, two
     * readers, and the screen's reading is the one somebody believes.
     */
    const few = describePacing({
      ...live,
      now: new Date("2026-09-17T10:00:00Z"),
      queued: 2,
      dailyCap: 10,
      lastBeatAt: "2026-09-17T09:58:00Z",
      account: account({ first_action_at: "2026-07-01T09:00:00Z" }),
    });
    const many = describePacing({
      ...live,
      now: new Date("2026-09-17T10:00:00Z"),
      queued: 10,
      dailyCap: 10,
      lastBeatAt: "2026-09-17T09:58:00Z",
      account: account({ first_action_at: "2026-07-01T09:00:00Z" }),
    });
    const read = (body: string | undefined) =>
      Number(/about (\d+) minutes apart/.exec(body ?? "")?.[1]);
    expect(read(few?.body)).toBe(read(many?.body));
    // Eight working hours over ten invitations, divided as the loop divides.
    expect(read(few?.body)).toBe(Math.round((8 * 60) / (10 * 1.4)));
  });

  it("takes what the campaign already sent today off its cap, as the loop does", () => {
    const fresh = describePacing({
      ...live,
      now: new Date("2026-09-17T10:00:00Z"),
      queued: 10,
      dailyCap: 10,
      lastBeatAt: "2026-09-17T09:58:00Z",
      account: account({ first_action_at: "2026-07-01T09:00:00Z" }),
    });
    const half = describePacing({
      ...live,
      now: new Date("2026-09-17T10:00:00Z"),
      queued: 10,
      dailyCap: 10,
      sentToday: 5,
      lastBeatAt: "2026-09-17T09:58:00Z",
      account: account({ first_action_at: "2026-07-01T09:00:00Z" }),
    });
    const read = (body: string | undefined) =>
      Number(/about (\d+) minutes apart/.exec(body ?? "")?.[1]);
    expect(read(half?.body)).toBeGreaterThan(read(fresh?.body));
    expect(half?.body).toContain("up to 5 more today");
  });

  it("falls back to the old sentence once the sending hours are over", () => {
    // No window to spread across, so there is no pace to quote — and inventing
    // one from a day that has ended is a number about nothing.
    const state = describePacing({
      ...live,
      // Half past six, a day ending at six.
      now: new Date("2026-09-17T18:30:00Z"),
      lastBeatAt: "2026-09-17T18:28:00Z",
    });
    // The limiter takes this one: it is outside working hours, which is its own
    // sentence and the right one.
    expect(state?.title).toContain("Waiting for your sending hours");
  });

  it("says when LinkedIn itself is holding the account", () => {
    /*
     * The limiter only knows the caps this product chose, so it is perfectly
     * happy while LinkedIn refuses every invitation. This screen said
     * "Sending. The next invitation goes out in about four minutes" — false
     * four minutes later and for the next two hours. A reassuring sentence
     * about a system that will not send is the thing rule 21 exists to stop.
     */
    const state = describePacing({
      ...live,
      account: account({
        invites_paused_until: "2026-09-17T18:30:00Z",
        invites_paused_reason: "LinkedIn is temporarily refusing invitations from this account",
      }),
    });
    expect(state?.title).toContain("LinkedIn is holding");
    expect(state?.body).toContain("refusing invitations");
    // Said as a wait, not a loss: everybody queued stays queued.
    expect(state?.body).toMatch(/resumes on its own/);
    expect(state?.body).not.toMatch(/minutes apart/);
  });

  it("goes back to the ordinary rules once the hold has expired", () => {
    // A stale timestamp is not a hold. Reading it as one would silence a
    // healthy campaign for ever.
    const state = describePacing({
      ...live,
      account: account({
        invites_paused_until: "2026-09-17T15:00:00Z",
        invites_paused_reason: "LinkedIn is temporarily refusing invitations from this account",
      }),
    });
    expect(state?.tone).toBe("accent");
    expect(state?.body).toMatch(/minutes apart/);
  });

  it("reports a dead loop ahead of a provider hold", () => {
    // Rule 21: a dead loop is reported ahead of every gentler explanation.
    // "LinkedIn is holding this account" is a sentence about a system that
    // would otherwise be sending, and this one would not be.
    const state = describePacing({
      ...live,
      lastBeatAt: "2026-09-17T15:00:00Z",
      account: account({
        invites_paused_until: "2026-09-17T18:30:00Z",
        invites_paused_reason: "LinkedIn is temporarily refusing invitations from this account",
      }),
    });
    expect(state?.tone).toBe("danger");
    expect(state?.title).not.toContain("LinkedIn is holding");
  });

  it("says when the loop that sends the messages is not running", () => {
    const state = describePacing({ ...live, lastBeatAt: "2026-09-17T15:00:00Z" });
    expect(state?.tone).toBe("danger");
    // Named as our problem rather than the campaign's, because nothing the
    // rep does to the campaign will fix it and everything they try will look
    // like it failed. In words a business owner reads (rule 54).
    expect(state?.body).toMatch(/our system, not with your campaign/);
  });

  it("treats a loop that has never reported in as not running", () => {
    expect(describePacing({ ...live, lastBeatAt: null })?.tone).toBe("danger");
  });

  it("puts a dead loop ahead of every other explanation", () => {
    // Outside working hours AND no heartbeat. "Waiting for your sending hours"
    // is a reassuring sentence about a system that will never send.
    const state = describePacing({
      ...live,
      lastBeatAt: null,
      now: new Date("2026-09-17T23:00:00Z"),
    });
    expect(state?.title).toMatch(/not running|stopped|not started|stuck/);
  });

  /**
   * "Nothing is being sent" is true in three quite different situations, and
   * each needs a different person to do a different thing. The pacing stamp
   * cannot tell them apart: it is written by a loop that needs the queue in
   * order to run, so a dead queue and a dead process erase it identically.
   */
  it("says the queue is unreachable rather than blaming the worker", () => {
    const state = describePacing({
      ...live,
      lastBeatAt: null,
      boot: {
        beat_at: "2026-09-17T16:20:00Z",
        detail: { queueReachable: false, redisHost: "red-abc:6379", commit: "abc1234" },
      },
    });

    expect(state?.tone).toBe("danger");
    // The queue is named to whoever can fix it, never to the business owner.
    expect(state?.operator).toMatch(/cannot reach its job queue/);
    expect(state?.body).not.toMatch(/queue|worker/i);
    // The address, so somebody can check the one they configured against the
    // one it actually tried. On the operator's half only (rule 54): the
    // business owner reading this page can do nothing with a host name.
    expect(state?.operator).toContain("red-abc:6379");
    expect(state?.body).not.toContain("red-abc");
  });

  it("does not blame the queue when the worker reached it and still never ran", () => {
    const state = describePacing({
      ...live,
      lastBeatAt: null,
      boot: { beat_at: "2026-09-17T16:20:00Z", detail: { queueReachable: true, commit: "abc1234def" } },
    });

    expect(state?.operator).toMatch(/sending loop has not run/);
    expect(state?.title).toMatch(/has not started/);
    // Which build is actually running, from the process rather than from a
    // dashboard reporting on it — those disagreed for most of an afternoon.
    expect(state?.operator).toContain("abc1234");
    expect(state?.body).not.toContain("abc1234");
    // Not the queue's fault, and it must not be reported as one: sending
    // somebody to check REDIS_URL when the queue answered is a wasted hour
    // and it is the hour this whole mechanism exists to stop.
    expect(state?.body).not.toMatch(/cannot reach|unreachable/i);
    expect(state?.operator).not.toMatch(/unreachable/i);
    expect(state?.operator).toMatch(/logs/);
  });

  it("does not claim the process is down when it has simply never said", () => {
    // No boot stamp is also what a deployment looks like before the build
    // carrying the stamp has shipped, and sending somebody to restart a
    // healthy worker is its own wasted hour.
    const state = describePacing({ ...live, lastBeatAt: null, boot: null });
    expect(state?.operator).toMatch(/has not deployed yet/);
    expect(state?.body).not.toMatch(/process is down|restart/i);
  });

  it("names the working hours when the clock is outside them", () => {
    const state = describePacing({ ...live, now: new Date("2026-09-17T19:30:00Z"), lastBeatAt: "2026-09-17T19:28:00Z" });
    expect(state?.title).toMatch(/sending hours/);
    // Written the way a US reader writes a time, not on a 24-hour clock.
    expect(state?.body).toContain("8 AM");
    expect(state?.body).toContain("6 PM");
    expect(state?.tone).not.toBe("danger");
  });

  it("evaluates those hours in the rep's zone, not the server's", () => {
    // 16:30 UTC is 21:30 in Karachi: inside the working day for one rep and
    // hours past it for another, from the same row.
    const state = describePacing({ ...live, timezone: "Asia/Karachi" });
    expect(state?.title).toMatch(/sending hours/);
  });

  it("says the allowance is spent rather than that something failed", () => {
    const state = describePacing({ ...live, account: account({ invites_today: 10 }) });
    expect(state?.title).toMatch(/allowance/);
    expect(state?.body).toMatch(/not raisable/);
  });

  it("counts down the gap between two invitations", () => {
    const state = describePacing({
      ...live,
      account: account({ last_action_at: "2026-09-17T16:29:00Z" }),
    });
    // Still sending — this is the limiter pacing itself, not a stoppage.
    expect(state?.tone).toBe("accent");
    expect(state?.body).toMatch(/next invitation/i);
  });

  it("sends nobody from an account that is not connected", () => {
    const state = describePacing({ ...live, account: account({ status: "reauth_required" }) });
    expect(state?.tone).toBe("danger");
    expect(state?.body).toMatch(/Profile page/);
  });

  it("says nothing at all about a campaign nobody has launched", () => {
    // A draft is not sending because nobody asked it to, and a banner
    // explaining the rate limiter on a draft is noise over the review.
    expect(describePacing({ ...live, status: "draft" })).toBeNull();
  });

  it("does not claim to be sending when there is nobody left to invite", () => {
    const state = describePacing({ ...live, queued: 0 });
    expect(state?.title).toMatch(/has been invited/);
  });
});

describe("describePacing and the operator's kill switch", () => {
  it("says sending is paused, without the operator's reason, while the loop reports the switch", () => {
    const state = describePacing({ ...live, outreachPaused: true });
    expect(state?.title).not.toMatch(/^Sending\./);
    expect(state?.title).toMatch(/paused/);
  });

  it("is fed from the loop's own stamp on the campaign page", () => {
    // Read once for every section, in the campaign's loader.
    const page = readFileSync(join(__dirname, "../src/app/app/campaigns/[id]/data.ts"), "utf8");
    expect(page).toMatch(/outreachPaused: Boolean\(\(heartbeat\?\.detail/);
  });
});

describe("describePacing and the week", () => {
  const morning = new Date("2026-09-17T10:00:00Z"); // A Thursday morning.
  const ready = {
    status: "running",
    queued: 50,
    timezone: "UTC",
    lastBeatAt: "2026-09-17T09:58:00Z",
    dailyCap: 35,
    sentToday: 0,
    now: morning,
  };
  const ramped = (overrides: Partial<AccountRecord> = {}) =>
    account({
      first_action_at: "2026-06-01T09:00:00Z", // fully ramped: 35 a day
      counters_reset_on: "2026-09-17",
      working_hours: { start: 8, end: 18, days: [1, 2, 3, 4, 5] },
      ...overrides,
    });

  it("does not promise more today than the weekly ceiling leaves", () => {
    // 97 of 100: the loop budgets min(day, week, campaign) = 3.
    const state = describePacing({ ...ready, account: ramped({ invites_this_week: 97 }) });
    expect(state?.body).toContain("up to 3 more today");
  });

  it("counts LinkedIn's rolling seven days, not the calendar week", () => {
    // A hundred sent Friday to Tuesday. Monday did not reset anything: the
    // send path refuses, so the screen must not say "Sending".
    const state = describePacing({
      ...ready,
      account: ramped({
        counters_reset_on: "2026-09-16",
        invites_this_week: 30,
        invites_by_day: { "2026-09-11": 35, "2026-09-14": 35, "2026-09-16": 30 },
      }),
    });
    expect(state?.title).not.toMatch(/^Sending\./);
    expect(state?.body).toMatch(/rolling seven days/);
  });
});

describe("describePacing and what is already queued", () => {
  /*
   * Two ways the page promised invitations the loop would not send: "up to 6
   * more today" with ten minutes of the day left, and "up to 10 more today" on
   * an account whose day another campaign had already queued. The loop leaves
   * both for tomorrow (rule 61) and nets the queue off the allowance
   * (`inviteRoom`); the screen now reads the same arithmetic.
   */
  const morning = new Date("2026-09-17T10:00:00Z"); // A Thursday morning.
  const ready = {
    status: "running",
    queued: 20,
    timezone: "UTC",
    lastBeatAt: "2026-09-17T09:58:00Z",
    dailyCap: 10,
    sentToday: 0,
    now: morning,
  };

  it("says the rest go tomorrow when less than one gap is left today", () => {
    const late = new Date("2026-09-17T17:55:00Z"); // five minutes before close
    const state = describePacing({ ...ready, account: account(), lastBeatAt: "2026-09-17T17:53:00Z", now: late });
    expect(state?.body).not.toMatch(/more today/);
    expect(state?.body).toMatch(/from 8 AM tomorrow/);
    expect(state?.title).toContain("from 8 AM tomorrow");
  });

  it("names the next sending day, not tomorrow, on a Friday evening", () => {
    const friday = new Date("2026-09-18T17:55:00Z");
    const state = describePacing({ ...ready, account: account({ counters_reset_on: "2026-09-18" }), lastBeatAt: "2026-09-18T17:53:00Z", now: friday });
    expect(state?.body).toMatch(/from 8 AM on Monday/);
  });

  it("nets invitations other campaigns already queued off the account's day", () => {
    // A new account: ten a day. Another campaign on it has all ten queued.
    const state = describePacing({ ...ready, account: account(), queuedOnAccount: 10, queuedOnCampaign: 0 });
    expect(state?.body).not.toMatch(/up to \d+ more today/);
    expect(state?.body).toMatch(/already queued \(10 from other campaigns on it\)/);
  });

  it("counts this campaign's own queued invitations as going today", () => {
    const state = describePacing({ ...ready, account: account(), queuedOnAccount: 6, queuedOnCampaign: 2 });
    // 10 a day, 4 queued by others: 6 left, of which 2 are this campaign's own.
    expect(state?.body).toContain("up to 6 more today");
  });

  it("says what it said before when the loop reported nothing queued", () => {
    const state = describePacing({ ...ready, account: account() });
    expect(state?.body).toContain("up to 10 more today");
  });
});
