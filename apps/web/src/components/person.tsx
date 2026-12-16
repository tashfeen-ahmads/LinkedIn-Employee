import type { ReactNode } from "react";

/**
 * A person, the way somebody who lives on LinkedIn expects to see one: a round
 * mark, the name in bold, the headline under it and where they work under
 * that. In our colours, never the network's, and never its logo.
 *
 * Initials rather than a photograph unless one is passed: this product stores
 * no prospect photos, and a grey silhouette reads as a missing record where
 * two letters read as a person. The plate's colour comes from the name, so
 * the same person wears the same colour on every screen (the inbox list, the
 * campaign's people and the prospect list) without anybody choosing it.
 */

/** Two letters for a mark, never an empty circle. */
export function initialsOf(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]!)
      .join("") || "?"
  ).toUpperCase();
}

/** One of six plates, stable for a name. */
function hueOf(name: string): number {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return (hash % 6) + 1;
}

export function PersonAvatar({
  name,
  photo,
  size = "md",
}: {
  name: string;
  photo?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={`pc-avatar is-${size}`} src={photo} alt="" aria-hidden="true" />;
  }
  return (
    <span className={`pc-avatar is-${size} is-h${hueOf(name)}`} aria-hidden="true">
      {initialsOf(name)}
    </span>
  );
}

/**
 * The avatar beside a name, a headline and a line of facts. `name` may be a
 * link already; `label` is the plain name, for the mark's initials.
 */
export function PersonHead({
  label,
  name,
  headline,
  meta,
  photo,
  size = "md",
  aside,
}: {
  label: string;
  name?: ReactNode;
  headline?: ReactNode;
  meta?: ReactNode;
  photo?: string | null;
  size?: "sm" | "md" | "lg";
  /** Chips beside the name. */
  aside?: ReactNode;
}) {
  return (
    <div className={`pc-head is-${size}`}>
      <PersonAvatar name={label} photo={photo} size={size} />
      <div className="pc-text">
        <p className="pc-name">
          {name ?? <span>{label}</span>}
          {aside}
        </p>
        {headline ? <p className="pc-headline">{headline}</p> : null}
        {meta ? <p className="pc-meta">{meta}</p> : null}
      </div>
    </div>
  );
}
