import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { LINKEDIN_LIMITS, MIN_FOR_RATE } from "@le/shared";
import tracker from "../src/lib/outreach-tracker.json";

/** A date as the day number a spreadsheet stores, and back. */
const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;
const iso = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10);

/** What TODAY() answers in these tests. */
const TODAY = tracker.exampleDay;

type Cell = string | number | boolean;

function workday(from: number, days: number): number {
  let n = from;
  for (let left = days; left > 0; ) {
    n += 1;
    const weekday = new Date(n * 86_400_000).getUTCDay();
    if (weekday !== 0 && weekday !== 6) left -= 1;
  }
  return n;
}

/** Runs one of the sheet's formulas. They use only the functions named here. */
function run(formula: string, cells: Record<string, Cell>): Cell {
  const js = formula
    .slice(1)
    .split(/("[^"]*")/)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .replace(/<>/g, "!==")
            .replace(/(?<![<>!=])=(?!=)/g, "===")
            .replace(/\b([A-P])2\b/g, 'c("$1")')
            .replace(/\bIF\(/g, "IF_("),
    )
    .join("");
  const fn = new Function("c", "IF_", "OR", "AND", "WORKDAY", "TODAY", `return ${js};`);
  return fn(
    (col: string) => cells[col] ?? "",
    (test: boolean, yes: Cell, no: Cell) => (test ? yes : no),
    (...tests: boolean[]) => tests.some(Boolean),
    (...tests: boolean[]) => tests.every(Boolean),
    workday,
    () => day(TODAY),
  ) as Cell;
}

const LETTERS = "ABCDEFGHIJKLMNOP";
const isDate = (value: string) => /^\d{4}-\d\d-\d\d$/.test(value);

function solve(values: readonly string[]): { next: Cell; due: Cell } {
  const cells: Record<string, Cell> = {};
  values.forEach((value, i) => {
    if (value) cells[LETTERS[i]!] = isDate(value) ? day(value) : value;
  });
  const next = run(tracker.next.replaceAll("{r}", "2"), cells);
  const due = run(tracker.due.replaceAll("{r}", "2"), { ...cells, O: next });
  return { next, due: typeof due === "number" ? iso(due) : due };
}

/** One file out of the workbook, which is a zip. */
function unzip(file: Buffer, name: string): string {
  const end = file.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  let at = file.readUInt32LE(end + 16);
  for (let left = file.readUInt16LE(end + 10); left > 0; left--) {
    const nameLength = file.readUInt16LE(at + 28);
    if (file.toString("utf8", at + 46, at + 46 + nameLength) === name) {
      const local = file.readUInt32LE(at + 42);
      const start = local + 30 + file.readUInt16LE(local + 26) + file.readUInt16LE(local + 28);
      return inflateRawSync(file.subarray(start, start + file.readUInt32LE(at + 20))).toString("utf8");
    }
    at += 46 + nameLength + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
  }
  throw new Error(`${name} is not in the workbook`);
}

const unescape = (xml: string) =>
  xml.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

describe("the outreach tracker behind /guides/linkedin-outreach-tracker", () => {
  it("works out the next step and due date the guide prints for every example", () => {
    for (const row of tracker.example) {
      expect({ name: row.cells[0], ...solve(row.cells) }).toEqual({ name: row.cells[0], next: row.next, due: row.due });
    }
  });

  it("covers the steps the example does not reach", () => {
    const person = (dates: Record<number, string>) =>
      solve(Array.from({ length: 14 }, (_, i) => (i === 0 ? "Someone" : (dates[i] ?? ""))));
    expect(solve([])).toEqual({ next: "", due: "" });
    expect(person({})).toEqual({ next: "Send invite", due: "" });
    expect(person({ 5: "2026-12-01", 6: "2026-12-04" })).toEqual({ next: "Send message 1", due: "2026-12-04" });
    expect(person({ 5: "2026-12-01", 10: "2026-12-05" })).toEqual({ next: "Answer them", due: "2026-12-05" });
    expect(person({ 10: "2026-12-05", 11: "Not now" })).toEqual({ next: "Set a date", due: TODAY });
    expect(person({ 6: "2026-12-04", 11: "Interested", 13: "2027-01-01" })).toEqual({ next: "Add reply date", due: TODAY });
    expect(person({ 5: "2026-12-01", 12: "2026-12-15" })).toEqual({ next: "Done", due: "" });
    expect(person({ 9: "2026-12-15" })).toEqual({ next: "Done", due: "" });
    expect(person({ 10: "2026-12-05", 11: "No", 13: "2027-01-01" })).toEqual({ next: "Done", due: "" });
  });

  it("uses the same waits and the same minimum as Nora", () => {
    expect(tracker.due).toContain(`F{r}+${LINKEDIN_LIMITS.withdrawAfterDays}`);
    for (const [name, formula] of tracker.weekly) {
      if (name!.endsWith("rate")) expect(formula).toContain(`<${MIN_FOR_RATE},"Too few"`);
    }
  });

  it("is what the download holds", () => {
    const book = readFileSync(new URL(`../public${tracker.file}`, import.meta.url));
    const people = unescape(unzip(book, "xl/worksheets/sheet1.xml"));
    const weekly = unescape(unzip(book, "xl/worksheets/sheet2.xml"));
    expect(people).toContain(`<f>${tracker.next.slice(1).replaceAll("{r}", "2")}</f>`);
    expect(people).toContain(`<f>${tracker.due.slice(1).replaceAll("{r}", "2")}</f>`);
    expect(people).toContain(tracker.overdue.slice(1));
    expect(people).toContain(tracker.duplicate.slice(1));
    for (const [name] of tracker.columns) expect(people).toContain(`<t>${name}</t>`);
    for (const row of tracker.example) expect(people).toContain(`<t>${row.cells[0]}</t>`);
    for (const [, formula] of tracker.weekly.slice(1)) {
      expect(weekly).toContain(`<f>${formula!.slice(1).replaceAll("{r}", "2")}</f>`);
    }
  });
});
