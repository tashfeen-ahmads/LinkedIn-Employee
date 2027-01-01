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
 * It never edits or cancels a subscription, and never switches an old price
 * off: a price somebody is paying keeps working. It only touches the two
 * products those ids belong to, because this Stripe account also bills for
 * another company's product.
 */
const KEY = process.env.STRIPE_SECRET_KEY?.trim();
const APPLY = process.argv.includes("--apply");
const VERSION = "nora-member-v1";
if (!KEY) fail("STRIPE_SECRET_KEY is not set.");

const WANTED = [
  ["STRIPE_PRICE_PRO_MONTHLY", "pro", "pro_monthly", 4900, "month"],
  ["STRIPE_PRICE_PRO_YEARLY", "pro", "pro_yearly", 49000, "year"],
  ["STRIPE_PRICE_AUTOPILOT_MONTHLY", "autopilot", "autopilot_monthly", 7900, "month"],
  ["STRIPE_PRICE_AUTOPILOT_YEARLY", "autopilot", "autopilot_yearly", 79000, "year"],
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

/** Portal settings listing exactly these prices, grouped by product. */
function portalProducts(members) {
  const byProduct = {};
  for (const [variable, plan, lookup] of WANTED) {
    if (lookup.includes("_member_") === members) (byProduct[product[plan]] ??= []).push(ids[variable]);
  }
  const form = {};
  Object.entries(byProduct).forEach(([id, prices], i) => {
    form[`features[subscription_update][products][${i}][product]`] = id;
    prices.forEach((price, j) => (form[`features[subscription_update][products][${i}][prices][${j}]`] = price));
  });
  return form;
}

const { data: configs } = await stripe("GET", "/billing_portal/configurations", { limit: "100", active: "true" });
const fallback = configs.find((c) => c.is_default);
const noraMember = configs.find((c) => c.metadata?.nora === VERSION);
const listed = fallback?.features?.subscription_update?.products ?? [];
console.log(`default portal: ${fallback?.id ?? "none"}, switching ${fallback?.features?.subscription_update?.enabled ? "on" : "off"}`);
// Other products in the same default settings are somebody else's: kept as they are.
const nora = new Set(Object.values(product));
const others = listed.filter((p) => !nora.has(p.product));
if (others.length) console.log(`default portal also lists ${others.length} other product(s), kept as they are`);
console.log(`member portal: ${noraMember?.id ?? "to be created"}`);

if (!APPLY) {
  console.log("\nNothing was changed. Run again with --apply.");
  process.exit(0);
}

if (fallback?.features?.subscription_update?.enabled) {
  const form = portalProducts(false);
  others.forEach((p, i) => {
    form[`features[subscription_update][products][${i + nora.size}][product]`] = p.product;
    p.prices.forEach((price, j) => (form[`features[subscription_update][products][${i + nora.size}][prices][${j}]`] = price));
  });
  await stripe("POST", `/billing_portal/configurations/${fallback.id}`, form);
  console.log("default portal now lists the new public prices");
} else {
  console.log("default portal does not let customers switch plans, so it was left alone");
}

const memberForm = {
  "features[subscription_update][enabled]": "true",
  "features[subscription_update][default_allowed_updates][0]": "price",
  "features[subscription_update][proration_behavior]": fallback?.features?.subscription_update?.proration_behavior ?? "create_prorations",
  "features[subscription_cancel][enabled]": "true",
  "features[subscription_cancel][mode]": "at_period_end",
  "features[payment_method_update][enabled]": "true",
  "features[invoice_history][enabled]": "true",
  "metadata[nora]": VERSION,
  ...portalProducts(true),
};
const member = await stripe("POST", `/billing_portal/configurations${noraMember ? `/${noraMember.id}` : ""}`, memberForm);

console.log("\nSet these on the worker:");
for (const [variable] of WANTED) console.log(`${variable}=${ids[variable]}`);
console.log(`STRIPE_PORTAL_MEMBER_CONFIG=${member.id}`);
