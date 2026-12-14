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
    <div id="website-research" className="card profile-card">
      <h3>What your website says</h3>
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
          <p className="small" role="status">
            {progressSentence(run)}
          </p>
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

function Source({ url }: { url: string }) {
  return (
    <a className="small muted" href={url} target="_blank" rel="noreferrer">
      Source: {sourceLabel(url)}
    </a>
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
  return (
    <form action={confirmSiteResearch} className="stack-3">
      <input type="hidden" name="researchId" value={run.id} />
      <input type="hidden" name="returnTo" value={returnTo} />

      {facts.services.length ? (
        <fieldset className="stack-2" disabled={disabled}>
          <legend>
            <strong>Services</strong>
          </legend>
          {facts.services.map((s, i) => (
            <div key={`s${i}`} className="stack-2">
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
              <div className="cluster">
                <Source url={s.sourceUrl} />
                <Remove name={`services.${i}`} />
              </div>
            </div>
          ))}
        </fieldset>
      ) : null}

      <label className="field">
        <span>Pricing</span>
        <input name="pricing.summary" defaultValue={facts.pricing.summary} disabled={disabled || !facts.pricing.published} maxLength={600} />
        {facts.pricing.sourceUrl ? <Source url={facts.pricing.sourceUrl} /> : <span className="hint">No price is published on the pages read.</span>}
      </label>

      <FactList title="Who you serve" prefix="who" items={facts.whoTheyServe} disabled={disabled} />
      <FactList title="Proof: case studies, testimonials, clients" prefix="proof" items={facts.proof} disabled={disabled} />
      <FactList title="What makes you different" prefix="diff" items={facts.differentiators} disabled={disabled} />

      <label className="field">
        <span>How your site sounds</span>
        <input name="tone.summary" defaultValue={facts.tone.summary} disabled={disabled} maxLength={600} />
      </label>

      {canEdit ? (
        <div className="cluster">
          <SubmitButton pendingLabel="Confirming…">{run.confirmed_at ? "Confirm again" : "Confirm these facts"}</SubmitButton>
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
    <fieldset className="stack-2" disabled={disabled}>
      <legend>
        <strong>{title}</strong>
      </legend>
      {items.map((item, i) => (
        <div key={`${prefix}${i}`} className="stack-2">
          <textarea aria-label={title} name={`${prefix}.${i}.text`} defaultValue={item.text} rows={2} maxLength={600} />
          <div className="cluster">
            <Source url={item.sourceUrl} />
            <Remove name={`${prefix}.${i}`} />
          </div>
        </div>
      ))}
    </fieldset>
  );
}
