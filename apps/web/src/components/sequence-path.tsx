import { BRAND } from "@le/shared";
import { NavIcon } from "./icons";
import { withVariables, type SequenceStep } from "./sequence";

/*
 * The application's drawing of a sequence, kept apart from `sequence.tsx` so
 * the step definitions (and the marketing page that reads them) do not carry
 * the icon set with them.
 */

/** The glyph for a step: an eye, a person joining, a message, then waiting. */
function stepIcon(step: SequenceStep, i: number, steps: SequenceStep[]): string {
  if (step.kind === "view") return "view";
  if (step.kind === "invite") return "invite";
  // The first message answers an acceptance; every one after it waits on the
  // message before it, which is what the clock says.
  const firstMessage = steps.findIndex((s) => s.kind === "message");
  return i === firstMessage ? "support" : "clock";
}

/**
 * The sequence as a vertical timeline: a spine with one node per step, each
 * step a card saying what it is, when it happens and, for a message, how it
 * reads, drawn as the bubble it arrives as. A lock sits beside every timing
 * the product sets rather than the person, and the reason is written under
 * the step, never left to a tooltip (rule 52: the steps the product owns
 * carry the reason they are not editable). The words are edited in the form
 * below the drawing; the bubble is a preview of what is saved.
 */
export function SequencePath({ steps }: { steps: SequenceStep[] }) {
  return (
    <ol className="tl">
      {steps.map((step, i) => (
        <li key={`${step.label}-${i}`} className="tl-step" data-kind={step.kind ?? "message"}>
          <span className="tl-node" aria-hidden="true">
            <NavIcon name={stepIcon(step, i, steps)} />
          </span>
          <div className="tl-card">
            <div className="tl-head">
              <span className="tl-num">Step {i + 1}</span>
              <p className="tl-label">
                {step.label}
                {step.variant ? <span className="pill plain tiny">{step.variant}</span> : null}
              </p>
              {step.fixed ? (
                <span className="tl-owner">
                  <NavIcon name="lock" className="tl-lock" />
                  Set by {BRAND.name}
                </span>
              ) : null}
            </div>
            <p className="tl-when">
              <NavIcon name="clock" className="tl-clock" />
              {step.when}
            </p>
            {step.body ? <p className="tl-bubble">{withVariables(step.body)}</p> : null}
            {step.fixed ? <p className="tl-why">{step.fixed}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
