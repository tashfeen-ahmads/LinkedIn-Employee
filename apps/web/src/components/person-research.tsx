"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PersonFileView } from "@/components/person-file";
import { openPersonFile, type PersonFileResult } from "@/lib/person-research-actions";

/**
 * "What Nora read", on a person's own row.
 *
 * Loaded when it is opened rather than with the list, so a list of hundreds
 * costs nothing extra, and opened in place rather than by address: a
 * navigation would throw away a note somebody was halfway through editing on
 * the same card.
 */
export function PersonResearch({
  prospectId,
  campaignId,
  name,
}: {
  prospectId: string;
  /** On a campaign's own list: that campaign's note, and nothing its card already shows. */
  campaignId?: string;
  name: string;
}) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<PersonFileResult | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  const id = useId();

  // The card may widen and move when it opens, so keep what was opened in view.
  useEffect(() => {
    if (open && result) panel.current?.scrollIntoView({ block: "nearest" });
  }, [open, result]);

  async function toggle() {
    const mine = ++request.current;
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    // Read again each time: the note may have been edited since.
    setResult(null);
    let next: PersonFileResult;
    try {
      next = await openPersonFile(prospectId, campaignId);
    } catch {
      next = { ok: false, message: "We could not load this just now. Close it and open it again." };
    }
    if (mine === request.current) setResult(next);
  }

  return (
    <div className="rf" data-open={open ? "" : undefined}>
      <button type="button" className="btn secondary small rf-toggle" aria-expanded={open} aria-controls={id} onClick={toggle}>
        {open ? "Hide what Nora read" : "What Nora read"}
        <span className="sr-only"> about {name}</span>
      </button>
      <div id={id} ref={panel} className="rf-panel" hidden={!open} role="region" aria-label={`What Nora read about ${name}`}>
        {!result ? (
          <p className="small muted" role="status">
            Loading…
          </p>
        ) : result.ok ? (
          <PersonFileView file={result.file} onCampaign={Boolean(campaignId)} />
        ) : (
          <p className="small warning-text" role="alert">
            {result.message}
          </p>
        )}
      </div>
    </div>
  );
}
