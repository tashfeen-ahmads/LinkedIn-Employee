import { alwaysHoldsSentence } from "@le/shared";
import { NORA } from "@/lib/team";
import type { ReplyHandling } from "@/lib/autonomy";
import type { ShownLine } from "@/lib/launch-lines";

/**
 * "When somebody replies, who answers?", asked once, on whichever screen a
 * first campaign launches from (rules 65 and 79): setup's last step, the
 * campaign page and the builder. The same two answers post `handling` as
 * `check` or `nora`, and the server sets them through `setReplyHandling`.
 *
 * "I'll check each reply first" is ticked unless the workspace already chose
 * Nora: a first campaign answering strangers in the rep's name before they
 * have read one reply is the riskier default, and a form with nothing ticked
 * was a refusal waiting to happen.
 */
export function ReplyHandlingChoice({
  handling,
  canSetWorkspace,
}: {
  /** What the workspace already chose; anything but "nora" opens on checking each reply. */
  handling: ReplyHandling | null;
  /** Only owners, admins and managers change the workspace's answer; anyone launching sets this campaign's. */
  canSetWorkspace: boolean;
}) {
  return (
    <fieldset className="wz-choice">
      <legend>When somebody replies, who answers?</legend>
      <label className="wz-option">
        <input type="radio" name="handling" value="check" required defaultChecked={handling !== "nora"} />
        <span>
          <strong>I&rsquo;ll check each reply first</strong>
          <span className="small">
            {NORA} drafts every answer and nothing goes back until you approve it in your Inbox. Slower, and every word
            is yours.
          </span>
        </span>
      </label>
      <label className="wz-option">
        <input type="radio" name="handling" value="nora" defaultChecked={handling === "nora"} />
        <span>
          <strong>Let {NORA} run it and fill my calendar</strong>
          <span className="small">
            {NORA} answers replies and books the meetings on its own, minutes after they arrive, from your own material
            only.
          </span>
        </span>
      </label>
      <p className="tiny subtle">{alwaysHoldsSentence()}</p>
      <p className="tiny subtle">
        {canSetWorkspace
          ? "This becomes the setting for every campaign. Change it any time on your Profile or on a campaign."
          : "This sets it for this campaign. Your workspace owner sets it for the others."}
      </p>
    </fieldset>
  );
}

/**
 * The opener and offer a first launch approves, shown and posted back as the
 * exact words on screen (rule 40). Rendered inside the launch form.
 */
export function ShownLines({ lines }: { lines: readonly ShownLine[] }) {
  if (!lines.length) return null;
  return (
    <section className="stack-2" aria-label="In your words">
      <ul className="wz-notes">
        {lines.map((line) => (
          <li key={line.id}>
            <p className="tiny subtle">{line.title}</p>
            <p className="small">{line.body}</p>
            <span hidden>
              <input type="hidden" name="lineTable" value={line.table} />
              <input type="hidden" name="lineId" value={line.id} />
              <input type="hidden" name="lineBody" value={line.body} />
            </span>
          </li>
        ))}
      </ul>
      <p className="tiny subtle">Launching approves these exact words for {NORA} to use. Change them any time on Agents.</p>
    </section>
  );
}
