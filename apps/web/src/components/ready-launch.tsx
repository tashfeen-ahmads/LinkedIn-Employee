import Link from "next/link";
import { Section } from "@/components/page";
import { NavIcon } from "@/components/icons";

export interface ReadyDraft {
  id: string;
  name: string;
  queued: number;
  strategy: string | null;
}

/**
 * Every list that is built and waiting, first on the campaigns page and with
 * a Launch button each (rule 79). They sat among the running campaigns as one
 * card each under their strategy, and 21 of them on 16 Dec 2026 were never
 * pressed. So they are the one dark band on the page: the brand's own ground,
 * the one place on the screen with a glowing button.
 */
export function ReadyToLaunch({ drafts }: { drafts: ReadyDraft[] }) {
  if (!drafts.length) return null;
  const people = drafts.reduce((sum, d) => sum + d.queued, 0);
  return (
    <Section
      id="ready"
      title={drafts.length === 1 ? "1 list is ready to launch" : `${drafts.length} lists are ready to launch`}
      description={`${people.toLocaleString()} ${people === 1 ? "person is" : "people are"} found, each with a note written for them. Nobody is invited until you launch.`}
      surface={{
        className: "rl-band nx-dark",
        eyebrow: (
          <span className="rl-eyebrow">
            <span className="rl-eyebrow-dot" aria-hidden="true" />
            Waiting for you
          </span>
        ),
        headingClassName: "rl-title",
        headerClassName: "rl-head",
      }}
    >
      <ul className="rl-list">
        {drafts.map((draft) => (
          <li key={draft.id} className="rl-item">
            <span className="rl-item-icon" aria-hidden="true">
              <NavIcon name="invite" />
            </span>
            <span className="rl-item-text">
              <strong className="rl-item-name">{draft.name}</strong>
              <span className="rl-item-meta">
                <span className="nums">
                  {draft.queued.toLocaleString()} {draft.queued === 1 ? "person" : "people"}
                </span>
                {draft.strategy ? <span> · {draft.strategy}</span> : null}
              </span>
            </span>
            <Link className="btn hm-btn-glow rl-launch" href={`/app/campaigns/${draft.id}`}>
              Launch<span className="sr-only"> {draft.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
