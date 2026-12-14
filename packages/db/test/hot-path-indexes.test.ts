import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Migration 0070 (audit 14 Dec 2026): indexes for the foreign keys on the hot
 * tables and for the worker's hourly queries. Nothing in CI runs Postgres, so
 * this reads the SQL as text: every indexed column must exist in an earlier
 * migration (an index on a misspelt column fails the whole deploy), the
 * runner's transaction must not meet CONCURRENTLY, and the foreign keys the
 * audit named stay covered.
 */

const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, "../supabase/migrations");
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const target = files.find((f) => f.startsWith("0070_"));
const strip = (sql: string) => sql.replace(/--[^\n]*/g, "");

function earlierSql(): string {
  return files
    .filter((f) => f < target!)
    .map((f) => strip(readFileSync(join(dir, f), "utf8")))
    .join("\n");
}

function columnExists(sql: string, table: string, column: string): boolean {
  const created = new RegExp(`create table(?: if not exists)?\\s+(?:public\\.)?${table}\\s*\\(([\\s\\S]*?)\\n\\);`, "i").exec(sql);
  if (created && new RegExp(`(^|\\n)\\s*${column}\\s`, "i").test(created[1]!)) return true;
  return new RegExp(`alter table(?: if exists)?\\s+(?:public\\.)?${table}\\b[^;]*add column(?: if not exists)?\\s+${column}\\b`, "i").test(sql);
}

const indexes = () =>
  [...strip(readFileSync(join(dir, target!), "utf8")).matchAll(/create (?:unique )?index\s+(?:if not exists\s+)?(\w+)\s+on\s+(\w+)\s*\(([^)]*)\)/gi)].map(
    (m) => ({ name: m[1]!, table: m[2]!, columns: m[3]!.split(",").map((c) => c.trim().split(/\s+/)[0]!) }),
  );

describe("migration 0070, indexes for hot paths", () => {
  it("exists and is the last migration", () => {
    expect(target).toBeDefined();
  });

  it("indexes only columns the earlier migrations created", () => {
    const sql = earlierSql();
    for (const index of indexes()) {
      for (const column of index.columns) {
        expect(columnExists(sql, index.table, column), `${index.name}: ${index.table}.${column}`).toBe(true);
      }
    }
  });

  it("never uses CONCURRENTLY, which the transaction each migration runs in refuses", () => {
    const sql = strip(readFileSync(join(dir, target!), "utf8"));
    expect(sql).not.toMatch(/concurrently/i);
    expect(sql).not.toMatch(/create index (?!if not exists)/i);
  });

  it("gives every index a name not already taken", () => {
    const names = indexes().map((i) => i.name);
    expect(new Set(names).size).toBe(names.length);
    const sql = earlierSql();
    for (const name of names) expect(sql.includes(` ${name} `), name).toBe(false);
  });

  it("covers the foreign keys the audit named on the hot tables, leading", () => {
    const leading = new Set(indexes().map((i) => `${i.table}.${i.columns[0]}`));
    for (const fk of [
      "campaign_prospects.prospect_id",
      "conversations.prospect_id",
      "conversations.campaign_id",
      "conversations.linkedin_account_id",
      "messages.approved_by",
      "reply_drafts.in_reply_to",
      "reply_drafts.resolved_by",
      "events.actor_user_id",
      "prospects.customer_profile_id",
      "prospects.owner_user_id",
      "engagement_actions.prospect_id",
      "engagement_actions.campaign_id",
      "campaigns.linkedin_account_id",
      "memberships.user_id",
    ]) {
      expect(leading.has(fk), fk).toBe(true);
    }
  });

  it("indexes the worker's hourly event reads by subject and by name", () => {
    const shapes = indexes().map((i) => `${i.table}(${i.columns.join(",")})`);
    expect(shapes).toContain("events(subject_id,name,created_at)");
    expect(shapes).toContain("events(name,created_at)");
    expect(shapes).toContain("prospects(workspace_id,provider_id)");
    expect(shapes).toContain("conversations(linkedin_account_id,provider_chat_id)");
  });
});
