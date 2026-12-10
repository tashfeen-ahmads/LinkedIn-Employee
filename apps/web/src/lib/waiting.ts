/**
 * How long a held reply has waited, said on its card.
 *
 * The inbox listed held conversations oldest first and never said how old, so
 * a draft from five weeks ago looked exactly like one from this morning (130
 * drafts waiting on 10 Dec 2026, a hundred of them over three days). Under a
 * day says nothing: that is the inbox working. Two days is a warning and a
 * week is the point most prospects have moved on.
 */
export function waitingFor(
  since: string | null | undefined,
  now: number = Date.now(),
): { label: string; tone: "plain" | "warning" | "danger" } | null {
  if (!since) return null;
  const ms = now - Date.parse(since);
  if (!Number.isFinite(ms) || ms < 24 * 3_600_000) return null;
  const days = Math.floor(ms / (24 * 3_600_000));
  const label = days === 1 ? "Waiting 1 day" : `Waiting ${days} days`;
  return { label, tone: days >= 7 ? "danger" : days >= 2 ? "warning" : "plain" };
}
