import type { PlanFeature } from "@/lib/plans";

/**
 * Drawn figures added in the 22 Dec 2026 media pass: the withdraw click path,
 * cited daily ranges beside Nora's caps, and who does each step on each plan.
 * HTML rather than SVG, so the words wrap on a phone and stay readable text;
 * `label` is each figure's alt text. Every number is passed in by the page
 * from the constant it already prints.
 */

export interface PathRow {
  where: string;
  steps: readonly string[];
}

/** Numbered steps in order, one row per device; the rows stack on a phone. */
export function ClickPath({ label, rows, caption }: { label: string; rows: readonly PathRow[]; caption: string }) {
  return (
    <figure className="mf" aria-label={label}>
      {rows.map((row) => (
        <div key={row.where} className="mf-path">
          <p className="mf-path-where">{row.where}</p>
          <ol className="mf-path-steps">
            {row.steps.map((step, i) => (
              <li key={step}>
                <span className="mf-path-n" aria-hidden="true">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export interface DailyRange {
  label: string;
  /** The commonly cited range, low to high. */
  cited: readonly [number, number];
  /** Nora's daily cap: one number, or where the ramp starts and ends. */
  cap: number | readonly [number, number];
  capText: string;
}

/** Cited band above, Nora's cap below, every row on one scale from zero to `max`. */
export function DailyRanges({
  label,
  name,
  rows,
  max,
  caption,
}: {
  label: string;
  name: string;
  rows: readonly DailyRange[];
  max: number;
  caption: string;
}) {
  const pos = (v: number) => `${((v / max) * 100).toFixed(2)}%`;
  const ticks = [0, 1, 2, 3].map((i) => Math.round((max * i) / 3));
  return (
    <figure className="mf" aria-label={label}>
      <ul className="mf-ranges">
        {rows.map((row) => {
          const [from, to] = typeof row.cap === "number" ? [row.cap, row.cap] : row.cap;
          return (
            <li key={row.label}>
              <p className="mf-range-title">{row.label}</p>
              <div className="mf-range is-cited">
                <span className="mf-range-name">Commonly cited</span>
                <span className="mf-range-track" aria-hidden="true">
                  <span className="mf-range-band" style={{ left: pos(row.cited[0]), width: pos(row.cited[1] - row.cited[0]) }} />
                </span>
                <span className="mf-range-value">
                  {row.cited[0]} to {row.cited[1]}
                </span>
              </div>
              <div className="mf-range is-cap">
                <span className="mf-range-name">{name}</span>
                <span className="mf-range-track" aria-hidden="true">
                  {to > from ? <span className="mf-range-band" style={{ left: pos(from), width: pos(to - from) }} /> : null}
                  {to > from ? <span className="mf-range-dot" style={{ left: pos(from) }} /> : null}
                  <span className="mf-range-dot" style={{ left: pos(to) }} />
                </span>
                <span className="mf-range-value">{row.capText}</span>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mf-range is-axis" aria-hidden="true">
        <span className="mf-range-name" />
        <span className="mf-range-axis">
          {ticks.map((t) => (
            <span key={t} style={{ left: pos(t) }}>
              {t}
            </span>
          ))}
        </span>
        <span className="mf-range-value" />
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** Who acts, read from the plan table's own value: "You ..." is the person's part, false is nobody. */
function whoDoes(value: string | boolean, name: string): { who: string; tone: "nora" | "you" | "none"; detail?: string } {
  if (value === false) return { who: "Not included", tone: "none" };
  if (value === true) return { who: name, tone: "nora" };
  return /^You\b/.test(value) ? { who: value, tone: "you" } : { who: name, tone: "nora", detail: value };
}

/** One row per step, one column per plan, a word and a tint in every cell. */
export function WhoDoesWhat({
  label,
  name,
  steps,
  caption,
}: {
  label: string;
  name: string;
  steps: readonly PlanFeature[];
  caption: string;
}) {
  return (
    <figure className="mf mf-who" aria-label={label}>
      <ol className="mf-who-steps">
        {steps.map((step) => (
          <li key={step.label}>
            <p className="mf-who-step">{step.label}</p>
            {(["pro", "autopilot"] as const).map((plan) => {
              const cell = whoDoes(step[plan], name);
              return (
                <p key={plan} className={`mf-who-cell is-${cell.tone}`}>
                  <span className="mf-who-plan">{plan === "pro" ? "Pro" : "Autopilot"}</span>
                  <strong>{cell.who}</strong>
                  {cell.detail ? <span className="mf-who-detail">{cell.detail}</span> : null}
                </p>
              );
            })}
          </li>
        ))}
      </ol>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export interface CountedRow {
  label: string;
  part: number;
  whole: number;
  /** The percentage, worked out by the page from part and whole. */
  value: number;
}

/**
 * The same replies over different totals, on one scale: the bar changes
 * length while the number of replies does not. Server-only.
 */
export function SameReplies({ caption, rows }: { caption: string; rows: readonly CountedRow[] }) {
  const top = Math.max(...rows.map((r) => r.value), 1);
  return (
    <figure className="ga1-figure">
      <ul className="ga1-bars" aria-label={caption}>
        {rows.map((row) => (
          <li key={row.label}>
            <div className="ga1-bars-head">
              <span className="ga1-bars-label">{row.label}</span>
              <span className="ga1-bars-value">{row.value}%</span>
            </div>
            <span className="ga1-bars-track" aria-hidden="true">
              <span className="ga1-bars-fill" style={{ width: `${((row.value / top) * 100).toFixed(2)}%` }} />
            </span>
            <span className="ga1-bars-note">
              {row.part} replies divided by {row.whole}
            </span>
          </li>
        ))}
      </ul>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export interface TalliedRow {
  label: string;
  /** People whose status cell says this today. */
  status: number;
  /** People with a date in this column. */
  dates: number;
}

/**
 * The same people counted by a status cell and by dates, one pair of bars per
 * stage on one scale: the status bars shrink as people move on. Server-only.
 */
export function StatusVsDates({ caption, total, rows }: { caption: string; total: number; rows: readonly TalliedRow[] }) {
  const bar = (count: number, tone: string, by: string) => (
    <>
      <span className="ga1-bars-track" aria-hidden="true">
        <span className={`ga1-bars-fill${tone}`} style={{ width: `${((count / total) * 100).toFixed(2)}%` }} />
      </span>
      <span className="ga1-bars-note">
        {by}: {count}
      </span>
    </>
  );
  return (
    <figure className="ga1-figure">
      <ul className="ga1-bars" aria-label={caption}>
        {rows.map((row) => (
          <li key={row.label}>
            <div className="ga1-bars-head">
              <span className="ga1-bars-label">{row.label}</span>
            </div>
            {bar(row.status, " is-below", "Counted from a status column")}
            {bar(row.dates, "", "Counted from dates")}
          </li>
        ))}
      </ul>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
