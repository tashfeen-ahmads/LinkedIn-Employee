import { HeroStage } from "./home-stage";
import { NavIcon } from "./icons";
import type { ContentKind, TeamKey } from "@/lib/seo-content";

/*
 * The drawing beside an article's title, in the home hero's language: light
 * cards of the product floating in the dark, tilted, at their own depths.
 *
 * One motif per kind of page, the same split the article's social card uses
 * (app/og/article): limits and pacing draw the warm-up ramp, writing draws a
 * profile and the note written for it, finding people draws a list of
 * matches, a comparison draws two columns of checks, and a use case draws a
 * person, their note and the meeting it became.
 *
 * It is a picture, not content: no words, no numbers, no names, nothing a
 * reader or a crawler could take as a fact, and hidden from assistive
 * technology as a whole. Mockups borrow familiar shapes (a profile card, a
 * message, a calendar) in our own colours; never anybody's logo. Fixed height,
 * so nothing moves when it arrives, and too small to be the page's largest
 * paint: that stays the H1.
 */
export type Motif = "ramp" | "note" | "list" | "compare" | "meeting";

function motifFor(kind: ContentKind, owner: TeamKey): Motif {
  if (kind === "alternative") return "compare";
  if (kind === "audience" || kind === "landing") return "meeting";
  if (owner === "reese") return "ramp";
  if (owner === "quinn") return "note";
  return "list";
}

function Skel({ w, tone }: { w: "xs" | "s" | "m" | "l" | "full"; tone?: "ink" | "mark" | "on" }) {
  return <span className={`ar-v-skel is-${w}${tone ? ` is-${tone}` : ""}`} />;
}

function Profile({ owner, className }: { owner: TeamKey; className: string }) {
  return (
    <div className={`hm-card ar-v-card ar-v-profile ${className}`}>
      <span className="ar-v-cover" />
      <span className={`ar-v-avatar is-${owner}`} />
      <Skel w="m" tone="ink" />
      <Skel w="l" />
      <span className="ar-v-connect">
        <NavIcon name="invite" className="mk-icon" />
        <Skel w="xs" tone="on" />
      </span>
    </div>
  );
}

function Note({ className }: { className: string }) {
  return (
    <div className={`hm-card ar-v-card ar-v-note ${className}`}>
      <span className="ar-v-label">
        <NavIcon name="pitch" className="mk-icon" />
        <Skel w="s" tone="mark" />
      </span>
      <span className="ar-v-lines">
        <Skel w="full" />
        <Skel w="m" tone="mark" />
        <Skel w="full" />
        <Skel w="l" />
      </span>
      <span className="ar-v-foot">
        <span className="ar-v-meter">
          <span />
        </span>
        <span className="ar-v-ok">
          <NavIcon name="check" className="mk-icon" />
        </span>
      </span>
    </div>
  );
}

function Scene({ motif, owner }: { motif: Motif; owner: TeamKey }) {
  if (motif === "ramp") {
    return (
      <>
        <div className="hm-card ar-v-card ar-v-ramp ar-v-a">
          <span className="ar-v-label">
            <NavIcon name="results" className="mk-icon" />
            <Skel w="s" tone="ink" />
          </span>
          <span className="ar-v-bars">
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className={`ar-v-bar is-${i + 1}`} />
            ))}
          </span>
          <span className="ar-v-axis" />
        </div>
        <div className="hm-card ar-v-card ar-v-chipcard ar-v-b">
          <span className="ar-v-ok">
            <NavIcon name="shield" className="mk-icon" />
          </span>
          <span className="ar-v-lines">
            <Skel w="m" tone="ink" />
            <Skel w="s" />
          </span>
        </div>
        <div className="hm-card ar-v-card ar-v-track ar-v-c">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className={i < 6 ? "ar-v-dot is-sent" : i === 6 ? "ar-v-dot is-next" : "ar-v-dot"} />
          ))}
        </div>
      </>
    );
  }
  if (motif === "note") {
    return (
      <>
        <Profile owner={owner} className="ar-v-a" />
        <Note className="ar-v-b" />
      </>
    );
  }
  if (motif === "compare") {
    return (
      <>
        <div className="hm-card ar-v-card ar-v-compare ar-v-a">
          <span className="ar-v-crow is-head">
            <Skel w="s" tone="ink" />
            <span className="ar-v-col is-ours">
              <Skel w="xs" tone="mark" />
            </span>
            <span className="ar-v-col">
              <Skel w="xs" />
            </span>
          </span>
          {[true, true, false, true, false].map((theirs, i) => (
            <span key={i} className="ar-v-crow">
              <Skel w={i % 2 ? "m" : "l"} />
              <span className="ar-v-col is-ours">
                <NavIcon name="check" className="mk-icon" />
              </span>
              <span className="ar-v-col">
                {theirs ? <NavIcon name="check" className="mk-icon ar-v-dim" /> : <span className="ar-v-dash" />}
              </span>
            </span>
          ))}
        </div>
        <div className="hm-card ar-v-card ar-v-chipcard ar-v-b">
          <span className="ar-v-ok">
            <NavIcon name="shield" className="mk-icon" />
          </span>
          <span className="ar-v-lines">
            <Skel w="m" tone="ink" />
            <Skel w="s" />
          </span>
        </div>
      </>
    );
  }
  if (motif === "list") {
    return (
      <>
        <div className="hm-card ar-v-card ar-v-list ar-v-a">
          <span className="ar-v-label">
            <NavIcon name="prospects" className="mk-icon" />
            <Skel w="s" tone="ink" />
          </span>
          {[3, 2, 2, 1].map((fit, i) => (
            <span key={i} className="ar-v-person">
              <span className={`ar-v-face is-${i + 1}`} />
              <span className="ar-v-lines">
                <Skel w={i % 2 ? "m" : "l"} tone="ink" />
                <Skel w="s" />
              </span>
              <span className={`ar-v-fit is-${fit}`} />
            </span>
          ))}
        </div>
        <div className="hm-card ar-v-card ar-v-chipcard ar-v-b">
          <span className={`ar-v-avatar is-${owner} is-small`} />
          <span className="ar-v-lines">
            <Skel w="m" tone="ink" />
            <Skel w="s" />
          </span>
        </div>
      </>
    );
  }
  return (
    <>
      <Profile owner={owner} className="ar-v-a" />
      <Note className="ar-v-b" />
      <div className="hm-card ar-v-card ar-v-chipcard ar-v-c">
        <span className="ar-v-ok">
          <NavIcon name="meetings" className="mk-icon" />
        </span>
        <span className="ar-v-lines">
          <Skel w="m" tone="ink" />
          <Skel w="s" />
        </span>
      </div>
    </>
  );
}

/** A hub's drawing: the motif of the pages it lists. */
const HUB_MOTIF: Record<ContentKind, Motif> = {
  guide: "note",
  alternative: "compare",
  tool: "ramp",
  audience: "meeting",
  landing: "meeting",
};

export function ArticleVisual({
  kind,
  owner,
  hub = false,
}: {
  kind: ContentKind;
  owner: TeamKey;
  /** Drawn for the hub of this kind rather than for one page (a smaller stage). */
  hub?: boolean;
}) {
  return <PageDrawing motif={hub ? HUB_MOTIF[kind] : motifFor(kind, owner)} owner={owner} small={hub} />;
}

/** The same drawing beside any inner page's opening, by motif. */
export function PageDrawing({ motif, owner = "reese", small = false }: { motif: Motif; owner?: TeamKey; small?: boolean }) {
  return (
    <div className={`ar-visual is-${motif}`} aria-hidden="true">
      <HeroStage className={small ? "ar-stage is-hub" : "ar-stage"}>
        <Scene motif={motif} owner={owner} />
      </HeroStage>
    </div>
  );
}
