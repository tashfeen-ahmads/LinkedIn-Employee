#!/usr/bin/env node
/**
 * Creates Nora's prices and portal settings in Stripe (rules 67 and 84).
 *
 *   node scripts/stripe-prices.mjs            prints what would change
 *   node scripts/stripe-prices.mjs --apply    does it, then prints the variables
 *
 * Reads STRIPE_SECRET_KEY and the two current price ids from the environment,
 * so the key never leaves the machine that already has it. Safe to run twice:
 * a price that already has the right amount and lookup key is left alone.
 *
 * Nora's own key may not create prices, on purpose. Add a missing one in the
 * Stripe dashboard with the lookup key printed here, then run this again. The
 * October prices keep `pro_monthly` and the rest; the worker reads a plan from
 * how a key starts and its interval from how it ends, so both work.
 *
 * It never edits or cancels a subscription, and never switches an old price
 * off: a price somebody is paying keeps working. It only touches the two
 * products those ids belong to, because this Stripe account also bills for
 * another company's product.
 */
const KEY = process.env.STRIPE_SECRET_KEY?.trim();
const APPLY = process.argv.includes("--apply");
if (!KEY) fail("STRIPE_SECRET_KEY is not set.");

const WANTED = [
  ["STRIPE_PRICE_PRO_MONTHLY", "pro", "pro_launch_monthly", 4900, "month"],
  ["STRIPE_PRICE_PRO_YEARLY", "pro", "pro_launch_yearly", 49000, "year"],
  ["STRIPE_PRICE_AUTOPILOT_MONTHLY", "autopilot", "autopilot_launch_monthly", 7900, "month"],
  ["STRIPE_PRICE_AUTOPILOT_YEARLY", "autopilot", "autopilot_launch_yearly", 79000, "year"],
  ["STRIPE_PRICE_PRO_MEMBER_MONTHLY", "pro", "pro_member_monthly", 2900, "month"],
  ["STRIPE_PRICE_PRO_MEMBER_YEARLY", "pro", "pro_member_yearly", 29000, "year"],
  ["STRIPE_PRICE_AUTOPILOT_MEMBER_MONTHLY", "autopilot", "autopilot_member_monthly", 5900, "month"],
  ["STRIPE_PRICE_AUTOPILOT_MEMBER_YEARLY", "autopilot", "autopilot_member_yearly", 59000, "year"],
];

function fail(message) {
  console.error(message);
  process.exit(1);
}

async function stripe(method, path, form) {
  const query = method === "GET" && form ? `?${new URLSearchParams(form)}` : "";
  const res = await fetch(`https://api.stripe.com/v1${path}${query}`, {
    method,
    headers: { authorization: `Bearer ${KEY}`, "content-type": "application/x-www-form-urlencoded" },
    ...(method === "POST" ? { body: new URLSearchParams(form) } : {}),
  });
  const body = await res.json();
  if (!res.ok) fail(`Stripe ${method} ${path}: ${body.error?.message ?? res.status}`);
  return body;
}

const product = {};
for (const [plan, variable] of [["pro", "STRIPE_PRICE_PRO_MONTHLY"], ["autopilot", "STRIPE_PRICE_AUTOPILOT_MONTHLY"]]) {
  const id = process.env[variable]?.trim();
  if (!id) fail(`${variable} is not set, so the ${plan} product cannot be found.`);
  product[plan] = (await stripe("GET", `/prices/${id}`)).product;
  const { name } = await stripe("GET", `/products/${product[plan]}`);
  if (!/nora/i.test(name)) fail(`${variable} belongs to "${name}", which is not a Nora product. Nothing was changed.`);
  console.log(`${plan}: ${name} (${product[plan]})`);
}

const ids = {};
for (const [variable, plan, lookup, amount, interval] of WANTED) {
  const { data } = await stripe("GET", "/prices", { "lookup_keys[]": lookup, active: "true", limit: "1" });
  const held = data[0];
  const right =
    held && held.product === product[plan] && held.unit_amount === amount && held.currency === "usd" && held.recurring?.interval === interval;
  if (right) {
    ids[variable] = held.id;
    console.log(`ok      ${lookup} $${amount / 100}/${interval} ${held.id}`);
    continue;
  }
  console.log(`create  ${lookup} $${amount / 100}/${interval}${held ? ` (replaces ${held.id}, $${held.unit_amount / 100})` : ""}`);
  if (!APPLY) continue;
  const made = await stripe("POST", "/prices", {
    product: product[plan],
    currency: "usd",
    unit_amount: String(amount),
    "recurring[interval]": interval,
    lookup_key: lookup,
    transfer_lookup_key: "true",
    nickname: lookup,
  });
  ids[variable] = made.id;
}

/**
 * Nora's own portal settings, one set for the public prices and one for the
 * member prices. The account's default settings belong to Referral Nova, which
 * shares this Stripe account: they are never read for a decision or written,
 * because a price listed there is one its members could switch to.
 */
function portalForm(kind) {
  const form = {
    "business_profile[headline]": "Nora: your plan, card and invoices",
    "features[subscription_update][enabled]": "true",
    "features[subscription_update][default_allowed_updates][0]": "price",
    "features[subscription_update][proration_behavior]": "always_invoice",
    // Changing plan inside the trial keeps the trial (rule 67).
    "features[subscription_update][trial_update_behavior]": "continue_trial",
    "features[subscription_cancel][enabled]": "true",
    "features[subscription_cancel][mode]": "at_period_end",
    "features[payment_method_update][enabled]": "true",
    "features[invoice_history][enabled]": "true",
    "metadata[nora]": kind,
  };
  ["pro", "autopilot"].forEach((plan, i) => {
    form[`features[subscription_update][products][${i}][product]`] = product[plan];
    WANTED.filter(([, p, lookup]) => p === plan && lookup.includes("_member_") === (kind === "member")).forEach(([variable], j) => {
      form[`features[subscription_update][products][${i}][prices][${j}]`] = ids[variable];
    });
  });
  return form;
}

const { data: configs } = await stripe("GET", "/billing_portal/configurations", { limit: "100", active: "true" });
const portals = [["public", "STRIPE_PORTAL_CONFIG"], ["member", "STRIPE_PORTAL_MEMBER_CONFIG"]];
for (const [kind, variable] of portals) {
  const held = configs.find((c) => c.metadata?.nora === kind && !c.is_default);
  console.log(`${held ? "update " : "create "} ${kind} portal ${held?.id ?? ""}`);
  if (!APPLY) continue;
  const made = await stripe("POST", `/billing_portal/configurations${held ? `/${held.id}` : ""}`, portalForm(kind));
  ids[variable] = made.id;
}

if (!APPLY) {
  console.log("\nNothing was changed. Run again with --apply.");
  process.exit(0);
}
console.log("\nSet these on the worker:");
for (const [variable, id] of Object.entries(ids)) console.log(`${variable}=${id}`);
