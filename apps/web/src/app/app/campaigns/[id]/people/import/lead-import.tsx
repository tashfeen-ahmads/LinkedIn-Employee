"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  guessImportMapping,
  IMPORT_FILE_MAX_BYTES,
  IMPORT_MAX_ROWS,
  parseCsv,
  type ImportField,
  type ImportMapping,
  type ImportOutcome,
  type ImportSummary,
} from "@le/shared";
import type { LeadImportAnswer, LeadImportForm } from "./actions";
import { peopleWord, waitSentence, whatHappensNext } from "./words";

const FIELDS: Array<{ field: ImportField; title: string }> = [
  { field: "link", title: "LinkedIn link (required)" },
  { field: "firstName", title: "First name" },
  { field: "lastName", title: "Last name" },
  { field: "fullName", title: "Full name, if it is one column" },
  { field: "title", title: "Job title" },
  { field: "company", title: "Company" },
];

interface Chosen {
  name: string;
  text: string;
  mapping: ImportMapping;
  hasHeader: boolean;
  /** The first rows, to name the columns by. Empty for one pasted link. */
  sample: string[][];
}

type Step = "choose" | "match" | "preview" | "done";
const STEPS: Array<{ key: Step; title: string }> = [
  { key: "choose", title: "Choose" },
  { key: "match", title: "Match columns" },
  { key: "preview", title: "Check" },
  { key: "done", title: "Done" },
];

/** A spreadsheet's file as text. Excel still saves CSV in two older encodings. */
function decode(bytes: ArrayBuffer): string {
  const head = new Uint8Array(bytes.slice(0, 2));
  if (head[0] === 0xff && head[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function LeadImport({
  campaignId,
  peopleHref,
  submit,
}: {
  campaignId: string;
  peopleHref: string;
  submit: (form: LeadImportForm) => Promise<LeadImportAnswer>;
}) {
  const [step, setStep] = useState<Step>("choose");
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [link, setLink] = useState("");
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Each step replaces the last, so the reader is taken to its start.
  useEffect(() => {
    if (moved.current) top.current?.focus();
    moved.current = true;
  }, [step]);

  async function take(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (file.size > IMPORT_FILE_MAX_BYTES) {
      setError("That file is too large to add. The limit is 500 KB, so split it or remove the columns you do not need.");
      return;
    }
    const text = decode(await file.arrayBuffer());
    if (text.includes("\u0000") || /^PK/.test(text)) {
      setError("This is a spreadsheet, not a CSV. Open it, choose Save as or Download, pick CSV, and upload that file.");
      return;
    }
    const rows = parseCsv(text).rows.filter((row) => row.some((cell) => cell.trim()));
    if (!rows.length) {
      setError("There are no people in this file.");
      return;
    }
    setChosen({ name: file.name, text, ...guessImportMapping(rows), sample: rows.slice(0, 2) });
    setStep("match");
  }

  function send(from: Chosen, confirm: boolean) {
    setError(null);
    start(async () => {
      const answer = await submit({
        campaignId,
        text: from.text,
        mapping: from.mapping,
        hasHeader: from.hasHeader,
        confirm,
        acceptsNoReview: accepted,
      }).catch((): LeadImportAnswer => ({ ok: false, error: "That did not go through. Check your connection and try again." }));
      if (!answer.ok) {
        setError(answer.error);
        return;
      }
      setChosen(from);
      setSummary(answer.summary);
      if (!confirm) setAccepted(false);
      setStep(confirm ? "done" : "preview");
    });
  }

  function again() {
    setChosen(null);
    setSummary(null);
    setLink("");
    setAccepted(false);
    setError(null);
    setStep("choose");
  }

  // Anything but a draft has had its review: who joins it now is never held for another.
  const noReview = Boolean(summary) && summary?.campaignStatus !== "draft";
  const current = STEPS.findIndex((s) => s.key === step);

  return (
    <div className="stack-5 import-flow" ref={top} tabIndex={-1}>
      <ol className="import-steps" aria-label="Steps">
        {STEPS.map((s, index) => (
          <li key={s.key} className={index === current ? "is-now" : undefined} aria-current={index === current ? "step" : undefined}>
            {index + 1}. {s.title}
          </li>
        ))}
      </ol>

      {error ? (
        <div className="notice danger" role="alert">
          <strong>Nobody was added</strong>
          <p className="small">{error}</p>
        </div>
      ) : null}

      {step === "choose" ? (
        <div className="campaign-actions-row">
          <div className="card">
            <label className="field">
              <span>A CSV file</span>
              <input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={(e) => void take(e.target.files?.[0])} />
              <span className="hint">
                One person a row, with a column of LinkedIn profile links. Up to {IMPORT_MAX_ROWS} people and 500 KB.
              </span>
            </label>
          </div>
          <form
            className="card"
            onSubmit={(e) => {
              e.preventDefault();
              // Quoted, so whatever was pasted stays one cell.
              send({ name: "", text: `"${link.replaceAll('"', '""')}"`, mapping: { link: 0 }, hasHeader: false, sample: [] }, false);
            }}
          >
            <label className="field">
              <span>One person</span>
              <input
                type="text"
                inputMode="url"
                value={link}
                maxLength={500}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://www.linkedin.com/in/their-name"
              />
              <span className="hint">The link of their LinkedIn profile.</span>
            </label>
            <div>
              <button className="btn secondary" type="submit" disabled={pending || !link.trim()}>
                {pending ? "Checking…" : "Check this person"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {step === "match" && chosen ? (
        <div className="card stack-4">
          <p className="small muted import-given">
            {chosen.name}. Tell us which column holds what. Only the LinkedIn link is needed.
          </p>
          <label className="import-check small">
            <input
              type="checkbox"
              checked={chosen.hasHeader}
              onChange={(e) => setChosen({ ...chosen, hasHeader: e.target.checked })}
            />
            The first row is headings, not a person
          </label>
          <div className="import-columns">
            {FIELDS.map(({ field, title }) => (
              <label className="field" key={field}>
                <span>{title}</span>
                <select
                  value={chosen.mapping[field] ?? ""}
                  onChange={(e) =>
                    setChosen({
                      ...chosen,
                      mapping: { ...chosen.mapping, [field]: e.target.value === "" ? undefined : Number(e.target.value) },
                    })
                  }
                >
                  <option value="">Not in this file</option>
                  {columnNames(chosen).map((name, index) => (
                    <option key={index} value={index}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="cluster">
            <button className="btn" type="button" disabled={pending || chosen.mapping.link === undefined} onClick={() => send(chosen, false)}>
              {pending ? "Checking…" : "Check the list"}
            </button>
            <button className="btn ghost" type="button" disabled={pending} onClick={again}>
              Choose another file
            </button>
          </div>
        </div>
      ) : null}

      {(step === "preview" || step === "done") && summary ? (
        <>
          <div className="stack-2" role="status">
            <p>
              <strong>
                {step === "done"
                  ? `${peopleWord(summary.adding)} added to ${summary.campaignName}.`
                  : `${peopleWord(summary.adding)} can be added.`}
              </strong>{" "}
              {summary.leftOut ? `${summary.leftOut} ${step === "done" ? "left out" : "will be left out"}, with the reason beside each.` : null}
            </p>
            {summary.adding ? (
              <>
                <p className="small muted">{waitSentence(summary)}</p>
                {summary.personalNotes ? null : (
                  <p className="small muted">
                    This campaign has no strategy behind it, so they get its standard note rather than one written for each of them.
                  </p>
                )}
              </>
            ) : null}
          </div>

          {summary.adding ? (
            <div className={noReview ? "notice warning" : "notice"}>
              <strong>{noReview ? `This campaign is ${summary.campaignStatus === "paused" ? "paused, not a draft" : "already running"}` : "Nothing is sent by adding them"}</strong>
              <p className="small">{whatHappensNext(summary.campaignStatus)}</p>
              {noReview && step === "preview" ? (
                <label className="import-check small">
                  <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                  I understand they are invited without another review
                </label>
              ) : null}
            </div>
          ) : null}

          {step === "preview" ? (
            <div className="cluster">
              <button
                className="btn"
                type="button"
                disabled={pending || !chosen || !summary.adding || (noReview && !accepted)}
                onClick={() => chosen && send(chosen, true)}
              >
                {pending ? "Adding…" : `Add ${peopleWord(summary.adding)}`}
              </button>
              {chosen?.sample.length ? (
                <button className="btn ghost" type="button" disabled={pending} onClick={() => setStep("match")}>
                  Change columns
                </button>
              ) : null}
              <button className="btn ghost" type="button" disabled={pending} onClick={again}>
                Start again
              </button>
            </div>
          ) : (
            <div className="cluster">
              <Link className="btn" href={`${peopleHref}?show=waiting`}>
                See them on the list
              </Link>
              <button className="btn ghost" type="button" onClick={again}>
                Add more people
              </button>
            </div>
          )}

          <Rows rows={summary.rows} done={step === "done"} />
        </>
      ) : null}
    </div>
  );
}

/** The file's own headings, or its first person's cells when it has none. */
function columnNames(chosen: Chosen): string[] {
  const [first = [], second = []] = chosen.sample;
  const width = Math.max(first.length, second.length);
  return Array.from({ length: width }, (_, index) => {
    const said = (first[index] ?? "").trim().slice(0, 40);
    return chosen.hasHeader && said ? said : `Column ${index + 1}${said ? `: ${said}` : ""}`;
  });
}

/** Every row and its answer, those left out first: they are what somebody came to read. */
function Rows({ rows, done }: { rows: ImportOutcome[]; done: boolean }) {
  const ordered = [...rows.filter((r) => !r.added), ...rows.filter((r) => r.added)];
  return (
    <div className="table-scroll card-rows">
      <table>
        <thead>
          <tr>
            <th scope="col">Person</th>
            <th scope="col">Row</th>
            <th scope="col">{done ? "What happened" : "What will happen"}</th>
          </tr>
        </thead>
        <tbody>
          {ordered.map((row) => (
            <tr key={row.line}>
              <td className="import-given">
                {row.name || row.link || "Empty"}
                {row.name && row.link ? <span className="tiny subtle"> {row.link}</span> : null}
              </td>
              <td data-label="Row">{row.line}</td>
              <td data-label={done ? "What happened" : "What will happen"}>
                {row.added ? (
                  <span className="pill positive tiny">{done ? "Added" : "Will be added"}</span>
                ) : (
                  <span>Left out. {row.reason}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
