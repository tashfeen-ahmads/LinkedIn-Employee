import { MEMBER_BILLING_ENV_KEYS } from "@le/billing";
import type { Db } from "@le/db";

/**
 * Whether somebody is a Referral Nova member, and so pays the member price
 * (rule 84). Any member, free or Premium.
 *
 * Referral Nova is asked every time rather than told once: the answer is one
 * boolean from its own API, behind a secret the two services share, for the
 * address on the signed-in Nora account and never one typed into a form.
 *
 * Three answers, not two. "unknown" is a check that could not be made, and a
 * caller must not read it as "no": somebody who was shown $29 and then charged
 * $49 because a request timed out has been overcharged.
 */
export type Membership = "member" | "not_member" | "unknown";

export type MemberPriceEnv = Partial<
  Record<(typeof MEMBER_BILLING_ENV_KEYS)[number] | "REFERRALNOVA_API_URL" | "REFERRALNOVA_MEMBER_SECRET", string | undefined>
>;

/** Whether the member price can be sold at all: every price, and a way to check. */
export function memberPricingConfigured(env: MemberPriceEnv): boolean {
  return (
    MEMBER_BILLING_ENV_KEYS.every((key) => Boolean(env[key]?.trim())) &&
    Boolean(env.REFERRALNOVA_API_URL?.trim()) &&
    Boolean(env.REFERRALNOVA_MEMBER_SECRET?.trim())
  );
}

const TIMEOUT_MS = 6_000;

export async function checkMembership(
  env: MemberPriceEnv,
  email: string | null,
  fetchImpl: typeof fetch = fetch,
): Promise<Membership> {
  if (!memberPricingConfigured(env)) return "not_member";
  if (!email) return "unknown";
  try {
    const res = await fetchImpl(`${env.REFERRALNOVA_API_URL!.replace(/\/+$/, "")}/api/v1/partner/nora/member`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.REFERRALNOVA_MEMBER_SECRET}`,
      },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error(`referral nova member check answered ${res.status}`);
      return "unknown";
    }
    const body = (await res.json()) as { data?: { member?: unknown } };
    if (typeof body.data?.member !== "boolean") return "unknown";
    return body.data.member ? "member" : "not_member";
  } catch (error) {
    console.error("referral nova member check failed", error instanceof Error ? error.message : error);
    return "unknown";
  }
}

/**
 * The signed-in person's own address, read from the sign-in record. Null when
 * it was never confirmed: an address nobody has proved is not evidence of
 * whose membership it is.
 */
export async function confirmedEmail(db: Db, userId: string): Promise<string | null> {
  try {
    const { data, error } = await db.auth.admin.getUserById(userId);
    if (error || !data.user?.email || !data.user.email_confirmed_at) return null;
    return data.user.email.toLowerCase();
  } catch {
    return null;
  }
}
