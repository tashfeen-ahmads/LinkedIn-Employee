/**
 * The New Year theme's calendar: one window, read by the public site and the
 * dashboard alike, so the two can never disagree about whether it is on.
 *
 * Dates are the reader's own. A visitor in Karachi and one in Chicago each get
 * the countdown on their own 31 December and the greeting at their own
 * midnight. After the last day nothing renders, and nobody has to remember to
 * take it down.
 */
export const NEW_YEAR = {
  year: 2027,
  /** The countdown's day. */
  eve: "2026-12-31",
  /** The last day the greeting shows. */
  lastDay: "2027-01-05",
} as const;

export type NewYearPhase = "eve" | "day";

/** The calendar day where the reader is, as YYYY-MM-DD. */
export function localDay(now: Date, timeZone?: string | null): string {
  try {
    // en-CA writes a date the way ISO does.
    return new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: timeZone || undefined,
    }).format(now);
  } catch {
    // An unknown zone name is not a reason to break a page.
    return now.toISOString().slice(0, 10);
  }
}

export function newYearPhase(now: Date, timeZone?: string | null): NewYearPhase | null {
  const day = localDay(now, timeZone);
  if (day === NEW_YEAR.eve) return "eve";
  if (day > NEW_YEAR.eve && day <= NEW_YEAR.lastDay) return "day";
  return null;
}

/** Seconds left in the reader's day, which on the eve is the countdown. */
export function secondsToMidnight(now: Date, timeZone?: string | null): number {
  let parts: Intl.DateTimeFormatPart[];
  const options = { hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" } as const;
  try {
    parts = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: timeZone || undefined }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).formatToParts(now);
  }
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return 86_400 - (read("hour") * 3600 + read("minute") * 60 + read("second"));
}

/** 18341 as "05:05:41". */
export function clockFace(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

/** Whether something happened before the new year began, for the year in numbers. */
export function inOldYear(at: string | null | undefined, timeZone?: string | null): boolean {
  if (!at) return false;
  const day = localDay(new Date(at), timeZone);
  return day.startsWith(`${NEW_YEAR.year - 1}-`);
}
