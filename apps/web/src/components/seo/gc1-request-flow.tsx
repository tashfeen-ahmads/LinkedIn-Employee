/**
 * The cause-to-fix flow for /guides/linkedin-connection-request-not-sending:
 * three questions, each with the branch that stops on a cause and its fix.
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

export function Gc1RequestFlow({ label, steps, caption }: { label: string; steps: readonly Gc1FlowStep[]; caption: string }) {
  return (
    <figure className="gc1-flow" aria-label={label}>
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
                <strong>Fix:</strong> {step.fix}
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
