import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runCampaignTick } from "../src/jobs/campaign-tick.js";
import { SEQUENCE_WENT_QUIET } from "../src/sequence.js";
import { CAMPAIGN, drain, harness, memoryQueue } from "./loop-harness.js";

/*
 * Rule 83. A campaign that stood still for weeks used to carry on mid-sequence
 * with people who had forgotten it. The last message they got decides, never
 * the due date, which repairs re-date.
 */

const NOW = new Date("2026-10-07T13:00:00Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString();

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

async function run(lastMessageDaysAgo: number | null) {
  const setup = harness(NOW, {
    steps: [
      { campaign_id: CAMPAIGN, variant_id: null, step_number: 1, delay_days: 0, message: "Thanks for connecting." },
      { campaign_id: CAMPAIGN, variant_id: null, step_number: 2, delay_days: 3, message: "Is this on your list this quarter?" },
    ],
  });
  for (const t of ["pitches", "campaign_variants", "conversations", "messages", "agents", "hooks", "ctas"]) setup.db.seed(t, []);
  const first = lastMessageDaysAgo === null;
  const id = setup.prospect({
    status: first ? "accepted" : "messaged_1",
    last_step_sent: first ? 0 : 1,
    invited_at: daysAgo(60),
    accepted_at: daysAgo(50),
    // Due an hour ago whatever the silence: what a repair leaves behind.
    next_action_at: "2026-10-07T12:00:00Z",
  });
  const row = setup.db.find("campaign_prospects", { id })!;
  const campaign = setup.db.rows("campaigns")[0]!;
  if (!first) {
    setup.db.seed("conversations", [
      { id: "conv-1", workspace_id: campaign.workspace_id, prospect_id: row.prospect_id, linkedin_account_id: campaign.linkedin_account_id, campaign_id: CAMPAIGN },
    ]);
    setup.db.seed("messages", [
      { id: "m-0", conversation_id: "conv-1", direction: "outbound", sent_at: daysAgo(lastMessageDaysAgo + 5) },
      { id: "m-1", conversation_id: "conv-1", direction: "outbound", sent_at: daysAgo(lastMessageDaysAgo) },
    ]);
  }
  const { jobs, queues } = memoryQueue();
  await runCampaignTick(setup.db.asDb(), queues, NOW);
  await drain(setup.ctx, jobs);
  return { sent: setup.linkedin.sentMessages.map((m) => m.text), row: setup.db.find("campaign_prospects", { id })! };
}

describe("a follow-up after a long silence", () => {
  it("is not sent, and the sequence ends", async () => {
    const { sent, row } = await run(17);
    expect(sent).toEqual([]);
    expect(row).toMatchObject({ status: "closed", status_reason: SEQUENCE_WENT_QUIET, next_action_at: null });
  });

  it("still goes out when it is only a few days late", async () => {
    const { sent, row } = await run(9);
    expect(sent).toEqual(["Is this on your list this quarter?"]);
    expect(row.status).toBe("messaged_2");
  });

  it("never withholds the first message: somebody who accepted is owed one", async () => {
    const { sent } = await run(null);
    expect(sent).toEqual(["Thanks for connecting."]);
  });
});
