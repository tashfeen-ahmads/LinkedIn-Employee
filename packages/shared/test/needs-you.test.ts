import { describe, expect, it } from "vitest";
import {
  NOTHING_NEEDS_YOU,
  needsYou,
  readWebhookRefusal,
  type NeedsYouFacts,
} from "../src/needs-you.js";
import { IDLE_RELEASE_TAGLINE } from "../src/idle-release.js";

/**
 * What needs a person, as one ordered list.
 *
 * The assertions are about order and about what the list refuses to say, not
 * about its shape — those are the two things three callers must agree on.
 */

const CALM: NeedsYouFacts = {
  loopStalled: false,
  linkedInConnected: true,
  webhookRefused: null,
  heldReplies: 0,
  heldBookings: 0,
  heldForCopy: 0,
  pitchesUnapproved: 0,
  hooksUnapproved: 0,
  strategiesUnapproved: 0,
  strategiesApproved: 0,
  campaignsUnlaunched: 0,
  campaignsWithThinNotes: 0,
  campaignsMissingCta: 0,
};

const kinds = (facts: NeedsYouFacts) => needsYou(facts).map((item) => item.kind);

describe("a day with nothing waiting", () => {
  it("is empty, and the screen has a sentence for it", () => {
    // Zero items is the good day. A dashboard that looks broken when
    // everything is fine teaches people to stop opening it.
    expect(needsYou(CALM)).toEqual([]);
    expect(NOTHING_NEEDS_YOU).toContain("Nothing needs your attention");
  });
});

describe("a webhook refusing deliveries", () => {
  it("is never a row on the customer's list, on either refusal", () => {
    /*
     * It used to be one, written carefully in their own words — "replies are
     * not reaching your inbox" — with "tell us" as the action, because naming
     * a webhook and a signing secret on a business owner's dashboard was worse
     * (rule 54). But that action was the give-away: the only thing the reader
     * could do was report a fault to the people who already have the
     * telemetry. This list means "things only you can do", and asking the
     * customer to notice our plumbing for us is not one of them.
     *
     * `facts.webhookRefused` is still gathered and still tells the two
     * refusals apart, because /admin renders it and /app/system keeps it
     * behind the platform-admin flag. Removing it from here is only safe
     * because somebody else is looking.
     */
    for (const kind of ["no_signature", "bad_signature"] as const) {
      expect(kinds({ ...CALM, webhookRefused: kind })).toEqual([]);
    }
  });

  it("does not silence the rows that really are the customer's", () => {
    // Dropping a row must not drop the list. A refusal alongside real work
    // leaves the real work exactly where it was.
    const items = needsYou({ ...CALM, webhookRefused: "no_signature", heldReplies: 2 });
    expect(items.map((i) => i.kind)).toEqual(["held_reply"]);
  });

  it("says nothing when deliveries are fine, or when none has ever arrived", () => {
    // A red row on every workspace whose first campaign has had no reply yet
    // is a check that cries wolf until nobody reads it.
    expect(needsYou(CALM)).toEqual([]);
  });
});

describe("order", () => {
  it("puts the deployment above everything else", () => {
    /*
     * Rule 21, in a list. A held reply matters and it matters less than nobody
     * being able to send the answer: while the loop is down, every row under it
     * is a job that cannot finish.
     */
    const order = kinds({
      ...CALM,
      loopStalled: true,
      heldReplies: 3,
      strategiesUnapproved: 2,
    });
    expect(order[0]).toBe("loop_stalled");
  });

  it("asks a rep whose idle account was released to reconnect it to start campaigns", () => {
    const row = needsYou({ ...CALM, linkedInConnected: false, linkedInReleasedIdle: true }).find(
      (item) => item.kind === "linkedin_disconnected",
    );
    expect(row?.title).toContain("reconnect");
    expect(row?.why).toBe(IDLE_RELEASE_TAGLINE);
  });

  it("puts a disconnected account above the work that depends on it", () => {
    const order = kinds({ ...CALM, linkedInConnected: false, heldReplies: 1, campaignsUnlaunched: 1 });
    expect(order[0]).toBe("linkedin_disconnected");
  });

  it("hides nothing behind a blocker", () => {
    /*
     * Rule 32 lets a disconnected account silence every other *mark*, because a
     * sidebar with six dots has no dots. This is a to-do list, and dropping
     * work from one because other work exists is how something waits a
     * fortnight. Ordered, never filtered.
     */
    const order = kinds({
      ...CALM,
      loopStalled: true,
      linkedInConnected: false,
      heldReplies: 1,
      strategiesUnapproved: 1,
      campaignsUnlaunched: 1,
    });
    expect(order).toContain("held_reply");
    expect(order).toContain("strategy_unapproved");
    expect(order).toContain("campaign_unlaunched");
  });

  it("puts a warm lead above work that has not started", () => {
    const order = kinds({ ...CALM, heldReplies: 1, strategiesUnapproved: 3, campaignsUnlaunched: 2 });
    expect(order.indexOf("held_reply")).toBeLessThan(order.indexOf("strategy_unapproved"));
    expect(order.indexOf("held_reply")).toBeLessThan(order.indexOf("campaign_unlaunched"));
  });

  it("puts a campaign about to send bad notes above one that has not launched", () => {
    // A campaign that will launch and send the wrong thing is worse than one
    // that has not launched at all.
    const order = kinds({ ...CALM, campaignsWithThinNotes: 1, campaignsUnlaunched: 1 });
    expect(order.indexOf("thin_notes")).toBeLessThan(order.indexOf("campaign_unlaunched"));
  });

  it("does not reorder itself as the numbers move", () => {
    // A list that re-sorts by count is one somebody has to read from the top
    // every time.
    const few = kinds({ ...CALM, heldReplies: 1, strategiesUnapproved: 40 });
    const many = kinds({ ...CALM, heldReplies: 40, strategiesUnapproved: 1 });
    expect(few).toEqual(many);
  });
});

describe("a conversation held for copy", () => {
  it("is its own row, not a reply", () => {
    /*
     * Rule 40 holds a follow-up built from {{pitch}} rather than failing it,
     * and leaves its schedule untouched. There is no draft to read — the message
     * was never rendered — and the act that releases it is on the Agents
     * screen. Counted as a reply, the rep is sent to the inbox to look for a
     * draft that does not exist.
     */
    const items = needsYou({ ...CALM, heldForCopy: 2 });
    expect(items).toHaveLength(1);
    expect(items[0]?.kind).toBe("pitch_unapproved");
    expect(items[0]?.href).toBe("/app/agents");
    expect(items[0]?.tone).toBe("blocker");
  });

  it("outranks an ordinary unapproved offer, and replaces it", () => {
    // One row per kind. "2 conversations held" and "3 offers waiting" are the
    // same errand, and listing both makes the list look longer than the work.
    const items = needsYou({ ...CALM, heldForCopy: 2, pitchesUnapproved: 3 });
    expect(items.filter((i) => i.kind === "pitch_unapproved")).toHaveLength(1);
    expect(items[0]?.title).toMatch(/conversations are waiting for you to approve/);
  });

  it("is a plain warning when nothing is actually held", () => {
    const items = needsYou({ ...CALM, pitchesUnapproved: 3 });
    expect(items[0]?.tone).toBe("warning");
    expect(items[0]?.title).toContain("written and waiting");
  });
});

describe("every row", () => {
  const busy: NeedsYouFacts = {
    loopStalled: true,
    linkedInConnected: false,
    heldReplies: 2,
    heldBookings: 1,
    heldForCopy: 1,
    pitchesUnapproved: 1,
    hooksUnapproved: 1,
    strategiesUnapproved: 1,
    strategiesApproved: 0,
    campaignsUnlaunched: 1,
    campaignsWithThinNotes: 1,
    campaignsMissingCta: 1,
  };

  it("names what happens if nobody does it", () => {
    // "1 strategy needs review" is a chore. "Nothing is searched for until one
    // is approved" is a reason.
    for (const item of needsYou(busy)) {
      expect(item.why.length).toBeGreaterThan(40);
      expect(item.why).not.toBe(item.title);
    }
  });

  it("carries a destination and a verb", () => {
    for (const item of needsYou(busy)) {
      expect(item.href.startsWith("/app")).toBe(true);
      expect(item.action).toMatch(/^[A-Z]/);
      expect(item.count).toBeGreaterThan(0);
    }
  });

  it("appears exactly once", () => {
    const seen = needsYou(busy).map((i) => i.kind);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it("carries no em or en dash in anything a person reads", () => {
    // The product's copy uses no dashes; the pitch-hold row slipped one in.
    // Every branch's wording, singular and plural, held and not held.
    const variants: NeedsYouFacts[] = [
      busy,
      { ...busy, heldForCopy: 0, heldReplies: 1, heldBookings: 2, pitchesUnapproved: 2, hooksUnapproved: 2 },
      { ...CALM, loopStalled: true },
      { ...CALM, linkedInConnected: false },
      { ...CALM, strategiesUnapproved: 2, campaignsUnlaunched: 2, campaignsWithThinNotes: 2, campaignsMissingCta: 2 },
    ];
    const visible = [NOTHING_NEEDS_YOU];
    for (const facts of variants) {
      for (const item of needsYou(facts)) {
        visible.push(...Object.values(item).filter((v): v is string => typeof v === "string"));
      }
    }
    expect(visible.length).toBeGreaterThan(20);
    for (const text of visible) expect(text, text).not.toMatch(/[\u2013\u2014]/);
  });

  it("counts one person in the singular", () => {
    expect(needsYou({ ...CALM, heldReplies: 1 })[0]?.title).toBe("1 reply is waiting for you.");
    expect(needsYou({ ...CALM, heldReplies: 2 })[0]?.title).toBe("2 replies are waiting for you.");
    expect(needsYou({ ...CALM, strategiesUnapproved: 1 })[0]?.title).toContain("1 strategy is");
    expect(needsYou({ ...CALM, strategiesUnapproved: 2 })[0]?.title).toContain("2 strategies are");
  });

  it("says when meetings are offered on hours nobody chose", () => {
    const [item] = needsYou({ ...CALM, meetingHoursUnset: true });
    expect(item?.kind).toBe("meeting_hours_unset");
    expect(item?.href).toBe("/app/meetings?tab=availability");
    expect(needsYou(CALM)).toEqual([]);
  });

  it("suggests connecting a calendar on the default-hours row (rule 76)", () => {
    const [item] = needsYou({ ...CALM, meetingHoursUnset: true });
    expect(item?.why).toMatch(/Connecting your calendar/);
  });

  it("says when a connected calendar stopped working, and where to fix it", () => {
    const [item] = needsYou({ ...CALM, calendarFailing: true });
    expect(item?.kind).toBe("calendar_failing");
    expect(item?.href).toBe("/app/profile/integrations");
    expect(item?.tone).toBe("warning");
  });

  it("stops asking for strategies once one is approved (rule 65)", () => {
    // Onboarding approves one of Sage's three to five. The rest are options,
    // and "nothing is searched until one is approved" is no longer true.
    expect(needsYou({ ...CALM, strategiesUnapproved: 3, strategiesApproved: 1 })).toEqual([]);
  });
});

/**
 * The quietest failure in the product, read the same way by both screens.
 *
 * Deliveries being refused looks like nothing from every angle: campaigns
 * send, invitations are accepted, and the replies simply never arrive, so the
 * funnel reads a plausible zero. Two screens report it — the operator console
 * and the facts behind the overview — and until this function existed each
 * carried its own copy of the expression, which is one rule with two answers
 * waiting to disagree.
 */
describe("readWebhookRefusal", () => {
  it("reports no fault for a delivery that verified", () => {
    expect(readWebhookRefusal({ ok: true, hadSignature: true })).toBeNull();
  });

  it("reports no fault for an endpoint nobody has ever called", () => {
    // The row is absent, so there is no detail at all. Calling this a fault
    // would put a permanent red mark on every workspace whose first campaign
    // has not had a reply yet — rule 46 read from the other side.
    expect(readWebhookRefusal(null)).toBeNull();
    expect(readWebhookRefusal(undefined)).toBeNull();
  });

  it("tells the two refusals apart, because they are two different jobs", () => {
    // No header at all: the webhook was configured without a signing secret.
    expect(readWebhookRefusal({ ok: false, hadSignature: false })).toBe("no_signature");
    // A header that did not verify: the wrong secret on one side. Telling
    // somebody to re-copy a secret that was already correct is its own
    // wasted afternoon, so these must never be merged.
    expect(readWebhookRefusal({ ok: false, hadSignature: true })).toBe("bad_signature");
  });

  it("never invents a fault from a detail it cannot read", () => {
    // `detail` is jsonb, so a string, a number or an array can land in that
    // column, and a row written before `ok` existed carries neither key.
    // Unknown is not a refusal: reporting one because we could not look is
    // rule 17's disease with the sign flipped.
    expect(readWebhookRefusal("nope")).toBeNull();
    expect(readWebhookRefusal(42)).toBeNull();
    expect(readWebhookRefusal([])).toBeNull();
    expect(readWebhookRefusal({})).toBeNull();
    expect(readWebhookRefusal({ hadSignature: false })).toBeNull();
  });
});

describe("setup put off (rule 65)", () => {
  it("asks for setup to be finished while nothing has launched", () => {
    const [row] = needsYou({ ...CALM, setupUnfinished: true });
    expect(row?.kind).toBe("setup_unfinished");
    expect(row?.href).toBe("/onboarding");
  });

  it("gives way to a built campaign, whose own row is the next step", () => {
    expect(kinds({ ...CALM, setupUnfinished: true, campaignsUnlaunched: 1 })).toEqual(["campaign_unlaunched"]);
  });

  it("names lists ready but not launched, with Launch going to the campaigns (rule 79)", () => {
    const [one] = needsYou({ ...CALM, campaignsUnlaunched: 1 });
    expect(one?.title).toBe("1 list is ready but not launched.");
    expect(one?.action).toBe("Launch");
    expect(one?.href).toBe("/app/campaigns");
    expect(needsYou({ ...CALM, campaignsUnlaunched: 3 })[0]?.title).toBe("3 lists are ready but not launched.");
  });
});

describe("posts written for the reader's profile", () => {
  it("are a row, last, so a week's posts never wait on a page nobody opens", () => {
    const items = needsYou({ ...CALM, campaignsUnlaunched: 1, postsWaiting: 3 });
    expect(items.map((item) => item.kind)).toEqual(["campaign_unlaunched", "posts_unapproved"]);
    const row = items[1]!;
    expect(row.title).toBe("3 posts for your profile are written and waiting for you.");
    expect(row.href).toBe("/app/profile/activity/posts");
    expect(kinds({ ...CALM, postsWaiting: 0 })).toEqual([]);
  });
});

describe("the plan", () => {
  it("is a blocker when it stops sending, and says nothing was deleted", () => {
    const items = needsYou({ ...CALM, plan: { stopped: true, trialDaysLeft: null } });
    expect(items[0]).toMatchObject({ kind: "plan_needed", tone: "blocker", href: "/app/profile/billing" });
    expect(items[0]!.why).toMatch(/Nothing has been deleted/);
  });

  it("warns in the last three days of a trial, and not before", () => {
    expect(kinds({ ...CALM, plan: { stopped: false, trialDaysLeft: 3 } })).toEqual(["plan_needed"]);
    expect(needsYou({ ...CALM, plan: { stopped: false, trialDaysLeft: 0 } })[0]!.title).toBe("Your free trial ends today.");
    expect(kinds({ ...CALM, plan: { stopped: false, trialDaysLeft: 4 } })).toEqual([]);
    expect(kinds({ ...CALM, plan: null })).toEqual([]);
  });
});

describe("the trial's last 49 hours", () => {
  it("never promises no charge when choosing now charges at once", () => {
    const why = needsYou({ ...CALM, plan: { stopped: false, trialDaysLeft: 1, chargesNow: true } })[0]!.why;
    expect(why).toMatch(/billing starts the day you choose/);
    expect(why).not.toMatch(/not charged/);
  });
});

describe("a pile of unanswered invitations", () => {
  /*
   * 30 October: four of five sending accounts were refused all day under
   * piles of 150 to 258. The only fix is withdrawing old invitations, and for
   * the ones sent outside Nora that is the owner's choice to make.
   */
  it("asks the owner to turn on cleanup, and says when LinkedIn has paused invitations", () => {
    const held = needsYou({ ...CALM, inviteBacklog: { pending: 258, held: true, cleanupOn: false } });
    const row = held.find((i) => i.kind === "invite_backlog");
    expect(row?.title).toContain("paused new invitations");
    expect(row?.title).toContain("258");
    expect(row?.action).toBe("Turn on cleanup");
    expect(row?.href).toBe("/app/profile/activity#cleanup");
  });

  it("says nothing once cleanup is on, for a small pile, or when it could not look", () => {
    expect(kinds({ ...CALM, inviteBacklog: { pending: 258, held: true, cleanupOn: true } })).not.toContain("invite_backlog");
    expect(kinds({ ...CALM, inviteBacklog: { pending: 40, held: false, cleanupOn: false } })).not.toContain("invite_backlog");
    expect(kinds({ ...CALM, inviteBacklog: null })).not.toContain("invite_backlog");
  });
});

describe("warm replies waiting with auto-send off (audit 14 Dec 2026)", () => {
  it("offers the switch, right after the held replies it is about", () => {
    const list = kinds({ ...CALM, heldReplies: 9, heldBookings: 1, warmRepliesWaiting: 4 });
    expect(list.indexOf("warm_replies_waiting")).toBe(list.indexOf("held_reply") + 1);
    const row = needsYou({ ...CALM, heldReplies: 9, warmRepliesWaiting: 4 }).find((i) => i.kind === "warm_replies_waiting")!;
    expect(row.title).toBe("4 replies to interested people have waited over a day for you.");
    expect(row.action).toBe("Turn on auto-send");
    expect(row.href).toBe("/app/inbox#auto-send");
    // It says what still waits, so nobody reads it as "send everything".
    expect(row.why).toMatch(/held for another reason still waits for you/);
  });

  it("says nothing when there is nothing to say", () => {
    expect(kinds({ ...CALM, warmRepliesWaiting: 0 })).toEqual([]);
    expect(kinds({ ...CALM, warmRepliesWaiting: null })).toEqual([]);
    expect(kinds(CALM)).toEqual([]);
  });
});

describe("what Nora learned, unconfirmed (rule 80)", () => {
  it("is one row pointing at where it is confirmed, and none once confirmed", () => {
    const row = needsYou({ ...CALM, learnedUnconfirmed: true }).find((i) => i.kind === "learned_unconfirmed")!;
    expect(row.title).toBe("Check what Nora learned about your business.");
    expect(row.href).toBe("/app/profile/company#website-research");
    expect(row.why).toMatch(/only what you confirm/);
    expect(kinds({ ...CALM, learnedUnconfirmed: false })).not.toContain("learned_unconfirmed");
    expect(kinds(CALM)).not.toContain("learned_unconfirmed");
  });
});
