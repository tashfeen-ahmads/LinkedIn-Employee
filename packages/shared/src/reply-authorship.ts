/**
 * Who wrote an outbound reply: the agent, or the rep in their own words.
 *
 * A reply the rep typed in the inbox is stored as a draft with this prompt
 * version, because no prompt wrote it and recording one would be a lie.
 */
export const MANUAL_PROMPT_VERSION = "manual";

/**
 * The `messages.source` an outbound reply is stored with.
 *
 * Every reply used to be stored as `agent`, the rep's own words included
 * (audit 14 Dec 2026, P2-2), so reports counted them as Nora's and anything
 * reading "what the agent said" in a thread read the rep's sentences as its
 * own. Typed by a person is `human`; everything else, autopilot and an
 * approved draft alike, is the agent's text (`approved_by` says who said yes).
 */
export function replySourceFor(promptVersion: string | null | undefined): "agent" | "human" {
  return promptVersion === MANUAL_PROMPT_VERSION ? "human" : "agent";
}
