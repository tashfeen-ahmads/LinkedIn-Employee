import { countSiteFacts } from "@le/shared";
import { SubmitButton } from "@/components/submit-button";
import { Source } from "@/components/site-research";
import { confirmSiteResearch } from "@/lib/site-research-actions";
import { rewriteFromLearned } from "@/lib/relearn-actions";
import type { ResearchRun } from "@/lib/site-research";

/**
 * "Is this right about your business?" on setup's strategy step (rule 80).
 *
 * What Nora read (the site, the company page, the rep's own profile) reaches
 * no message until somebody confirms it, and nobody went back to the first
 * step to do that: on 16 Dec 2026 no business in production was confirmed,
 * so every writer fell back to the one-line offer. So the check is here, on
 * the step everybody passes, as a list to keep or remove and one button. It
 * posts to the same action as Profile, Company (`confirmSiteResearch`), which
 * is what stamps the business approved and so what `sellerBrief` reads.
 *
 * Every fact keeps its source, and the toggle is a pair of radios named as
 * the full review form names its removals, so what is confirmed is exactly
 * what was shown.
 */
export function LearnedConfirm({ run, canConfirm }: { run: ResearchRun; canConfirm: boolean }) {
  const facts = run.facts;
  if (!facts || run.status !== "done" || run.confirmed_at || !countSiteFacts(facts)) return null;
  const groups: Array<{ title: string; items: Array<{ name: string; text: string; detail?: string | null; sourceUrl: string }> }> = [
    {
      title: "What you sell",
      items: facts.services.map((s, i) => ({ name: `services.${i}`, text: s.name, detail: [s.description, s.price].filter(Boolean).join(" · ") || null, sourceUrl: s.sourceUrl })),
    },
    { title: "Who buys it", items: facts.whoTheyServe.map((w, i) => ({ name: `who.${i}`, text: w.text, sourceUrl: w.sourceUrl })) },
    {
      title: "Proof and results",
      items: facts.proof.map((p, i) => ({ name: `proof.${i}`, text: p.client ? `${p.client}: ${p.text}` : p.text, sourceUrl: p.sourceUrl })),
    },
    { title: "What makes you different", items: facts.differentiators.map((d, i) => ({ name: `diff.${i}`, text: d.text, sourceUrl: d.sourceUrl })) },
  ].filter((g) => g.items.length);

  return (
    <section id="website-research" className="lc-card" aria-labelledby="lc-title">
      <div className="lc-head">
        <p className="lc-eyebrow">What Nora learned</p>
        <h3 id="lc-title">Is this right about your business?</h3>
        <p className="small muted">
          Nora read your website and your LinkedIn. Keep what is right and remove what is not. Your messages use only
          what you confirm.
        </p>
      </div>
      <form action={confirmSiteResearch} className="lc-form">
        <input type="hidden" name="researchId" value={run.id} />
        <input type="hidden" name="returnTo" value="/onboarding?step=strategy" />
        {groups.map((group) => (
          <fieldset key={group.title} className="lc-group" disabled={!canConfirm}>
            <legend>{group.title}</legend>
            <ul className="lc-facts">
              {group.items.map((item) => (
                <li key={item.name} className="lc-fact">
                  <div className="lc-fact-body">
                    <p className="lc-fact-text">{item.text}</p>
                    {item.detail ? <p className="small muted">{item.detail}</p> : null}
                    <Source url={item.sourceUrl} />
                  </div>
                  <div className="lc-toggle" role="radiogroup" aria-label={`Keep or remove: ${item.text}`}>
                    <label>
                      <input type="radio" name={`${item.name}.remove`} value="" defaultChecked />
                      <span>Keep</span>
                    </label>
                    <label>
                      <input type="radio" name={`${item.name}.remove`} value="on" />
                      <span>Remove</span>
                    </label>
                  </div>
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
        <p className="small lc-price">
          <strong>Pricing:</strong> {facts.pricing.published ? facts.pricing.summary : "No price is published, so Nora never quotes one."}
        </p>
        {canConfirm ? (
          <div className="lc-actions">
            <SubmitButton pendingLabel="Confirming…">Confirm</SubmitButton>
            <span className="small muted">You can change these later in Profile, Company.</span>
          </div>
        ) : (
          <p className="small muted">An owner or admin of this workspace confirms these.</p>
        )}
      </form>
    </section>
  );
}

/**
 * "Nora has learned more about your business. Rewrite the suggestions?"
 * (rule 80). Shown where the automatic rewrite stood aside, to owners and
 * admins only; it runs the same path the worker takes on its own.
 */
export function RelearnOffer({ returnTo }: { returnTo: "/app/strategy" | "/onboarding?step=strategy" }) {
  return (
    <div className="lc-offer" role="status">
      <p>
        <strong>Nora has learned more about your business.</strong> Rewrite the suggestions?
      </p>
      <p className="small muted">Approved strategies and anything with a campaign stay exactly as they are.</p>
      <form action={rewriteFromLearned}>
        <input type="hidden" name="returnTo" value={returnTo} />
        <SubmitButton className="btn secondary small" pendingLabel="Starting…">
          Rewrite the suggestions
        </SubmitButton>
      </form>
    </div>
  );
}
