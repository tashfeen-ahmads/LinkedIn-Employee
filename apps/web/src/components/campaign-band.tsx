import type { ReactNode } from "react";

export interface BandStat {
  label: string;
  value: number;
  /** A short line under the number: a rate, or what the number is out of. */
  note?: string;
}

/**
 * The top of one campaign: its name, its state and its primary action on the
 * brand's dark ground, with the numbers that say how far it has got in a row
 * underneath. The page's one heading stays in `PageHeader` (rule 34); this is
 * the surface it sits on, so every section of the campaign opens under the
 * same band and nobody has to open Overview to see whether it is working.
 */
export function CampaignBand({ children, stats }: { children: ReactNode; stats: BandStat[] }) {
  return (
    <div className="cd-band nx-dark">
      {children}
      <dl className="cd-stats">
        {stats.map((stat) => (
          <div key={stat.label} className="cd-stat">
            <dt>{stat.label}</dt>
            <dd className="nums">{stat.value.toLocaleString()}</dd>
            {stat.note ? <dd className="cd-stat-note">{stat.note}</dd> : null}
          </div>
        ))}
      </dl>
    </div>
  );
}

/** "38% of invited", or nothing while there is too little to say it. */
export function shareNote(part: number, whole: number, ofWhat: string): string | undefined {
  if (whole <= 0) return undefined;
  return `${Math.round((part / whole) * 100)}% of ${ofWhat}`;
}
