import type { WorkerContext } from "../context.js";
import { recordEvent } from "../context.js";

/**
 * The rep's own LinkedIn profile, read so the writers know who is sending
 * (rule 74).
 *
 * `profile_url` was empty on every connected account and nothing called the
 * provider's own-profile endpoint: the rep's identity came only from a typed
 * bio, and their headline, about text, experience and their own posts, which
 * are their real voice, were never read. Viewing yourself notifies nobody,
 * so this is not counted against the view allowance.
 *
 * Read once per account (when connected, then hourly and nightly while still
 * missing). A failed read leaves the row as it was and is asked again later.
 * The bio is filled only when empty: it is the rep's own words and a read
 * never overwrites them.
 */
export interface StoredOwnProfile {
  headline: string | null;
  about: string | null;
  location: string | null;
  experience: Array<{ title: string | null; company: string | null }>;
  /** Up to three short excerpts of their own recent posts: voice samples. */
  posts: string[];
}

export async function readOwnProfiles(
  ctx: WorkerContext,
  scope: { workspaceId?: string; limit?: number } = {},
): Promise<number> {
  let query = ctx.db
    .from("linkedin_accounts")
    .select("id, workspace_id, user_id, provider_account_id, status, profile_url")
    .eq("status", "active")
    .is("own_profile_read_at", null);
  if (scope.workspaceId) query = query.eq("workspace_id", scope.workspaceId);
  const { data: accounts } = await query.limit(scope.limit ?? 10);

  let read = 0;
  for (const account of accounts ?? []) {
    if (!account.provider_account_id) continue;
    try {
      const own = await ctx.linkedin.getOwnProfile({ accountId: account.provider_account_id });
      const posts = await ctx.linkedin
        .listPosts({ accountId: account.provider_account_id, userId: own.providerId, limit: 10 })
        .catch(() => []);
      const stored: StoredOwnProfile = {
        headline: own.headline,
        about: own.about ? own.about.slice(0, 1500) : null,
        location: own.location,
        experience: own.experience.slice(0, 4).map((e) => ({ title: e.title, company: e.company })),
        posts: posts
          .filter((p) => !p.isRepost && p.text.trim().length > 40)
          .slice(0, 3)
          .map((p) => p.text.trim().replace(/\s+/g, " ").slice(0, 280)),
      };
      await ctx.db
        .from("linkedin_accounts")
        .update({
          own_profile: stored as never,
          own_profile_read_at: new Date().toISOString(),
          ...(account.profile_url ? {} : { profile_url: own.linkedinUrl }),
        })
        .eq("id", account.id)
        .eq("workspace_id", account.workspace_id);

      const bio = repBioFrom(stored);
      if (bio) {
        await ctx.db.from("profiles").update({ bio }).eq("id", account.user_id).is("bio", null);
      }
      read += 1;
      await recordEvent(ctx.db, {
        workspaceId: account.workspace_id,
        name: "linkedin.own_profile.read",
        subjectType: "linkedin_account",
        subjectId: account.id,
        payload: { posts: stored.posts.length, experience: stored.experience.length },
      }).catch(() => undefined);
    } catch (err) {
      console.error("could not read the rep's own profile", { accountId: account.id, reason: String(err) });
    }
  }
  return read;
}

/** A first bio from the rep's own profile: their headline and the start of their about text. Pure. */
export function repBioFrom(profile: StoredOwnProfile | null | undefined): string | null {
  if (!profile) return null;
  const about = profile.about?.replace(/\s+/g, " ").trim() ?? "";
  const firstSentence = about ? (about.match(/^.{20,240}?[.!?](\s|$)/)?.[0] ?? about.slice(0, 240)).trim() : "";
  const text = [profile.headline?.trim(), firstSentence].filter(Boolean).join(". ").replace(/\.\./g, ".");
  return text ? text.slice(0, 400) : null;
}

/** The rep's own profile as the lines a writer is handed. Pure. */
export function renderOwnProfile(profile: unknown): string {
  if (!profile || typeof profile !== "object") return "";
  const p = profile as Partial<StoredOwnProfile>;
  const lines: string[] = [];
  if (p.headline) lines.push(`Their LinkedIn headline: ${p.headline}`);
  if (p.about) lines.push(`Their LinkedIn about: ${p.about.slice(0, 500)}`);
  if (p.posts?.length) lines.push(`How they write on LinkedIn (their own posts):\n${p.posts.map((x) => `- "${x}"`).join("\n")}`);
  return lines.join("\n");
}
