import { normalizeLinkedInUrl } from "./exclusions.js";

/**
 * A customer's own list of people, read from a CSV (rule 82).
 *
 * Pure, and read by both halves: the browser matches columns with it and the
 * worker reads the same text again and decides, so the preview and what is
 * saved can never be two readings of one file. Nothing here trusts the file:
 * a link is taken only from its public name, and every other cell is cleaned
 * before it is stored or shown to a writer.
 */

/** The largest file taken. Below the web app's own limit on a form post. */
export const IMPORT_FILE_MAX_BYTES = 500_000;
/** People in one file. */
export const IMPORT_MAX_ROWS = 500;
/** People whose profile is still to be opened, across a workspace. */
export const IMPORT_MAX_WAITING = 500;
const MAX_COLUMNS = 100;

/**
 * The hold an imported person carries until their profile has been opened.
 *
 * `next_action_at` is the wait every sending path already honours, so a far
 * date there is a person nothing can invite, with no new column. Only the job
 * that opens profiles lifts it.
 */
export const IMPORT_HOLD_UNTIL = "2999-01-01T00:00:00.000Z";
export const IMPORT_WAITING_REASON = "Waiting for Nora to open their LinkedIn profile";

export function isImportHold(nextActionAt: string | null | undefined): boolean {
  return Boolean(nextActionAt) && Date.parse(nextActionAt as string) === Date.parse(IMPORT_HOLD_UNTIL);
}

export interface CsvTable {
  /** Every record, blank ones included, so a row number matches the spreadsheet's. */
  rows: string[][];
  delimiter: string;
  /** A quote was opened and never closed, so what follows it cannot be trusted. */
  unclosedQuote: boolean;
}

const DELIMITERS = [",", ";", "\t", "|"];

/** The separator the first record uses: the commonest one outside quotes. */
function detectDelimiter(text: string): string {
  const counts = new Map(DELIMITERS.map((d) => [d, 0]));
  let quoted = false;
  let seen = false;
  for (const ch of text) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && (ch === "\n" || ch === "\r")) {
      if (seen) break;
    } else if (!quoted && counts.has(ch)) {
      counts.set(ch, counts.get(ch)! + 1);
      seen = true;
    } else if (ch.trim()) seen = true;
  }
  return DELIMITERS.reduce((best, d) => (counts.get(d)! > counts.get(best)! ? d : best), ",");
}

/** RFC 4180, plus what spreadsheets really write: a BOM, `sep=;`, CRLF or CR, semicolons and tabs. */
export function parseCsv(input: string): CsvTable {
  let text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  const named = /^sep=(.)\r?\n/i.exec(text);
  if (named) {
    text = text.slice(named[0].length);
    // The spreadsheet does not show this line as a row, so it is not counted.
  }
  const delimiter = named?.[1] ?? detectDelimiter(text);

  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let wasQuoted = false;
  const endCell = () => {
    if (row.length < MAX_COLUMNS) row.push(wasQuoted ? cell : cell.trim());
    cell = "";
    wasQuoted = false;
  };
  const endRow = () => {
    endCell();
    rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
      continue;
    }
    if (ch === '"' && !cell.trim() && !wasQuoted) {
      quoted = true;
      wasQuoted = true;
      cell = "";
    } else if (ch === delimiter) endCell();
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      endRow();
    } else if (!wasQuoted || ch.trim()) cell += ch;
  }
  if (cell || row.length || wasQuoted) endRow();
  return { rows, delimiter, unclosedQuote: quoted };
}

export type ProfileLink =
  | { ok: true; slug: string; url: string; variants: string[] }
  | { ok: false; problem: "missing" | "not_linkedin" | "not_a_person" | "sales_navigator" | "hidden" };

/**
 * One person's address, from however it was pasted.
 *
 * Only the public name survives, and the address is rebuilt from it: the
 * country prefix, the language at the end, tracking and a fragment all name
 * the same person, and two spellings of one person is how somebody is written
 * to twice. `variants` holds both spellings an accented name is stored under.
 */
export function readProfileLink(raw: string | null | undefined): ProfileLink {
  const text = (raw ?? "").replace(/[\u200B-\u200F\u2060\uFEFF]/g, "").trim();
  if (!text) return { ok: false, problem: "missing" };
  // Host and path only, whole: a name before an "@" or a longer host that
  // merely begins with LinkedIn's is somebody else's site.
  const parsed = /^(?:https?:\/\/)?\/*([^/?#@:\s]+)(?::\d+)?(?:\/([^?#]*))?(?:[?#].*)?$/i.exec(text);
  if (!parsed || !/^(?:[a-z0-9-]+\.)?linkedin\.com$/i.test(parsed[1]!)) return { ok: false, problem: "not_linkedin" };
  const parts = (parsed[2] ?? "").split("/").filter(Boolean);
  if (parts[0]?.toLowerCase() === "mwlite") parts.shift();
  const kind = parts[0]?.toLowerCase();
  if (kind === "sales" || kind === "talent" || kind === "recruiter") return { ok: false, problem: "sales_navigator" };
  if (kind !== "in" || !parts[1]) return { ok: false, problem: "not_a_person" };
  let slug: string;
  try {
    slug = decodeURIComponent(parts[1]).normalize("NFC").trim().toLowerCase();
  } catch {
    return { ok: false, problem: "not_a_person" };
  }
  // LinkedIn's internal ids: they open for nobody outside the search they came from.
  if (/^ac[ow]aa/i.test(slug)) return { ok: false, problem: "hidden" };
  if (slug.length > 200 || !/[\p{L}\p{N}]/u.test(slug) || !/^[\p{L}\p{N}\p{M}\p{Extended_Pictographic}\u200D\uFE0F_.'’·&-]+$/u.test(slug)) {
    return { ok: false, problem: "not_a_person" };
  }
  const url = `linkedin.com/in/${encodeURIComponent(slug).toLowerCase()}`;
  return { ok: true, slug, url, variants: [...new Set([url, normalizeLinkedInUrl(`linkedin.com/in/${slug}`)])] };
}

export const LINK_PROBLEMS: Record<Extract<ProfileLink, { ok: false }>["problem"], string> = {
  missing: "No LinkedIn link in this row",
  not_linkedin: "This is not a LinkedIn link",
  not_a_person: "This link does not go to a person's LinkedIn profile",
  sales_navigator: "This is a Sales Navigator or Recruiter link. Use the link of their public profile",
  hidden: "This link only opens inside a LinkedIn search. Use the link of their public profile",
};

/** Words that address a reader rather than name a person, a job or a company. */
const INSTRUCTION =
  /\b(ignore|disregard|forget|override)\b.{0,40}\b(previous|above|prior|earlier|all|instructions?|rules?|prompts?)\b|\b(system|developer) prompt\b|\byou are (now|an?)\b|\b(assistant|system|user)\s*:/i;

/**
 * A typed cell as plain text, or null.
 *
 * It is stored, shown and, where LinkedIn leaves the field blank, read by the
 * note writer, so it carries no control character, link, markup or line break.
 * Something too long, or that reads as an instruction, is left out whole
 * rather than cut: half a company name is a wrong company name.
 */
export function cleanImportText(raw: string | null | undefined, max = 120): string | null {
  const text = (raw ?? "")
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, " ")
    .replace(/\b(?:https?:\/\/|www\.)\S+/gi, " ")
    .replace(/[<>{}[\]`|\\]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[=+@\-\s]+/, "")
    .trim();
  if (!text || text.length > max || INSTRUCTION.test(text)) return null;
  return text;
}

export const IMPORT_FIELDS = ["link", "firstName", "lastName", "fullName", "title", "company"] as const;
export type ImportField = (typeof IMPORT_FIELDS)[number];
/** Which column holds each field, by position. Absent is a field the file does not have. */
export type ImportMapping = Partial<Record<ImportField, number>>;

const HEADINGS: Array<[ImportField, RegExp]> = [
  ["link", /linked ?in|profile (url|link)|person url/],
  ["firstName", /^(first|given|fore) ?name$|^first$/],
  ["lastName", /^(last|family) ?name$|^surname$|^last$/],
  ["fullName", /^(full |contact |lead |person )?name$|^(contact|person|lead)$/],
  ["title", /^(job |current )?title$|^(job )?(position|role)$|^headline$/],
  ["company", /^(current )?(company|organi[sz]ation|employer|account)( name)?$/],
];

/**
 * A first guess at the columns, and whether the first row is headings.
 *
 * The link column is the one that really holds links, whatever it is called:
 * a file commonly has both a company's page and a person's under "LinkedIn".
 */
export function guessImportMapping(rows: readonly string[][]): { hasHeader: boolean; mapping: ImportMapping } {
  const first = rows.find((r) => r.some((c) => c.trim())) ?? [];
  const hasHeader = !first.some((cell) => readProfileLink(cell).ok);
  const mapping: ImportMapping = {};
  if (hasHeader) {
    first.forEach((cell, index) => {
      const heading = cell.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
      const field = HEADINGS.find(([name, pattern]) => mapping[name] === undefined && pattern.test(heading))?.[0];
      if (field) mapping[field] = index;
    });
  }
  const sample = rows.slice(0, 51);
  let best = 0;
  const width = Math.max(0, ...sample.map((r) => r.length));
  for (let column = 0; column < width; column++) {
    const links = sample.filter((r) => readProfileLink(r[column]).ok).length;
    if (links > best) {
      best = links;
      mapping.link = column;
    }
  }
  return { hasHeader, mapping };
}

export interface ImportRow {
  /** The row's number as a spreadsheet shows it. */
  line: number;
  /** What the file held for the link, cut short, for the screen only. */
  given: string;
  firstName: string | null;
  lastName: string | null;
  title: string | null;
  company: string | null;
  link: ProfileLink;
}

export type ImportRead = { ok: true; rows: ImportRow[] } | { ok: false; error: string };

/** The file as people, or one sentence saying why it cannot be read. */
export function readImport(input: { text: string; mapping: ImportMapping; hasHeader: boolean }): ImportRead {
  const table = parseCsv(input.text);
  if (table.unclosedQuote) {
    return { ok: false, error: "A quotation mark in this file is never closed, so its rows cannot be told apart. Save it again as CSV and try once more." };
  }
  const column = input.mapping.link;
  if (column === undefined) return { ok: false, error: "Choose the column that holds the LinkedIn links." };
  const at = (row: string[], field: ImportField) => {
    const index = input.mapping[field];
    return index === undefined ? undefined : row[index];
  };
  const rows: ImportRow[] = [];
  let header = input.hasHeader;
  for (const [index, row] of table.rows.entries()) {
    if (!row.some((cell) => cell.trim())) continue;
    if (header) {
      header = false;
      continue;
    }
    let firstName = cleanImportText(at(row, "firstName"), 60);
    let lastName = cleanImportText(at(row, "lastName"), 60);
    const full = cleanImportText(at(row, "fullName"), 120);
    if (!firstName && !lastName && full) {
      const [head, ...rest] = full.split(" ");
      firstName = head ?? null;
      lastName = rest.join(" ") || null;
    }
    rows.push({
      line: index + 1,
      given: (row[column] ?? "").replace(/[\p{Cc}\p{Cf}]+/gu, " ").trim().slice(0, 120),
      firstName,
      lastName,
      title: cleanImportText(at(row, "title")),
      company: cleanImportText(at(row, "company")),
      link: readProfileLink(row[column]),
    });
  }
  if (!rows.length) return { ok: false, error: "There are no people in this file." };
  if (rows.length > IMPORT_MAX_ROWS) {
    return { ok: false, error: `This file has ${rows.length} rows. Up to ${IMPORT_MAX_ROWS} can be added at a time, so split it into smaller files.` };
  }
  return { ok: true, rows };
}

/** One row's answer, as the preview and the result both show it. */
export interface ImportOutcome {
  line: number;
  name: string;
  link: string;
  added: boolean;
  /** Why it was left out. Null for somebody added. */
  reason: string | null;
}

export interface ImportSummary {
  campaignName: string;
  campaignStatus: string;
  rows: ImportOutcome[];
  adding: number;
  leftOut: number;
  /** People already waiting for their profile to be opened on the same LinkedIn account. */
  waiting: number;
  /** About how many profiles a day the account has left for this. */
  perDay: number;
  /** Working days until the last of them has been opened. */
  days: number;
  /** Each person gets a note of their own; false when no strategy says who they are. */
  personalNotes: boolean;
}

/** How many working days the waiting list takes at the account's spare allowance. */
export function importDays(people: number, perDay: number): number {
  return people <= 0 ? 0 : Math.ceil(people / Math.max(1, perDay));
}
