import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDb } from "./fake-db.js";
import type { WorkerContext } from "../src/context.js";

/*
 * Rewriting a campaign's notes is the way back to its copy.
 *
 * Without it the agent is a settings page that changes nothing for anybody who
 * already has a campaign: the openers are fixed, the notes stay as they were
 * written, and the rep correctly concludes the product ignored them. What it
 * must never do is touch somebody already invited, or move anybody into
 * another arm of a test.
 */

const notesMock = vi.fn();

vi.mock("@le/agents", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@le/agents")>();
  return { ...actual, personalizeInvites: (...args: unknown[]) => notesMock(...args) };
});

const { fillMissingNotes, rewriteCampaignNotes } = await import("../src/jobs/rewrite-notes.js");

const WORKSPACE = "11111111-1111-4111-8111-111111111111";
const USER = "22222222-2222-4222-8222-222222222222";
const CAMPAIGN = "33333333-3333-4333-8333-333333333333";
const PROFILE = "44444444-4444-4444-8444-444444444444";
const AGENT = "55555555-5555-4555-8555-555555555555";

const BUSINESS_PROFILE = {
  companyName: "Referral Nova",
  oneLiner: "Warm introductions between small businesses.",
  offering: "A referral network.",
  pricingModel: "unknown",
  proofPoints: [],
  toneOfVoice: "Plain and direct.",
  competitors: [],
  commonObjections: [],
  differentiators: [],
};

const CUSTOMER_PROFILE = {
  name: "Business owners",
  summary: "People who own a small business and get work by word of mouth.",
  jobTitles: ["Owner"],
  seniority: ["Owner"],
  industries: ["Professional services"],
  companySize: "1-10",
  geography: ["United States"],
  triggerEvents: [],
  pains: ["Referrals that never happen"],
  valueProposition: "You meet the people best placed to send you work.",
  salesNavFilters: {
    titles: ["Owner"],
    seniorities: ["Owner"],
    industries: ["Professional services"],
    companyHeadcount: ["1-10"],
    geographies: ["United States"],
    keywords: [],
    excludeTitles: [],
  },
  // Deliberately not the agent's line. A fixture whose strategy hooks repeat
  // the agent's opener makes "the agent's openers reached the writer" pass
  // when the strategy's fallback was what arrived — a test green for the
  // wrong reason, which is worse than no test.
  hooks: [
    "The strategy's own first line.",
    "The strategy's own second line.",
    "The strategy's own third line.",
  ],
  connectionNote: "Hi {{first_name}}, who was the last person to send you a client?",
  followUps: [
    { delayDays: 2, message: "Worth a look?" },
    { delayDays: 4, message: "Closing the loop." },
  ],
  priority: 1,
};

function harness(options: { invitedToo?: boolean } = {}) {
  const db = new FakeDb();
  db.seed("workspaces", [{ id: WORKSPACE, plan: "free" }]);
  db.seed("campaigns", [
    {
      id: CAMPAIGN,
      workspace_id: WORKSPACE,
      name: "Owners — referral partners",
      agent_id: AGENT,
      customer_profile_id: PROFILE,
      owner_user_id: USER,
      rules: {},
    },
  ]);
  db.seed("agents", [
    {
      id: AGENT,
      workspace_id: WORKSPACE,
      name: "Referral Nova",
      model: "gpt-5",
      system_prompt: "Write like a person.",
      from_name: "Tashfeen",
      playbook: { objective: "Get a reply", qualification: [], handOver: "", avoid: "" },
      custom_fields: [],
      archived_at: null,
    },
  ]);
  db.seed("hooks", [
    {
      id: "hook-1",
      workspace_id: WORKSPACE,
      agent_id: AGENT,
      body: "Who was the last person to send you a client?",
      approved_at: "2026-09-24T00:00:00Z",
    },
  ]);
  db.seed("business_profiles", [
    { id: "bp", workspace_id: WORKSPACE, spec: BUSINESS_PROFILE, created_at: "2026-09-01T00:00:00Z" },
  ]);
  db.seed("customer_profiles", [
    { id: PROFILE, workspace_id: WORKSPACE, spec: CUSTOMER_PROFILE, approved_at: "2026-09-01T00:00:00Z" },
  ]);
  db.seed("profiles", [{ id: USER, full_name: "Tashfeen Ahmad" }]);
  db.seed("prospects", [
    { id: "p-queued", workspace_id: WORKSPACE, provider_id: "pv-queued", first_name: "Dana", last_name: "Rizzo", company: "Rizzo Events", title: "Owner", headline: null, location: null, linkedin_url: "https://linkedin.com/in/dana" },
    { id: "p-invited", workspace_id: WORKSPACE, provider_id: "pv-invited", first_name: "Kaira", last_name: "Cale", company: "Cale Studio", title: "Owner", headline: null, location: null, linkedin_url: "https://linkedin.com/in/kaira" },
  ]);
  db.seed("campaign_prospects", [
    {
      id: "cp-queued",
      workspace_id: WORKSPACE,
      campaign_id: CAMPAIGN,
      prospect_id: "p-queued",
      variant_id: null,
      status: "queued",
      invite_note: "Hi Dana, how does your chapter measure which introductions convert?",
    },
    ...(options.invitedToo
      ? [
          {
            id: "cp-invited",
            workspace_id: WORKSPACE,
            campaign_id: CAMPAIGN,
            prospect_id: "p-invited",
            variant_id: null,
            status: "invited",
            invite_note: "Hi Kaira, we helped a chapter raise introductions 300%.",
          },
        ]
      : []),
  ]);
  db.seed("campaign_variants", []);
  db.seed("events", []);

  const ctx = {
    db: db.asDb(),
    email: null,
    env: {} as WorkerContext["env"],
    agentsFor: () => ({
      client: { provider: "openai", models: { writer: "gpt-5", classifier: "gpt-5-mini" } } as never,
    }),
  } as unknown as WorkerContext;

  return { db, ctx };
}

const input = { workspaceId: WORKSPACE, userId: USER, campaignId: CAMPAIGN };

beforeEach(() => {
  notesMock.mockReset();
});

describe("rewriting a campaign's notes", () => {
  it("replaces the note on somebody still queued", async () => {
    notesMock.mockResolvedValue(
      new Map([
        [
          "pv-queued",
          { note: "Dana, who was the last person to send you a client?", promptVersion: "invite/test", grounding: ["Owner at Rizzo Events"], tooThin: false },
        ],
      ]),
    );
    const { db, ctx } = harness();

    const result = await rewriteCampaignNotes(ctx, input);

    expect(result).toEqual({ ok: true, rewritten: 1, unanswered: 0 });
    const row = db.rows("campaign_prospects").find((r) => r.id === "cp-queued");
    expect(row?.invite_note).toBe("Dana, who was the last person to send you a client?");
    expect(row?.invite_note_prompt_version).toBe("invite/test");
  });

  it("writes for one person alone when asked, and does not count as the campaign's fill (rule 82)", async () => {
    // Recorded as a fill, one opened profile a few minutes would rest the
    // campaign for ever and nobody else's missing note would be written.
    notesMock.mockResolvedValue(new Map([["pv-queued", { note: "Dana, hello.", promptVersion: "invite/test", grounding: [], tooThin: false }]]));
    const { db, ctx } = harness();
    db.seed("prospects", [{ id: "p-2", workspace_id: WORKSPACE, provider_id: "pv-2", first_name: "Sam", linkedin_url: "linkedin.com/in/sam" }]);
    db.seed("campaign_prospects", [{ id: "cp-2", workspace_id: WORKSPACE, campaign_id: CAMPAIGN, prospect_id: "p-2", variant_id: null, status: "queued", invite_note: null }]);

    await rewriteCampaignNotes(ctx, { ...input, campaignProspectId: "cp-queued" });

    expect((notesMock.mock.calls[0]![1] as { prospects: Array<{ providerId: string }> }).prospects.map((p) => p.providerId)).toEqual(["pv-queued"]);
    expect(db.rows("events").some((e) => e.name === "campaign.notes_rewritten")).toBe(false);
  });

  it("hands the agent's approved openers to the writer as optional shapes, behind the strategy's own", async () => {
    // Written without them the notes come back generic. But the agent's line
    // is tied to no strategy, so it no longer replaces the strategy's own
    // openers: one written for founders went to recruiters that way.
    notesMock.mockResolvedValue(new Map());
    const { ctx } = harness();

    await rewriteCampaignNotes(ctx, input);

    expect(notesMock).toHaveBeenCalledTimes(1);
    const passed = notesMock.mock.calls[0][1] as { hooks: string[]; sharedOpeners: string[]; repName: string };
    // Attached to no angle: the business's own line, a shape for anybody.
    expect(passed.sharedOpeners).toEqual(["Who was the last person to send you a client?"]);
    expect(passed.hooks).toEqual([
      "The strategy's own first line.",
      "The strategy's own second line.",
      "The strategy's own third line.",
    ]);
    // The agent's from-name, not the account holder's: that is the difference
    // between a note and a signature block.
    expect(passed.repName).toBe("Tashfeen");
  });

  it("leads with the opener attached to the person's own angle", async () => {
    // An angle's attached opener was chosen for that angle by a person, so it
    // is the one line that leads; the agent's set is otherwise optional.
    notesMock.mockResolvedValue(new Map());
    const { db, ctx } = harness();
    db.seed("campaign_variants", [
      { id: "v1", workspace_id: WORKSPACE, campaign_id: CAMPAIGN, angle: "Referral leakage", hook_id: "hook-1" },
    ]);
    db.find("campaign_prospects", { id: "cp-queued" })!.variant_id = "v1";

    await rewriteCampaignNotes(ctx, input);

    const passed = notesMock.mock.calls[0][1] as { hooks: string[]; otherOpeners: string[]; campaignAngle: string };
    expect(passed.campaignAngle).toBe("Referral leakage");
    expect(passed.hooks[0]).toBe("Who was the last person to send you a client?");
    expect(passed.hooks).toContain("The strategy's own first line.");
    expect(passed.otherOpeners).not.toContain("Who was the last person to send you a client?");
  });

  it("never touches somebody already invited", async () => {
    // Their note is the record of what they were sent. Rewriting it would
    // leave every screen reporting words nobody received.
    notesMock.mockResolvedValue(
      new Map([
        ["pv-queued", { note: "A new note.", promptVersion: "invite/test", grounding: [], tooThin: false }],
        ["pv-invited", { note: "Should never be used.", promptVersion: "invite/test", grounding: [], tooThin: false }],
      ]),
    );
    const { db, ctx } = harness({ invitedToo: true });

    const result = await rewriteCampaignNotes(ctx, input);

    expect(result).toEqual({ ok: true, rewritten: 1, unanswered: 0 });
    const invited = db.rows("campaign_prospects").find((r) => r.id === "cp-invited");
    expect(invited?.invite_note).toBe("Hi Kaira, we helped a chapter raise introductions 300%.");
  });

  it("leaves the note it has when the writer does not answer for somebody", async () => {
    // Degraded, not emptied. A campaign keeps the copy it already had, which
    // is what rule 27 asks for.
    notesMock.mockResolvedValue(new Map());
    const { db, ctx } = harness();

    const result = await rewriteCampaignNotes(ctx, input);

    expect(result).toEqual({ ok: true, rewritten: 0, unanswered: 1 });
    const row = db.rows("campaign_prospects").find((r) => r.id === "cp-queued");
    expect(row?.invite_note).toBe("Hi Dana, how does your chapter measure which introductions convert?");
  });

  it("leaves alone somebody invited while the model was running", async () => {
    /*
     * Minutes pass between reading the list and finishing the model call, and
     * a tick can invite somebody in between. Their note is then the record of
     * what they were actually sent, so the status is checked again at the
     * write — a read-then-write with no second check overwrites it.
     */
    const { db, ctx } = harness();
    notesMock.mockImplementation(async () => {
      db.rows("campaign_prospects")[0].status = "invited";
      return new Map([
        ["pv-queued", { note: "Written too late.", promptVersion: "invite/test", grounding: [], tooThin: false }],
      ]);
    });

    await rewriteCampaignNotes(ctx, input);

    const row = db.rows("campaign_prospects").find((r) => r.id === "cp-queued");
    expect(row?.invite_note).toBe("Hi Dana, how does your chapter measure which introductions convert?");
  });

  it("hands a writer failure back in words", async () => {
    // "429: rate limited" is the single most useful sentence a rep can be
    // shown here, and it used to go to a log on a host they cannot reach.
    notesMock.mockRejectedValue(new Error("429: rate limited"));
    const { db, ctx } = harness();

    const result = await rewriteCampaignNotes(ctx, input);

    expect(result).toEqual({ ok: false, reason: "429: rate limited" });
    const row = db.rows("campaign_prospects").find((r) => r.id === "cp-queued");
    expect(row?.invite_note).toBe("Hi Dana, how does your chapter measure which introductions convert?");
  });

  it("says so rather than running when nobody is waiting", async () => {
    const { db, ctx } = harness();
    db.rows("campaign_prospects")[0].status = "invited";

    const result = await rewriteCampaignNotes(ctx, input);

    expect(result.ok).toBe(false);
    expect(notesMock).not.toHaveBeenCalled();
  });

  it("refuses a campaign in another workspace", async () => {
    const { ctx } = harness();
    const result = await rewriteCampaignNotes(ctx, {
      ...input,
      workspaceId: "99999999-9999-4999-8999-999999999999",
    });
    expect(result.ok).toBe(false);
    expect(notesMock).not.toHaveBeenCalled();
  });
});

describe("filling the notes the writer missed", () => {
  function gapHarness(launchedAt: string | null) {
    const { db, ctx } = harness();
    // Replace, not add to, the base fixture's rows for these three tables.
    for (const table of ["campaigns", "prospects", "campaign_prospects"]) db.rows(table).length = 0;
    db.seed("campaigns", [
      { id: CAMPAIGN, workspace_id: WORKSPACE, name: "Owners — referral partners", agent_id: AGENT, customer_profile_id: PROFILE, owner_user_id: USER, rules: {}, launched_at: launchedAt, status: launchedAt ? "running" : "draft" },
    ]);
    db.seed("prospects", [
      { id: "p-queued", workspace_id: WORKSPACE, provider_id: "pv-queued", first_name: "Dana", last_name: "Rizzo", company: "Rizzo Events", title: "Owner", headline: null, location: null, linkedin_url: "https://linkedin.com/in/dana" },
      { id: "p-gap", workspace_id: WORKSPACE, provider_id: "pv-gap", first_name: "Omar", last_name: "Diaz", company: "Diaz Law", title: "Owner", headline: null, location: null, linkedin_url: "https://linkedin.com/in/omar" },
    ]);
    db.seed("campaign_prospects", [
      { id: "cp-queued", workspace_id: WORKSPACE, campaign_id: CAMPAIGN, prospect_id: "p-queued", variant_id: null, status: "queued", invite_note: "A note a human already read.", invite_note_edited: false },
      { id: "cp-gap", workspace_id: WORKSPACE, campaign_id: CAMPAIGN, prospect_id: "p-gap", variant_id: null, status: "queued", invite_note: null, invite_note_edited: false },
    ]);
    notesMock.mockImplementation(async (_ctx: unknown, args: { prospects: Array<{ providerId: string }> }) =>
      new Map(args.prospects.map((p) => [p.providerId, { note: `Written for ${p.providerId}`, promptVersion: "invite/test", grounding: ["Owner"], tooThin: false }])),
    );
    return { db, ctx };
  }

  it("writes only the missing note on a campaign nobody has launched", async () => {
    const { db, ctx } = gapHarness(null);
    expect(await fillMissingNotes(ctx)).toBe(1);
    const rows = db.rows("campaign_prospects");
    expect(rows.find((r) => r.id === "cp-gap")?.invite_note).toBe("Written for pv-gap");
    expect(rows.find((r) => r.id === "cp-queued")?.invite_note).toBe("A note a human already read.");
    // The writer was only asked about the gap, not about everybody.
    expect(notesMock.mock.calls[0]?.[1].prospects.map((p: { providerId: string }) => p.providerId)).toEqual(["pv-gap"]);
  });

  it("writes nothing for a workspace whose plan does not send", async () => {
    // Audit 14 Dec 2026: an expired trial cost ~88 model calls a week filling
    // notes every six hours for a campaign the loop skipped every tick.
    const { db, ctx } = gapHarness("2026-10-04T00:00:00Z");
    db.find("campaigns", { id: CAMPAIGN })!.status = "running";
    db.find("workspaces", { id: WORKSPACE })!.plan = "canceled";
    expect(await fillMissingNotes(ctx)).toBe(0);
    expect(notesMock).not.toHaveBeenCalled();
    expect(db.find("campaign_prospects", { id: "cp-gap" })?.invite_note).toBeNull();
  });

  it("fills a running campaign's blank note and never touches a written one", async () => {
    // 27 October: the nightly repair cleared 92 notes across five running
    // campaigns and nothing wrote them again, so every one of those people
    // was about to get the campaign's standard line.
    const { db, ctx } = gapHarness("2026-10-04T00:00:00Z");
    db.find("campaigns", { id: CAMPAIGN })!.status = "running";
    expect(await fillMissingNotes(ctx)).toBe(1);
    const rows = db.rows("campaign_prospects");
    expect(rows.find((r) => r.id === "cp-gap")?.invite_note).toBe("Written for pv-gap");
    expect(rows.find((r) => r.id === "cp-queued")?.invite_note).toBe("A note a human already read.");
  });

  it("leaves a finished campaign alone", async () => {
    const { db, ctx } = gapHarness("2026-10-04T00:00:00Z");
    db.find("campaigns", { id: CAMPAIGN })!.status = "completed";
    expect(await fillMissingNotes(ctx)).toBe(0);
    expect(notesMock).not.toHaveBeenCalled();
  });

  it("never fills a note a person cleared on purpose", async () => {
    const { db, ctx } = gapHarness(null);
    db.find("campaign_prospects", { id: "cp-gap" })!.invite_note_edited = true;
    expect(await fillMissingNotes(ctx)).toBe(0);
    expect(db.find("campaign_prospects", { id: "cp-gap" })?.invite_note).toBeNull();
    expect(notesMock).not.toHaveBeenCalled();
  });

  it("never writes over an invitation being sent this minute", async () => {
    const { db, ctx } = gapHarness(null);
    db.find("campaign_prospects", { id: "cp-gap" })!.invite_claimed_at = "2026-10-30T12:00:00Z";
    expect(await fillMissingNotes(ctx)).toBe(0);
    expect(db.find("campaign_prospects", { id: "cp-gap" })?.invite_note).toBeNull();
    expect(notesMock).not.toHaveBeenCalled();
  });

  it("leaves the note alone when the send claims the row while the writer is thinking", async () => {
    const { db, ctx } = gapHarness(null);
    notesMock.mockImplementation(async (_ctx: unknown, args: { prospects: Array<{ providerId: string }> }) => {
      // The pacing loop claims the row between the read and the write.
      db.find("campaign_prospects", { id: "cp-gap" })!.invite_claimed_at = "2026-10-30T12:00:00Z";
      return new Map(args.prospects.map((p) => [p.providerId, { note: "Too late", promptVersion: "invite/test", grounding: ["Owner"], tooThin: false }]));
    });
    expect(await fillMissingNotes(ctx)).toBe(0);
    expect(db.find("campaign_prospects", { id: "cp-gap" })?.invite_note).toBeNull();
  });

  it("asks the writer only about real gaps, never a note a person cleared", async () => {
    const { db, ctx } = gapHarness(null);
    // One cleared by hand beside one real gap, so the campaign is picked up.
    db.find("campaign_prospects", { id: "cp-queued" })!.invite_note = null;
    db.find("campaign_prospects", { id: "cp-queued" })!.invite_note_edited = true;
    expect(await fillMissingNotes(ctx)).toBe(1);
    expect(db.find("campaign_prospects", { id: "cp-queued" })?.invite_note).toBeNull();
    expect(notesMock.mock.calls[0]?.[1].prospects.map((p: { providerId: string }) => p.providerId)).toEqual(["pv-gap"]);
  });

  it("rests a campaign it just tried, so a note it cannot write is not asked for every hour", async () => {
    const { db, ctx } = gapHarness(null);
    const now = new Date("2026-10-30T12:00:00Z");
    db.seed("events", [
      { id: "e1", workspace_id: WORKSPACE, name: "campaign.notes_rewritten", subject_id: CAMPAIGN, created_at: "2026-10-30T09:00:00Z" },
    ]);
    expect(await fillMissingNotes(ctx, now)).toBe(0);
    expect(notesMock).not.toHaveBeenCalled();
    // Once the rest is over it is asked again.
    expect(await fillMissingNotes(ctx, new Date("2026-10-30T15:30:00Z"))).toBe(1);
  });
});

describe("a campaign built from people already in the workspace", () => {
  /*
   * It has no strategy of its own, and the writer used to refuse it outright:
   * every invitation then went out with the agent's one opener pasted for
   * everybody. Each person was found by a strategy of their own (rule 26),
   * and their note is written against that.
   */
  it("writes each person's note against the strategy that found them", async () => {
    notesMock.mockResolvedValue(
      new Map([["pv-queued", { note: "Dana, who sent you your last client?", promptVersion: "invite/test", grounding: ["Owner"], tooThin: false }]]),
    );
    const { db, ctx } = harness();
    db.find("campaigns", { id: CAMPAIGN })!.customer_profile_id = null;
    db.find("prospects", { id: "p-queued" })!.customer_profile_id = PROFILE;

    const result = await rewriteCampaignNotes(ctx, input);

    expect(result).toEqual({ ok: true, rewritten: 1, unanswered: 0 });
    expect((notesMock.mock.calls[0][1] as { profile: { name: string } }).profile.name).toBe("Business owners");
    expect(db.find("campaign_prospects", { id: "cp-queued" })?.invite_note).toBe("Dana, who sent you your last client?");
  });

  it("leaves alone somebody no strategy found, and says so", async () => {
    const { db, ctx } = harness();
    db.find("campaigns", { id: CAMPAIGN })!.customer_profile_id = null;

    const result = await rewriteCampaignNotes(ctx, input);

    expect(result.ok).toBe(false);
    expect(notesMock).not.toHaveBeenCalled();
  });
});
