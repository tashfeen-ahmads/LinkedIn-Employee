import { beforeEach, describe, expect, it, vi } from "vitest";
import { MockEmailProvider } from "@le/email";
import { FakeDb } from "./fake-db.js";
import type { WorkerContext } from "../src/context.js";
import { CustomerProfileSchema } from "@le/shared";

// The website read resolves DNS and vets the address before it connects (rule
// 19). Resolved here so no test touches the network; a test that needs a name
// to land inside this network overrides it once.
const lookupMock = vi.fn(async (_host: string, _options?: unknown) => [{ address: "93.184.216.34", family: 4 }]);
vi.mock("node:dns/promises", () => ({ lookup: (host: string, options?: unknown) => lookupMock(host, options) }));

const WORKSPACE = "11111111-1111-4111-8111-111111111111";
const USER = "22222222-2222-4222-8222-222222222222";

const strategyMock = vi.fn();

vi.mock("@le/agents", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@le/agents")>();
  return { ...actual, runStrategyAgent: (...args: unknown[]) => strategyMock(...args) };
});

function profile(name: string, priority: number) {
  return {
    name,
    summary: `People described as ${name}.`,
    jobTitles: ["Head of Operations"],
    seniority: ["Director"],
    industries: ["Software"],
    companySize: "51-200",
    geography: ["United Kingdom"],
    triggerEvents: ["Hired a RevOps manager"],
    pains: ["Manual pipeline hygiene"],
    valueProposition: "We automate the chasing.",
    salesNavFilters: {
      titles: ["Head of Operations"],
      seniorities: ["Director"],
      industries: ["Software"],
      companyHeadcount: ["51-200"],
      geographies: ["United Kingdom"],
      keywords: [],
      excludeTitles: [],
    },
    hooks: ["a", "b", "c"],
    connectionNote: "Hi there.",
    followUps: [
      { delayDays: 2, message: "Worth a look?" },
      { delayDays: 4, message: "Closing the loop." },
    ],
    priority,
  };
}

const OUTPUT = {
  businessProfile: {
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
  customerProfiles: [profile("Ops leaders", 1), profile("Founders", 2), profile("Agency owners", 3)],
};

function harness(options: { email?: boolean } = {}) {
  const db = new FakeDb();
  db.seed("workspaces", [{ id: WORKSPACE, name: "Acme", plan: "trial" }]);
  db.seed("profiles", [{ id: USER, email: "sam@acme.test", full_name: "Sam Patel" }]);

  const email = options.email ? new MockEmailProvider() : null;
  const ctx = {
    db: db.asDb(),
    email,
    env: { APP_URL: "https://app.test" } as WorkerContext["env"],
    agentsFor: () => ({ client: {} as never }),
  } as unknown as WorkerContext;

  return { db, ctx, email };
}

beforeEach(() => {
  strategyMock.mockReset();
  strategyMock.mockResolvedValue(OUTPUT);
  // The job scrapes the customer's own site; nothing should reach the network
  // in a test, and a failure to fetch must not fail the job.
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("<html><body>We sell revenue tooling.</body></html>", { status: 200 })),
  );
});

describe("runStrategyJob", () => {
  it("stores the business profile and every customer profile", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    const id = await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });

    expect(id).toBeTruthy();
    expect(db.rows("business_profiles")).toHaveLength(1);
    expect(db.rows("customer_profiles")).toHaveLength(3);
  });

  it("adds the same business twice as one business, with no repeated strategy (audit 10 Dec 2026)", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });
    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://www.acme.test/about" });

    expect(db.rows("business_profiles")).toHaveLength(1);
    expect(db.rows("customer_profiles")).toHaveLength(3);
  });

  it("leaves everything unapproved for a human to confirm", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });

    // The Targeting Agent must not act on a profile nobody has read.
    expect(db.rows("business_profiles")[0]?.approved_at ?? null).toBeNull();
    for (const row of db.rows("customer_profiles")) {
      expect(row.approved_at ?? null).toBeNull();
      expect(row.do_not_pursue ?? false).toBe(false);
    }
  });

  it("links every customer profile to the business profile it came from", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    const id = await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });

    for (const row of db.rows("customer_profiles")) {
      expect(row.business_profile_id).toBe(id);
    }
  });

  it("keeps the agent's priority ordering, which decides what is pursued first", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });

    const byName = new Map(db.rows("customer_profiles").map((r) => [r.name, r.priority]));
    expect(byName.get("Ops leaders")).toBe(1);
    expect(byName.get("Agency owners")).toBe(3);
  });

  it("runs on a description alone when there is no website to read", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    await runStrategyJob(ctx, {
      workspaceId: WORKSPACE,
      userId: USER,
      description: "We sell revenue tooling to B2B teams.",
    });

    const input = strategyMock.mock.calls[0]?.[1] as { websiteText?: string; description?: string };
    expect(input.websiteText).toBeUndefined();
    expect(input.description).toContain("revenue tooling");
    expect(db.rows("business_profiles")).toHaveLength(1);
  });

  it("still produces profiles when the customer's site cannot be read", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("DNS failure");
    }));

    // A site that is down at signup must not cost the customer their onboarding.
    await runStrategyJob(ctx, {
      workspaceId: WORKSPACE,
      userId: USER,
      websiteUrl: "https://acme.test",
      description: "We sell revenue tooling.",
    });

    expect(db.rows("business_profiles")).toHaveLength(1);
  });

  it("records who ran it, for the audit trail", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });

    const event = db.rows("events").find((e) => e.name === "strategy.profile.created");
    expect(event?.actor_user_id).toBe(USER);
    expect((event?.payload as { profiles: number }).profiles).toBe(3);
  });

  it("passes the website text it scraped to the agent", async () => {
    const { ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });

    const input = strategyMock.mock.calls[0]?.[1] as { websiteText?: string };
    expect(input.websiteText).toContain("revenue tooling");
  });

  it("sends no email of its own: the welcome belongs to signup, once per person", async () => {
    // It used to welcome from here, once per workspace. A second welcome path
    // is how a re-run strategy becomes a second welcome on day nine.
    const { ctx, email } = harness({ email: true });
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });
    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });

    expect(email!.sent).toHaveLength(0);
  });

  it("still writes the profiles when the welcome email cannot be sent", async () => {
    // Email is a notification channel, never a step the job depends on.
    const { db, ctx, email } = harness({ email: true });
    email!.send = async () => {
      throw new Error("resend unavailable");
    };
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    const id = await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });

    expect(id).toBeTruthy();
    expect(db.rows("customer_profiles")).toHaveLength(3);
  });
});

describe("runStrategyJob, adding to a workspace", () => {
  /** A workspace that has already been through its first run. */
  async function started() {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });
    return { db, ctx, runStrategyJob };
  }

  it("adds to the business profile that exists rather than creating a second", async () => {
    // A workspace with two business profiles has its strategy list split
    // across both, and the profile is the thing every strategy hangs off.
    const { db, ctx, runStrategyJob } = await started();
    strategyMock.mockResolvedValue({
      ...OUTPUT,
      customerProfiles: [profile("Chamber leaders", 1), profile("Franchise owners", 2)],
    });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true });

    expect(db.rows("business_profiles")).toHaveLength(1);
    expect(db.rows("customer_profiles")).toHaveLength(5);
  });

  it("tells the agent what already exists, so it does not rewrite it", async () => {
    const { ctx, runStrategyJob } = await started();
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [profile("New angle", 1)] });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true });

    const input = strategyMock.mock.calls.at(-1)![1] as {
      existingProfiles?: { name: string }[];
      want?: number;
    };
    expect(input.existingProfiles?.map((p) => p.name).sort()).toEqual([
      "Agency owners",
      "Founders",
      "Ops leaders",
    ]);
    expect(input.want).toBeGreaterThan(0);
  });

  it("writes from what the owner said, and sets the rejected ones aside once the new ones land", async () => {
    // "The choices presented me were very far off" was a real ticket, from an
    // owner held at the approval step with no way to change them.
    const { db, ctx, runStrategyJob } = await started();
    const [approved, used, plain] = db.rows("customer_profiles");
    approved!.approved_at = "2026-10-01T00:00:00Z";
    db.seed("campaigns", [{ id: "camp", workspace_id: WORKSPACE, customer_profile_id: used!.id }]);
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [profile("HVAC owners in Texas", 1)] });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true, guidance: "HVAC owners in Texas" });

    const input = strategyMock.mock.calls.at(-1)![1] as { guidance?: string };
    expect(input.guidance).toBe("HVAC owners in Texas");
    expect(db.find("customer_profiles", { id: plain!.id })?.do_not_pursue).toBe(true);
    // An approved strategy and one with a campaign are somebody's decisions.
    expect(db.find("customer_profiles", { id: approved!.id })?.do_not_pursue ?? false).toBe(false);
    expect(db.find("customer_profiles", { id: used!.id })?.do_not_pursue ?? false).toBe(false);
    expect(db.rows("customer_profiles").find((r) => r.name === "HVAC owners in Texas")?.do_not_pursue ?? false).toBe(false);
  });

  it("leaves the old strategies alone when the guided run stores nothing", async () => {
    const { db, ctx, runStrategyJob } = await started();
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [] });
    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true, guidance: "HVAC owners" });
    expect(db.rows("customer_profiles").some((r) => r.do_not_pursue)).toBe(false);
  });

  it("drops a strategy that repeats one already here", async () => {
    // Two strategies covering the same people put one person on two lists, and
    // the never-twice rule then means the second finds nobody — a strategy
    // that can only ever report zero.
    const { db, ctx, runStrategyJob } = await started();
    strategyMock.mockResolvedValue({
      ...OUTPUT,
      customerProfiles: [profile("ops leaders", 1), profile("Chamber leaders", 2)],
    });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true });

    expect(db.rows("customer_profiles")).toHaveLength(4);
    const names = db.rows("customer_profiles").map((r) => r.name);
    expect(names).toContain("Chamber leaders");
    // Matched without regard to case, because "Ops leaders" and "ops leaders"
    // are the same segment and a list with both in it reads as a bug.
    expect(names.filter((n) => String(n).toLowerCase() === "ops leaders")).toHaveLength(1);
  });

  it("continues the priority order instead of restarting at one", async () => {
    // Four new strategies each claiming to be the one to pursue first is a
    // ranking that has stopped meaning anything.
    const { db, ctx, runStrategyJob } = await started();
    strategyMock.mockResolvedValue({
      ...OUTPUT,
      customerProfiles: [profile("Chamber leaders", 1), profile("Franchise owners", 2)],
    });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true });

    const priorities = db.rows("customer_profiles").map((r) => r.priority).sort((a, b) => Number(a) - Number(b));
    expect(priorities).toEqual([1, 2, 3, 4, 5]);
  });

  it("records how many were kept and how many repeated", async () => {
    // "Asked for four and stored one" is a different thing to look into from
    // "asked for four and stored four".
    const { db, ctx, runStrategyJob } = await started();
    strategyMock.mockResolvedValue({
      ...OUTPUT,
      customerProfiles: [profile("Ops leaders", 1), profile("Chamber leaders", 2)],
    });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true });

    const event = db.rows("events").filter((e) => e.name === "strategy.profile.created").at(-1)!;
    const payload = event.payload as { profiles: number; duplicatesDropped: number; expanded: boolean };
    expect(payload.profiles).toBe(1);
    expect(payload.duplicatesDropped).toBe(1);
    expect(payload.expanded).toBe(true);
  });

  it("does not welcome somebody who has been here since day one", async () => {
    const { ctx, runStrategyJob } = await started();
    const withEmail = harness({ email: true });
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [profile("New angle", 1)] });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true });

    expect(withEmail.email!.sent).toHaveLength(0);
  });

  it("refuses to add to a workspace that has never run", async () => {
    // Rather than quietly creating the first business profile from a request
    // that asked to extend one: the caller believes it has strategies, and
    // finding out it does not is the useful answer.
    const { ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    await expect(
      runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true }),
    ).rejects.toThrow(/no business profile/i);
  });
});

/*
 * A workspace that really runs two businesses.
 *
 * `business_profiles` has been one-to-many on `workspace_id` since migration
 * 0001 and `customer_profiles` has always carried a `business_profile_id`, so
 * the schema always allowed it. The code did not: an expanding run resolved
 * "the" business profile as the workspace's oldest row and read *every*
 * strategy in the workspace, which is three wrong answers at once — new
 * segments filed under the first business whatever the rep picked, a name the
 * other business already used dropped as a duplicate, and priorities numbered
 * across both lists so "pursue this first" meant nothing in either.
 */
describe("runStrategyJob across two businesses", () => {
  async function twoBusinesses() {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    // The first: Acme, with the three strategies OUTPUT carries.
    const first = await runStrategyJob(ctx, {
      workspaceId: WORKSPACE,
      userId: USER,
      websiteUrl: "https://acme.test",
    });

    // The second, added the way the screen adds one: a fresh run with a
    // website and no `expand`, which is what creates a separate profile.
    strategyMock.mockResolvedValue({
      ...OUTPUT,
      businessProfile: { ...OUTPUT.businessProfile, companyName: "Brightwork" },
      customerProfiles: [profile("Letting agents", 1), profile("Landlords", 2)],
    });
    const second = await runStrategyJob(ctx, {
      workspaceId: WORKSPACE,
      userId: USER,
      websiteUrl: "https://brightwork.test",
    });

    return { db, ctx, runStrategyJob, first, second };
  }

  it("gives the second business its own profile and its own strategies", async () => {
    const { db, first, second } = await twoBusinesses();

    expect(second).not.toBe(first);
    expect(db.rows("business_profiles")).toHaveLength(2);
    const mine = db.rows("customer_profiles").filter((r) => r.business_profile_id === second);
    expect(mine.map((r) => r.name).sort()).toEqual(["Landlords", "Letting agents"]);
  });

  it("adds new strategies to the business it was told, not to the oldest", async () => {
    /*
     * The whole point. Unscoped, `readExistingStrategies` took the workspace's
     * oldest business profile, so a rep on the second business's tab pressing
     * "write more" filed the new segments under the first one — where they are
     * then searched for using the wrong company's proposition.
     */
    const { db, ctx, runStrategyJob, first, second } = await twoBusinesses();
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [profile("Block managers", 1)] });

    await runStrategyJob(ctx, {
      workspaceId: WORKSPACE,
      userId: USER,
      expand: true,
      businessProfileId: second,
    });

    const added = db.rows("customer_profiles").find((r) => r.name === "Block managers");
    expect(added?.business_profile_id, "filed under the wrong business").toBe(second);
    expect(added?.business_profile_id).not.toBe(first);
    expect(db.rows("business_profiles"), "a third business profile appeared").toHaveLength(2);
  });

  it("does not drop a segment because the other business already uses that name", async () => {
    /*
     * Two businesses can legitimately both sell to "Ops leaders" — they are
     * different companies. Dropped as a duplicate it is a strategy that can
     * only ever report zero, and nothing on any screen says why.
     */
    const { db, ctx, runStrategyJob, second } = await twoBusinesses();
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [profile("Ops leaders", 1)] });

    await runStrategyJob(ctx, {
      workspaceId: WORKSPACE,
      userId: USER,
      expand: true,
      businessProfileId: second,
    });

    const named = db.rows("customer_profiles").filter((r) => r.name === "Ops leaders");
    expect(named, "the second business lost a segment to the first's name").toHaveLength(2);
    expect(named.map((r) => r.business_profile_id).sort()).toEqual(
      [named[0]!.business_profile_id, second].sort(),
    );
  });

  it("numbers priorities within one business, not across both", async () => {
    // Priorities carried across both lists means "pursue this first" is a
    // ranking against segments belonging to another company.
    const { db, ctx, runStrategyJob, second } = await twoBusinesses();
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [profile("Block managers", 1)] });

    await runStrategyJob(ctx, {
      workspaceId: WORKSPACE,
      userId: USER,
      expand: true,
      businessProfileId: second,
    });

    const theirs = db
      .rows("customer_profiles")
      .filter((r) => r.business_profile_id === second)
      .map((r) => Number(r.priority))
      .sort((a, b) => a - b);
    // Two existing, so the new one is third — not fourth, fifth or sixth,
    // which is what counting the other business's segments would give.
    expect(theirs).toEqual([1, 2, 3]);
  });

  it("only ever reads a business this workspace owns", async () => {
    /*
     * The id arrives on a request and the worker holds the service role, so a
     * query trusting it alone is one mistake away from writing strategies into
     * another tenant's business. `loadBusinessProfile` scopes by workspace too,
     * and falls back to this workspace's own first business.
     */
    const { db, ctx, runStrategyJob, first } = await twoBusinesses();
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [profile("Someone else", 1)] });

    await runStrategyJob(ctx, {
      workspaceId: WORKSPACE,
      userId: USER,
      expand: true,
      businessProfileId: "99999999-9999-4999-8999-999999999999",
    });

    const added = db.rows("customer_profiles").find((r) => r.name === "Someone else");
    expect(added?.business_profile_id).toBe(first);
    expect(db.rows("business_profiles")).toHaveLength(2);
  });
});

const BUSINESS = "44444444-4444-4444-8444-444444444444";

/**
 * The website address is typed by whoever signs up and fetched by a worker
 * holding the service-role key, beside its own internal API on localhost
 * (rule 19). It goes through the same vetted GET as calendar feeds.
 */
describe("runStrategyJob reads a website without reaching this network", () => {
  const fetched = () =>
    ((globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls ?? []).map((c) => String(c[0]));

  it("never fetches a private or metadata address typed as the website", async () => {
    const { ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "http://169.254.169.254" });
    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "127.0.0.1:4000" });

    expect(fetched().filter((u) => /169\.254\.169\.254|127\.0\.0\.1/.test(u))).toEqual([]);
  });

  it("never fetches a name that resolves inside this network", async () => {
    const { ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    lookupMock.mockImplementation(async () => [{ address: "10.0.0.7", family: 4 }]);
    try {
      await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://intranet.acme.test" });
    } finally {
      lookupMock.mockImplementation(async () => [{ address: "93.184.216.34", family: 4 }]);
    }
    expect(fetched()).toEqual([]);
  });

  it("does not follow a redirect into this network", async () => {
    const { ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: unknown) =>
        String(url).includes("169.254")
          ? new Response("instance credentials", { status: 200 })
          : new Response(null, { status: 302, headers: { location: "http://169.254.169.254/latest/meta-data/" } }),
      ),
    );

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });

    expect(fetched().filter((u) => u.includes("169.254"))).toEqual([]);
  });
});

describe("runStrategyJob stores what it says it stored", () => {
  it("gives an expanded strategy a priority its own edit form can save", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    db.seed("business_profiles", [{ id: BUSINESS, workspace_id: WORKSPACE, spec: OUTPUT.businessProfile }]);
    db.seed(
      "customer_profiles",
      ["A", "B", "C"].map((name, i) => ({
        workspace_id: WORKSPACE,
        business_profile_id: BUSINESS,
        name,
        spec: profile(name, i + 1),
        priority: i + 1,
      })),
    );
    strategyMock.mockResolvedValue({
      ...OUTPUT,
      customerProfiles: [profile("D", 1), profile("E", 2), profile("F", 3), profile("G", 4)],
    });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true });

    const added = db.rows("customer_profiles").filter((r) => ["D", "E", "F", "G"].includes(r.name as string));
    expect(added).toHaveLength(4);
    for (const row of added) {
      // saveProfile validates with CustomerProfileSchema; the targeting job
      // parses the spec with it too. A sixth strategy must pass both.
      expect(CustomerProfileSchema.shape.priority.safeParse(row.priority).success, `priority ${row.priority}`).toBe(true);
      // And the column and the spec say the same number.
      expect((row.spec as { priority: number }).priority).toBe(row.priority);
    }
  });

  it("fails rather than reporting strategies stored when the insert was refused", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    const real = db.asDb();
    const failing = {
      ...real,
      from(table: string) {
        const builder = (real as unknown as { from: (t: string) => unknown }).from(table) as Record<string, unknown>;
        if (table !== "customer_profiles") return builder;
        return { ...builder, insert: () => Promise.resolve({ data: null, error: { message: "permission denied" } }) };
      },
    };
    (ctx as unknown as { db: unknown }).db = Object.assign(Object.create(Object.getPrototypeOf(real)), real, failing);

    await expect(
      runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" }),
    ).rejects.toThrow(/could not store the strategies/);

    expect(db.rows("customer_profiles")).toHaveLength(0);
    expect(db.rows("events").find((e) => e.name === "strategy.profile.created")).toBeUndefined();
    // The retry must not find a business profile with nothing under it and
    // create a second beside it.
    expect(db.rows("business_profiles")).toHaveLength(0);
  });

  it("drops a strategy that repeats another name in the same response", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    db.seed("business_profiles", [{ id: BUSINESS, workspace_id: WORKSPACE, spec: OUTPUT.businessProfile }]);
    strategyMock.mockResolvedValue({
      ...OUTPUT,
      customerProfiles: [profile("Chamber leaders", 1), profile("chamber leaders ", 2)],
    });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true });

    expect(db.rows("customer_profiles")).toHaveLength(1);
  });
});

/*
 * A run given nothing it could read came back with every field "" and was
 * stored: a business profile with no name and a strategy with no name that a
 * person could approve. Live, on a workspace that gave only a LinkedIn page.
 */
describe("runStrategyJob refuses to store a blank answer", () => {
  const BLANK_BUSINESS = {
    companyName: "",
    oneLiner: "",
    offering: "",
    pricingModel: "unknown",
    proofPoints: [],
    toneOfVoice: "",
    competitors: [],
    commonObjections: [],
    differentiators: [],
  };

  it("fails a first run whose business has no name, and stores nothing", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob, STRATEGY_NOTHING_TO_READ } = await import("../src/jobs/strategy.js");
    strategyMock.mockResolvedValue({ businessProfile: BLANK_BUSINESS, customerProfiles: [profile("", 1)] });

    await expect(
      runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" }),
    ).rejects.toThrow(STRATEGY_NOTHING_TO_READ);

    expect(db.rows("business_profiles")).toHaveLength(0);
    expect(db.rows("customer_profiles")).toHaveLength(0);
    // Nothing seeded from a company with no name.
    expect(db.rows("agents")).toHaveLength(0);
    // The failure says in words what is needed, for the screen that shows it.
    const failed = db.rows("events").find((e) => e.name === "strategy.failed");
    expect((failed?.payload as { reason: string }).reason).toMatch(/website, or a few sentences/);
  });

  it("fails a first run whose business has a name and no offering", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    strategyMock.mockResolvedValue({ ...OUTPUT, businessProfile: { ...OUTPUT.businessProfile, offering: "  " } });

    await expect(
      runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" }),
    ).rejects.toThrow();
    expect(db.rows("business_profiles")).toHaveLength(0);
  });

  it("fails a run in which any strategy has no name, rather than storing the rest", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [profile("Ops leaders", 1), profile("  ", 2)] });

    await expect(
      runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" }),
    ).rejects.toThrow();
    expect(db.rows("customer_profiles")).toHaveLength(0);
  });

  it("repairs a business profile an earlier run stored blank, once a run can describe it", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    db.seed("business_profiles", [{ id: "bp-blank", workspace_id: WORKSPACE, spec: BLANK_BUSINESS }]);
    db.seed("customer_profiles", [
      { id: "cp-blank", workspace_id: WORKSPACE, business_profile_id: "bp-blank", name: "", priority: 1 },
    ]);
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [profile("HVAC owners in Texas", 1)] });

    await runStrategyJob(ctx, {
      workspaceId: WORKSPACE,
      userId: USER,
      expand: true,
      guidance: "HVAC owners in Texas",
    });

    expect((db.find("business_profiles", { id: "bp-blank" })?.spec as { companyName: string }).companyName).toBe("Acme");
    expect(db.rows("customer_profiles").find((r) => r.name === "HVAC owners in Texas")).toBeTruthy();
    // The nameless one was a rejected suggestion and is set aside.
    expect(db.find("customer_profiles", { id: "cp-blank" })?.do_not_pursue).toBe(true);
  });

  it("seeds no agent from a blank business, even on a run that adds strategies", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    db.seed("business_profiles", [{ id: "bp-blank", workspace_id: WORKSPACE, spec: BLANK_BUSINESS }]);
    strategyMock.mockResolvedValue({ businessProfile: BLANK_BUSINESS, customerProfiles: [profile("Clinic owners", 1)] });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true });

    expect(db.rows("customer_profiles").some((r) => r.name === "Clinic owners")).toBe(true);
    // An offer and an opener about a company with no name are copy about nobody.
    expect(db.rows("agents")).toHaveLength(0);
  });

  it("never rewrites a business profile that has something in it", async () => {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });
    strategyMock.mockResolvedValue({
      businessProfile: { ...OUTPUT.businessProfile, companyName: "Somebody else" },
      customerProfiles: [profile("New angle", 1)],
    });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true });
    expect((db.rows("business_profiles")[0]?.spec as { companyName: string }).companyName).toBe("Acme");
  });
});

describe("blankStrategyOutput and pagesToRead", () => {
  it("treats an empty name as no name, never as a duplicate of another", async () => {
    const { blankStrategyOutput } = await import("../src/jobs/strategy.js");
    expect(blankStrategyOutput(OUTPUT, { expanding: false })).toBeNull();
    expect(blankStrategyOutput({ ...OUTPUT, customerProfiles: [{ name: "" }] }, { expanding: true })).toBeTruthy();
    // An expanding run that found nothing new is an answer, not a failure.
    expect(blankStrategyOutput({ ...OUTPUT, customerProfiles: [] }, { expanding: true })).toBeNull();
  });

  it("reads the exact page the customer gave first, then the origin's pages", async () => {
    const { pagesToRead } = await import("../src/jobs/strategy.js");
    const pages = pagesToRead("http://host.test/our-clinic?ref=x#top");
    expect(pages[0]).toBe("https://host.test/our-clinic?ref=x");
    expect(pages).toContain("https://host.test/");
    expect(pages).toContain("https://host.test/about");
    // The root given as the site is read once, not twice.
    expect(pagesToRead("acme.test").filter((u) => u === "https://acme.test/")).toHaveLength(1);
    expect(pagesToRead("ftp://acme.test")).toEqual([]);
  });

  it("fetches the page with the path, through the vetted fetch", async () => {
    const { ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://host.test/our-clinic" });

    const urls = ((globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls ?? []).map((c) => String(c[0]));
    expect(urls[0]).toBe("https://host.test/our-clinic");
    // Still refused inside this network when the path is the only difference.
    lookupMock.mockImplementation(async () => [{ address: "10.0.0.7", family: 4 }]);
    try {
      vi.stubGlobal("fetch", vi.fn(async () => new Response("x", { status: 200 })));
      await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://intranet.test/a/b" });
      expect((globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(0);
    } finally {
      lookupMock.mockImplementation(async () => [{ address: "93.184.216.34", family: 4 }]);
    }
  });
});

/*
 * Rule 80: once Nora has read the business properly (site, company page, the
 * rep's own profile), Sage writes the suggestions again from it, once, while
 * nobody has approved one or built a campaign. After that a person decides.
 */
describe("rewriting the suggestions from what Nora learned", () => {
  const RUN = "99999999-9999-4999-8999-999999999999";
  const FACTS = {
    services: [{ name: "Revenue audits", description: "Finds leaks.", price: null, sourceUrl: "https://acme.test/" }],
    pricing: { published: false, summary: "Not published", sourceUrl: null },
    whoTheyServe: [{ text: "Series A SaaS", sourceUrl: "https://acme.test/" }],
    proof: [],
    differentiators: [],
    tone: { summary: "Plain.", samples: [] },
  };

  async function learnedWorkspace(options: { linkedin?: boolean; facts?: unknown; status?: string } = {}) {
    const { db, ctx } = harness();
    const { runStrategyJob } = await import("../src/jobs/strategy.js");
    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, websiteUrl: "https://acme.test" });
    db.seed("memberships", [{ id: "m1", workspace_id: WORKSPACE, user_id: USER, role: "owner" }]);
    db.seed("website_research", [
      {
        id: RUN,
        workspace_id: WORKSPACE,
        business_profile_id: db.rows("business_profiles")[0]!.id,
        requested_by: USER,
        url: "https://acme.test/",
        status: options.status ?? "done",
        facts: options.facts ?? FACTS,
        pages:
          options.linkedin === false
            ? [{ url: "https://acme.test/" }]
            : [{ url: "https://www.linkedin.com/company/acme" }, { url: "https://acme.test/" }],
        created_at: "2026-12-16T10:00:00Z",
        finished_at: new Date().toISOString(),
      },
    ]);
    return { db, ctx, runStrategyJob };
  }

  async function queue(ctx: WorkerContext, scope: Parameters<typeof import("../src/jobs/relearn.js").relearnStrategies>[2] = {}) {
    const { relearnStrategies } = await import("../src/jobs/relearn.js");
    const jobs: Array<Record<string, unknown>> = [];
    const outcome = await relearnStrategies(ctx, async (data) => void jobs.push(data as never), scope);
    return { jobs, outcome };
  }

  it("queues one rewrite once the run read LinkedIn, recording counts only, and never twice", async () => {
    const { db, ctx } = await learnedWorkspace();
    const first = await queue(ctx);
    expect(first.jobs).toEqual([
      expect.objectContaining({ workspaceId: WORKSPACE, userId: USER, expand: true, relearnFrom: RUN, manual: false }),
    ]);
    const event = db.rows("events").find((e) => e.name === "strategy.relearn_queued")!;
    expect(event.subject_id).toBe(RUN);
    expect(event.payload).toEqual({ facts: 2, replaceable: 3, manual: false });
    // The next hour, and the next finished job, add nothing.
    expect((await queue(ctx)).jobs).toHaveLength(0);
    expect((await queue(ctx, { workspaceId: WORKSPACE })).jobs).toHaveLength(0);
  });

  it("waits while a read is still going, and does nothing for a run that found nothing", async () => {
    expect((await queue((await learnedWorkspace({ status: "reading" })).ctx)).jobs).toHaveLength(0);
    expect((await queue((await learnedWorkspace({ facts: { ...FACTS, services: [], whoTheyServe: [] } })).ctx)).jobs).toHaveLength(0);
  });

  it("never rewrites on its own once a strategy is approved or has a campaign; a person's press does", async () => {
    for (const kind of ["approved", "campaign"] as const) {
      const { db, ctx } = await learnedWorkspace();
      const first = db.rows("customer_profiles")[0]!;
      if (kind === "approved") first.approved_at = "2026-12-01T00:00:00Z";
      else db.seed("campaigns", [{ id: "c1", workspace_id: WORKSPACE, customer_profile_id: first.id }]);
      const auto = await queue(ctx);
      expect(auto.jobs).toHaveLength(0);
      expect(auto.outcome.plan).toBe("offer");
      const pressed = await queue(ctx, { workspaceId: WORKSPACE, userId: USER, manual: true });
      expect(pressed.jobs).toEqual([expect.objectContaining({ relearnFrom: RUN, manual: true })]);
    }
  });

  it("offers rather than rewrites when the run never read LinkedIn", async () => {
    const { ctx } = await learnedWorkspace({ linkedin: false });
    const auto = await queue(ctx);
    expect(auto.jobs).toHaveLength(0);
    expect(auto.outcome.plan).toBe("offer");
  });

  it("hands Sage the facts, stores the new set, then sets the old suggestions aside", async () => {
    const { db, ctx, runStrategyJob } = await learnedWorkspace();
    const old = db.rows("customer_profiles").map((r) => r.id);
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [profile("Ops leaders", 1), profile("RevOps at Series A SaaS", 2)] });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true, relearnFrom: RUN });

    const input = strategyMock.mock.calls.at(-1)![1] as { learned?: string; replacing?: string[]; existingProfiles?: unknown[] };
    expect(input.learned).toContain("Revenue audits");
    expect(input.replacing?.sort()).toEqual(["Agency owners", "Founders", "Ops leaders"]);
    expect(input.existingProfiles).toEqual([]);
    // A kept segment keeps its name: the old row is set aside, the new one stored.
    for (const id of old) expect(db.find("customer_profiles", { id })?.do_not_pursue).toBe(true);
    const fresh = db.rows("customer_profiles").filter((r) => !old.includes(r.id));
    expect(fresh.map((r) => r.name).sort()).toEqual(["Ops leaders", "RevOps at Series A SaaS"]);
    expect(fresh.every((r) => !r.do_not_pursue && !r.approved_at)).toBe(true);
    expect(fresh.map((r) => r.priority).sort()).toEqual([1, 2]);
    expect(db.rows("events").find((e) => e.name === "strategy.relearned")?.payload).toEqual({ profiles: 2, replaced: 3, manual: false });

    // The same run is never rewritten from twice.
    strategyMock.mockClear();
    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true, relearnFrom: RUN });
    expect(strategyMock).not.toHaveBeenCalled();
    expect(db.rows("events").find((e) => e.name === "strategy.relearn_skipped")?.payload).toEqual({ reason: "already_done", manual: false });
  });

  it("stops the automatic rewrite when somebody approved a strategy while it waited", async () => {
    const { db, ctx, runStrategyJob } = await learnedWorkspace();
    db.rows("customer_profiles")[0]!.approved_at = "2026-12-16T11:00:00Z";
    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true, relearnFrom: RUN });
    expect(strategyMock).toHaveBeenCalledTimes(1); // the first run only
    expect(db.rows("customer_profiles").some((r) => r.do_not_pursue)).toBe(false);
    expect(db.rows("events").find((e) => e.name === "strategy.relearn_skipped")?.payload).toEqual({ reason: "approved", manual: false });
  });

  it("a person's press never touches an approved strategy or one with a campaign", async () => {
    const { db, ctx, runStrategyJob } = await learnedWorkspace();
    const [approved, used, plain] = db.rows("customer_profiles");
    approved!.approved_at = "2026-12-01T00:00:00Z";
    db.seed("campaigns", [{ id: "c1", workspace_id: WORKSPACE, customer_profile_id: used!.id }]);
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [profile(String(approved!.name), 1), profile("RevOps at Series A SaaS", 2)] });

    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true, relearnFrom: RUN, manual: true });

    const input = strategyMock.mock.calls.at(-1)![1] as { replacing?: string[]; existingProfiles?: Array<{ name: string }> };
    expect(input.replacing).toEqual([plain!.name]);
    expect(input.existingProfiles?.map((p) => p.name).sort()).toEqual([approved!.name, used!.name].sort());
    expect(db.find("customer_profiles", { id: approved!.id })?.do_not_pursue ?? false).toBe(false);
    expect(db.find("customer_profiles", { id: approved!.id })?.approved_at).toBe("2026-12-01T00:00:00Z");
    expect(db.find("customer_profiles", { id: used!.id })?.do_not_pursue ?? false).toBe(false);
    expect(db.find("customer_profiles", { id: plain!.id })?.do_not_pursue).toBe(true);
    // A new one repeating an approved name is dropped, never a second list over the same people.
    expect(db.rows("customer_profiles").filter((r) => r.name === approved!.name)).toHaveLength(1);
  });

  it("leaves the suggestions alone when the rewrite stored nothing", async () => {
    const { db, ctx, runStrategyJob } = await learnedWorkspace();
    strategyMock.mockResolvedValue({ ...OUTPUT, customerProfiles: [] });
    await runStrategyJob(ctx, { workspaceId: WORKSPACE, userId: USER, expand: true, relearnFrom: RUN });
    expect(db.rows("customer_profiles").some((r) => r.do_not_pursue)).toBe(false);
  });
});
