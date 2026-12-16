import { describe, expect, it } from "vitest";
import { draftReply } from "../src/reply.js";
import { buildCampaign, personalizeInvites } from "../src/targeting.js";
import { reviseForVoice } from "../src/revise.js";
import { writeFirstMessage } from "../src/first-message.js";
import { keepsTemplate, writeFollowUps } from "../src/follow-ups.js";
import { writeComment } from "../src/comment.js";
import type { AgentContext } from "../src/client.js";
import type {
  BusinessProfile,
  CampaignPlan,
  CustomerProfile,
  ReplyClassification,
  RulesOfEngagement,
} from "@le/shared";

/*
 * Every writer checks its own output in code and rewrites once, told exactly
 * what was wrong (`voiceProblems`). These prove the check runs on the real
 * call path rather than only in the helper's own tests: a draft with a dash
 * and a feature list is sent back, and what comes back clean is what is kept.
 */

/** A context that answers each call with the next parse in the list. */
function scriptedCtx(parses: unknown[]) {
  const users: string[] = [];
  const systems: unknown[] = [];
  const ctx = {
    workspaceId: "w",
    client: {
      models: { writer: "w", classifier: "c" },
      complete: async (request: { user: string; system?: unknown }) => {
        users.push(request.user);
        systems.push(request.system);
        const parsed = parses[Math.min(users.length - 1, parses.length - 1)];
        return { usage: { inputTokens: 1, outputTokens: 1, cacheReadTokens: 0 }, refusal: null, incomplete: null, parsed };
      },
    },
    recordCall: async () => {},
  } as unknown as AgentContext;
  return { ctx, users, systems };
}

const business: BusinessProfile = {
  companyName: "Acme",
  oneLiner: "We answer missed calls for home service companies.",
  offering: "An answering service.",
  differentiators: [],
  proofPoints: [],
  competitors: [],
  pricingModel: "unknown",
  toneOfVoice: "plain",
  commonObjections: [],
};

const classification: ReplyClassification = {
  intent: "not_now",
  sentiment: "neutral",
  confidence: 0.9,
  optOut: false,
  needsHuman: false,
  needsHumanReason: null,
  mentionsPricing: false,
  mentionsLegalOrCompliance: false,
  asksForHuman: false,
  referralName: null,
  followUpAfterDays: null,
};

const rules: RulesOfEngagement = {
  mode: "autopilot",
  goal: "book a meeting",
  handOffOnPricing: true,
  handOffOnLegal: true,
  handOffOnHumanRequest: true,
  handOffOnNegative: true,
  minConfidence: 0.75,
  workingHours: { start: 9, end: 17, days: [1, 2, 3, 4, 5] },
  bookingLink: undefined,
};

// What a live prospect actually received, near enough: mirrored, dashed, a
// feature list.
const ROBOTIC =
  "Got it — you're answering leads the next day. Our system handles voice, website chat and SMS so nothing slips.";
const HUMAN = "Makes sense. What would the owner need to see before it's worth a look?";

const reply = (message: string) => ({ message, proposesMeeting: false, proposedSlots: [], usedKnowledge: [], unansweredQuestions: [] });

describe("the reply writer rewrites a draft that reads like a model", () => {
  it("sends the problems back and keeps the clean rewrite", async () => {
    const { ctx, users } = scriptedCtx([reply(ROBOTIC), reply(HUMAN)]);
    const out = await draftReply(ctx, {
      business,
      repName: "Rep",
      knowledge: [],
      history: [],
      message: "We're old school, when I convince the owner we can look at systems",
      classification,
      rules,
      availableSlots: [],
    });
    expect(users).toHaveLength(2);
    // The dash is tidied in code; what goes back is what tidying cannot fix.
    expect(users[1]).toMatch(/got it/);
    expect(users[1]).toMatch(/features/);
    expect(out.message).toBe(HUMAN);
    expect(out.voiceProblems).toEqual([]);
  });

  it("hands the writer the person's research and the confirmed services (rule 74)", async () => {
    const { ctx, users, systems } = scriptedCtx([reply(HUMAN)]);
    await draftReply(ctx, {
      business,
      repName: "Sam",
      knowledge: [],
      history: [],
      message: "What do you do exactly?",
      classification,
      rules,
      availableSlots: [],
      seller: { companyName: "Acme", oneLiner: "", services: ["After-hours answering for plumbers"], proof: [], whoWeServe: [], differentiators: [], pricing: "Not published", confirmed: true },
      research: {
        status: "done",
        profile: { headline: null, about: "We just hired our first female apprentice.", experience: [] },
        posts: [],
        company: null,
        companySite: null,
        hooks: [],
      },
    });
    expect(users[0]).toContain("first female apprentice");
    expect(JSON.stringify(systems[0])).toContain("After-hours answering for plumbers");
  });

  it("never lets an offer of a file nobody holds through (Freelancer, 22 Nov 2026)", async () => {
    const offer = "Thanks for offering to take a look. I can send my resume here.";
    const { ctx, users } = scriptedCtx([reply(offer), reply(offer)]);
    const out = await draftReply(ctx, {
      business,
      repName: "Rep",
      knowledge: [],
      history: [],
      message: "Happy to see if we have a fit for you.",
      classification,
      rules,
      availableSlots: [],
    });
    expect(users).toHaveLength(2);
    expect(users[1]).toMatch(/resume/);
    expect(out.voiceProblems.join(" ")).toMatch(/does not exist/);
  });

  it("sends back a selling question when the move allows no pitch (ShyMarketing, Nov 2026)", async () => {
    const sell = "That’s a strong referral base. Would having one predictable source beyond referrals be useful?";
    const { ctx, users } = scriptedCtx([reply(sell), reply(sell)]);
    const out = await draftReply(ctx, {
      business,
      repName: "Rep",
      knowledge: [],
      history: [],
      message: "Yes, north of 80% of my clients are referrals",
      classification,
      rules,
      availableSlots: [],
      move: { reply: true, pitch: false, link: false, slots: false, guidance: "Respond to what they said." },
    });
    expect(users).toHaveLength(2);
    expect(out.voiceProblems.join(" ")).toMatch(/selling question/);
  });

  it("does not spend a rewrite on a draft that is already fine", async () => {
    const { ctx, users } = scriptedCtx([reply(HUMAN)]);
    const out = await draftReply(ctx, {
      business,
      repName: "Rep",
      knowledge: [],
      history: [],
      message: "Not right now",
      classification,
      rules,
      availableSlots: [],
    });
    expect(users).toHaveLength(1);
    expect(out.voiceProblems).toEqual([]);
  });

  it("reports what is still wrong when the rewrite fails too", async () => {
    const { ctx } = scriptedCtx([reply(ROBOTIC), reply(ROBOTIC)]);
    const out = await draftReply(ctx, {
      business,
      repName: "Rep",
      knowledge: [],
      history: [],
      message: "We're old school",
      classification,
      rules,
      availableSlots: [],
    });
    expect(out.voiceProblems.length).toBeGreaterThan(0);
  });
});

const profile = {
  name: "Home service owners",
  summary: "Owners of plumbing and HVAC companies.",
  jobTitles: ["Owner"],
  seniority: ["Owner"],
  industries: ["Construction"],
  companySize: "1-10",
  geography: ["United States"],
  triggerEvents: [],
  pains: ["Missed calls."],
  valueProposition: "Every call answered.",
  whatTheyBuy: "An answering service.",
  insteadOfToday: "Voicemail.",
  salesNavFilters: {
    titles: ["Owner"],
    seniorities: ["Owner"],
    industries: ["Construction"],
    companyHeadcount: ["1-10"],
    geographies: ["United States"],
    keywords: [],
    excludeTitles: [],
  },
  hooks: ["a", "b", "c"],
  connectionNote: "note",
  followUps: [{ delayDays: 2, message: "one" }],
  priority: 1,
} as unknown as CustomerProfile;

function plan(firstStep: string): CampaignPlan {
  const steps = [
    { kind: "follow_up" as const, delayDays: 1, message: firstStep },
    { kind: "follow_up" as const, delayDays: 3, message: "Worth a look at how many calls go to voicemail after five?" },
  ];
  return {
    name: "Missed calls",
    connectionNote: "Hi {{first_name}}, I work with a few plumbing owners nearby. Would be good to connect.",
    variants: [
      { name: "A", angle: "a", painPoint: null, connectionNote: "Hi, would be good to connect.", steps: steps.map(({ delayDays, message }) => ({ delayDays, message })) },
      { name: "B", angle: "b", painPoint: null, connectionNote: "Hi, would be good to connect.", steps: steps.map(({ delayDays, message }) => ({ delayDays, message })) },
    ],
    steps,
    stopConditions: [],
    dailyInviteCap: 10,
  };
}

describe("the campaign writer rewrites a sequence that reads like a model", () => {
  const input = { business, profile, repName: "Rep", dailyInviteCap: 10, cta: { kind: "meeting" as const, label: null, url: null } };

  it("sends an unfilled placeholder back to be rewritten", async () => {
    // A raw {{company}} reached a live prospect: nothing fills it in.
    const { ctx, users } = scriptedCtx([
      plan("Hi {{first_name}}, how does {{company}} handle calls after hours?"),
      plan("Hi {{first_name}}, thanks for connecting. How long have you been in the trade?"),
    ]);
    const out = await buildCampaign(ctx, input);
    expect(users).toHaveLength(2);
    expect(users[1]).toMatch(/\{\{company\}\}/);
    expect(out.steps[0]!.message).not.toContain("{{company}}");
    expect(out.voiceProblems).toEqual([]);
  });

  it("returns the remaining problems rather than hiding them", async () => {
    const bad = plan("Hi {{first_name}}, I'm introducing our system — it handles voice, chat and SMS.");
    const { ctx } = scriptedCtx([bad, bad]);
    const out = await buildCampaign(ctx, input);
    expect(out.voiceProblems.some((p) => p.startsWith("Follow-up 1"))).toBe(true);
    // Tidied regardless: the dash is gone from what is stored.
    expect(out.steps[0]!.message).not.toMatch(/[—–]/);
  });
});

describe("the campaign writer and what the owner confirmed (rule 80)", () => {
  const input = { business, profile, repName: "Rep", dailyInviteCap: 10, cta: { kind: "meeting" as const, label: null, url: null } };
  const clean = plan("Hi {{first_name}}, thanks for connecting. How long have you been in the trade?");
  const seller = {
    companyName: "Acme",
    oneLiner: "We answer missed calls.",
    services: ["After-hours line: Answers every call after five."],
    proof: ["Oak Street Plumbing: 40 calls caught a week"],
    whoWeServe: ["Plumbing owners"],
    differentiators: [],
    pricing: "Not published",
    confirmed: true,
  };
  const prompt = async (extra: Record<string, unknown>) => {
    const { ctx, systems } = scriptedCtx([clean]);
    await buildCampaign(ctx, { ...input, ...extra } as never);
    return JSON.stringify(systems[0]);
  };

  it("gets the confirmed services and proof", async () => {
    const text = await prompt({ seller });
    expect(text).toContain("After-hours line");
    expect(text).toContain("Oak Street Plumbing: 40 calls caught a week");
  });

  it("unconfirmed or absent, the prompt is exactly what it was", async () => {
    const before = await prompt({});
    expect(await prompt({ seller: { ...seller, confirmed: false } })).toBe(before);
    expect(await prompt({ seller: null })).toBe(before);
    expect(before).not.toContain("After-hours line");
  });
});

describe("invite notes that read like a template", () => {
  const prospect = {
    providerId: "p1",
    firstName: "Amy",
    lastName: "Lee",
    headline: "Owner at Lee Plumbing",
    title: "Owner",
    company: "Lee Plumbing",
  };
  const input = {
    business,
    profile,
    repName: "Rep",
    campaignAngle: "missed calls",
    prospects: [prospect] as never,
  };
  const note = (text: string) => ({ notes: [{ providerId: "p1", note: text, grounding: ["Owner at Lee Plumbing"], tooThin: false }] });

  it("gets one rewrite and keeps it when it comes back clean", async () => {
    const { ctx, users } = scriptedCtx([
      note('Hi Amy, saw you\'re "Owner at Lee Plumbing" and wanted to connect.'),
      note("Hi Amy, I talk to a lot of plumbing owners about after-hours calls. Would be good to connect."),
    ]);
    const out = await personalizeInvites(ctx, input);
    expect(users).toHaveLength(2);
    expect(out.get("p1")?.note).toMatch(/after-hours calls/);
  });

  it("is left out when the rewrite fails too, so the reviewed fallback is sent", async () => {
    const bad = note('Hi Amy, saw you\'re "Owner at Lee Plumbing" and wanted to connect.');
    const { ctx } = scriptedCtx([bad, bad]);
    const out = await personalizeInvites(ctx, input);
    expect(out.has("p1")).toBe(false);
  });
});

describe("a note with research in hand must use it (rule 74)", () => {
  const prospect = {
    providerId: "p1",
    firstName: "Amy",
    lastName: "Lee",
    headline: "Owner at Lee Plumbing",
    title: "Owner",
    company: "Lee Plumbing",
  };
  const research = new Map([
    [
      "p1",
      {
        status: "done" as const,
        profile: { headline: "Owner at Lee Plumbing", about: "Third generation plumber. We just hired our first female apprentice.", experience: [] },
        posts: [{ summary: "A post about training apprentices.", hook: "first female apprentice", url: null, postedAt: null }],
        company: null,
        companySite: null,
        hooks: [{ text: "They hired their first female apprentice", source: "about" as const, quote: "first female apprentice" }],
      },
    ],
  ]);
  const input = { business, profile, repName: "Rep", campaignAngle: "missed calls", prospects: [prospect] as never, research };
  const note = (text: string) => ({ notes: [{ providerId: "p1", note: text, grounding: ["about"], tooThin: false }] });
  const headlineOnly = note("Hi Amy, good to see another plumbing owner here. Would be glad to connect.");

  it("sends the person's research to the writer", async () => {
    const { ctx, users } = scriptedCtx([note("Hi Amy, congrats on hiring your first female apprentice. Would be glad to connect.")]);
    const out = await personalizeInvites(ctx, input);
    expect(users[0]).toContain("first female apprentice");
    expect(out.get("p1")?.note).toMatch(/apprentice/);
  });

  it("rewrites a headline-only note once, told why, and leaves it out if it fails again", async () => {
    const { ctx, users } = scriptedCtx([headlineOnly, headlineOnly]);
    const out = await personalizeInvites(ctx, input);
    expect(users).toHaveLength(2);
    expect(users[1]).toMatch(/headline, title, company or location/);
    expect(out.has("p1")).toBe(false);
  });

  it("does not ask the impossible when there is no research", async () => {
    const { ctx, users } = scriptedCtx([headlineOnly]);
    const out = await personalizeInvites(ctx, { ...input, research: new Map() });
    expect(users).toHaveLength(1);
    expect(out.has("p1")).toBe(true);
  });
});

describe("first messages and follow-ups written from the research (rule 74)", () => {
  const research = {
    status: "done" as const,
    profile: { headline: "Owner at Lee Plumbing", about: "Third generation plumber. We just hired our first female apprentice.", experience: [] },
    posts: [],
    company: null,
    companySite: null,
    hooks: [{ text: "They hired their first female apprentice", source: "about" as const, quote: "first female apprentice" }],
  };
  const first = {
    business: { companyName: "Acme Answering", toneOfVoice: "plain" },
    repName: "Sam",
    angle: "missed calls",
    prospect: { firstName: "Amy", headline: "Owner at Lee Plumbing", title: "Owner", company: "Lee Plumbing" },
    research,
  };

  it("hands the writer the file and rewrites a first message that ignores it", async () => {
    const { ctx, users } = scriptedCtx([
      { message: "Hi Amy, thanks for connecting. How long have you run Lee Plumbing?" },
      { message: "Hi Amy, thanks for connecting. How is the first female apprentice settling in?" },
    ]);
    const out = await writeFirstMessage(ctx, first);
    expect(users[0]).toContain("first female apprentice");
    expect(users[1]).toMatch(/headline, title, company or location/);
    expect(out).toMatch(/apprentice/);
  });

  it("keeps every placeholder and adds no link, or keeps the campaign's step", () => {
    expect(keepsTemplate("Hi {{first_name}}, {{pitch}}", "Hi {{first_name}}, about the apprentice. {{pitch}}")).toBe(true);
    expect(keepsTemplate("Hi {{first_name}}, {{pitch}}", "Hi {{first_name}}, about the apprentice.")).toBe(false);
    expect(keepsTemplate("Hi {{first_name}}.", "Hi {{first_name}}, see https://acme.com")).toBe(false);
    expect(keepsTemplate("Hi {{first_name}}.", "Hi {{first_name}}, {{company}}.")).toBe(false);
  });

  it("adapts each later step, and leaves out one that still drops its placeholder", async () => {
    const steps = [
      { step: 2, message: "Hi {{first_name}}, one thing we see a lot: weekend calls go to voicemail." },
      { step: 3, message: "{{pitch}} Would that be useful for you?" },
    ];
    const reply = {
      messages: [
        { step: 2, message: "Hi {{first_name}}, with a new apprentice on the team, weekend calls often go to voicemail." },
        { step: 3, message: "Would that be useful for you?" },
      ],
    };
    const { ctx, users } = scriptedCtx([reply, { messages: [{ step: 3, message: "Would it help with the apprentice?" }] }]);
    const out = await writeFollowUps(ctx, { steps, firstName: "Amy", research, repName: "Sam" });
    expect(users).toHaveLength(2);
    expect(out["2"]).toMatch(/apprentice/);
    expect(out["3"]).toBeUndefined();
  });

  it("calls nobody without research: there is nothing to make specific", async () => {
    const { ctx, users } = scriptedCtx([]);
    expect(await writeFollowUps(ctx, { steps: [{ step: 2, message: "Hi." }], firstName: "Amy", research: null, repName: "Sam" })).toEqual({});
    expect(users).toHaveLength(0);
  });
});

describe("reviseForVoice", () => {
  const msg = (message: string) => ({ message });

  it("returns a clean rewrite of stored copy", async () => {
    const { ctx } = scriptedCtx([msg("Hi {{first_name}}, thanks for connecting. How long have you been in the trade?")]);
    const out = await reviseForVoice(ctx, {
      text: "Hi {{first_name}}, I'm reaching out about how {{company}} handles calls after hours.",
      kind: "first_message",
      template: true,
    });
    expect(out).toBe("Hi {{first_name}}, thanks for connecting. How long have you been in the trade?");
  });

  it("never drops the link placeholder or adds a link", async () => {
    const { ctx } = scriptedCtx([msg("Worth a look at acme.com/demo?")]);
    const out = await reviseForVoice(ctx, {
      text: "I'm reaching out to share this: {{cta_link}}",
      kind: "follow_up",
      template: true,
    });
    expect(out).toBeNull();
  });

  it("spends nothing on copy that already passes", async () => {
    const { ctx, users } = scriptedCtx([msg("x")]);
    const out = await reviseForVoice(ctx, { text: "How do you handle calls after hours?", kind: "follow_up", template: true });
    expect(out).toBe("How do you handle calls after hours?");
    expect(users).toHaveLength(0);
  });
});

describe("writeFirstMessage", () => {
  const input = {
    business: { companyName: "Glovecars", toneOfVoice: "plain" },
    repName: "Igor",
    angle: "after-hours leads",
    inviteNote: "Hi Jane, I talk to a lot of RV dealers.",
    prospect: { firstName: "Jane", company: "Lee RV", title: "GM" },
  };
  const msg = (message: string) => ({ message });

  it("keeps a short, personal message", async () => {
    const { ctx, users } = scriptedCtx([msg("Hi Jane, thanks for connecting. How long have you been at Lee RV?")]);
    expect(await writeFirstMessage(ctx, input)).toMatch(/Lee RV/);
    expect(users).toHaveLength(1);
  });

  it("sends back a message that names the company or pitches, and gives up rather than send it", async () => {
    const pitch = msg("Hi Jane, Glovecars answers your leads 24/7. Want a demo?");
    const { ctx, users } = scriptedCtx([pitch, pitch]);
    expect(await writeFirstMessage(ctx, input)).toBeNull();
    expect(users[1]).toMatch(/names the company/);
  });
});

describe("writeComment", () => {
  const POST =
    "We moved our dispatch team to a four-day week last spring and missed calls dropped by a third. Still working out how to cover Friday afternoons without burning anyone out.";
  const input = {
    postText: POST,
    authorFirstName: "Jane",
    repName: "Sam",
    companyName: "Acme",
  };
  const out = (comment: string, grounding: string, skip = false) => ({ comment, grounding, skip });

  it("keeps a comment that responds to a phrase in the post", async () => {
    const { ctx, users } = scriptedCtx([out("Fridays were our gap too. We ended up rotating one person on a half day.", "cover Friday afternoons")]);
    expect(await writeComment(ctx, input)).toEqual({
      comment: "Fridays were our gap too. We ended up rotating one person on a half day.",
      grounding: "cover Friday afternoons",
    });
    expect(users).toHaveLength(1);
  });

  it("is never told what the rep sells, and a question is sent back", async () => {
    const question = out("How are you covering Friday afternoons now?", "cover Friday afternoons");
    const fine = out("Making a four-day week work for a dispatch team is no small thing.", "moved our dispatch team to a four-day week");
    const { ctx, users, systems } = scriptedCtx([question, fine]);
    expect((await writeComment(ctx, input))?.comment).toBe(fine.comment);
    expect(users[1]).toMatch(/asks a question/);
    expect(JSON.stringify(systems)).toMatch(/You are Sam/);
    expect(JSON.stringify(systems)).not.toMatch(/answering service/i);
  });

  it("sends back generic praise once, and gives up rather than post it", async () => {
    const praise = out("Great post, thanks for sharing.", "four-day week");
    const { ctx, users } = scriptedCtx([praise, praise]);
    expect(await writeComment(ctx, input)).toBeNull();
    expect(users[1]).toMatch(/great post/);
  });

  it("writes nothing when the model says there is nothing honest to say", async () => {
    const { ctx } = scriptedCtx([out("", "", true)]);
    expect(await writeComment(ctx, input)).toBeNull();
  });
});
