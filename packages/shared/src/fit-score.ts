/**
 * The fit score: how well one person matches one strategy, as a whole number
 * out of 100 (rule 26).
 *
 * The scorer is a model and `callStructured` casts rather than parses, so the
 * zod bounds on its schema describe the answer to the model and enforce
 * nothing. A 4.2 on a 0..10 scale, a 140, a -5 or a NaN all reached the
 * prospects table as written, where every screen prints the number beside
 * "out of 100" and the queue cut-off compares against it.
 */

/**
 * Nobody scoring below this against the strategy is added to a campaign.
 * One definition: the targeting job filters by it and the campaign and
 * prospects screens say it in words, so the two can never disagree.
 */
export const MIN_FIT_TO_QUEUE = 60;

export const FIT_SCORE_MAX = 100;

/**
 * A score fit to store: an integer in 0..100. Anything that is not a finite
 * number is 0, never a guess, and `usable` is false so the caller can treat it
 * as unscored (disqualified) rather than as a very poor match that happened to
 * be read correctly.
 */
export function clampFitScore(value: unknown): { score: number; usable: boolean } {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  if (!Number.isFinite(n)) return { score: 0, usable: false };
  return { score: Math.min(FIT_SCORE_MAX, Math.max(0, Math.round(n))), usable: true };
}

/**
 * The highest score a match on title alone can earn (audit 10 Dec 2026).
 *
 * The rubric gives 85+ for title, seniority, industry and company size all
 * matching, but search results carry no industry and no size and only one
 * prospect in seven has an about text. The model could check one thing of
 * four, so it scored the title: 73% of 90+ reasons cited it, and the 90+ band
 * replied at 8.8% of accepted against 21.1% for 60 to 69, with one strategy of
 * car dealers averaging 88 and producing no interest at all.
 *
 * So a score above this needs evidence beyond the title line: an industry or a
 * company size, or an about text long enough to say what they do.
 */
export const TITLE_ONLY_FIT_CAP = 75;

const ABOUT_EVIDENCE_CHARS = 80;

export function capUnevidencedFit(
  score: number,
  evidence: { industry?: string | null; companySize?: string | null; about?: string | null },
): number {
  const known =
    Boolean(evidence.industry?.trim()) ||
    Boolean(evidence.companySize?.trim()) ||
    (evidence.about?.trim().length ?? 0) >= ABOUT_EVIDENCE_CHARS;
  return known ? score : Math.min(score, TITLE_ONLY_FIT_CAP);
}

/**
 * The scorer's evidence that really is on the person's profile (rule 73). Pure.
 *
 * The scorer is asked to copy the words it scored on, and `callStructured`
 * casts, so a quote is kept only when the candidate's own fields contain it.
 */
export function verifiedEvidence(
  evidence: unknown,
  candidate: {
    headline?: string | null;
    title?: string | null;
    company?: string | null;
    industry?: string | null;
    companySize?: string | null;
    location?: string | null;
    about?: string | null;
  },
): string[] {
  if (!Array.isArray(evidence)) return [];
  const norm = (v: string | null | undefined) => (v ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const seen = norm(
    [candidate.headline, candidate.title, candidate.company, candidate.industry, candidate.companySize, candidate.location, candidate.about].join(" | "),
  );
  return evidence.filter((e): e is string => typeof e === "string" && norm(e).length >= 3 && seen.includes(norm(e))).slice(0, 3);
}

/**
 * A score above the title-only cap needs both the facts (`capUnevidencedFit`)
 * and a quote from the profile the scorer actually used. Pure (rule 73).
 */
export function capUncitedFit(
  score: number,
  evidence: unknown,
  candidate: Parameters<typeof verifiedEvidence>[1],
): number {
  const capped = capUnevidencedFit(score, candidate);
  return verifiedEvidence(evidence, candidate).length ? capped : Math.min(capped, TITLE_ONLY_FIT_CAP);
}

/** The cut-off said in words, for the screens that explain the list. */
export function fitCutoffSentence(): string {
  return `Only people scoring ${MIN_FIT_TO_QUEUE} or more out of ${FIT_SCORE_MAX} against the strategy are added.`;
}
