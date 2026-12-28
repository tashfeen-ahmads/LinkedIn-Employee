"use server";

import { revalidatePath } from "next/cache";
import { IMPORT_FIELDS, IMPORT_FILE_MAX_BYTES, type ImportMapping, type ImportSummary } from "@le/shared";
import { callWorker } from "@/lib/worker";
import { requireSession } from "@/lib/workspace";
import { sectionHref } from "../../sections";

/**
 * A customer's own list, previewed and then saved (rule 82).
 *
 * One action for both, because the worker reads the file and makes every check
 * again each time: what the preview said is never what decides. The workspace
 * and the person come from the session; the form names only a campaign, which
 * the worker looks for inside that workspace.
 */
export interface LeadImportForm {
  campaignId: string;
  text: string;
  mapping: ImportMapping;
  hasHeader: boolean;
  confirm: boolean;
  acceptsNoReview: boolean;
}

export type LeadImportAnswer = { ok: true; summary: ImportSummary } | { ok: false; error: string };

export async function importLeads(form: LeadImportForm): Promise<LeadImportAnswer> {
  const session = await requireSession();
  const campaignId = String(form?.campaignId ?? "");
  const text = String(form?.text ?? "");
  if (!text.trim()) return { ok: false, error: "There are no people in this file." };
  if (new TextEncoder().encode(text).length > IMPORT_FILE_MAX_BYTES) {
    return { ok: false, error: "That file is too large to add. The limit is 500 KB, so split it or remove the columns you do not need." };
  }
  const mapping: ImportMapping = {};
  for (const field of IMPORT_FIELDS) {
    const column = form.mapping?.[field];
    if (Number.isInteger(column)) mapping[field] = column;
  }
  const answer = await callWorker<ImportSummary>(
    "/jobs/import-leads",
    {
      workspaceId: session.workspaceId,
      userId: session.userId,
      campaignId,
      text,
      mapping,
      hasHeader: Boolean(form.hasHeader),
      confirm: form.confirm === true,
      acceptsNoReview: form.acceptsNoReview === true,
    },
    30_000,
  );
  if (!answer.ok) return { ok: false, error: answer.error };
  if (!answer.data) return { ok: false, error: "The background service returned something unexpected." };
  if (form.confirm === true) revalidatePath(sectionHref(campaignId), "layout");
  return { ok: true, summary: answer.data };
}
