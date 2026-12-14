import type { ReplyIntent } from "./schemas.js";

/*
 * A reply waiting for approval may go out on its own after a wait, if an owner
 * or admin turns it on (`auto_send_after_hours`, migration 0065). The worker
 * decides which drafts qualify (`autoSendAt`); these are the numbers both apps
 * say out loud, so the setting, the inbox and Needs you cannot disagree.
 */

/** The one wait offered: the same working day, with a real window to step in. */
export const AUTO_SEND_WAIT_HOURS = 4;

/** Who a held reply may go to on its own: somebody interested, or asking. */
export const AUTO_SEND_INTENTS: readonly ReplyIntent[] = ["interested", "question"];

/** Only owners and admins may write the workspace row (RLS), so only they may switch it. */
export const AUTO_SEND_ROLES: readonly string[] = ["owner", "admin"];

/**
 * How long a reply to a warm lead waits before the switch is offered where
 * the rep works (Needs you, the inbox). On 14 Dec 2026, three days after it
 * shipped, auto-send was on in none of 18 workspaces while 64 replies to warm
 * leads waited, 124 drafts older than three days among them: the setting
 * lived on a Profile tab nobody with a backlog opened.
 */
export const WARM_WAIT_NUDGE_HOURS = 24;
