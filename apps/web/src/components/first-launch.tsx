import { SubmitButton } from "@/components/submit-button";
import { ReplyHandlingChoice, ShownLines } from "@/components/reply-handling-choice";
import type { ShownLine } from "@/lib/launch-lines";
import type { ReplyHandling } from "@/lib/autonomy";

/**
 * A workspace's first launch, on the page it was pressed on (rule 79).
 *
 * The campaign page and the builder used to send a first launch to setup's
 * last step, so somebody who had opened the app and built a campaign was
 * taken back into setup to press Launch again. Setup's step adds two things,
 * and both are here: who answers replies, and the opener and offer approved
 * as shown. The form posts to the page's own launch action, which goes
 * through `launchCampaign` and `launch` like every other launch.
 */
export function FirstLaunchFields({
  campaignId,
  handling,
  canSetWorkspace,
  lines,
  ready,
  extra,
}: {
  campaignId: string;
  handling: ReplyHandling | null;
  canSetWorkspace: boolean;
  lines: readonly ShownLine[];
  /** Nothing blocks the launch; the button is disabled otherwise. */
  ready: boolean;
  /** Hidden fields the page's action needs (the campaign page's `status`). */
  extra?: Record<string, string>;
}) {
  return (
    <div className="stack-4">
      <input type="hidden" name="campaignId" value={campaignId} />
      {Object.entries(extra ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <ShownLines lines={lines} />
      <ReplyHandlingChoice handling={handling} canSetWorkspace={canSetWorkspace} />
      <SubmitButton
        className="btn"
        pendingLabel="Launching…"
        disabled={!ready}
        title={ready ? undefined : "Fix what is listed under Not ready to launch first"}
      >
        Launch my first campaign
      </SubmitButton>
    </div>
  );
}
