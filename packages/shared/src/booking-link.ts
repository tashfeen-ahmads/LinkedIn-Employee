/**
 * What a rep's own scheduling link costs the numbers (rule 31).
 *
 * A booking made on Calendly happens on Calendly: no webhook we are entitled
 * to and nothing to poll. So wherever a meeting count is shown for a rep or a
 * campaign that relies on that link, this sentence goes beside it, because a
 * zero with nothing next to it reads as a campaign that booked nobody.
 *
 * One sentence, read by every screen that needs it, so the meetings page, the
 * overview and the campaign funnel cannot each explain it differently.
 */
export const EXTERNAL_BOOKINGS_UNCOUNTED =
  "Meetings booked through your own scheduling link, such as Calendly or Cal.com, happen on that page, so Nora only knows about one when the prospect says they booked or you mark it booked in the Inbox. Those are counted and listed under Booked elsewhere, without a time. Check that calendar for the rest.";

/**
 * A meeting somebody booked where we could not see the time (rule 72): the
 * prospect said so, or the rep pressed "I have booked it" on a hold that kept
 * no time. Written as a `meeting.booked` event with no `startsAt` and never as
 * a `meetings` row, because an invented time would block a real slot
 * (rule 18). The Meetings page lists these from the event so the count the
 * funnel shows has names behind it (rule 76).
 */
export function isBookedElsewhere(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") return false;
  const p = payload as { startsAt?: unknown; external?: unknown; manual?: unknown; via?: unknown };
  if (typeof p.startsAt === "string" && p.startsAt) return false;
  return p.external === true || p.manual === true;
}

/** Whether a profile's booking link is set to anything at all. */
export function hasOwnBookingLink(url: string | null | undefined): boolean {
  return typeof url === "string" && url.trim().length > 0;
}
