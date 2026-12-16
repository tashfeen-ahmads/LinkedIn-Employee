import { countSiteFacts } from "@le/shared";
import { AutoRefresh } from "@/components/auto-refresh";
import { SubmitButton } from "@/components/submit-button";
import { confirmSiteResearch, startSiteResearch } from "@/lib/site-research-actions";
import { inProgress, progressSentence, sourceLabel, type ResearchRun } from "@/lib/site-research";

/**
 * "Scrape my website", and the review of what it found (rule 74).
 *
 * Lives wherever a website field does: onboarding's first step and Profile,
 * Company. Nothing it finds reaches a message until somebody confirms it here,
 * and every fact links the page it came from so the confirmation is a check
 * rather than a click.
 */
export function SiteResearchPanel({
  run,
  websiteUrl,
  canEdit,
  returnTo,
}: {
  run: ResearchRun | null;
  websiteUrl: string | null;
  canEdit: boolean;
  returnTo: "/app/profile/company" | "/onboarding?step=business";
}) {
  const start = canEdit ? (
    <form action={startSiteResearch} className="cluster">
      <input type="hidden" name="returnTo" value={returnTo} />
      <input type="hidden" name="websiteUrl" value={websiteUrl ?? ""} />
      <SubmitButton className={run ? "btn secondary small" : "btn small"} pendingLabel="Starting…">
        {run ? "Scrape my website again" : "Scrape my website"}
      </SubmitButton>
      {!websiteUrl ? <span className="small muted">Add your website address first.</span> : null}
    </form>
  ) : null;

  return (
    <div id="website-research" className="card profile-card learned">
      <div className="learned-head">
        <h3>What Nora learned about your business</h3>
        {run ? <Sources run={run} /> : null}
      </div>
      {!run ? (
        <>
          <p className="small muted">
            Nora reads up to 20 pages of your site (services, pricing, case studies, testimonials, the menu and the
            footer) and writes down what you sell, each fact linked to the page it came from. You check it before any
            message uses it.
          </p>
          {start}
        </>
      ) : inProgress(run) ? (
        <>
          <div className="learning" role="status">
            <span className="learning-dot" aria-hidden="true" />
            <p className="small">{progressSentence(run)}</p>
          </div>
          <ul className="learning-steps" aria-hidden="true">
            <li className="is-on">Reading pages</li>
            <li className={run.status === "extracting" ? "is-on" : undefined}>Writing down the facts</li>
            <li>Ready for you to check</li>
          </ul>
          <AutoRefresh seconds={5} />
        </>
      ) : run.status === "failed" ? (
        <>
          <p className="small">{run.error ?? "Your site could not be read."}</p>
          <PagesRead run={run} />
          {start}
        </>
      ) : (
        <>
          <p className="small muted">
            Read {run.pages.length} {run.pages.length === 1 ? "page" : "pages"} of {sourceLabel(run.url)}
            {run.confirmed_at ? `. Confirmed ${new Date(run.confirmed_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}.` : ". Check it, correct anything wrong, then confirm."}
          </p>
          {run.error ? <p className="small">{run.error}</p> : null}
          <PagesRead run={run} />
          {run.facts ? <Review run={run} canEdit={canEdit} returnTo={returnTo} /> : null}
          {start}
        </>
      )}
    </div>
  );
}

function PagesRead({ run }: { run: ResearchRun }) {
  if (!run.pages.length && !run.pages_failed.length && !run.blocked_by_robots.length) return null;
  return (
    <details className="small">
      <summary>
        Pages read ({run.pages.length})
        {run.pages_failed.length ? `, could not read ${run.pages_failed.length}` : ""}
        {run.blocked_by_robots.length ? `, ${run.blocked_by_robots.length} the site asked us not to read` : ""}
      </summary>
      <ul>
        {run.pages.map((p) => (
          <li key={p.url}>
            <a href={p.url} target="_blank" rel="noreferrer">
              {p.title || sourceLabel(p.url)}
            </a>
          </li>
        ))}
        {run.pages_failed.map((p) => (
          <li key={`failed-${p.url}`} className="muted">
            {sourceLabel(p.url)}: {p.reason}
          </li>
        ))}
      </ul>
    </details>
  );
}

/** The company page and the rep's own profile Nora read through LinkedIn (rule 78) are cited by their LinkedIn address. */
function isLinkedInPage(url: string): boolean {
  return /^https?:\/\/(www\.)?linkedin\.com\/(company|showcase|in)\//i.test(url);
}
function isLinkedInProfile(url: string): boolean {
  return /^https?:\/\/(www\.)?linkedin\.com\/in\//i.test(url);
}

export function Source({ url }: { url: string }) {
  const li = isLinkedInPage(url);
  return (
    <a className={`fact-source${li ? " is-linkedin" : ""}`} href={url} target="_blank" rel="noreferrer">
      {li ? (isLinkedInProfile(url) ? "Your LinkedIn profile" : "LinkedIn page") : sourceLabel(url)}
    </a>
  );
}

/** Which of the two places were read on this run. */
function Sources({ run }: { run: ResearchRun }) {
  const linkedIn = run.pages.some((p) => isLinkedInPage(p.url) && !isLinkedInProfile(p.url));
  const profile = run.pages.some((p) => isLinkedInProfile(p.url));
  const sitePages = run.pages.filter((p) => !isLinkedInPage(p.url)).length;
  return (
    <ul className="learned-sources">
      <li className={sitePages ? "is-read" : undefined}>
        Website{sitePages ? `: ${sitePages} ${sitePages === 1 ? "page" : "pages"}` : ""}
      </li>
      <li className={linkedIn ? "is-read" : undefined}>
        {linkedIn ? "LinkedIn page read" : "LinkedIn page: read after you connect"}
      </li>
      {profile ? <li className="is-read">Your LinkedIn profile read</li> : null}
    </ul>
  );
}

function Remove({ name }: { name: string }) {
  return (
    <label className="small cluster">
      <input type="checkbox" name={`${name}.remove`} /> Remove
    </label>
  );
}

function Review({ run, canEdit, returnTo }: { run: ResearchRun; canEdit: boolean; returnTo: string }) {
  const facts = run.facts!;
  if (!countSiteFacts(facts) && !facts.tone.summary) {
    return <p className="small">Nothing about what you sell could be found on these pages. Add a description above instead.</p>;
  }
  const disabled = !canEdit;
  /*
   * A brief to read, not a form to fill. Every fact shows as text with the page
   * it came from; its fields sit under Edit, inside the same form, so what is
   * posted is exactly what is shown (the inputs keep their names for
   * `readReviewForm`).
   */
  return (
    <form action={confirmSiteResearch} className="learned-brief">
      <input type="hidden" name="researchId" value={run.id} />
      <input type="hidden" name="returnTo" value={returnTo} />

      <div className="brief-grid">
        {facts.services.length ? (
          <section className="brief-card brief-wide">
            <h4>What you sell</h4>
            <ul className="brief-list">
              {facts.services.map((s, i) => (
                <li key={`s${i}`}>
                  <p>
                    <strong>{s.name}</strong>
                    {s.price ? <span className="brief-price">{s.price}</span> : null}
                  </p>
                  {s.description ? <p className="small muted">{s.description}</p> : null}
                  <div className="brief-meta">
                    <Source url={s.sourceUrl} />
                    <details className="fact-edit">
                      <summary>Edit</summary>
                      <fieldset className="stack-2" disabled={disabled}>
                        <label className="field">
                          <span>Service</span>
                          <input name={`services.${i}.name`} defaultValue={s.name} maxLength={600} />
                        </label>
                        <label className="field">
                          <span>What it does</span>
                          <textarea name={`services.${i}.description`} defaultValue={s.description} rows={2} maxLength={600} />
                        </label>
                        <label className="field">
                          <span>Price (blank if the site gives none)</span>
                          <input name={`services.${i}.price`} defaultValue={s.price ?? ""} maxLength={600} />
                        </label>
                        <Remove name={`services.${i}`} />
                      </fieldset>
                    </details>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <FactList title="Who buys it" prefix="who" items={facts.whoTheyServe} disabled={disabled} />
        <FactList title="Proof and results" prefix="proof" items={facts.proof} disabled={disabled} />
        <FactList title="What makes you different" prefix="diff" items={facts.differentiators} disabled={disabled} />

        <section className="brief-card">
          <h4>Pricing</h4>
          <p className="small">{facts.pricing.published && facts.pricing.summary ? facts.pricing.summary : "No price is published on the pages read."}</p>
          <div className="brief-meta">
            {facts.pricing.sourceUrl ? <Source url={facts.pricing.sourceUrl} /> : null}
            {facts.pricing.published ? (
              <details className="fact-edit">
                <summary>Edit</summary>
                <input aria-label="Pricing" name="pricing.summary" defaultValue={facts.pricing.summary} disabled={disabled} maxLength={600} />
              </details>
            ) : (
              <input type="hidden" name="pricing.summary" value={facts.pricing.summary} disabled />
            )}
          </div>
        </section>

        <section className="brief-card">
          <h4>How you sound</h4>
          <p className="small">{facts.tone.summary || "Not clear from the pages read."}</p>
          <details className="fact-edit">
            <summary>Edit</summary>
            <input aria-label="How your site sounds" name="tone.summary" defaultValue={facts.tone.summary} disabled={disabled} maxLength={600} />
          </details>
        </section>
      </div>

      {canEdit ? (
        <div className="brief-confirm">
          <SubmitButton pendingLabel="Confirming…">{run.confirmed_at ? "Confirm again" : "Looks right, confirm"}</SubmitButton>
          <span className="small muted">Nothing here reaches a message until you confirm it.</span>
        </div>
      ) : (
        <p className="small muted">An owner or admin of this workspace confirms these.</p>
      )}
    </form>
  );
}

function FactList({
  title,
  prefix,
  items,
  disabled,
}: {
  title: string;
  prefix: string;
  items: Array<{ text: string; sourceUrl: string }>;
  disabled: boolean;
}) {
  if (!items.length) return null;
  return (
    <section className="brief-card">
      <h4>{title}</h4>
      <ul className="brief-list">
        {items.map((item, i) => (
          <li key={`${prefix}${i}`}>
            <p className="small">{item.text}</p>
            <div className="brief-meta">
              <Source url={item.sourceUrl} />
              <details className="fact-edit">
                <summary>Edit</summary>
                <fieldset className="stack-2" disabled={disabled}>
                  <textarea aria-label={title} name={`${prefix}.${i}.text`} defaultValue={item.text} rows={2} maxLength={600} />
                  <Remove name={`${prefix}.${i}`} />
                </fieldset>
              </details>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
