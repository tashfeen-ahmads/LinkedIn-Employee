import { randomUUID } from "node:crypto";
import type { Db } from "@le/db";

type Row = Record<string, unknown>;

interface Filter {
  kind: "eq" | "neq" | "in" | "not-in" | "is" | "lt" | "lte" | "gt" | "gte" | "ilike";
  column: string;
  value: unknown;
}

/**
 * An in-memory stand-in for the Supabase client, supporting the query shapes
 * the worker actually uses.
 *
 * It exists so the jobs can be exercised end to end. Everything else in this
 * repo is a unit test, which means the pieces are each correct and nothing
 * proves they fit together — and the places they meet (state transitions,
 * the reply gate, counters) are where a bug would send a real message to a real
 * person.
 *
 * It is not a Postgres emulator: no joins, no RLS, no constraint enforcement
 * beyond the unique keys declared below. Where it cannot be faithful it throws
 * rather than quietly returning something a real database never would.
 */
export class FakeDb {
  readonly tables = new Map<string, Row[]>();
  /** Makes `account_last_seen()` answer with an error, as a revoked grant would. */
  lastSeenFails = false;
  /** Unique keys enforced on insert/upsert, mirroring the migration. */
  private readonly uniqueKeys: Record<string, string[]> = {
    prospects: ["workspace_id", "linkedin_url"],
    campaign_prospects: ["campaign_id", "prospect_id"],
    linkedin_accounts: ["workspace_id", "user_id"],
    integrations: ["workspace_id", "kind", "user_id"],
    memberships: ["workspace_id", "user_id"],
    billing_events: ["id"],
    worker_heartbeats: ["name"],
    // `email_sends_once` in migration 0040: the never-twice guarantee for
    // every email this product sends its own users.
    email_sends: ["user_id", "step"],
    // Migration 0044: one held draft per ticket.
    support_ticket_drafts: ["ticket_id"],
    // Migration 0066: one research file per prospect.
    prospect_research: ["prospect_id"],
  };

  seed(table: string, rows: Row[]): void {
    const existing = this.tables.get(table) ?? [];
    this.tables.set(
      table,
      existing.concat(rows.map((row) => ({ id: row.id ?? randomUUID(), created_at: new Date().toISOString(), ...row }))),
    );
  }

  rows(table: string): Row[] {
    return this.tables.get(table) ?? [];
  }

  find(table: string, match: Row): Row | undefined {
    return this.rows(table).find((row) => Object.entries(match).every(([k, v]) => row[k] === v));
  }

  /** Cast to the real client type; the worker only touches what is implemented. */
  asDb(): Db {
    return this as unknown as Db;
  }

  /**
   * The database functions the worker calls. Implemented synchronously between
   * awaits, which is what makes it a fair stand-in here: a read-and-write in
   * the worker interleaves under Promise.all and loses an increment, and this
   * does not — the same difference the real function makes in Postgres.
   */
  async rpc(name: string, args: Row): Promise<{ data: unknown; error: { message: string } | null }> {
    if (name === "account_last_seen") {
      // `auth` is not a table the worker can select; tests seed what the
      // function would read into `auth_last_seen`, or set `lastSeenFails`.
      if (this.lastSeenFails) return { data: null, error: { message: "permission denied for schema auth" } };
      const ids = new Set(args.p_user_ids as string[]);
      const rows = (this.tables.get("auth_last_seen") ?? []).filter((row) => ids.has(row.user_id as string));
      return { data: rows.map((row) => ({ user_id: row.user_id, last_seen_at: row.last_seen_at ?? null })), error: null };
    }
    if (name !== "record_linkedin_action") {
      throw new Error(`fake-db has no implementation of ${name}()`);
    }
    const account = this.find("linkedin_accounts", { id: args.p_account_id as string });
    if (!account) return { data: [], error: null };

    const invite = args.p_kind === "invite" ? 1 : 0;
    const message = args.p_kind === "message" ? 1 : 0;
    const view = args.p_kind === "profile_view" ? 1 : 0;
    const reaction = args.p_kind === "post_reaction" ? 1 : 0;
    const comment = args.p_kind === "post_comment" ? 1 : 0;
    account.reactions_today = ((account.reactions_today as number) ?? 0) + reaction;
    account.comments_today = ((account.comments_today as number) ?? 0) + comment;
    account.invites_today = (account.invites_today as number) + invite;
    account.invites_this_week = (account.invites_this_week as number) + invite;
    // The rolling week's per-day record, on the rep's date the row is stamped
    // with, pruned to eight days — as the SQL function keeps it (rule 2).
    if (invite) {
      const day = (account.counters_reset_on as string | null) ?? new Date().toISOString().slice(0, 10);
      const floor = new Date(`${day}T00:00:00Z`);
      floor.setUTCDate(floor.getUTCDate() - 7);
      const keep = floor.toISOString().slice(0, 10);
      const byDay = { ...((account.invites_by_day as Record<string, number> | null | undefined) ?? {}) };
      for (const key of Object.keys(byDay)) if (key < keep) delete byDay[key];
      byDay[day] = (byDay[day] ?? 0) + 1;
      account.invites_by_day = byDay;
    }
    account.messages_today = (account.messages_today as number) + message;
    account.profile_views_today = ((account.profile_views_today as number) ?? 0) + view;
    // A view moves the gap clock, because the minimum gap is between any two
    // actions of any kind — but it does not start the invitation ramp, which
    // is day zero for *sending*. Modelled here because a test that asserted
    // the difference against a fake that ignored it would be asserting nothing.
    account.last_action_at = new Date().toISOString();
    // Engaging with a post is not a send either: like a view, it never starts
    // the invitation ramp.
    if (!view && !reaction && !comment) {
      account.first_action_at = (account.first_action_at as string | null) ?? new Date().toISOString();
    }

    return {
      data: [
        {
          invites_today: account.invites_today,
          invites_this_week: account.invites_this_week,
          messages_today: account.messages_today,
        },
      ],
      error: null,
    };
  }

  from(table: string): QueryBuilder {
    return new QueryBuilder(this, table, this.uniqueKeys[table]);
  }
}

class QueryBuilder implements PromiseLike<{ data: Row[] | null; error: null | { message: string } }> {
  private filters: Filter[] = [];
  private ignoreDuplicates = false;
  private pending: { kind: "select" } | { kind: "insert" | "upsert" | "update"; payload: Row | Row[] } | { kind: "delete" } =
    { kind: "select" };
  private returning = false;
  /** Every `.order()` call, in order: PostgREST appends them as tie-breaks. */
  private orderBy: Array<{ column: string; ascending: boolean }> = [];
  private limitTo: number | null = null;
  private rangeTo: { from: number; to: number } | null = null;
  private countMode: "exact" | null = null;
  private headOnly = false;

  constructor(
    private readonly db: FakeDb,
    private readonly table: string,
    private readonly uniqueKey?: string[],
  ) {}

  select(columns?: string, options?: { count?: "exact"; head?: boolean }): this {
    // Columns are otherwise ignored — every row comes back whole, which is
    // harmless until someone writes an embedded join. PostgREST would return
    // the related row under that key; this would return the parent row without
    // it, and the caller would silently take the "no such record" branch. That
    // exact bug cost an afternoon, so it is now loud.
    if (columns && /\w\s*\(/.test(columns)) {
      throw new Error(
        `FakeDb: embedded joins are not supported (${this.table}.select("${columns}")). Select the foreign key and fetch the related rows separately.`,
      );
    }
    if (this.pending.kind === "select") this.pending = { kind: "select" };
    else this.returning = true;
    if (options?.count) this.countMode = options.count;
    if (options?.head) this.headOnly = true;
    return this;
  }

  insert(payload: Row | Row[]): this {
    this.pending = { kind: "insert", payload };
    return this;
  }

  upsert(payload: Row | Row[], options?: { onConflict?: string; ignoreDuplicates?: boolean }): this {
    this.pending = { kind: "upsert", payload };
    this.ignoreDuplicates = Boolean(options?.ignoreDuplicates);
    return this;
  }

  update(payload: Row): this {
    this.pending = { kind: "update", payload };
    return this;
  }

  delete(): this {
    this.pending = { kind: "delete" };
    return this;
  }

  eq(column: string, value: unknown): this {
    this.filters.push({ kind: "eq", column, value });
    return this;
  }

  /** Postgres `ilike`: `%` and `_` are wildcards, a backslash escapes, case is ignored. */
  ilike(column: string, pattern: string): this {
    this.filters.push({ kind: "ilike", column, value: pattern });
    return this;
  }

  in(column: string, values: unknown[]): this {
    this.filters.push({ kind: "in", column, value: values });
    return this;
  }

  /** Only the `not("status", "in", "(a,b)")` form the worker uses. */
  not(column: string, operator: string, value: unknown): this {
    if (operator !== "in" && operator !== "is") {
      throw new Error(`FakeDb: unsupported not(${operator})`);
    }
    if (operator === "is") {
      this.filters.push({ kind: "is", column, value: value === null ? "not-null" : value });
      return this;
    }
    const list = String(value).replace(/^\(|\)$/g, "").split(",");
    this.filters.push({ kind: "not-in", column, value: list });
    return this;
  }

  is(column: string, value: unknown): this {
    this.filters.push({ kind: "is", column, value });
    return this;
  }

  /**
   * PostgREST `neq`, which is not the negation of `eq` where nulls are
   * involved: `status <> 'cancelled'` does not match a row whose status is
   * null, because in SQL that comparison is unknown rather than true. Getting
   * this wrong the convenient way would make a fake that returns rows a real
   * database never would, which is the one thing this file must not do.
   */
  neq(column: string, value: unknown): this {
    this.filters.push({ kind: "neq", column, value });
    return this;
  }

  lt(column: string, value: unknown): this {
    this.filters.push({ kind: "lt", column, value });
    return this;
  }

  lte(column: string, value: unknown): this {
    this.filters.push({ kind: "lte", column, value });
    return this;
  }

  gt(column: string, value: unknown): this {
    this.filters.push({ kind: "gt", column, value });
    return this;
  }

  gte(column: string, value: unknown): this {
    this.filters.push({ kind: "gte", column, value });
    return this;
  }

  order(column: string, options?: { ascending?: boolean; nullsFirst?: boolean }): this {
    this.orderBy.push({ column, ascending: options?.ascending ?? true });
    return this;
  }

  limit(count: number): this {
    this.limitTo = count;
    return this;
  }

  /**
   * PostgREST's `.range(from, to)`, inclusive at both ends.
   *
   * Modelled rather than stubbed, because what it is used for here is walking
   * past PostgREST's silent thousand-row cap — and a `range` that ignored its
   * arguments would return every row on the first page, so the walk would look
   * correct in a test and short in production, which is the failure it exists
   * to prevent.
   */
  range(from: number, to: number): this {
    this.rangeTo = { from, to };
    return this;
  }

  async single(): Promise<{ data: Row | null; error: null | { message: string } }> {
    const { data, error } = await this.run();
    if (error) return { data: null, error };
    if (!data || data.length !== 1) {
      return { data: null, error: { message: `expected exactly one row, got ${data?.length ?? 0}` } };
    }
    return { data: data[0]!, error: null };
  }

  async maybeSingle(): Promise<{ data: Row | null; error: null | { message: string } }> {
    const { data, error } = await this.run();
    if (error) return { data: null, error };
    // PostgREST refuses `maybeSingle()` over more than one row (PGRST116), and
    // returning the first one here hid a reply dropped for exactly that reason.
    if (data && data.length > 1) {
      return { data: null, error: { message: `expected at most one row, got ${data.length}` } };
    }
    return { data: data?.[0] ?? null, error: null };
  }

  then<TResult1 = { data: Row[] | null; error: null | { message: string } }, TResult2 = never>(
    onfulfilled?: ((value: { data: Row[] | null; error: null | { message: string }; count?: number }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return this.run().then(onfulfilled, onrejected);
  }

  private async run(): Promise<{ data: Row[] | null; error: null | { message: string }; count?: number }> {
    const all = this.db.tables.get(this.table) ?? [];
    if (!this.db.tables.has(this.table)) this.db.tables.set(this.table, all);

    if (this.pending.kind === "insert" || this.pending.kind === "upsert") {
      const incoming = (Array.isArray(this.pending.payload) ? this.pending.payload : [this.pending.payload]).map(
        (row) => ({ id: row.id ?? randomUUID(), created_at: new Date().toISOString(), ...row }),
      );
      const written: Row[] = [];

      for (const row of incoming) {
        const existing = this.uniqueKey
          ? all.find((candidate) => this.uniqueKey!.every((key) => candidate[key] === row[key]))
          : undefined;

        if (existing) {
          if (this.pending.kind === "insert") {
            return { data: null, error: { message: `duplicate key on ${this.table}` } };
          }
          // ON CONFLICT DO NOTHING: the existing row is left exactly as it
          // was and is not returned, which is what PostgREST does. Returning
          // it would let a caller attach somebody it never created.
          if (this.ignoreDuplicates) continue;
          Object.assign(existing, row, { id: existing.id });
          written.push(existing);
        } else {
          all.push(row);
          written.push(row);
        }
      }
      return { data: this.returning ? written : null, error: null };
    }

    const matched = all.filter((row) => this.filters.every((filter) => matches(row, filter)));

    if (this.pending.kind === "update") {
      for (const row of matched) Object.assign(row, this.pending.payload);
      return { data: this.returning ? matched : null, error: null };
    }

    if (this.pending.kind === "delete") {
      this.db.tables.set(this.table, all.filter((row) => !matched.includes(row)));
      return { data: null, error: null };
    }

    let result = [...matched];
    if (this.orderBy.length) {
      result.sort((a, b) => {
        for (const { column, ascending } of this.orderBy) {
          const left = a[column] as string | number | null;
          const right = b[column] as string | number | null;
          if (left === right) continue;
          if (left === null || left === undefined) return 1;
          if (right === null || right === undefined) return -1;
          return (left < right ? -1 : 1) * (ascending ? 1 : -1);
        }
        return 0;
      });
    }
    if (this.limitTo !== null) result = result.slice(0, this.limitTo);
    // After limit, as PostgREST applies it: `to` is inclusive.
    if (this.rangeTo) result = result.slice(this.rangeTo.from, this.rangeTo.to + 1);
    // PostgREST's max-rows: a select answers at most a thousand rows whatever
    // `.limit()` asked for, and says nothing. A query that trusted a bigger
    // limit read a long list as a short one.
    result = result.slice(0, POSTGREST_MAX_ROWS);

    if (this.countMode) {
      return { data: this.headOnly ? null : result, error: null, count: matched.length };
    }
    return { data: result, error: null };
  }
}

const POSTGREST_MAX_ROWS = 1000;

function matches(row: Row, filter: Filter): boolean {
  const value = row[filter.column];
  switch (filter.kind) {
    case "eq":
      return value === filter.value;
    case "in":
      return (filter.value as unknown[]).includes(value);
    case "not-in":
      return !(filter.value as unknown[]).includes(value as string);
    case "is":
      // A column a row never set is `undefined` here and NULL in Postgres, so
      // both readings of "is null" have to accept it. Comparing with `===`
      // alone made `.is("variant_id", null)` match nothing at all — which is an
      // answer Postgres never gives, and the caller then took its "no such
      // row" branch and stopped sending. Exactly the class of silent wrongness
      // this fake is supposed to refuse rather than reproduce.
      return filter.value === "not-null"
        ? value !== null && value !== undefined
        : filter.value === null
          ? value === null || value === undefined
          : value === filter.value;
    case "ilike": {
      if (value === null || value === undefined) return false;
      let source = "";
      const pattern = String(filter.value);
      for (let i = 0; i < pattern.length; i += 1) {
        const c = pattern[i]!;
        if (c === "\\" && i + 1 < pattern.length) source += pattern[++i]!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        else if (c === "%") source += ".*";
        else if (c === "_") source += ".";
        else source += c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }
      return new RegExp(`^${source}$`, "is").test(String(value));
    }
    case "neq":
      return value !== null && value !== undefined && value !== filter.value;
    case "lt":
      return value !== null && value !== undefined && String(value) < String(filter.value);
    case "lte":
      return value !== null && value !== undefined && String(value) <= String(filter.value);
    case "gt":
      return value !== null && value !== undefined && String(value) > String(filter.value);
    case "gte":
      return value !== null && value !== undefined && String(value) >= String(filter.value);
    default:
      return true;
  }
}
