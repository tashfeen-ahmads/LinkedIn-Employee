#!/usr/bin/env node
/**
 * Proves what Stripe would charge, from the settings the worker runs on.
 * Run it in the worker's shell. It opens one checkout for each price, reads
 * the amount back, and expires it at once. No card, no customer, no charge.
 * It also asks ReferralNova about an address that cannot be a member.
 */
const env = process.env;
const WANT = {
  STRIPE_PRICE_PRO_MONTHLY: [4900, "month"],
  STRIPE_PRICE_PRO_YEARLY: [49000, "year"],
  STRIPE_PRICE_AUTOPILOT_MONTHLY: [7900, "month"],
  STRIPE_PRICE_AUTOPILOT_YEARLY: [79000, "year"],
  STRIPE_PRICE_PRO_MEMBER_MONTHLY: [2900, "month"],
  STRIPE_PRICE_PRO_MEMBER_YEARLY: [29000, "year"],
  STRIPE_PRICE_AUTOPILOT_MEMBER_MONTHLY: [5900, "month"],
  STRIPE_PRICE_AUTOPILOT_MEMBER_YEARLY: [59000, "year"],
};
let failed = 0;
const say = (ok, text) => {
  if (!ok) failed += 1;
  console.log(ok ? "PASS" : "FAIL", text);
};
async function stripe(method, path, form) {
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    method,
    headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
    body: form ? new URLSearchParams(form) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error?.message ?? `Stripe said ${res.status}`);
  return json;
}

await Promise.all(
  Object.entries(WANT).map(async ([key, [cents, interval]]) => {
    try {
      const session = await stripe("POST", "/checkout/sessions", {
        mode: "subscription",
        "line_items[0][price]": env[key] ?? "",
        "line_items[0][quantity]": "1",
        success_url: `${env.APP_URL}/app/profile/billing`,
        cancel_url: `${env.APP_URL}/app/profile/billing`,
      });
      const price = (await stripe("GET", `/prices/${env[key]}`)).recurring?.interval;
      const closed = await stripe("POST", `/checkout/sessions/${session.id}/expire`, {});
      say(
        session.amount_subtotal === cents && price === interval && closed.status === "expired",
        `${key} $${session.amount_subtotal / 100}/${price}, checkout ${closed.status}`,
      );
    } catch (error) {
      say(false, `${key} ${error.message}`);
    }
  }),
);
for (const key of ["STRIPE_PORTAL_CONFIG", "STRIPE_PORTAL_MEMBER_CONFIG"]) {
  try {
    const portal = await stripe("GET", `/billing_portal/configurations/${env[key]}`);
    say(portal.active && !portal.is_default, `${key} active, separate from the account default`);
  } catch (error) {
    say(false, `${key} ${error.message}`);
  }
}
const base = env.REFERRALNOVA_API_URL || "https://api.referralnova.com";
const ask = (secret) =>
  fetch(`${base}/api/v1/partner/nora/member`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${secret}` },
    body: JSON.stringify({ email: "nobody@example.com" }),
  });
const right = await ask(env.NORA_MEMBER_CHECK_SECRET);
const body = await right.json().catch(() => null);
say(right.status === 200 && body?.data?.member === false, `member check, unknown address: ${right.status} ${body?.data?.member}`);
const wrong = await ask("wrong".repeat(8));
say(wrong.status === 401, `member check, wrong secret: ${wrong.status}`);
console.log(failed ? `${failed} FAILED` : "ALL PASS");
process.exit(failed ? 1 : 0);
