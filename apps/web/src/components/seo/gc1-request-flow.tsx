/**
 * A numbered decision path: each question has the branch that stops, with its
 * outcome, and the way on to the next one. Used for the cause-to-fix flow on
 * /guides/linkedin-connection-request-not-sending and, with `actionLabel` and
 * the "route" tone, for the route chooser on
 * /guides/message-someone-on-linkedin-without-connecting.
 * Plain HTML rather than SVG so the words wrap on a phone and stay readable
 * text for a screen reader; the figure's label is its alt text.
 */
export interface Gc1FlowStep {
  question: string;
  /** The answer that stops on a cause, as written on the branch: "No", "Yes". */
  stopWhen: string;
  cause: string;
  fix: string;
  /** Where the other answer goes: "go to 2", or the last cause in words. */
  otherwise: string;
}

export function Gc1RequestFlow({
  label,
  steps,
  caption,
  actionLabel = "Fix",
  tone = "cause",
}: {
  label: string;
  steps: readonly Gc1FlowStep[];
  caption: string;
  /** The word before each outcome's second line. */
  actionLabel?: string;
  /** "cause" marks a problem; "route" marks a way forward. */
  tone?: "cause" | "route";
}) {
  return (
    <figure className={tone === "route" ? "gc1-flow is-route" : "gc1-flow"} aria-label={label}>
      <ol className="gc1-flow-steps">
        {steps.map((step, i) => (
          <li key={step.question} className="gc1-flow-step">
            <p className="gc1-flow-q">
              <span className="gc1-flow-n" aria-hidden="true">
                {i + 1}
              </span>
              {step.question}
            </p>
            <div className="gc1-flow-stop">
              <p className="gc1-flow-cause">
                <strong>{step.stopWhen}:</strong> {step.cause}
              </p>
              <p className="gc1-flow-fix">
                <strong>{actionLabel}:</strong> {step.fix}
              </p>
            </div>
            <p className="gc1-flow-next">{step.otherwise}</p>
          </li>
        ))}
      </ol>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
