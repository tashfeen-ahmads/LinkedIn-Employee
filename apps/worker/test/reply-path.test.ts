import { SEQUENCE_WENT_QUIET } from "../src/sequence.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MockLinkedInProvider, UNREPLYABLE_THREAD } from "@le/linkedin";
import { MANUAL_PROMPT_VERSION, MESSAGE_WEBHOOK_BEAT } from "@le/shared";
import { runDiagnostics } from "../src/jobs/diagnostics.js";
import { formatSlot } from "@le/calendar";
import { FakeDb } from "./fake-db.js";
import { handleInboundMessage } from "../src/jobs/inbound.js";
import { RescheduleError, runLinkedInAction } from "../src/jobs/linkedin-action.js";
import { INBOUND_POLL_BEAT, pollInbound } from "../src/jobs/inbound-poll.js";
import { runMaintenance } from "../src/jobs/maintenance.js";
import { createServer } from "../src/server.js";
import { clearHold, flagForHuman } from "../src/holds.js";
import { jobId, type Queues } from "../src/queues.js";
import type { WorkerContext } from "../src/context.js";

/**
 * The reply path, from a prospect's message to the rep's Send button.
 *
 * Every test here is a place a real reply went missing or a real Send did
 * nothing: a held draft nobody was told about, a job id held by a finished job,
 * a reply stored and never read, a booking hold erased by the reply drafted a
 * moment later. Kept apart from `pipeline.test.ts` so the queue double can
 * model the one BullMQ behaviour all of them turn on — an `add()` whose id is
 * taken adds nothing — which that file's bare `add` cannot.
 */

const WORKSPACE = "11111111-1111-4111-8111-111111111111";
const USER = "22222222-2222-4222-8222-222222222222";
const ACCOUNT = "33333333-3333-4333-8333-333333333333";
const CAMPAIGN = "44444444-4444-4444-8444-444444444444";
const PROSPECT = "55555555-5555-4555-8555-555555555555";
const CP = "66666666-6666-4666-8666-666666666666";
const SECRET = "s".repeat(48);
const DRAFT = "88888888-8888-4888-8888-888888888888";

// Wednesday 14:00 UTC — inside the default working window.
const NOW = new Date("2026-09-09T14:00:00Z");

/** A queue that behaves like BullMQ where it matters: a taken id wins. */
function bullQueue(name: string, log: Array<{ queue: string; id: string; data: unknown }>) {
  const jobs = new Map<string, { state: string; data: unknown }>();
  const removed: string[] = [];
  const wrap = (id: string) => ({
    getState: async () => jobs.get(id)!.state,
    remove: async () => {
      jobs.delete(id);
      removed.push(id);
    },
  });
  return {
    jobs,
    removed,
    add: async (_jobName: string, data: unknown, opts: { jobId: string }) => {
      if (jobs.has(opts.jobId)) return wrap(opts.jobId);
      jobs.set(opts.jobId, { state: "waiting", data });
      log.push({ queue: name, id: opts.jobId, data });
      return wrap(opts.jobId);
    },
    getJob: async (id: string) => (jobs.has(id) ? wrap(id) : undefined),
  };
}

function harness() {
  const db = new FakeDb();
  const linkedin = new MockLinkedInProvider();
  const log: Array<{ queue: string; id: string; data: unknown }> = [];

  // Joined while the product was free, so every Autopilot feature applies.
  db.seed("workspaces", [{ id: WORKSPACE, name: "Acme", plan: "free", seats: 1 }]);
  db.seed("profiles", [{ id: USER, email: "rep@acme.test", full_name: "Rep Person", timezone: "UTC", bio: null }]);
  db.seed("memberships", [{ workspace_id: WORKSPACE, user_id: USER, role: "owner" }]);
  db.seed("linkedin_accounts", [
    {
      id: ACCOUNT,
      workspace_id: WORKSPACE,
      user_id: USER,
      provider: "mock",
      provider_account_id: "acct_1",
      status: "active",
      connected_at: new Date(NOW.getTime() - 90 * 86_400_000).toISOString(),
      first_action_at: new Date(NOW.getTime() - 90 * 86_400_000).toISOString(),
      invites_today: 0,
      invites_this_week: 0,
      messages_today: 0,
      counters_reset_on: NOW.toISOString().slice(0, 10),
      last_action_at: null,
      working_hours: { start: 8, end: 18, days: [1, 2, 3, 4, 5] },
    },
  ]);
  db.seed("business_profiles", [
    {
      workspace_id: WORKSPACE,
      spec: {
        companyName: "Acme",
        oneLiner: "Acme sells revenue tooling to B2B teams.",
        offering: "A platform.",
        pricingModel: "unknown",
        proofPoints: [],
        toneOfVoice: "Plain and direct.",
        competitors: [],
        commonObjections: [],
        differentiators: [],
      },
    },
  ]);
  db.seed("campaigns", [
    {
      id: CAMPAIGN,
      workspace_id: WORKSPACE,
      customer_profile_id: null,
      linkedin_account_id: ACCOUNT,
      owner_user_id: USER,
      name: "Ops leaders",
      status: "running",
      connection_note: "Hi {{first_name}}.",
      daily_invite_cap: 20,
      reply_mode: "autopilot",
      rules: {},
      stop_conditions: [],
    },
  ]);
  db.seed("campaign_steps", [
    { workspace_id: WORKSPACE, campaign_id: CAMPAIGN, step_number: 1, delay_days: 0, message: "Hi {{first_name}}, worth a look?" },
  ]);
  db.seed("prospects", [
    {
      id: PROSPECT,
      workspace_id: WORKSPACE,
      linkedin_url: "linkedin.com/in/jane-doe",
      provider_id: "prov_jane",
      first_name: "Jane",
      last_name: "Doe",
      company: "Northwind",
      do_not_contact: false,
      last_contacted_at: null,
    },
  ]);
  db.seed("campaign_prospects", [
    { id: CP, workspace_id: WORKSPACE, campaign_id: CAMPAIGN, prospect_id: PROSPECT, status: "accepted", last_step_sent: 0, next_action_at: null },
  ]);

  const linkedinAction = bullQueue("linkedinAction", log);
  const inbound = bullQueue("inbound", log);
  const plain = { add: async () => undefined };
  const queues = {
    strategy: plain,
    targeting: plain,
    campaignTick: plain,
    linkedinAction,
    inbound,
    maintenance: plain,
    digest: plain,
  } as unknown as Queues;

  const ctx = {
    db: db.asDb(),
    linkedin,
    email: null,
    env: {
      LINKEDIN_PROVIDER: "mock",
      CALENDAR_PROVIDER: "mock",
      CRM_PROVIDER: "mock",
      MEETING_DURATION_MINUTES: 30,
      APP_URL: "http://app.test",
      WORKER_URL: "http://worker.test",
      INTERNAL_API_SECRET: SECRET,
    } as WorkerContext["env"],
    agentsFor: () => ({ client: {} as never }),
  } as unknown as WorkerContext;

  return { db, ctx, linkedin, queues, linkedinAction, inbound, log };
}

const classifyMock = vi.fn();
const draftMock = vi.fn();
const readMock = vi.fn();

vi.mock("@le/agents", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@le/agents")>();
  return {
    ...actual,
    classifyReply: (...args: unknown[]) => classifyMock(...args),
    readConversation: (...args: unknown[]) => readMock(...args),
    // The real drafter checks its own voice; a mocked draft is taken as clean.
    draftReply: async (...args: unknown[]) => ({ voiceProblems: [], ...(await draftMock(...args)) }),
  };
});

function classification(overrides: Record<string, unknown> = {}) {
  return {
    intent: "interested",
    sentiment: "positive",
    needsHuman: false,
    needsHumanReason: null,
    mentionsPricing: false,
    mentionsLegalOrCompliance: false,
    asksForHuman: false,
    optOut: false,
    referralName: null,
    followUpAfterDays: null,
    confidence: 0.95,
    ...overrides,
  };
}

function draft(message: string, proposesMeeting = false) {
  return { message, proposesMeeting, proposedSlots: [], usedKnowledge: [], unansweredQuestions: [] };
}

function inboundJob(text: string, providerMessageId = "msg_1") {
  return {
    workspaceId: WORKSPACE,
    linkedinAccountId: ACCOUNT,
    providerChatId: "chat_1",
    providerMessageId,
    fromProviderId: "prov_jane",
    text,
    receivedAt: NOW.toISOString(),
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  classifyMock.mockReset();
  draftMock.mockReset();
  readMock.mockReset();
  // No read unless a test gives one: a failed read changes nothing.
  readMock.mockRejectedValue(new Error("no read in this test"));
  classifyMock.mockResolvedValue(classification());
  draftMock.mockResolvedValue(draft("Happy to talk — what does your week look like?"));
});

const conversation = (db: FakeDb) => db.rows("conversations")[0]!;
const replyJobs = (log: Array<{ queue: string; data: unknown }>) =>
  log.filter((entry) => (entry.data as { kind?: string }).kind === "reply");

describe("a draft the gate held", () => {
  it("is flagged for a person and never queued", async () => {
    /*
     * The link check turns a `send` into a hold after the classifier has
     * spoken. The draft was saved from the final gate and everything after it
     * read the classifier's decision: no flag, so nobody was told, and a reply
     * job that found the draft unapproved and finished doing nothing — under
     * the id the rep's own Send would use a minute later.
     */
    const { db, ctx, queues, log } = harness();
    draftMock.mockResolvedValue(draft("Grab a slot at acme.com/demo"));

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(db.rows("reply_drafts")[0]?.status).toBe("pending");
    expect(conversation(db).needs_human).toBe(true);
    expect(conversation(db).needs_human_kind).toBe("reply");
    expect(String(conversation(db).needs_human_reason)).toContain("acme.com/demo");
    expect(replyJobs(log)).toHaveLength(0);
  });

  it("still sends a clean draft on autopilot", async () => {
    const { db, ctx, queues, log } = harness();

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(db.rows("reply_drafts")[0]?.status).toBe("approved");
    // Stamped, so the maintenance sweep can find it if its job never sends.
    expect(db.rows("reply_drafts")[0]?.resolved_at).toBeTruthy();
    expect(replyJobs(log)).toHaveLength(1);
  });
});

describe("a reply on a campaign nobody launched (audit, 10 Dec 2026)", () => {
  it("is held for the rep, though the draft campaign says autopilot", async () => {
    const { db, ctx, queues, log } = harness();
    const c = db.rows("campaigns")[0]!;
    c.status = "draft";
    c.launched_at = null;
    db.rows("campaign_prospects")[0]!.status = "queued";

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(db.rows("reply_drafts")[0]?.status).toBe("pending");
    expect(replyJobs(log)).toHaveLength(0);
  });

  it("still answers on autopilot once the campaign is paused after a launch", async () => {
    const { db, ctx, queues, log } = harness();
    const c = db.rows("campaigns")[0]!;
    c.status = "paused";
    c.launched_at = NOW.toISOString();

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(db.rows("reply_drafts")[0]?.status).toBe("approved");
    expect(replyJobs(log)).toHaveLength(1);
  });
});

describe("a prospect who says they booked on the rep's own link (audit, 10 Dec 2026)", () => {
  it("is counted as a meeting once, with no invented time on the calendar", async () => {
    const { db, ctx, queues } = harness();

    await handleInboundMessage(ctx, queues, inboundJob("I booked a time on your calendar for January 7"));

    expect(db.find("campaign_prospects", { id: CP })?.status).toBe("meeting_booked");
    expect(db.rows("events").filter((e) => e.name === "meeting.booked")).toHaveLength(1);
    expect(db.rows("meetings")).toHaveLength(0);

    // Saying so again counts nothing more.
    await handleInboundMessage(ctx, queues, inboundJob("Booked! See you then", "msg_2"));
    expect(db.rows("events").filter((e) => e.name === "meeting.booked")).toHaveLength(1);
  });

  it("is not counted for a plan to book", async () => {
    const { db, ctx, queues } = harness();

    await handleInboundMessage(ctx, queues, inboundJob("I'll book a time next week"));

    expect(db.find("campaign_prospects", { id: CP })?.status).not.toBe("meeting_booked");
    expect(db.rows("events").some((e) => e.name === "meeting.booked")).toBe(false);
  });
});

describe("the knowledge a reply is written from", () => {
  it("is read in the knowledge page's order, so the same documents fit every time", async () => {
    /*
     * `selectKnowledge` keeps whole documents until the budget runs out, so
     * which ones the agent reads depends on which come first (rule 11). Read
     * in no fixed order, the database's physical order decided it, and two
     * replies in one conversation could be answered from different pages.
     * Seeded out of order here so storage order and creation order disagree.
     */
    const { db, ctx, queues } = harness();
    const docs = Array.from({ length: 22 }, (_, i) => ({
      id: `doc-${String(i).padStart(2, "0")}`,
      workspace_id: WORKSPACE,
      title: `Doc ${String(i).padStart(2, "0")}`,
      content: "Fact.",
      created_at: new Date(NOW.getTime() - (30 - i) * 86_400_000).toISOString(),
    }));
    db.seed("knowledge_documents", [...docs].reverse());

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    const titles = (classifyMock.mock.calls[0]![1] as { knowledgeTitles: string[] }).knowledgeTitles;
    expect(titles).toEqual(docs.slice(0, 20).map((d) => d.title));
  });

  it("is this brand's and the shared documents, never another agent's", async () => {
    /*
     * A workspace running two agents is running two brands. Brand B's pricing
     * page handed to brand A's reply is answered from as confidently as A's
     * own would be, and a prospect is quoted a price for a product they were
     * never offered. Asserted on both halves of the reply — what the
     * classifier is told exists and what the writer is handed.
     */
    const { db, ctx, queues } = harness();
    db.seed("agents", [
      { id: "agent-a", workspace_id: WORKSPACE, name: "Brand A", playbook: {}, custom_fields: [], archived_at: null },
      { id: "agent-b", workspace_id: WORKSPACE, name: "Brand B", playbook: {}, custom_fields: [], archived_at: null },
    ]);
    db.find("campaigns", { id: CAMPAIGN })!.agent_id = "agent-a";
    db.seed("knowledge_documents", [
      { id: "k-shared", workspace_id: WORKSPACE, agent_id: null, title: "Shared FAQ", content: "Fact.", created_at: "2026-09-01T00:00:00Z" },
      { id: "k-a", workspace_id: WORKSPACE, agent_id: "agent-a", title: "A pricing", content: "A costs 10.", created_at: "2026-09-02T00:00:00Z" },
      { id: "k-b", workspace_id: WORKSPACE, agent_id: "agent-b", title: "B pricing", content: "B costs 99.", created_at: "2026-09-03T00:00:00Z" },
    ]);

    await handleInboundMessage(ctx, queues, inboundJob("How much is it?"));

    const titles = (classifyMock.mock.calls[0]![1] as { knowledgeTitles: string[] }).knowledgeTitles;
    expect(titles).toEqual(["Shared FAQ", "A pricing"]);
    expect(draftMock.mock.calls.length).toBeGreaterThan(0);
    expect(JSON.stringify(draftMock.mock.calls[0]![1])).not.toContain("B costs 99.");
    expect(JSON.stringify(draftMock.mock.calls[0]![1])).toContain("A costs 10.");
  });
});

describe("the business a reply introduces", () => {
  /*
   * One workspace, two agents, two brands, one business profile (rule 37).
   * Handed the workspace's profile, brand B's reply introduced Acme and argued
   * Acme's proof points to somebody who had only ever heard of B.
   */
  function twoBrands(db: FakeDb) {
    db.seed("agents", [
      {
        id: "agent-a",
        workspace_id: WORKSPACE,
        name: "Brand A",
        brand_name: "Alpha Audits",
        brand_description: "Alpha Audits runs free LinkedIn profile audits for consultants.",
        playbook: {},
        custom_fields: [],
        archived_at: null,
      },
      {
        id: "agent-b",
        workspace_id: WORKSPACE,
        name: "Brand B",
        brand_name: "Beta Bookings",
        brand_description: "Beta Bookings fills dentists' empty appointment slots.",
        playbook: {},
        custom_fields: [],
        archived_at: null,
      },
      { id: "agent-plain", workspace_id: WORKSPACE, name: "Plain", playbook: {}, custom_fields: [], archived_at: null },
    ]);
    db.find("business_profiles", { workspace_id: WORKSPACE })!.spec = {
      ...(db.find("business_profiles", { workspace_id: WORKSPACE })!.spec as object),
      proofPoints: ["Acme doubled pipeline for 40 agencies"],
    };
  }
  const handed = () => (draftMock.mock.calls[0]![1] as { business: { companyName: string; oneLiner: string; proofPoints: string[] } }).business;

  it("is agent B's brand on agent B's campaign, not agent A's or the workspace's", async () => {
    const { db, ctx, queues } = harness();
    twoBrands(db);
    db.find("campaigns", { id: CAMPAIGN })!.agent_id = "agent-b";

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(draftMock).toHaveBeenCalledTimes(1);
    expect(handed().companyName).toBe("Beta Bookings");
    expect(handed().oneLiner).toBe("Beta Bookings fills dentists' empty appointment slots.");
    const whole = JSON.stringify(handed());
    expect(whole).not.toContain("Alpha Audits");
    // The workspace's facts belong to the workspace's product.
    expect(whole).not.toContain("Acme doubled pipeline");
  });

  it("is the workspace's own business for an agent with no brand", async () => {
    const { db, ctx, queues } = harness();
    twoBrands(db);
    db.find("campaigns", { id: CAMPAIGN })!.agent_id = "agent-plain";

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(handed().companyName).toBe("Acme");
    expect(handed().proofPoints).toEqual(["Acme doubled pipeline for 40 agencies"]);
  });
});

describe("the agent's own hand-over rule", () => {
  const withRule = (db: FakeDb, handOver: string) => {
    db.seed("agents", [
      { id: "agent-h", workspace_id: WORKSPACE, name: "H", playbook: { handOver }, custom_fields: [], archived_at: null },
    ]);
    db.find("campaigns", { id: CAMPAIGN })!.agent_id = "agent-h";
  };

  it("reaches the classifier, and a match holds the draft on autopilot", async () => {
    const { db, ctx, queues, log } = harness();
    withRule(db, "They mention a competitor");
    classifyMock.mockResolvedValue(classification({ handOverMatch: "They mention a competitor" }));

    await handleInboundMessage(ctx, queues, inboundJob("How do you compare with the one we have?"));

    expect((classifyMock.mock.calls[0]![1] as { handOver?: string }).handOver).toBe("They mention a competitor");
    expect(conversation(db).needs_human).toBe(true);
    expect(conversation(db).needs_human_reason).toContain("They mention a competitor");
    expect(db.rows("reply_drafts")[0]!.status).toBe("pending");
    expect(replyJobs(log)).toHaveLength(0);
  });

  it("sends as before when nothing in the rule was met", async () => {
    const { db, ctx, queues, log } = harness();
    withRule(db, "They mention a competitor");

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(db.rows("reply_drafts")[0]!.status).toBe("approved");
    expect(replyJobs(log)).toHaveLength(1);
  });
});

describe("a reply job id held by a finished job", () => {
  async function approvedDraft(db: FakeDb) {
    db.seed("conversations", [{ id: "conv-1", workspace_id: WORKSPACE, prospect_id: PROSPECT, linkedin_account_id: ACCOUNT }]);
    db.seed("reply_drafts", [
      {
        id: DRAFT,
        workspace_id: WORKSPACE,
        conversation_id: "conv-1",
        body: "Thanks — here is what it does.",
        status: "approved",
        resolved_at: new Date(NOW.getTime() - 60 * 60_000).toISOString(),
      },
    ]);
  }

  it("does not swallow the rep's Send", async () => {
    // The job that ran while the draft was still pending finished without
    // sending and kept `reply:draft-1`. A plain `add` handed that corpse back,
    // the route said "queued", and nothing went.
    const { db, ctx, queues, linkedinAction } = harness();
    await approvedDraft(db);
    linkedinAction.jobs.set(jobId("reply", DRAFT), { state: "completed", data: null });

    const res = await createServer(ctx, queues).request("/jobs/send-reply", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${SECRET}` },
      body: JSON.stringify({ workspaceId: WORKSPACE, userId: USER, draftId: DRAFT }),
    });

    expect(res.status).toBe(200);
    expect(linkedinAction.removed).toContain(jobId("reply", DRAFT));
    expect(linkedinAction.jobs.get(jobId("reply", DRAFT))?.state).toBe("waiting");
  });

  it("is revived by the maintenance sweep", async () => {
    const { db, ctx, queues, linkedinAction } = harness();
    await approvedDraft(db);
    linkedinAction.jobs.set(jobId("reply", DRAFT), { state: "failed", data: null });

    await runMaintenance(ctx, queues, NOW);

    expect(linkedinAction.removed).toContain(jobId("reply", DRAFT));
    expect(linkedinAction.jobs.get(jobId("reply", DRAFT))?.state).toBe("waiting");
  });

  it("is left alone while it is still waiting to run", async () => {
    const { db, ctx, queues, linkedinAction } = harness();
    await approvedDraft(db);
    linkedinAction.jobs.set(jobId("reply", DRAFT), { state: "delayed", data: null });

    await createServer(ctx, queues).request("/jobs/send-reply", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${SECRET}` },
      body: JSON.stringify({ workspaceId: WORKSPACE, userId: USER, draftId: DRAFT }),
    });

    expect(linkedinAction.removed).toHaveLength(0);
  });
});

describe("the two doors replies arrive by", () => {
  function webhook(ctx: WorkerContext, queues: Queues, messages: unknown[]) {
    return createServer(ctx, queues).request("/webhooks/unipile/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(messages),
    });
  }

  it("does not queue a webhook delivery with no sender", async () => {
    // Nothing can match it to a prospect, and the poll already skips these.
    const { ctx, queues, inbound } = harness();

    await webhook(ctx, queues, [
      { providerMessageId: "m-empty", providerChatId: "c", providerAccountId: "acct_1", fromProviderId: "", text: "hi", receivedAt: NOW.toISOString() },
    ]);

    expect(inbound.jobs.size).toBe(0);
  });

  it("does not let a finished webhook job turn the poll away", async () => {
    // A webhook job that finished without storing the message held
    // `inbound:<id>` for a day, and the poll's `add` was taken for a duplicate.
    const { ctx, queues, inbound, linkedin } = harness();
    inbound.jobs.set(jobId("inbound", "m-1"), { state: "completed", data: null });
    linkedin.inbox = [
      { providerMessageId: "m-1", providerChatId: "c", providerAccountId: "acct_1", fromProviderId: "prov_jane", text: "Yes please", receivedAt: NOW.toISOString() },
    ];

    const result = await pollInbound(ctx, queues, NOW);

    expect(result.enqueued).toBe(1);
    expect(inbound.removed).toContain(jobId("inbound", "m-1"));
    expect(inbound.jobs.get(jobId("inbound", "m-1"))?.state).toBe("waiting");
  });

  it("revives a finished job from the webhook too", async () => {
    const { ctx, queues, inbound } = harness();
    inbound.jobs.set(jobId("inbound", "m-2"), { state: "completed", data: null });

    await webhook(ctx, queues, [
      { providerMessageId: "m-2", providerChatId: "c", providerAccountId: "acct_1", fromProviderId: "prov_jane", text: "Yes", receivedAt: NOW.toISOString() },
    ]);

    expect(inbound.removed).toContain(jobId("inbound", "m-2"));
  });

  it("answers a revived job for a stored message without calling a model", async () => {
    // Most replies arrive through both doors, so this is the common case and
    // it has to cost a lookup, not a classification.
    const { db, ctx, queues } = harness();
    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));
    classifyMock.mockClear();
    draftMock.mockClear();

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(classifyMock).not.toHaveBeenCalled();
    expect(draftMock).not.toHaveBeenCalled();
    expect(db.rows("reply_drafts")).toHaveLength(1);
  });
});

describe("polling past an account that failed", () => {
  it("does not move a failed account's starting point", async () => {
    /*
     * One stamp for every account, written after every run, told the next run
     * a failed account had been read. Anything it received more than the
     * overlap before that was never asked for again.
     */
    const { db, ctx, queues, linkedin } = harness();
    db.seed("linkedin_accounts", [
      { id: "row-2", workspace_id: WORKSPACE, user_id: "u2", provider_account_id: "acct_2", status: "active" },
    ]);
    const asked: Record<string, string[]> = {};
    let failSecond = true;
    linkedin.listNewMessages = async (input: { accountId: string; since: string }) => {
      (asked[input.accountId] ??= []).push(input.since);
      if (input.accountId === "acct_2" && failSecond) throw new Error("provider said no");
      return [];
    };

    await pollInbound(ctx, queues, NOW);
    const firstLookback = new Date(NOW.getTime() - 7 * 86_400_000).toISOString();
    expect(asked.acct_2?.[0]).toBe(firstLookback);

    const later = new Date(NOW.getTime() + 15 * 60_000);
    failSecond = false;
    await pollInbound(ctx, queues, later);

    // The healthy account moved on; the failed one is asked from where it was.
    expect(asked.acct_1?.[1]).toBe(new Date(NOW.getTime() - 30 * 60_000).toISOString());
    expect(asked.acct_2?.[1]).toBe(new Date(later.getTime() - 7 * 86_400_000).toISOString());

    const beat = db.find("worker_heartbeats", { name: INBOUND_POLL_BEAT })!.detail as {
      at: string | null;
      accountsAt: Record<string, string>;
    };
    expect(beat.accountsAt[ACCOUNT]).toBe(later.toISOString());
    expect(beat.accountsAt["row-2"]).toBe(later.toISOString());
    expect(beat.at).toBe(later.toISOString());
  });

  it("holds the shared stamp back while any account is failing", async () => {
    const { db, ctx, queues, linkedin } = harness();
    linkedin.listNewMessages = async () => {
      throw new Error("provider said no");
    };

    await pollInbound(ctx, queues, NOW);

    const beat = db.find("worker_heartbeats", { name: INBOUND_POLL_BEAT })!.detail as { at: string | null };
    expect(beat.at).toBeNull();
  });
});

describe("a reply the model could not read", () => {
  it("records an opt-out without asking the model", async () => {
    // Rule 7: deterministic as well as by the model — and as well as means
    // not after it. A provider outage threw before the classifier's own
    // override was reached, and "remove me" was never recorded.
    const { db, ctx, queues } = harness();
    classifyMock.mockRejectedValue(new Error("model unavailable"));

    await handleInboundMessage(ctx, queues, inboundJob("Please remove me from your list"));

    expect(classifyMock).not.toHaveBeenCalled();
    expect(db.find("prospects", { id: PROSPECT })?.do_not_contact).toBe(true);
    expect(db.find("campaign_prospects", { id: CP })?.status).toBe("opted_out");
    expect(db.rows("reply_drafts")).toHaveLength(0);
  });

  it("is put in front of a person before the error goes back to the queue", async () => {
    const { db, ctx, queues } = harness();
    classifyMock.mockRejectedValue(new Error("model unavailable"));

    await expect(handleInboundMessage(ctx, queues, inboundJob("Can you tell me more?"))).rejects.toThrow(
      "model unavailable",
    );

    expect(conversation(db).needs_human).toBe(true);
    expect(conversation(db).needs_human_kind).toBe("reply");
    expect(String(conversation(db).needs_human_reason)).toMatch(/could not read this reply/);
  });

  it("is repaired by a retry when the first run died before flagging it", async () => {
    // The old `if (existing) return` made a stored, unread message permanent.
    const { db, ctx, queues } = harness();
    db.seed("conversations", [
      { id: "conv-1", workspace_id: WORKSPACE, prospect_id: PROSPECT, linkedin_account_id: ACCOUNT, needs_human: false },
    ]);
    db.seed("messages", [
      { workspace_id: WORKSPACE, conversation_id: "conv-1", direction: "inbound", body: "Can you tell me more?", provider_message_id: "msg_1", classification: null },
    ]);

    await handleInboundMessage(ctx, queues, inboundJob("Can you tell me more?"));

    expect(classifyMock).not.toHaveBeenCalled();
    expect(db.find("conversations", { id: "conv-1" })?.needs_human).toBe(true);
  });

  it("raises nothing when spam it rightly left unanswered arrives a second time (audit 10 Dec 2026)", async () => {
    const { db, ctx, queues } = harness();
    db.seed("conversations", [
      { id: "conv-1", workspace_id: WORKSPACE, prospect_id: PROSPECT, linkedin_account_id: ACCOUNT, needs_human: false },
    ]);
    db.seed("messages", [
      {
        workspace_id: WORKSPACE,
        conversation_id: "conv-1",
        direction: "inbound",
        body: "We build apps for agencies, 40% off this month",
        provider_message_id: "msg_1",
        classification: { intent: "spam", confidence: 0.95, optOut: false },
      },
    ]);
    await handleInboundMessage(ctx, queues, inboundJob("We build apps for agencies, 40% off this month"));
    expect(db.find("conversations", { id: "conv-1" })?.needs_human).toBe(false);
  });

  it("does not raise again a hold somebody already dismissed", async () => {
    const { db, ctx, queues } = harness();
    classifyMock.mockRejectedValue(new Error("model unavailable"));
    await expect(handleInboundMessage(ctx, queues, inboundJob("Can you tell me more?"))).rejects.toThrow();
    // The rep reads it and dismisses it.
    Object.assign(conversation(db), { needs_human: false, needs_human_kind: null, needs_human_reason: null });

    await handleInboundMessage(ctx, queues, inboundJob("Can you tell me more?"));

    expect(conversation(db).needs_human).toBe(false);
  });
});

describe("holds on one conversation", () => {
  async function seeded() {
    const db = new FakeDb();
    db.seed("conversations", [{ id: "c", workspace_id: WORKSPACE, needs_human: false, needs_human_kind: null }]);
    return { db, row: () => db.find("conversations", { id: "c" })! };
  }

  it("never lets a reply hold erase a booking hold", async () => {
    // The inbound job books first and drafts second, so this ordering is the
    // normal one — and the second flag used to overwrite the first.
    const { db, row } = await seeded();
    await flagForHuman(db.asDb(), "c", "calendar write failed, book this manually", "booking");
    await flagForHuman(db.asDb(), "c", "pricing question", "reply");

    expect(row().needs_human_kind).toBe("booking");
    expect(row().needs_human_reason).toBe("calendar write failed, book this manually");
  });

  it("lets a booking hold replace a reply hold", async () => {
    const { db, row } = await seeded();
    await flagForHuman(db.asDb(), "c", "pricing question", "reply");
    await flagForHuman(db.asDb(), "c", "calendar write failed, book this manually", "booking");

    expect(row().needs_human_kind).toBe("booking");
  });

  it("lets a reply replace a copy hold, and not the other way round", async () => {
    const { db, row } = await seeded();
    await flagForHuman(db.asDb(), "c", "no approved pitch", "copy");
    await flagForHuman(db.asDb(), "c", "pricing question", "reply");
    expect(row().needs_human_kind).toBe("reply");

    await flagForHuman(db.asDb(), "c", "no approved pitch", "copy");
    expect(row().needs_human_kind).toBe("reply");
  });

  it("clears only the kind it is asked to", async () => {
    const { db, row } = await seeded();
    await flagForHuman(db.asDb(), "c", "calendar write failed", "booking");
    await clearHold(db.asDb(), "c", "reply");
    expect(row().needs_human).toBe(true);

    await clearHold(db.asDb(), "c", "booking");
    expect(row().needs_human).toBe(false);
  });

  it("keeps the booking hold when the inbound job then holds its reply", async () => {
    // Asserted on the real path, not only on the helper (rule 39's lesson).
    // Somebody accepts an offered Thursday; the rep's day is already at its
    // cap, so the booking is refused and held — and the reply drafted next,
    // which knows nothing about that, waits for the same person.
    const { db, ctx, queues, log } = harness();
    db.seed("availability", [
      {
        workspace_id: WORKSPACE,
        user_id: USER,
        timezone: "UTC",
        working_hours: { start: 9, end: 17, days: [1, 2, 3, 4, 5] },
        meeting_minutes: 30,
        min_notice_hours: 12,
        buffer_minutes: 15,
        max_per_day: 1,
        location: null,
      },
    ]);
    db.seed("meetings", [
      { workspace_id: WORKSPACE, rep_user_id: USER, prospect_id: "someone-else", starts_at: "2026-09-10T10:00:00.000Z", ends_at: "2026-09-10T10:30:00.000Z", status: "scheduled", cancelled_at: null },
    ]);
    db.seed("conversations", [
      { id: "conv-1", workspace_id: WORKSPACE, prospect_id: PROSPECT, linkedin_account_id: ACCOUNT, campaign_id: CAMPAIGN, needs_human: false },
    ]);
    db.seed("reply_drafts", [
      { workspace_id: WORKSPACE, conversation_id: "conv-1", proposes_meeting: true, proposed_slots: ["2026-09-10T14:00:00.000Z"], status: "sent", body: "Thursday at 2pm?" },
    ]);

    await handleInboundMessage(ctx, queues, inboundJob("Thursday at 2pm works"));

    expect(db.rows("meetings")).toHaveLength(1);
    const row = db.find("conversations", { id: "conv-1" })!;
    expect(row.needs_human_kind).toBe("booking");
    expect(replyJobs(log)).toHaveLength(0);
    expect(db.rows("reply_drafts").filter((d) => d.status === "pending")).toHaveLength(1);
  });
});

describe("a follow-up held for copy", () => {
  it("clears its hold once it has actually been sent", async () => {
    // Nothing ever cleared a copy hold. Approving the pitch released the
    // message on the next tick and left the conversation in the inbox asking
    // for an approval that had already happened.
    const { db, ctx, linkedin } = harness();
    db.seed("pitches", [
      { id: "pitch-1", workspace_id: WORKSPACE, body: "We match you and make the intro.", written_by: "agent", facts_used: [], approved_at: null, is_default: true },
    ]);
    db.rows("campaign_steps")[0]!.message = "Hi {{first_name}} — {{pitch}}";

    await runLinkedInAction(ctx, { kind: "follow_up", workspaceId: WORKSPACE, campaignProspectId: CP, stepNumber: 1 });
    expect(conversation(db).needs_human_kind).toBe("copy");

    db.find("pitches", { id: "pitch-1" })!.approved_at = NOW.toISOString();
    await runLinkedInAction(ctx, { kind: "follow_up", workspaceId: WORKSPACE, campaignProspectId: CP, stepNumber: 1 });

    expect(linkedin.sentMessages).toHaveLength(1);
    expect(conversation(db).needs_human).toBe(false);
    expect(conversation(db).needs_human_kind).toBeNull();
  });
});

describe("the times a reply offers", () => {
  function availability(overrides: Record<string, unknown> = {}) {
    return {
      workspace_id: WORKSPACE,
      user_id: USER,
      timezone: "UTC",
      working_hours: { start: 13, end: 15, days: [1, 2, 3, 4, 5] },
      meeting_minutes: 45,
      min_notice_hours: 12,
      buffer_minutes: 15,
      max_per_day: 3,
      location: null,
      ...overrides,
    };
  }

  /** A draft that offers what it was handed, naming each slot as written. */
  const offeringDraft = () =>
    draftMock.mockImplementation(async (_agents: unknown, input: { availableSlots: string[] }) => ({
      ...draft(`Does one of these work? ${input.availableSlots.slice(0, 3).join(", ")}`, true),
      proposedSlots: input.availableSlots.slice(0, 3),
    }));

  const offeredHours = (db: FakeDb) =>
    ((db.rows("reply_drafts")[0]?.proposed_slots as string[]) ?? []).map((iso) => ({
      start: new Date(iso).getUTCHours() * 60 + new Date(iso).getUTCMinutes(),
    }));

  it("come from the rep's own hours and meeting length", async () => {
    // The campaign parser answered nine-to-five when the campaign said
    // nothing, so the rep's availability row was never read for a reply.
    const { db, ctx, queues } = harness();
    db.seed("availability", [availability()]);
    db.find("campaigns", { id: CAMPAIGN })!.reply_mode = "approval";
    offeringDraft();

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    const offered = offeredHours(db);
    expect(offered.length).toBeGreaterThan(0);
    // 45 minutes inside 13:00–15:00: the last start that fits is 14:00.
    for (const { start } of offered) {
      expect(start).toBeGreaterThanOrEqual(13 * 60);
      expect(start + 45).toBeLessThanOrEqual(15 * 60);
    }
  });

  it("win over a campaign's hours", async () => {
    const { db, ctx, queues } = harness();
    db.seed("availability", [availability()]);
    db.find("campaigns", { id: CAMPAIGN })!.rules = { workingHours: { start: 9, end: 11, days: [1, 2, 3, 4, 5] } };
    db.find("campaigns", { id: CAMPAIGN })!.reply_mode = "approval";
    offeringDraft();

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    for (const { start } of offeredHours(db)) expect(start).toBeGreaterThanOrEqual(13 * 60);
  });

  it("use a campaign's explicit hours when the rep has set none", async () => {
    const { db, ctx, queues } = harness();
    // The afternoon, so the default nine o'clock cannot pass for it.
    db.find("campaigns", { id: CAMPAIGN })!.rules = { workingHours: { start: 15, end: 17, days: [1, 2, 3, 4, 5] } };
    db.find("campaigns", { id: CAMPAIGN })!.reply_mode = "approval";
    offeringDraft();

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    const offered = offeredHours(db);
    expect(offered.length).toBeGreaterThan(0);
    for (const { start } of offered) expect(start).toBeGreaterThanOrEqual(15 * 60);
  });

  it("skip a day already at the rep's meeting cap", async () => {
    const { db, ctx, queues } = harness();
    db.seed("availability", [availability({ max_per_day: 1 })]);
    // Thursday is the first day with enough notice; fill it.
    db.seed("meetings", [
      { workspace_id: WORKSPACE, rep_user_id: USER, prospect_id: "x", starts_at: "2026-09-10T09:00:00.000Z", ends_at: "2026-09-10T09:30:00.000Z", status: "scheduled", cancelled_at: null },
    ]);
    db.find("campaigns", { id: CAMPAIGN })!.reply_mode = "approval";
    offeringDraft();

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    const slots = (db.rows("reply_drafts")[0]?.proposed_slots as string[]) ?? [];
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.some((iso) => iso.startsWith("2026-09-10"))).toBe(false);
  });
});

describe("a conversation opened by a reply", () => {
  it("belongs to the campaign its prospect is on", async () => {
    // Created with no campaign and kept none, so every count read by campaign
    // left out the replies the campaign existed to produce.
    const { db, ctx, queues } = harness();

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(conversation(db).campaign_id).toBe(CAMPAIGN);
  });

  it("keeps a campaign it already has", async () => {
    const { db, ctx, queues } = harness();
    db.seed("conversations", [
      { id: "conv-1", workspace_id: WORKSPACE, prospect_id: PROSPECT, linkedin_account_id: ACCOUNT, campaign_id: "other-campaign" },
    ]);

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(db.find("conversations", { id: "conv-1" })?.campaign_id).toBe("other-campaign");
  });
});

describe("a prospect confirming the meeting they already booked", () => {
  it("is not told to the rep as a time that is no longer free", async () => {
    /*
     * The meeting is in the diary (own calendar) and the confirmation went
     * out. "Great, see you Thursday at 10!" is the commonest next message.
     * The offer draft is still the latest one that proposed a meeting, the
     * matcher reads it as accepting the same slot again, the calendar answers
     * busy — with this prospect's own meeting — and the conversation is held
     * as a *booking* telling the rep to "offer them another time". The warm
     * sign-off reply is held with it.
     */
    const { db, ctx, queues, log } = harness();
    (ctx.env as Record<string, unknown>).CALENDAR_PROVIDER = "own";
    const SLOT = "2026-09-10T10:00:00.000Z"; // Thursday 10:00 UTC
    db.find("campaign_prospects", { id: CP })!.status = "meeting_booked";
    db.seed("conversations", [
      { id: "conv-1", workspace_id: WORKSPACE, prospect_id: PROSPECT, linkedin_account_id: ACCOUNT, campaign_id: CAMPAIGN, needs_human: false, provider_chat_id: "chat_1" },
    ]);
    db.seed("reply_drafts", [
      { workspace_id: WORKSPACE, conversation_id: "conv-1", proposes_meeting: true, proposed_slots: [SLOT], status: "sent", body: "Would Thursday at 10 work?", created_at: "2026-09-08T10:00:00.000Z" },
      { workspace_id: WORKSPACE, conversation_id: "conv-1", proposes_meeting: false, proposed_slots: [], status: "sent", body: "Booked — see you then.", created_at: "2026-09-09T10:00:00.000Z" },
    ]);
    db.seed("meetings", [
      { workspace_id: WORKSPACE, rep_user_id: USER, prospect_id: PROSPECT, conversation_id: "conv-1", starts_at: SLOT, ends_at: "2026-09-10T10:30:00.000Z", status: "scheduled", cancelled_at: null },
    ]);
    draftMock.mockResolvedValue(draft("Looking forward to it!"));

    await handleInboundMessage(ctx, queues, inboundJob("Great, see you Thursday at 10!"));

    expect(db.rows("meetings")).toHaveLength(1);
    expect(conversation(db).needs_human_kind).not.toBe("booking");
    expect(String(conversation(db).needs_human_reason ?? "")).not.toContain("no longer free");
    expect(replyJobs(log)).toHaveLength(1);
  });
});

describe("the slots a reply offered", () => {
  it("are the ones the message named, so an ordinal books what the prospect read", async () => {
    /*
     * The agent is handed three free slots and told to offer "at most three".
     * It reports which it used in `proposedSlots`, and the draft row stores
     * every slot it was handed instead. When the message names the first and
     * the third, "the second one" is matched against the stored list and
     * books the slot the prospect was never shown.
     */
    const { db, ctx, queues } = harness();
    let shown: string[] = [];
    draftMock.mockImplementationOnce(async (_agents: unknown, input: { availableSlots: string[] }) => {
      shown = [input.availableSlots[0]!, input.availableSlots[2]!];
      return {
        message: `Would ${shown[0]} or ${shown[1]} suit you?`,
        proposesMeeting: true,
        proposedSlots: shown,
        usedKnowledge: [],
        unansweredQuestions: [],
      };
    });

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting, happy to chat", "msg_1"));
    expect(shown).toHaveLength(2);

    draftMock.mockResolvedValue(draft("Booked, see you then."));
    await handleInboundMessage(ctx, queues, inboundJob("The second one works for me", "msg_2"));

    const meetings = db.rows("meetings");
    expect(meetings).toHaveLength(1);
    // The prospect picked the second time in the message they read.
    expect(formatSlot(meetings[0]!.starts_at as string, "UTC")).toBe(shown[1]);
  });
});

describe("a second message before the first held draft is answered", () => {
  it("retires the draft written for the earlier message", async () => {
    /*
     * Approval mode: every draft waits for the rep. The prospect writes twice
     * before the rep opens the inbox, so two drafts are pending on one
     * conversation. The inbox keeps one draft per conversation (the newest,
     * `draftByConversation` in inbox/page.tsx) and lists conversations that
     * have *any* pending draft — so after the rep sends the newest, the
     * conversation comes straight back with the stale answer to the first
     * message, ready to be approved as a second reply.
     */
    const { db, ctx, queues } = harness();
    db.find("campaigns", { id: CAMPAIGN })!.reply_mode = "approval";
    draftMock.mockResolvedValueOnce(draft("Happy to explain — what does your team use today?"));
    draftMock.mockResolvedValueOnce(draft("Sure — Thursday or Friday?"));

    await handleInboundMessage(ctx, queues, inboundJob("What is this exactly?", "msg_1"));
    await handleInboundMessage(ctx, queues, inboundJob("Actually, can we just talk this week?", "msg_2"));

    const pending = db.rows("reply_drafts").filter((d) => d.status === "pending");
    expect(pending).toHaveLength(1);
  });
});

describe("a reply held only for approval, on a workspace that asked for it to go out after a wait (audit 10 Dec 2026)", () => {
  it("is put on the clock, and the owner is told when it goes", async () => {
    const { db, ctx, queues, log } = harness();
    db.find("campaigns", { id: CAMPAIGN })!.reply_mode = "approval";
    db.find("workspaces", { id: WORKSPACE })!.auto_send_after_hours = 4;
    draftMock.mockResolvedValue(draft("Happy to. It finds the people who would buy and writes each one a note."));

    await handleInboundMessage(ctx, queues, inboundJob("I'm interested in learning more"));

    const saved = db.rows("reply_drafts")[0]!;
    expect(saved.status).toBe("pending");
    expect(saved.auto_send_at).toBeTruthy();
    expect(replyJobs(log)).toHaveLength(0);
  });

  it("is never put on the clock when the owner did not ask for it", async () => {
    const { db, ctx, queues } = harness();
    db.find("campaigns", { id: CAMPAIGN })!.reply_mode = "approval";
    draftMock.mockResolvedValue(draft("Happy to. It finds the people who would buy and writes each one a note."));

    await handleInboundMessage(ctx, queues, inboundJob("I'm interested in learning more"));

    expect(db.rows("reply_drafts")[0]!.auto_send_at ?? null).toBeNull();
  });
});

describe("a reply that names a time the calendar did not produce", () => {
  it("is held for a person and stores no offer to book against", async () => {
    // Rule 6: the model picks from the list, it never writes its own time.
    const { db, ctx, queues, log } = harness();
    draftMock.mockResolvedValue({
      ...draft("Would Saturday at 7am work?", true),
      proposedSlots: ["Saturday, September 12 at 7:00 AM"],
    });

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting, happy to chat"));

    const saved = db.rows("reply_drafts")[0]!;
    expect(saved.status).toBe("pending");
    expect(saved.proposed_slots).toEqual([]);
    expect(conversation(db).needs_human).toBe(true);
    expect(String(conversation(db).needs_human_reason)).toContain("not on your calendar");
    expect(replyJobs(log)).toHaveLength(0);
  });
});

describe("a reply from somebody on two prospect rows", () => {
  it("is answered on the row that was contacted, not dropped", async () => {
    // `provider_id` has no unique key. A `maybeSingle()` errored on the second
    // row and the reply was read as coming from a stranger.
    const { db, ctx, queues } = harness();
    db.find("prospects", { id: PROSPECT })!.last_contacted_at = "2026-09-01T10:00:00.000Z";
    db.seed("prospects", [
      {
        id: "99999999-9999-4999-8999-999999999999",
        workspace_id: WORKSPACE,
        linkedin_url: "linkedin.com/in/jane-doe-2",
        provider_id: "prov_jane",
        first_name: "Jane",
        last_name: "Doe",
        do_not_contact: false,
        last_contacted_at: null,
        created_at: "2026-09-08T10:00:00.000Z",
      },
    ]);

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(db.rows("reply_drafts")).toHaveLength(1);
    expect(conversation(db).prospect_id).toBe(PROSPECT);
  });
});

describe("an approved reply the provider refuses", () => {
  type ReplyJob = { kind: "reply"; workspaceId: string; conversationId: string; draftId: string };
  async function approvedReply(text = "Sounds interesting") {
    const h = harness();
    await handleInboundMessage(h.ctx, h.queues, inboundJob(text));
    return { ...h, job: replyJobs(h.log)[0]!.data as ReplyJob };
  }

  it("is put in front of a person rather than finishing as if it were sent", async () => {
    /*
     * On autopilot the draft is approved by the gate, so nothing holds the
     * conversation. The send path returned on a refusal with no flag, no event
     * and the draft still `approved`: the job completed, the inbox showed
     * nothing, and a prospect who replied warmly was never answered. The
     * provider's own sentence went nowhere (rule 25).
     */
    const { db, ctx, linkedin, job } = await approvedReply();
    (linkedin as unknown as { sendMessage: unknown }).sendMessage = async () => ({
      ok: false,
      error: "422: Recipient cannot be reached",
    });

    await runLinkedInAction(ctx, job);

    expect(db.rows("reply_drafts")[0]?.status).toBe("failed");
    expect(conversation(db).needs_human).toBe(true);
    expect(conversation(db).needs_human_kind).toBe("reply");
    // Plain words on the inbox (rule 54); the provider's own sentence is kept
    // on the event for whoever investigates.
    expect(String(conversation(db).needs_human_reason)).toMatch(/^The reply could not be sent: LinkedIn refused it/);
    expect(String(conversation(db).needs_human_reason)).not.toContain("422");
    const failed = db.rows("events").find((e) => e.name === "reply.failed");
    expect(JSON.stringify(failed?.payload)).toContain("422: Recipient cannot be reached");
  });

  it("is tried again later when the provider said to try later", async () => {
    const { db, ctx, linkedin, job } = await approvedReply();
    (linkedin as unknown as { sendMessage: unknown }).sendMessage = async () => ({ ok: false, error: "429 too many requests" });

    await expect(runLinkedInAction(ctx, job)).rejects.toBeInstanceOf(RescheduleError);
    // Still approved, so the retry sends it; nobody was asked to rewrite it.
    expect(db.rows("reply_drafts")[0]?.status).toBe("approved");
  });
});

describe("a conversation LinkedIn takes no reply in (audit 14 Dec 2026)", () => {
  type ReplyJob = { kind: "reply"; workspaceId: string; conversationId: string; draftId: string };
  const SPONSORED = "Unipile POST /api/v1/chats/chat_1/messages failed with 422: errors/invalid_message";

  /** A held conversation with a reply the rep typed themselves, approved and queued. */
  async function repTyped(h: ReturnType<typeof harness>, id = "dddddddd-dddd-4ddd-8ddd-dddddddddddd"): Promise<ReplyJob> {
    if (!h.db.rows("conversations").length) {
      await handleInboundMessage(h.ctx, h.queues, inboundJob("Sounds interesting"));
      for (const d of h.db.rows("reply_drafts")) d.status = "dismissed";
    }
    h.db.seed("reply_drafts", [
      {
        id,
        workspace_id: WORKSPACE,
        conversation_id: conversation(h.db).id,
        body: "Thanks for reaching out, happy to chat.",
        prompt_version: MANUAL_PROMPT_VERSION,
        status: "approved",
        resolved_by: USER,
        resolved_at: NOW.toISOString(),
        in_reply_to: null,
        created_at: NOW.toISOString(),
      },
    ]);
    return { kind: "reply", workspaceId: WORKSPACE, conversationId: conversation(h.db).id as string, draftId: id };
  }

  it("is marked, said in plain words and never re-held for another reply", async () => {
    const h = harness();
    const job = await repTyped(h);
    // LinkedIn answers a reply into a sponsored message with a 403 the old
    // code read as the whole account being restricted.
    (h.linkedin as unknown as { sendMessage: unknown }).sendMessage = async () => ({
      ok: false,
      error: SPONSORED,
      health: "restricted",
    });

    await runLinkedInAction(h.ctx, job);

    const row = conversation(h.db);
    expect(row.unreplyable_at).toBeTruthy();
    expect(row.unreplyable_reason).toBe(UNREPLYABLE_THREAD);
    expect(row.needs_human).toBe(true);
    expect(row.needs_human_reason).toBe(UNREPLYABLE_THREAD);
    expect(String(row.needs_human_reason)).not.toMatch(/unipile|422|invalid_message/i);
    expect(h.db.find("reply_drafts", { id: job.draftId })?.status).toBe("failed");
    // The account was not paused over one thread.
    expect(h.db.find("linkedin_accounts", { id: ACCOUNT })?.status).toBe("active");
    expect(h.db.rows("events").some((e) => e.name === "conversation.unreplyable")).toBe(true);
  });

  it("does not call LinkedIn again once marked, and leaves a handled conversation handled", async () => {
    const h = harness();
    (h.linkedin as unknown as { sendMessage: unknown }).sendMessage = async () => ({ ok: false, error: SPONSORED });
    await runLinkedInAction(h.ctx, await repTyped(h));
    // The rep marks it handled.
    const row = conversation(h.db);
    row.needs_human = false;
    row.needs_human_reason = null;
    row.needs_human_kind = null;

    let asked = 0;
    (h.linkedin as unknown as { sendMessage: unknown }).sendMessage = async () => {
      asked += 1;
      return { ok: false, error: SPONSORED };
    };
    const second = await repTyped(h, "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee");
    await runLinkedInAction(h.ctx, second);

    expect(asked).toBe(0);
    expect(h.db.find("reply_drafts", { id: second.draftId })?.status).toBe("failed");
    expect(conversation(h.db).needs_human).toBe(false);
  });

  it("is found from the chat itself before a reply is sent", async () => {
    const h = harness();
    const job = await repTyped(h);
    h.linkedin.chatInfo.set("chat_1", { replyable: false, reason: "read_only" });

    await runLinkedInAction(h.ctx, job);

    expect(h.linkedin.sentMessages).toHaveLength(0);
    expect(conversation(h.db).unreplyable_at).toBeTruthy();
    expect(conversation(h.db).needs_human_reason).toBe(UNREPLYABLE_THREAD);
    expect(h.db.find("reply_drafts", { id: job.draftId })?.status).toBe("failed");
  });

  it("still sends when the chat could not be asked", async () => {
    // Unknowable is not unreplyable (rule 17).
    const h = harness();
    const job = await repTyped(h);
    h.linkedin.chatInfoError = "503 Service Unavailable";

    await runLinkedInAction(h.ctx, job);

    expect(h.linkedin.sentMessages).toHaveLength(1);
    expect(conversation(h.db).unreplyable_at).toBeFalsy();
  });

  it("an ordinary refusal is held in plain words and not marked", async () => {
    const h = harness();
    const job = await repTyped(h);
    (h.linkedin as unknown as { sendMessage: unknown }).sendMessage = async () => ({ ok: false, error: "422: Recipient cannot be reached" });

    await runLinkedInAction(h.ctx, job);

    expect(conversation(h.db).unreplyable_at).toBeFalsy();
    expect(conversation(h.db).needs_human_reason).toMatch(/^The reply could not be sent/);
  });

  it("an inbound message in a sponsored chat is stored, not drafted and not held", async () => {
    const h = harness();
    h.linkedin.chatInfo.set("chat_1", { replyable: false, reason: "sponsored" });

    await handleInboundMessage(h.ctx, h.queues, inboundJob("Exclusive offer for leaders like you"));

    expect(h.db.rows("messages").filter((m) => m.direction === "inbound")).toHaveLength(1);
    expect(h.db.rows("reply_drafts")).toHaveLength(0);
    expect(conversation(h.db).needs_human).not.toBe(true);
    expect(conversation(h.db).unreplyable_at).toBeTruthy();
    expect(classifyMock).not.toHaveBeenCalled();
  });

  it("a later message in a chat already known to take no reply is stored and nothing more", async () => {
    const h = harness();
    h.linkedin.chatInfo.set("chat_1", { replyable: false, reason: "sponsored" });
    await handleInboundMessage(h.ctx, h.queues, inboundJob("Exclusive offer for leaders like you"));
    // Asked again it would say yes; the stored mark is what decides.
    h.linkedin.chatInfo.delete("chat_1");
    classifyMock.mockClear();

    await handleInboundMessage(h.ctx, h.queues, inboundJob("Last chance for this offer", "msg_2"));

    expect(h.db.rows("messages").filter((m) => m.direction === "inbound")).toHaveLength(2);
    expect(h.db.rows("reply_drafts")).toHaveLength(0);
    expect(conversation(h.db).needs_human).not.toBe(true);
    expect(classifyMock).not.toHaveBeenCalled();
  });

  it("a chat we already wrote in is never asked about", async () => {
    const h = harness();
    await handleInboundMessage(h.ctx, h.queues, inboundJob("Sounds interesting"));
    const spy = vi.spyOn(h.linkedin, "getChatInfo");
    h.db.seed("messages", [
      { id: "m-out", workspace_id: WORKSPACE, conversation_id: conversation(h.db).id, direction: "outbound", source: "agent", body: "Hi", created_at: NOW.toISOString() },
    ]);

    await handleInboundMessage(h.ctx, h.queues, inboundJob("One more thing", "msg_2"));

    expect(spy).not.toHaveBeenCalled();
  });
});

describe("who wrote a sent reply (audit 14 Dec 2026)", () => {
  it("stores the rep's own words as theirs and an approved draft as the agent's", async () => {
    const { db, ctx, queues, log } = harness();
    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));
    await runLinkedInAction(ctx, replyJobs(log)[0]!.data as never);
    expect(db.rows("messages").find((m) => m.direction === "outbound")?.source).toBe("agent");

    db.seed("reply_drafts", [
      {
        id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
        workspace_id: WORKSPACE,
        conversation_id: conversation(db).id,
        body: "Typed by me.",
        prompt_version: MANUAL_PROMPT_VERSION,
        status: "approved",
        resolved_by: USER,
        in_reply_to: null,
        created_at: NOW.toISOString(),
      },
    ]);
    // Past the minimum gap between two messages from one account.
    vi.setSystemTime(new Date(NOW.getTime() + 30 * 60_000));
    await runLinkedInAction(ctx, {
      kind: "reply",
      workspaceId: WORKSPACE,
      conversationId: conversation(db).id as string,
      draftId: "ffffffff-ffff-4fff-8fff-ffffffffffff",
    });

    const typed = db.rows("messages").find((m) => m.body === "Typed by me.");
    expect(typed?.source).toBe("human");
    expect(typed?.direction).toBe("outbound");
    expect(typed?.approved_by).toBe(USER);
  });
});

describe("the operator's kill switch and replies", () => {
  it("holds an autopilot reply until outreach resumes", async () => {
    // Rule 59: read on the send path every message takes. A reply nobody
    // approved is the agent writing on its own, so it waits.
    const { db, ctx, queues, log, linkedin } = harness();
    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));
    db.seed("platform_settings", [{ id: true, outreach_paused_at: NOW.toISOString(), outreach_paused_reason: "incident" }]);

    const job = replyJobs(log)[0]!.data as { kind: "reply"; workspaceId: string; conversationId: string; draftId: string };
    const refused = await runLinkedInAction(ctx, job).catch((err: unknown) => err);

    expect(refused).toBeInstanceOf(RescheduleError);
    expect((refused as RescheduleError).reason).toMatch(/^outreach_paused/);
    expect(linkedin.sentMessages).toHaveLength(0);
    expect(db.rows("reply_drafts")[0]?.status).toBe("approved");
  });
});

describe("a reply a person approved during a pause", () => {
  it("still goes: a human answering a human is not outreach (migration 0041)", async () => {
    const { db, ctx, queues, log, linkedin } = harness();
    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));
    db.seed("platform_settings", [{ id: true, outreach_paused_at: NOW.toISOString(), outreach_paused_reason: "incident" }]);
    const draft = db.rows("reply_drafts")[0]!;
    draft.resolved_by = "rep-user";

    const job = replyJobs(log)[0]!.data as { kind: "reply"; workspaceId: string; conversationId: string; draftId: string };
    await runLinkedInAction(ctx, job);

    expect(linkedin.sentMessages).toHaveLength(1);
  });
});

describe("a sent message and its conversation", () => {
  it("remembers the chat it opened and when it last moved", async () => {
    /*
     * Starting a chat returned `message_id ?? chat_id` as one id, so the
     * conversation never learned its chat: every later message opened a new
     * one by attendee. And `last_message_at` moved only on inbound messages.
     */
    const { db, ctx, queues, log } = harness();
    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));
    db.find("conversations", { id: conversation(db).id as string })!.provider_chat_id = null;
    const job = replyJobs(log)[0]!.data as { kind: "reply"; workspaceId: string; conversationId: string; draftId: string };

    await runLinkedInAction(ctx, job);

    expect(conversation(db).provider_chat_id).toBe("chat_prov_jane");
    expect(conversation(db).last_message_at).toBe(NOW.toISOString());
  });

  it("moves to the new chat when the stored one was gone after a reconnect", async () => {
    // The provider opens a fresh chat when the stored one belonged to the
    // account the rep had before reconnecting; keeping the dead id would send
    // every later message into it.
    const { db, ctx, queues, log, linkedin } = harness();
    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));
    db.find("conversations", { id: conversation(db).id as string })!.provider_chat_id = "chat_from_old_account";
    vi.spyOn(linkedin, "sendMessage").mockResolvedValue({ ok: true, providerId: "m1", chatId: "chat_new" });
    const job = replyJobs(log)[0]!.data as { kind: "reply"; workspaceId: string; conversationId: string; draftId: string };

    await runLinkedInAction(ctx, job);

    expect(conversation(db).provider_chat_id).toBe("chat_new");
  });
});

describe("a webhook delivery that was accepted", () => {
  it("is written down, so the check can say replies are arriving", async () => {
    // Only refusals were stamped, so a webhook that had worked for weeks read
    // as "never called", and an old refusal stayed the last word (rule 46).
    const { db, ctx, queues } = harness();
    await createServer(ctx, queues).request("/webhooks/unipile/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify([
        { providerMessageId: "m-9", providerChatId: "c", providerAccountId: "acct_1", fromProviderId: "prov_jane", text: "hi", receivedAt: NOW.toISOString() },
      ]),
    });

    const beat = db.find("worker_heartbeats", { name: MESSAGE_WEBHOOK_BEAT });
    expect((beat?.detail as { ok?: boolean })?.ok).toBe(true);
    const { checks } = await runDiagnostics(ctx, { workspaceId: WORKSPACE, userId: USER });
    expect(checks.find((c) => c.key === "webhook-deliveries")?.state).toBe("ok");
  });
});

describe("who a reply is from", () => {
  it("is the prospect on the other side of our own chat, even when the sender id does not match", async () => {
    // Matched only by sender id, a reply whose sender came back in another
    // form matched nobody and was dropped without a trace.
    const { db, ctx, queues } = harness();
    db.seed("conversations", [
      { id: "conv-1", workspace_id: WORKSPACE, prospect_id: PROSPECT, linkedin_account_id: ACCOUNT, campaign_id: CAMPAIGN, provider_chat_id: "chat_1" },
    ]);

    await handleInboundMessage(ctx, queues, { ...inboundJob("Sounds interesting"), fromProviderId: "some-other-form-of-jane" });

    const stored = db.rows("messages").filter((m) => m.direction === "inbound");
    expect(stored).toHaveLength(1);
    expect(stored[0]!.conversation_id).toBe("conv-1");
  });

  it("is counted when it matches nobody, so a dropped reply is never silent", async () => {
    const { db, ctx, queues } = harness();

    await handleInboundMessage(ctx, queues, { ...inboundJob("hi"), fromProviderId: "stranger", providerChatId: "chat_x" });

    expect(db.rows("messages").filter((m) => m.direction === "inbound")).toHaveLength(0);
    expect(db.rows("events").filter((e) => e.name === "inbound.unmatched")).toHaveLength(1);
  });
});

describe("somebody who wrote to the rep first (16 Nov 2026)", () => {
  /*
   * A message from somebody this product never wrote to was counted and
   * dropped. A NEW conversation is now taken on and answered the way the
   * workspace said replies are handled; a thread the rep already had is not.
   */
  function read(overrides: Record<string, unknown> = {}) {
    return {
      theirSituation: [],
      toolsTheyUse: [],
      problemStatus: "unclear",
      lastMessageMeans: "They want to talk.",
      askedForNextStep: false,
      language: "English",
      conversationState: "open",
      theirAgenda: "unclear",
      whatTheyWant: "To talk.",
      bestNextMove: "Answer them.",
      ...overrides,
    };
  }
  const job = (text: string) => ({ ...inboundJob(text, "msg_new"), fromProviderId: "prov_new", providerChatId: "chat_new" });

  const launch = (db: FakeDb) => {
    db.rows("campaigns")[0]!.launched_at = NOW.toISOString();
  };

  it("takes on nobody, and answers nothing on its own, in a workspace that never launched (Palma, 20 Nov)", async () => {
    const { db, ctx, queues, log, linkedin } = harness();
    db.rows("workspaces")[0]!.onboarding = { autonomy: "autonomous" };
    linkedin.chatHistory.set("chat_new", [{ providerMessageId: "msg_new", fromMe: false, text: "Hi", sentAt: NOW.toISOString() }]);
    await handleInboundMessage(ctx, queues, job("Hi Terry, are you taking clients?"));
    expect(db.rows("prospects").some((p) => p.provider_id === "prov_new")).toBe(false);
    expect(replyJobs(log)).toHaveLength(0);
    expect(db.rows("events").find((e) => e.name === "inbound.unmatched")?.payload).toMatchObject({ why: "nothing launched" });
  });

  it("holds a reply to somebody already on file when nothing was ever launched, whatever setup said", async () => {
    const { db, ctx, queues, log, linkedin } = harness();
    db.rows("workspaces")[0]!.onboarding = { autonomy: "autonomous" };
    db.seed("prospects", [{ id: "p-new", workspace_id: WORKSPACE, provider_id: "prov_new", first_name: "Rob", do_not_contact: false }]);
    linkedin.chatOthers.set("chat_new", 1);
    await handleInboundMessage(ctx, queues, job("Thanks for the reply"));
    expect(db.rows("reply_drafts")[0]?.status).toBe("pending");
    expect(replyJobs(log)).toHaveLength(0);
  });

  it("never pitches, links or books somebody who wrote first, and tells the owner by email", async () => {
    const { db, ctx, queues, linkedin } = harness();
    launch(db);
    db.rows("workspaces")[0]!.onboarding = { autonomy: "autonomous" };
    const sent: Array<{ to: string; subject: string; text: string }> = [];
    (ctx as unknown as { email: unknown }).email = { send: async (m: { to: string; subject: string; text: string }) => { sent.push(m); return { id: "e1" }; } };
    linkedin.chatHistory.set("chat_new", [{ providerMessageId: "msg_new", fromMe: false, text: "Can we book a call?", sentAt: NOW.toISOString() }]);
    readMock.mockResolvedValue(read({ theirAgenda: "evaluating_our_offer", askedForNextStep: true }));
    await handleInboundMessage(ctx, queues, job("Saw your profile, can we book a call?"));
    const move = (draftMock.mock.calls[0]![1] as { move: { pitch: boolean; link: boolean; slots: boolean } }).move;
    expect(move).toMatchObject({ pitch: false, link: false, slots: false });
    expect(sent.some((m) => m.to === "rep@acme.test" && m.subject.startsWith("New LinkedIn message from"))).toBe(true);
  });

  it("leaves a recruiter who wrote first: no draft, no hold, no email (rule 77, New York Life)", async () => {
    const { db, ctx, queues, log, linkedin } = harness();
    launch(db);
    const sent: Array<{ to: string }> = [];
    (ctx as unknown as { email: unknown }).email = { send: async (m: { to: string }) => { sent.push(m); return { id: "e1" }; } };
    const opening = "Hi Anita, I came across your profile and think you'd be a good match for our team. We have some career opportunities.";
    linkedin.chatHistory.set("chat_new", [{ providerMessageId: "msg_new", fromMe: false, text: opening, sentAt: NOW.toISOString() }]);
    classifyMock.mockResolvedValue(classification({ intent: "interested" }));
    await handleInboundMessage(ctx, queues, job(opening));
    expect(draftMock).not.toHaveBeenCalled();
    expect(replyJobs(log)).toHaveLength(0);
    expect(sent).toHaveLength(0);
    expect(db.rows("events").some((e) => e.name === "reply.solicitation_left")).toBe(true);
  });

  it("leaves a stranger the classifier calls a solicitation, whatever its words", async () => {
    const { db, ctx, queues, log, linkedin } = harness();
    launch(db);
    const sent: Array<{ to: string }> = [];
    (ctx as unknown as { email: unknown }).email = { send: async (m: { to: string }) => { sent.push(m); return { id: "e1" }; } };
    linkedin.chatHistory.set("chat_new", [{ providerMessageId: "msg_new", fromMe: false, text: "Hows Friday looking, Anita?", sentAt: NOW.toISOString() }]);
    classifyMock.mockResolvedValue({ ...classification({ intent: "interested" }), solicitation: true });
    await handleInboundMessage(ctx, queues, job("Hows Friday looking, Anita?"));
    expect(draftMock).not.toHaveBeenCalled();
    expect(replyJobs(log)).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it("leaves a stranger whose read says they are selling to the rep", async () => {
    const { db, ctx, queues, log, linkedin } = harness();
    launch(db);
    linkedin.chatHistory.set("chat_new", [{ providerMessageId: "msg_new", fromMe: false, text: "Quick call this week?", sentAt: NOW.toISOString() }]);
    readMock.mockResolvedValue(read({ theirAgenda: "selling_to_us" }));
    await handleInboundMessage(ctx, queues, job("Quick call this week?"));
    expect(draftMock).not.toHaveBeenCalled();
    expect(replyJobs(log)).toHaveLength(0);
    expect(db.rows("reply_drafts")).toHaveLength(0);
  });

  it("takes on a new conversation, writes the person down and answers on autopilot", async () => {
    const { db, ctx, queues, log, linkedin } = harness();
    launch(db);
    db.rows("workspaces")[0]!.onboarding = { autonomy: "autonomous" };
    linkedin.chatHistory.set("chat_new", [
      { providerMessageId: "msg_new", fromMe: false, text: "Hi, saw your profile", sentAt: NOW.toISOString() },
    ]);

    await handleInboundMessage(ctx, queues, job("Hi, saw your profile. Are you taking new clients?"));

    const person = db.rows("prospects").find((p) => p.provider_id === "prov_new");
    expect(person).toBeTruthy();
    expect(db.rows("events").filter((e) => e.name === "inbound.adopted")).toHaveLength(1);
    expect(db.rows("events").filter((e) => e.name === "inbound.unmatched")).toHaveLength(0);
    expect(db.rows("reply_drafts")[0]?.status).toBe("approved");
    expect(replyJobs(log)).toHaveLength(1);
  });

  it("drafts it for a person when the workspace did not choose to let Nora run it", async () => {
    const { db, ctx, queues, log, linkedin } = harness();
    launch(db);
    linkedin.chatHistory.set("chat_new", [
      { providerMessageId: "msg_new", fromMe: false, text: "Hi", sentAt: NOW.toISOString() },
    ]);

    await handleInboundMessage(ctx, queues, job("Hi there"));

    expect(db.rows("reply_drafts")[0]?.status).toBe("pending");
    expect(conversation(db).needs_human).toBe(true);
    expect(replyJobs(log)).toHaveLength(0);
  });

  it("never takes on a group conversation, and holds a new message in one already on file", async () => {
    {
      const { db, ctx, queues, linkedin } = harness();
      launch(db);
      db.rows("workspaces")[0]!.onboarding = { autonomy: "autonomous" };
      linkedin.chatHistory.set("chat_new", [{ providerMessageId: "msg_new", fromMe: false, text: "@All", sentAt: NOW.toISOString() }]);
      linkedin.chatOthers.set("chat_new", 2);
      await handleInboundMessage(ctx, queues, job("Hey guys did you see this? @All"));
      expect(db.rows("prospects").some((p) => p.provider_id === "prov_new")).toBe(false);
      expect(db.rows("reply_drafts")).toHaveLength(0);
    }
    {
      const { db, ctx, queues, linkedin, log } = harness();
      launch(db);
      db.rows("workspaces")[0]!.onboarding = { autonomy: "autonomous" };
      db.seed("prospects", [{ id: "p-new", workspace_id: WORKSPACE, provider_id: "prov_new", first_name: "Ann", do_not_contact: false }]);
      linkedin.chatOthers.set("chat_new", 2);
      await handleInboundMessage(ctx, queues, job("did you guys connect?"));
      expect(db.rows("reply_drafts")[0]?.status).toBe("pending");
      expect(replyJobs(log)).toHaveLength(0);
    }
  });

  it("never takes on a thread the rep already had, or one they wrote in by hand", async () => {
    for (const history of [
      [{ providerMessageId: "old", fromMe: false, text: "Long time", sentAt: new Date(NOW.getTime() - 200 * 86_400_000).toISOString() }],
      [
        { providerMessageId: "msg_new", fromMe: false, text: "Hi", sentAt: NOW.toISOString() },
        { providerMessageId: "mine", fromMe: true, text: "Hey!", sentAt: NOW.toISOString() },
      ],
      [],
    ]) {
      const { db, ctx, queues, linkedin } = harness();
      launch(db);
      db.rows("workspaces")[0]!.onboarding = { autonomy: "autonomous" };
      linkedin.chatHistory.set("chat_new", history);

      await handleInboundMessage(ctx, queues, job("Hi"));

      expect(db.rows("prospects").some((p) => p.provider_id === "prov_new")).toBe(false);
      expect(db.rows("reply_drafts")).toHaveLength(0);
      expect(db.rows("events").filter((e) => e.name === "inbound.unmatched")).toHaveLength(1);
    }
  });

  it("records a chat turned down for good once, and stops asking the provider about it (audit 14 Dec 2026)", async () => {
    // The poll handed the same seven chats back every quarter of an hour: 37%
    // of all events, and a chat-history call to the provider every time.
    const { db, ctx, queues, linkedin } = harness();
    launch(db);
    linkedin.chatHistory.set("chat_new", [
      { providerMessageId: "msg_new", fromMe: false, text: "Hi", sentAt: NOW.toISOString() },
      { providerMessageId: "mine", fromMe: true, text: "Hey!", sentAt: NOW.toISOString() },
    ]);
    let historyReads = 0;
    const read = linkedin.getChatHistory.bind(linkedin);
    linkedin.getChatHistory = async (input) => {
      historyReads += 1;
      return read(input);
    };

    for (let poll = 0; poll < 4; poll++) await handleInboundMessage(ctx, queues, job("Hi"));

    const rows = db.rows("events").filter((e) => e.name === "inbound.unmatched");
    expect(rows).toHaveLength(1);
    expect(rows[0]!.payload).toMatchObject({ why: "the rep has written in it" });
    // An opaque key, never the provider's chat id (rule 15).
    expect(JSON.stringify(rows[0]!.payload)).not.toContain("chat_new");
    expect(historyReads).toBe(1);
  });

  it("asks again about a chat turned down for a reason that can change, and records only a change", async () => {
    const { db, ctx, queues, linkedin } = harness();
    linkedin.chatHistory.set("chat_new", [{ providerMessageId: "msg_new", fromMe: false, text: "Hi", sentAt: NOW.toISOString() }]);
    // Never launched: not taken on, and that can change.
    await handleInboundMessage(ctx, queues, job("Hi"));
    await handleInboundMessage(ctx, queues, job("Hi"));
    expect(db.rows("events").filter((e) => e.name === "inbound.unmatched")).toHaveLength(1);
    // Launched since: the same chat is taken on.
    launch(db);
    db.rows("workspaces")[0]!.onboarding = { autonomy: "autonomous" };
    linkedin.chatOthers.set("chat_new", 1);
    await handleInboundMessage(ctx, queues, job("Hi"));
    expect(db.rows("prospects").some((p) => p.provider_id === "prov_new")).toBe(true);
  });

  it("answers a recruiter about the rep with no pitch, and gives the way to book when they asked", async () => {
    const { db, ctx, queues } = harness();
    db.seed("profiles", [{ id: USER, email: "rep@acme.test", full_name: "Rep Person", timezone: "UTC", bio: null, booking_url: "https://cal.com/rep" }]);
    readMock.mockResolvedValue(read({ theirAgenda: "hiring_us", askedForNextStep: true }));

    await handleInboundMessage(
      ctx,
      queues,
      inboundJob("I see you are open to work. Lets schedule a zoom call about your background."),
    );

    const move = (draftMock.mock.calls[0]![1] as { move: { pitch: boolean; link: boolean; guidance: string } }).move;
    expect(move.pitch).toBe(false);
    expect(move.link).toBe(true);
    expect(move.guidance).toContain("about the rep");
    // Not counted as interest in the campaign's offer.
    expect(db.rows("campaign_prospects")[0]?.status).not.toBe("positive");
  });

  it("sends somebody selling to us no link, and holds a friend's message for the rep", async () => {
    {
      const { ctx, queues } = harness();
      readMock.mockResolvedValue(read({ theirAgenda: "selling_to_us", askedForNextStep: true }));
      await handleInboundMessage(ctx, queues, inboundJob("We do SEO, can we book a call?"));
      const move = (draftMock.mock.calls.at(-1)![1] as { move: { pitch: boolean; link: boolean } }).move;
      expect(move).toMatchObject({ pitch: false, link: false });
    }
    {
      const { db, ctx, queues, log } = harness();
      readMock.mockResolvedValue(read({ theirAgenda: "personal" }));
      await handleInboundMessage(ctx, queues, inboundJob("Hey, how was the trip?"));
      expect(db.rows("reply_drafts")[0]?.status).toBe("pending");
      expect(String(conversation(db).needs_human_reason)).toContain("already know");
      expect(replyJobs(log)).toHaveLength(0);
    }
  });
});

describe("a reply to the last message of a sequence", () => {
  /*
   * Maintenance closes a row once its last step has gone out. The reply that
   * last step was written to get then found no open row, was answered under
   * no campaign (the schema's approval mode and meeting goal, no agent, no
   * brand) and never reached the funnel.
   */
  function completed(db: FakeDb, overrides: Record<string, unknown> = {}) {
    Object.assign(db.find("campaign_prospects", { id: CP })!, {
      status: "closed",
      status_reason: "sequence completed",
      closed_at: "2026-09-08T03:00:00.000Z",
      last_step_sent: 1,
      ...overrides,
    });
    db.seed("conversations", [
      { id: "conv-1", workspace_id: WORKSPACE, prospect_id: PROSPECT, linkedin_account_id: ACCOUNT, campaign_id: CAMPAIGN, provider_chat_id: "chat_1" },
    ]);
  }

  it("is answered under its campaign and moves the row on", async () => {
    const { db, ctx, queues, log } = harness();
    completed(db);

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    // The campaign's own autopilot, not the schema's approval default.
    expect(db.rows("reply_drafts")[0]?.status).toBe("approved");
    expect(replyJobs(log)).toHaveLength(1);
    const row = db.find("campaign_prospects", { id: CP })!;
    expect(row.status).toBe("positive");
    expect(row.replied_at).toBeTruthy();
    expect(row.closed_at).toBeNull();
  });

  it("reopens a sequence that ended because it had gone quiet (rule 83)", async () => {
    const { db, ctx, queues } = harness();
    completed(db, { status_reason: SEQUENCE_WENT_QUIET });

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(db.find("campaign_prospects", { id: CP })!.status).toBe("positive");
  });

  it("never reopens a row closed for any other reason", async () => {
    for (const reason of ["already contacted on another campaign", "excluded: Northwind", "invitation expired"]) {
      const { db, ctx, queues } = harness();
      completed(db, { status_reason: reason });

      await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

      expect(db.find("campaign_prospects", { id: CP })!.status).toBe("closed");
      expect(db.find("campaign_prospects", { id: CP })!.status_reason).toBe(reason);
    }
  });

  it("never reopens anything for somebody on the do-not-contact list", async () => {
    const { db, ctx, queues } = harness();
    completed(db);
    db.find("prospects", { id: PROSPECT })!.do_not_contact = true;

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(db.find("campaign_prospects", { id: CP })!.status).toBe("closed");
  });

  it("never reopens an opted-out row", async () => {
    const { db, ctx, queues } = harness();
    completed(db, { status: "opted_out", status_reason: "opt-out phrase detected" });

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting"));

    expect(db.find("campaign_prospects", { id: CP })!.status).toBe("opted_out");
  });
});

describe("a rep with their own scheduling link", () => {
  /*
   * The calendar this product owns cannot see a diary kept on Calendly
   * (rule 18). Handed both, the agent offered our times beside the rep's
   * link, and an acceptance was booked on a calendar blind to the meeting
   * already sitting at that hour.
   */
  const SLOT = "2026-09-10T10:00:00.000Z";

  it("offers no built-in times", async () => {
    const { db, ctx, queues } = harness();
    db.find("profiles", { id: USER })!.booking_url = "https://cal.test/rep";
    db.find("campaigns", { id: CAMPAIGN })!.reply_mode = "approval";

    await handleInboundMessage(ctx, queues, inboundJob("Sounds interesting, when are you free?"));

    const input = draftMock.mock.calls[0]![1] as { availableSlots: string[] };
    expect(input.availableSlots).toEqual([]);
  });

  it("books nothing on our calendar when they accept a time", async () => {
    const { db, ctx, queues } = harness();
    (ctx.env as Record<string, unknown>).CALENDAR_PROVIDER = "own";
    db.find("profiles", { id: USER })!.booking_url = "https://cal.test/rep";
    db.seed("conversations", [
      { id: "conv-1", workspace_id: WORKSPACE, prospect_id: PROSPECT, linkedin_account_id: ACCOUNT, campaign_id: CAMPAIGN, needs_human: false, provider_chat_id: "chat_1" },
    ]);
    db.seed("reply_drafts", [
      { workspace_id: WORKSPACE, conversation_id: "conv-1", proposes_meeting: true, proposed_slots: [SLOT], status: "sent", body: "Would Thursday at 10 work?", created_at: "2026-09-08T10:00:00.000Z" },
    ]);

    await handleInboundMessage(ctx, queues, inboundJob("Thursday at 10 works"));

    expect(db.rows("meetings")).toHaveLength(0);
  });

  it("still books on our calendar for a rep without one", async () => {
    const { db, ctx, queues } = harness();
    (ctx.env as Record<string, unknown>).CALENDAR_PROVIDER = "own";
    db.seed("conversations", [
      { id: "conv-1", workspace_id: WORKSPACE, prospect_id: PROSPECT, linkedin_account_id: ACCOUNT, campaign_id: CAMPAIGN, needs_human: false, provider_chat_id: "chat_1" },
    ]);
    db.seed("reply_drafts", [
      { workspace_id: WORKSPACE, conversation_id: "conv-1", proposes_meeting: true, proposed_slots: [SLOT], status: "sent", body: "Would Thursday at 10 work?", created_at: "2026-09-08T10:00:00.000Z" },
    ]);

    await handleInboundMessage(ctx, queues, inboundJob("Thursday at 10 works"));

    expect(db.rows("meetings")).toHaveLength(1);
  });
});

describe("a reply written from the whole conversation", () => {
  // Muhammad, on a live campaign: he said Odoo holds the documents, answered
  // "Yes" to our question about it, and was pitched the solved problem with a
  // booking link.
  const ourQuestion = "Good to know. Is Odoo already hosting your onboarding docs for the franchise and acquisition deals?";

  async function afterOurQuestion(read?: Record<string, unknown>) {
    const h = harness();
    await handleInboundMessage(h.ctx, h.queues, inboundJob("No we are working on odoo"));
    h.db.seed("messages", [
      {
        id: "out-question",
        workspace_id: WORKSPACE,
        conversation_id: conversation(h.db).id,
        direction: "outbound",
        source: "agent",
        body: ourQuestion,
        created_at: new Date(NOW.getTime() + 60_000).toISOString(),
      },
    ]);
    vi.setSystemTime(new Date(NOW.getTime() + 120_000));
    if (read) readMock.mockResolvedValue(read);
    draftMock.mockClear();
    await handleInboundMessage(h.ctx, h.queues, { ...inboundJob("Yes", "msg_2"), receivedAt: new Date(NOW.getTime() + 120_000).toISOString() });
    return { ...h, input: draftMock.mock.calls.at(-1)?.[1] as Record<string, any> };
  }

  it("never pitches or sends a link for a one-word answer to a question that offered nothing", async () => {
    const { input } = await afterOurQuestion();
    expect(input.move).toMatchObject({ pitch: false, link: false, slots: false });
    expect(input.rules.bookingLink).toBeUndefined();
    expect(input.history.at(-1).text).toBe(ourQuestion);
  });

  it("hands the writer what the conversation says, and holds the pitch when the problem is already solved", async () => {
    const read = {
      theirSituation: ["Their onboarding documents live in Odoo"],
      toolsTheyUse: [{ name: "Odoo", whatItCovers: "An ERP suite with documents and CRM.", whereItFallsShort: null }],
      problemStatus: "already_solved",
      lastMessageMeans: "Odoo already hosts the documents.",
      askedForNextStep: false,
      language: "English",
      conversationState: "open",
      bestNextMove: "Ask what still takes manual work around Odoo.",
    };
    const { input } = await afterOurQuestion(read);
    expect(input.read).toEqual(read);
    expect(input.move).toMatchObject({ pitch: false, link: false });
    expect(input.move.guidance).toMatch(/already handled/);
  });
});

describe("the history a reply is written from", () => {
  it("is the latest forty messages, in order, not the oldest", async () => {
    const h = harness();
    await handleInboundMessage(h.ctx, h.queues, inboundJob("Hello"));
    const conv = conversation(h.db).id;
    h.db.seed(
      "messages",
      Array.from({ length: 50 }, (_, i) => ({
        id: `old-${i}`,
        workspace_id: WORKSPACE,
        conversation_id: conv,
        direction: i % 2 ? "inbound" : "outbound",
        source: "agent",
        body: `turn ${i}`,
        created_at: new Date(NOW.getTime() + (i + 1) * 60_000).toISOString(),
      })),
    );
    vi.setSystemTime(new Date(NOW.getTime() + 3 * 3_600_000));
    draftMock.mockClear();
    await handleInboundMessage(h.ctx, h.queues, { ...inboundJob("And one more thing", "msg_9"), receivedAt: new Date(NOW.getTime() + 3 * 3_600_000).toISOString() });
    const history = (draftMock.mock.calls.at(-1)?.[1] as { history: Array<{ text: string }> }).history;
    expect(history.at(-1)?.text).toBe("turn 49");
    expect(history.map((t) => t.text)).not.toContain("turn 0");
  });
});

describe("a burst of messages from one prospect", () => {
  // "I'm not sure", then "what you mean" eight seconds later: each was answered
  // on its own, minutes apart, and one prospect was asked the same question
  // three times while he had already moved on.
  it("answers only the latest: an older message with a newer one after it gets no draft", async () => {
    const h = harness();
    await handleInboundMessage(h.ctx, h.queues, inboundJob("Hello"));
    const conv = conversation(h.db).id;
    h.db.seed("messages", [
      {
        id: "newer",
        workspace_id: WORKSPACE,
        conversation_id: conv,
        direction: "inbound",
        source: "human",
        body: "what you mean",
        provider_message_id: "msg_newer",
        sent_at: new Date(NOW.getTime() + 120_000).toISOString(),
        created_at: new Date(NOW.getTime() + 120_000).toISOString(),
      },
    ]);
    draftMock.mockClear();
    await handleInboundMessage(h.ctx, h.queues, { ...inboundJob("I'm not sure", "msg_older"), receivedAt: new Date(NOW.getTime() + 60_000).toISOString() });
    expect(draftMock).not.toHaveBeenCalled();
    expect(h.db.rows("events").some((e) => e.name === "reply.superseded")).toBe(true);
  });

  it("waits a moment before an automatic reply leaves, and drops it if they wrote again", async () => {
    const h = harness();
    await handleInboundMessage(h.ctx, h.queues, inboundJob("Sounds interesting"));
    const job = replyJobs(h.log)[0]!;
    const draft = h.db.rows("reply_drafts")[0]!;
    expect(draft.status).toBe("approved");
    h.db.seed("messages", [
      {
        id: "later",
        workspace_id: WORKSPACE,
        conversation_id: conversation(h.db).id,
        direction: "inbound",
        source: "human",
        body: "Actually, one more thing",
        provider_message_id: "msg_later",
        sent_at: new Date(NOW.getTime() + 30_000).toISOString(),
        created_at: new Date(NOW.getTime() + 30_000).toISOString(),
      },
    ]);
    await runLinkedInAction(h.ctx, job.data as never);
    expect(h.linkedin.sentMessages).toHaveLength(0);
    expect(h.db.rows("reply_drafts")[0]?.status).toBe("superseded");
  });

  it("still sends a reply a person approved, as they approved it", async () => {
    const h = harness();
    await handleInboundMessage(h.ctx, h.queues, inboundJob("Sounds interesting"));
    const job = replyJobs(h.log)[0]!;
    h.db.rows("reply_drafts")[0]!.resolved_by = USER;
    h.db.seed("messages", [
      {
        id: "later",
        workspace_id: WORKSPACE,
        conversation_id: conversation(h.db).id,
        direction: "inbound",
        source: "human",
        body: "Actually, one more thing",
        provider_message_id: "msg_later",
        sent_at: new Date(NOW.getTime() + 30_000).toISOString(),
        created_at: new Date(NOW.getTime() + 30_000).toISOString(),
      },
    ]);
    await runLinkedInAction(h.ctx, job.data as never);
    expect(h.linkedin.sentMessages).toHaveLength(1);
  });
});

/*
 * Freelancer, 22 Nov 2026: a recruiter on a campaign asked for the rep's
 * resume and was told "I've attached my resume here", then "Sending it again
 * here", and nothing was ever attached. Nora cannot send a file, so a request
 * for one is the rep's, the owner is emailed why, and the conversation waits
 * for them from then on.
 */
describe("a prospect asking for a file Nora cannot send", () => {
  const hiringRead = {
    theirSituation: [],
    toolsTheyUse: [],
    problemStatus: "unclear",
    lastMessageMeans: "They want the rep's resume.",
    askedForNextStep: false,
    language: "English",
    conversationState: "open",
    theirAgenda: "hiring_us",
    whatTheyWant: "The rep's resume.",
    bestNextMove: "Send it.",
  };
  const withEmail = (ctx: WorkerContext) => {
    const sent: Array<{ to: string; subject: string; text: string }> = [];
    (ctx as unknown as { email: unknown }).email = {
      send: async (m: { to: string; subject: string; text: string }) => {
        sent.push(m);
        return { id: `e${sent.length}` };
      },
    };
    return sent;
  };

  it("is held for the rep on autopilot, never sent, and the owner is emailed why", async () => {
    const { db, ctx, queues, log } = harness();
    const sent = withEmail(ctx);
    readMock.mockResolvedValue(hiringRead);
    draftMock.mockResolvedValue(draft("Thanks Erica, I will get that to you."));

    await handleInboundMessage(ctx, queues, inboundJob("Can you please share a copy of your resume?"));

    expect(db.rows("reply_drafts")[0]?.status).toBe("pending");
    expect(replyJobs(log)).toHaveLength(0);
    expect(conversation(db).needs_human).toBe(true);
    expect(String(conversation(db).needs_human_reason)).toContain("resume");
    const mail = sent.find((m) => m.to === "rep@acme.test");
    expect(mail?.subject).toContain("is waiting for your reply");
    expect(mail?.text).toContain("resume");
  });

  it("keeps waiting for the rep: the next message in that conversation is not answered either", async () => {
    const { db, ctx, queues, log } = harness();
    const sent = withEmail(ctx);
    readMock.mockResolvedValue(hiringRead);
    await handleInboundMessage(ctx, queues, inboundJob("Please share your resume here."));
    expect(replyJobs(log)).toHaveLength(0);

    // A later message that asks nothing Nora cannot answer is still not Nora's.
    vi.setSystemTime(new Date(NOW.getTime() + 60_000));
    readMock.mockResolvedValue({ ...hiringRead, theirAgenda: "evaluating_our_offer" });
    await handleInboundMessage(ctx, queues, {
      ...inboundJob("Also, how does the sync work?", "msg_2"),
      receivedAt: new Date(NOW.getTime() + 60_000).toISOString(),
    });

    expect(replyJobs(log)).toHaveLength(0);
    expect(db.rows("reply_drafts").filter((d) => d.status === "approved")).toHaveLength(0);
    expect(String(conversation(db).needs_human_reason)).toContain("already waiting for you");

    // A third message says it once, with the reason that started the wait.
    vi.setSystemTime(new Date(NOW.getTime() + 120_000));
    await handleInboundMessage(ctx, queues, {
      ...inboundJob("And what does it cost?", "msg_3"),
      receivedAt: new Date(NOW.getTime() + 120_000).toISOString(),
    });
    const reason = String(conversation(db).needs_human_reason);
    expect(reason.match(/already waiting for you/g)).toHaveLength(1);
    expect(reason).toContain("resume");
    // Each reason is told, even inside the same six hours.
    expect(sent.filter((m) => m.subject.includes("is waiting for your reply"))).toHaveLength(2);
  });

  it("answers again once the rep has handled it", async () => {
    const { db, ctx, queues, log } = harness();
    readMock.mockResolvedValue(hiringRead);
    await handleInboundMessage(ctx, queues, inboundJob("Please share your resume here."));
    await clearHold(ctx.db, conversation(db).id as string, "reply");

    vi.setSystemTime(new Date(NOW.getTime() + 60_000));
    readMock.mockResolvedValue({ ...hiringRead, theirAgenda: "evaluating_our_offer" });
    await handleInboundMessage(ctx, queues, {
      ...inboundJob("Got it, thanks. How does the sync work?", "msg_2"),
      receivedAt: new Date(NOW.getTime() + 60_000).toISOString(),
    });
    expect(replyJobs(log)).toHaveLength(1);
  });

  it("holds a recruiter's question about the rep's own terms", async () => {
    const { db, ctx, queues, log } = harness();
    readMock.mockResolvedValue(hiringRead);
    draftMock.mockResolvedValue(draft("Thanks Erica, glad to hear it."));
    await handleInboundMessage(ctx, queues, inboundJob("Are you looking for contract or direct-hire/perm?"));
    expect(replyJobs(log)).toHaveLength(0);
    expect(String(conversation(db).needs_human_reason)).toContain("your own terms");
  });
});

describe("a message Nora leaves unanswered", () => {
  it("is still told to the owner, with why", async () => {
    const { ctx, queues, log } = harness();
    const sent: Array<{ to: string; subject: string; text: string }> = [];
    (ctx as unknown as { email: unknown }).email = {
      send: async (m: { to: string; subject: string; text: string }) => {
        sent.push(m);
        return { id: "e1" };
      },
    };
    classifyMock.mockResolvedValue(classification({ intent: "spam" }));
    await handleInboundMessage(ctx, queues, inboundJob("We do multifamily financing, can we set up a call?"));
    expect(draftMock).not.toHaveBeenCalled();
    expect(replyJobs(log)).toHaveLength(0);
    expect(sent.find((m) => m.to === "rep@acme.test")?.text).toContain("Nora did not reply");
  });
});

describe("a reaction or a closing thanks (ShyMarketing, Nov 2026)", () => {
  it("is not answered, and the owner is not emailed about it", async () => {
    const { ctx, queues, log } = harness();
    const sent: Array<{ to: string }> = [];
    (ctx as unknown as { email: unknown }).email = {
      send: async (m: { to: string }) => {
        sent.push(m);
        return { id: "e1" };
      },
    };
    classifyMock.mockResolvedValue(classification({ intent: "other" }));
    await handleInboundMessage(ctx, queues, inboundJob("Rob reacted 👍"));
    expect(draftMock).not.toHaveBeenCalled();
    expect(replyJobs(log)).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });
});
