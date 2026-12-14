/*
 * Somebody selling to the rep is not a lead (rule 77).
 *
 * Nora reads the rep's whole LinkedIn inbox, so recruiters, vendors, webinar
 * hosts and networking circles writing to the rep arrive beside real
 * prospects. They were classified on politeness: a recruiter's "How's Friday
 * looking, Anita?" read as interested, was drafted a reply, and was emailed
 * to the rep as a lead (New York Life, 15 Dec 2026: 14 such "interested"
 * messages, and 185 across seven workspaces since 1 Nov).
 *
 * The classifier says so first (`solicitation`). These patterns are the
 * floor under it, read only for a conversation no campaign started, where
 * the sender wrote first: their opening message says whose offer the thread
 * is about, so every later turn is judged by it.
 */

const SOLICITATION_PATTERNS: RegExp[] = [
  /\bcareer opportunit/i,
  /\b(join|joining) (our|my) (team|agency|firm|network|circle|community|chamber)\b/i,
  /\bopportunity for (successful |experienced )?(life insurance|financial|insurance)/i,
  /\b(recruit(ing|er)?|headhunt)/i,
  /\bwe('re| are) hiring\b/i,
  /\b(good|great) (match|fit) for our team\b/i,
  /\bwebinar\b/i,
  /\bmasterclass\b/i,
  /\b(networking|nurture) (event|circle|group|summit|session)\b/i,
  /\bnetworking summit\b/i,
  /\bchamber of commerce\b/i,
  /\bpaid (research|survey|study|consultation)\b/i,
  /\bresearch opportunity\b/i,
  /\bis your (organization|company|team|firm) looking to\b/i,
  /\bmy (team and i|company|firm) specializ(e|es) in\b/i,
];

/** Whether a message reads as the sender's own offer: a job, a vendor pitch, an event. */
export function readsAsSolicitation(text: string | null | undefined): boolean {
  if (!text) return false;
  return SOLICITATION_PATTERNS.some((p) => p.test(text));
}

/**
 * Whether a conversation no campaign started is the sender selling to the rep.
 *
 * `opening` is the first message in the thread when the sender wrote it (null
 * when the rep wrote first: then the thread is the rep's, and only the latest
 * message is read). A thread the sender opened with their own pitch stays
 * theirs, so "What time works?" later on is about their call, not ours.
 */
export function strangerIsSoliciting(input: {
  modelSaysSolicitation: boolean;
  opening: string | null;
  latest: string;
}): boolean {
  if (input.modelSaysSolicitation) return true;
  return readsAsSolicitation(input.opening) || readsAsSolicitation(input.latest);
}
