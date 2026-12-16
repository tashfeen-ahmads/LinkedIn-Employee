import Link from "next/link";
import { campaignRunLabel, stagesFor, type CampaignRunState, type CtaKind, type FunnelCounts } from "@le/shared";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/submit-button";
import { label } from "@/lib/labels";
import { NavIcon } from "@/components/icons";

/**
 * One campaign on the campaigns list, as a card a person can read at a glance.
 *
 * The list was a column of rows each carrying its connection note: the one
 * fact a person scanning their campaigns does not need, and none of the ones
 * they do — is it sending, how far through the list is it, is anybody
 * answering, does it want me. Those are the card now, in that order.
 *
 * The tiles follow the campaign's goal (rule 29, `stagesFor`): a campaign that
 * is not asking for a meeting has no Booked tile, because a permanent zero
 * there reports a working campaign as a failing one.
 *
 * The action is the one thing a person does to a campaign from here. Pause and
 * Resume are presses; a draft opens instead, because launching is the one
 * action that reaches strangers and it happens after the list and the copy
 * have been read, never from a card that shows neither.
 */
export interface CampaignCardData {
  id: string;
  name: string;
  status: string;
  createdAt: string;
  strategy: string | null;
  goal: CtaKind;
  people: number;
  waiting: number;
  counts: FunnelCounts;
  /** One line on what this campaign needs from the person, if anything. */
  needs: { text: string; tone: "attention" | "quiet" };
  /**
   * What "running" means today (`campaignRunState`). Absent reads as the
   * stored status. A running campaign that sends nobody never says Running.
   */
  runState?: CampaignRunState;
}

export function CampaignCard({
  campaign,
  statusAction,
  deleteAction,
}: {
  campaign: CampaignCardData;
  /** Kept for callers; the card no longer prints a date. */
  timezone?: string | null;
  /** The campaign's own pause and launch action, so this card never has a second way to do either. */
  statusAction: (formData: FormData) => Promise<void>;
  /** The campaign's own delete, the same one its settings use. */
  deleteAction?: (formData: FormData) => Promise<void>;
}) {
  const { counts } = campaign;
  const invited = counts.invited;
  const booked = stagesFor(campaign.goal).some((stage) => stage.key === "meetings");
  const href = `/app/campaigns/${campaign.id}`;
  const runState = campaign.runState ?? "not_running";
  const quiet = runState !== "sending" && runState !== "not_running";
  const tone = quiet ? "warning" : campaign.status === "running" ? "positive" : campaign.status === "paused" ? "warning" : "";
  // The card's own state, for its top edge: a live campaign, a draft, or one
  // that has stopped for some reason. Said in words by the pill beside it.
  const state = quiet || campaign.status === "paused" ? "held" : campaign.status === "running" ? "live" : "draft";

  /*
   * The funnel in four short bars on ONE scale: everybody on the list. Each
   * bar is that stage's share of the whole audience, so "12 accepted" next to
   * "140 people" looks like twelve of a hundred and forty, never like a full
   * bar (rule 35's shared scale, drawn small). The last stage follows the goal
   * (rule 29): Booked for a meeting campaign, Interested otherwise.
   */
  const scale = Math.max(1, campaign.people);
  const bars: Array<{ label: string; value: number }> = [
    { label: "Invited", value: invited },
    { label: "Accepted", value: counts.accepted },
    { label: "Replied", value: counts.replied },
    booked ? { label: "Booked", value: counts.meetings } : { label: "Interested", value: counts.positive },
  ];

  return (
    <article className="cmp-card" data-state={state}>
      <div className="cmp-body">
        <div className="cmp-head">
          <span className="cmp-mark" aria-hidden="true">
            <NavIcon name="campaigns" />
          </span>
          <div className="cmp-title-wrap">
            <h3 className="cmp-title">
              <Link href={href} title={campaign.name}>
                {campaign.name}
              </Link>
            </h3>
            <p className="cmp-via" title={campaign.strategy ?? undefined}>
              {campaign.strategy ? `For ${campaign.strategy}` : "From your prospect list"}
            </p>
          </div>
          <span className={`pill cmp-pill ${tone}`}>{campaignRunLabel(runState, label(campaign.status))}</span>
        </div>

        <p className="cmp-audience">
          <NavIcon name="prospects" className="cmp-audience-icon" />
          <span className="nums">
            <strong>{campaign.people.toLocaleString()}</strong> {campaign.people === 1 ? "person" : "people"}
          </span>
          {campaign.waiting > 0 ? (
            <span className="cmp-audience-left nums">{campaign.waiting.toLocaleString()} still to invite</span>
          ) : null}
        </p>

        <ul className="cmp-funnel" aria-label={`Out of ${campaign.people} people on the list`}>
          {bars.map((bar, i) => (
            <li key={bar.label} className="cmp-funnel-row">
              <span className="cmp-funnel-label">{bar.label}</span>
              <span className="cmp-funnel-track" aria-hidden="true">
                <span
                  className={`cmp-funnel-fill is-s${i + 1}`}
                  style={{ width: `${bar.value > 0 ? Math.max(2, Math.min(100, (bar.value / scale) * 100)) : 0}%` }}
                />
              </span>
              <span className="cmp-funnel-value nums">{bar.value.toLocaleString()}</span>
            </li>
          ))}
        </ul>

        <p className={`small cmp-needs${campaign.needs.tone === "attention" ? " is-attention" : ""}`}>
          <span className="cmp-dot" aria-hidden="true" />
          {campaign.needs.text}
        </p>
      </div>

      {/*
        One obvious action and, at most, one quiet one. Pause sat in a
        full-width outlined button with an arrow beside it, so the most
        common thing to do with a running campaign (look at it) was the
        smaller control, and stopping it was the bigger one.
      */}
      <div className="cmp-foot">
        {campaign.status === "draft" ? (
          <Link className="btn cmp-main" href={href}>
            Review and launch
          </Link>
        ) : campaign.status === "paused" ? (
          <>
            <form action={statusAction} className="cmp-main">
              <input type="hidden" name="campaignId" value={campaign.id} />
              <input type="hidden" name="status" value="running" />
              <SubmitButton className="btn block" pendingLabel="Resuming…">
                Resume
              </SubmitButton>
            </form>
            <Link className="btn ghost cmp-side" href={href}>
              Open
            </Link>
          </>
        ) : (
          <>
            {/* The one thing that moves a quiet running campaign, in place of
                "Open": a plan, or more people. */}
            {runState === "waiting_for_plan" ? (
              <Link className="btn cmp-main" href="/app/profile/billing">
                Choose a plan
              </Link>
            ) : runState === "finished" ? (
              <Link className="btn secondary cmp-main" href={`${href}/people`}>
                Find more
              </Link>
            ) : (
              <Link className="btn secondary cmp-main" href={href}>
                Open campaign
              </Link>
            )}
            {campaign.status === "running" ? (
              <form action={statusAction} className="cmp-side">
                <input type="hidden" name="campaignId" value={campaign.id} />
                <input type="hidden" name="status" value="paused" />
                <input type="hidden" name="back" value="list" />
                <SubmitButton className="btn ghost" pendingLabel="Pausing…">
                  Pause
                </SubmitButton>
              </form>
            ) : null}
          </>
        )}
        {deleteAction ? (
          <form action={deleteAction} className="cmp-side">
            <input type="hidden" name="campaignId" value={campaign.id} />
            <input type="hidden" name="back" value="list" />
            <ConfirmButton className="btn ghost" confirmLabel="Delete for good" pendingLabel="Deleting…">
              Delete
            </ConfirmButton>
          </form>
        ) : null}
      </div>
    </article>
  );
}
