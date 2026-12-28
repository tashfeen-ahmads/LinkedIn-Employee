import { LINKEDIN_LIMITS, citesResearch, type HookSource, type ProspectResearch } from "@le/shared";
import { formatDate } from "@/lib/format";

/**
 * One person's research file as a customer reads it (rule 74).
 *
 * `prospect_research` was written for the writers and read by nobody else, so
 * a customer saw a note and no reason for it. This turns the stored row, the
 * person's place on a campaign and the note into plain values a screen can
 * draw. Pure: the reads are in `person-research-actions.ts`.
 *
 * Everything in the row was copied from somebody else's profile, posts or
 * website, so it is read by shape and never trusted: a value of the wrong type
 * is dropped, and an address is a link only when it is http or https.
 */

/** `none` is no file at all, which is most people: see `readingRule`. */
export type ReadState = ProspectResearch["status"] | "none";

export interface FileLink {
  text: string;
  href: string | null;
}

export interface FileHook {
  text: string;
  quote: string;
  source: string;
  href: string | null;
  inNote: boolean;
  inFirstMessage: boolean;
}

export interface FilePost {
  summary: string;
  quote: string | null;
  href: string | null;
  posted: string | null;
  inNote: boolean;
  inFirstMessage: boolean;
}

export interface PersonFile {
  state: ReadState;
  /** What was read and when, or why nothing was. */
  status: string;
  /** What the file does not hold, when something was read. */
  missing: string | null;
  headline: string | null;
  about: string | null;
  roles: string[];
  posts: FilePost[];
  company: { name: string; facts: string | null; description: string | null; website: FileLink | null } | null;
  site: { summary: string; link: FileLink } | null;
  hooks: FileHook[];
  fit: { score: number; strategy: string | null; reasons: string[] } | null;
  writing: {
    campaign: string | null;
    note: string | null;
    noteBy: string | null;
    writtenFrom: string[];
    firstMessage: string | null;
    /** How the writing relates to the file, when the marks alone do not say. */
    remarks: string[];
  } | null;
}

type Row = Record<string, unknown>;

export interface PersonFileInput {
  person: {
    first_name?: string | null;
    last_name?: string | null;
    headline?: string | null;
    title?: string | null;
    company?: string | null;
    location?: string | null;
    fit_score?: number | null;
    fit_reasons?: unknown;
  };
  research: Row | null;
  placement: {
    status: string;
    invited_at: string | null;
    invite_note: string | null;
    invite_note_grounding: unknown;
    invite_note_edited: boolean | null;
    invite_note_sent: boolean | null;
    first_message: string | null;
  } | null;
  campaignName?: string | null;
  strategyName?: string | null;
  timezone?: string | null;
}

const SOURCE_LABELS: Record<HookSource, string> = {
  about: "Their About section",
  experience: "Their experience",
  post: "One of their posts",
  company: "Their company page",
  company_site: "Their company website",
};

function obj(value: unknown): Row | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Row) : null;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function rows(value: unknown): Row[] {
  return Array.isArray(value) ? value.map(obj).filter((v): v is Row => v !== null) : [];
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.map(str).filter((v): v is string => v !== null) : [];
}

/**
 * A stored address as a link, or null when it is not a web address.
 *
 * Parsed rather than matched by prefix, so `javascript:` and `data:` are out,
 * and so is an address with a user name in it, which reads as one site and
 * opens another.
 */
export function webHref(value: unknown): string | null {
  const text = str(value);
  if (!text) return null;
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.username || url.password ? null : url.href;
  } catch {
    return null;
  }
}

function link(value: unknown): FileLink | null {
  const text = str(value);
  if (!text) return null;
  const href = webHref(text);
  return { text: href ? new URL(href).hostname.replace(/^www\./, "") : text, href };
}

/** Why most people on a list have no file, in the worker's own terms (`researchReadsLeft`). */
export function readingRule(): string {
  return `Nora makes at most ${LINKEDIN_LIMITS.profileViewsPerDay} profile visits a day from your LinkedIn account. One is kept for every invitation allowed that day, and reading one person takes up to three, so only some of the people on a list are read.`;
}

const NO_RESEARCH: ProspectResearch = { status: "done", profile: null, posts: [], company: null, companySite: null, hooks: [] };

function plain(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** Whether the writer's own record of a note names this quote. */
function recorded(writtenFrom: string[], quote: string): boolean {
  const q = plain(quote);
  if (!q.includes(" ")) return false;
  return writtenFrom.some((entry) => {
    const g = plain(entry);
    return g.includes(" ") && (` ${g} `.includes(` ${q} `) || ` ${q} `.includes(` ${g} `));
  });
}

function listed(items: string[]): string {
  return items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`;
}

export function buildPersonFile(input: PersonFileInput): PersonFile {
  const { person, placement } = input;
  const row = input.research;
  const stored = str(row?.status);
  const state: ReadState = !row
    ? "none"
    : stored === "done" || stored === "partial" || stored === "skipped" || stored === "failed"
      ? stored
      : "partial";

  const profile = obj(row?.profile);
  const about = str(profile?.about);
  const roles = rows(profile?.experience)
    .map((role) => {
      const what = [str(role.title), str(role.company)].filter(Boolean).join(" at ");
      const since = str(role.start);
      return what && since ? `${what}, since ${since}` : what;
    })
    .filter(Boolean);
  const companyRow = obj(row?.company);
  const companyName = str(companyRow?.name);
  const company =
    companyRow && companyName
      ? {
          name: companyName,
          facts: [str(companyRow.industry), str(companyRow.size) ? `${str(companyRow.size)} people` : null].filter(Boolean).join(" · ") || null,
          description: str(companyRow.description),
          website: link(companyRow.website),
        }
      : null;
  const siteRow = obj(row?.company_site);
  const siteSummary = str(siteRow?.summary);
  const siteLink = link(siteRow?.url);
  const site = siteSummary && siteLink ? { summary: siteSummary, link: siteLink } : null;

  // The same reading the writer's check uses (`citesResearch`): words the
  // headline, title, company and place already give away are not evidence.
  const generic = [person.first_name, person.last_name, person.headline, person.title, person.company, person.location];
  const note = str(placement?.invite_note);
  const firstMessage = str(placement?.first_message);
  const writtenFrom = strings(placement?.invite_note_grounding);
  const readAt = str(row?.researched_at);
  // A file is read again for the first message, after the invitation has
  // gone. A note cannot have come from a reading made after it was sent.
  const readAfterNote = Boolean(
    readAt && placement?.invited_at && Date.parse(readAt) > Date.parse(placement.invited_at),
  );
  const cites = (text: string | null, only: Partial<ProspectResearch>) =>
    Boolean(text && citesResearch(text, { research: { ...NO_RESEARCH, ...only }, generic }));

  const hooks: FileHook[] = rows(row?.hooks).flatMap((hook) => {
    const text = str(hook.text);
    const quote = str(hook.quote);
    const source = str(hook.source) as HookSource | null;
    if (!text || !quote || !source || !Object.hasOwn(SOURCE_LABELS, source)) return [];
    const only = { hooks: [{ text, quote, source }] };
    return [
      {
        text,
        quote,
        source: SOURCE_LABELS[source],
        href: source === "company_site" ? (siteLink?.href ?? null) : null,
        inNote: !readAfterNote && Boolean(note) && (recorded(writtenFrom, quote) || cites(note, only)),
        inFirstMessage: cites(firstMessage, only),
      },
    ];
  });

  const posts: FilePost[] = rows(row?.posts).flatMap((post) => {
    const summary = str(post.summary);
    if (!summary) return [];
    const quote = str(post.hook);
    const only = { posts: [{ summary, hook: quote, url: null, postedAt: null }] };
    const postedAt = str(post.postedAt);
    return [
      {
        summary,
        quote,
        href: webHref(post.url),
        posted: postedAt && Number.isFinite(Date.parse(postedAt)) ? formatDate(postedAt, input.timezone) : null,
        inNote: !readAfterNote && Boolean(note) && ((quote !== null && recorded(writtenFrom, quote)) || cites(note, only)),
        inFirstMessage: cites(firstMessage, only),
      },
    ];
  });

  const read = state === "done" || state === "partial";
  const absent = [
    about ? null : "an About section",
    posts.length ? null : "recent posts of their own",
    company ? null : "a company page",
    site ? null : "a company website",
  ].filter((v): v is string => v !== null);

  const remarks: string[] = [];
  if (placement) {
    if (placement.invite_note_sent === false) remarks.push("The invitation went out without a note.");
    else if (!note) remarks.push("There is no note of their own, so the campaign's standard note is used.");
    if (read && note && readAfterNote) {
      remarks.push("Nora read this after the invitation went out, so the note was not written from it.");
    }
    if (!read && note && !placement.invite_note_edited) {
      remarks.push("The note came from the short details in their search result, such as their headline and company.");
    }
    const marked = [...hooks, ...posts].some((item) => item.inNote || item.inFirstMessage);
    if (marked) {
      remarks.push("The marks come from comparing words, so treat them as a guide.");
    } else if (hooks.length && ((note && !readAfterNote) || firstMessage)) {
      remarks.push("None of these was recognised in what was written to them.");
    }
  }

  const reasons = strings(person.fit_reasons);
  return {
    state,
    status: statusSentence(state, readAt ? formatDate(readAt, input.timezone) : null, placement?.status ?? null),
    missing: read && absent.length ? `This file does not have ${listed(absent)}. They may not have one, or it could not be read.` : null,
    headline: read ? (str(profile?.headline) ?? str(person.headline) ?? str(person.title)) : null,
    about,
    roles,
    posts,
    company,
    site,
    hooks,
    fit:
      typeof person.fit_score === "number"
        ? { score: person.fit_score, strategy: str(input.strategyName), reasons }
        : null,
    writing: placement
      ? {
          campaign: str(input.campaignName),
          note,
          noteBy: note ? (placement.invite_note_edited ? "Edited by you or your team" : "Written by Nora") : null,
          writtenFrom,
          firstMessage,
          remarks,
        }
      : null,
  };
}

function statusSentence(state: ReadState, on: string | null, placed: string | null): string {
  const when = on ? ` on ${on}` : "";
  if (state === "done") return `Nora read this${when}.`;
  if (state === "partial") return `Nora read only part of this${when}. The rest was not available, or the day's reading ran out.`;
  // Only somebody still ahead of their first message is ever read again.
  const later = placed === "queued" || placed === "invited" ? " If they accept, Nora tries again before writing the first message, if there is room that day." : "";
  if (state === "failed") return `Nora tried to read their profile${when} and could not.${later}`;
  if (state === "skipped") return `Nora did not read their profile, because the day's reading had run out. ${readingRule()}${later}`;
  return `Nora has not read this person's profile, posts or company. ${readingRule()}${later}`;
}
