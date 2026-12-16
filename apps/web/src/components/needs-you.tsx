import Link from "next/link";
import { NOTHING_NEEDS_YOU, type NeedsYouItem, type NeedsYouKind } from "@le/shared";
import { NavIcon } from "./icons";
import { Section } from "./page";
import { SubmitButton } from "./submit-button";
import { turnOnAutoSend } from "@/app/app/inbox/actions";

/**
 * A glyph per kind, from the sidebar's own set, so a row points at the screen
 * that fixes it by the same picture the sidebar uses for that screen.
 */
const ICON: Record<NeedsYouKind, string> = {
  loop_stalled: "system",
  linkedin_disconnected: "profile",
  webhook_refused: "inbox",
  held_reply: "inbox",
  held_booking: "meetings",
  pitch_unapproved: "posts",
  hook_unapproved: "posts",
  strategy_unapproved: "strategies",
  meeting_hours_unset: "meetings",
  calendar_failing: "meetings",
  campaign_unlaunched: "campaigns",
  thin_notes: "posts",
  cta_missing: "cta",
  setup_unfinished: "campaigns",
  posts_unapproved: "posts",
  plan_needed: "billing",
  invite_backlog: "campaigns",
  campaign_finished: "campaigns",
  campaign_sharing: "campaigns",
  warm_replies_waiting: "inbox",
  learned_unconfirmed: "profile",
};

/**
 * What needs you, as the first and largest thing on the screen.
 *
 * The overview used to open with a next-step card, a strategy panel, a
 * six-item checklist, a row of counters and a table — five sections of equal
 * weight, and the answer to "what is stopped until I do something" distributed
 * across all of them. A screen where everything is equally important tells you
 * nothing, which is rule 32's argument about the sidebar applied to the page it
 * points at.
 *
 * One row per kind, each with the single action that unblocks it, in the order
 * the work actually costs something. A blocker gets the loud treatment because
 * every row under it is a job that cannot finish.
 *
 * Zero rows is the good day and it gets a sentence, not an apology. A dashboard
 * that looks broken when everything is fine teaches people to stop opening it.
 */
export function NeedsYou({
  items,
  canSwitchAutoSend = false,
}: {
  items: NeedsYouItem[];
  /** The reader may turn on auto-send, so that row's button does it in one press. */
  canSwitchAutoSend?: boolean;
}) {
  if (items.length === 0) {
    return (
      <Section
        id="needs-you"
        title={NOTHING_NEEDS_YOU}
        surface={{ className: "card needs-you-clear", eyebrow: "Nothing waiting" }}
      />
    );
  }

  /*
   * One panel, rows divided by hairlines.
   *
   * A card per row made six things look like six separate features; a list in
   * one surface reads as one queue. Each row is the sentence, what it costs if
   * nobody does it, and the one action that clears it, outlined so the list
   * does not turn into a column of primary buttons. A blocker keeps the solid
   * button and the danger glyph, because every row under it is a job that
   * cannot finish until it is done.
   */
  return (
    <Section
      id="needs-you"
      title="Needs you"
      surface={{
        className: "needs-you",
        headingClassName: "needs-you-heading",
        aside: <span className="needs-you-count">{items.length === 1 ? "1 thing" : `${items.length} things`}</span>,
      }}
    >

      <ul className="needs-you-list">
        {items.map((item) => (
          <li key={item.kind} className={`needs-you-item ${item.tone}`}>
            <span className="needs-you-icon" aria-hidden="true">
              <NavIcon name={ICON[item.kind] ?? "dot"} />
            </span>
            <div className="needs-you-text">
              <p className="needs-you-title">{item.title}</p>
              <p className="small muted prose">{item.why}</p>
            </div>
            {item.kind === "warm_replies_waiting" && canSwitchAutoSend ? (
              // One press, where the backlog is: the same write as Profile,
              // Replies, and the notice says what it does not change.
              <form action={turnOnAutoSend}>
                <input type="hidden" name="back" value="/app" />
                <SubmitButton className="btn small secondary" pendingLabel="Turning on…">
                  {item.action}
                </SubmitButton>
              </form>
            ) : (
              <Link className={`btn small${item.tone === "blocker" ? "" : " secondary"}`} href={item.href}>
                {item.kind === "warm_replies_waiting" ? "Open the inbox" : item.action}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}
