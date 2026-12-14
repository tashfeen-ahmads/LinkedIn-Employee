# Audit 14 Dec 2026: index

Read-only audit (no code changes, no deploys). The only production change was the five LinkedIn disconnects the owner approved (below).

| Stream | Report |
|---|---|
| Research and profiling (website scrape, prospect research, personalisation) | research-profiling.md |
| Data, database and broken features | data-and-features.md |
| SEO (Textivo and ReferralNova systems applied to norasdr.com) | seo.md |
| Stripe and Unipile cost | this file |

## Stripe

**Configuration is correct.** The Stripe account is Nova First Technologies, LLC, in live mode.
- Products "Nora Pro" and "Nora Autopilot" are active, with 2 prices each.
- Webhook "Nora-billing" points to `https://api.norasdr.com/webhooks/stripe`, is active, has a 0% error rate, and listens to 24 events.
- The endpoint is reachable and correctly refuses unsigned posts (401 "invalid signature").
- The worker's boot beat (commit e23843a) reports `billingConfigured: true` and `trialEnforced: true`.

**Why it looks broken: it has never had anyone to charge.**
1. 17 of 18 workspaces are on the `free` plan, which by design is "joined before pricing, keeps everything, for good" (`packages/billing/src/entitlement.ts:97`). Their billing page says "Free, for good" and offers no plan chooser, so nobody is ever asked to pay.
2. Only one workspace (Expressions In, created 11-13) ever had a trial. It ended 11-27. On 12-09 the customer launched campaigns anyway, because launch has no entitlement check. The campaign shows "running" but every tick logs "workspace cannot send: trial or subscription". There is no "trial ended" email.
3. Every workspace has `stripe_customer_id` null. The webhook activity graph is flat, and every checkout session in the Stripe account was created by ReferralNova (stripe-node user agent, referralnova.com success URLs). Nora has never completed a checkout.
4. There have been no signups since 11-13, so no new trials have started.
5. docs/07-deployment.md §6 still describes lookup keys `solo/pro/teams`. The code reads the `STRIPE_PRICE_*` environment variables instead.

**Not yet proven:** an end-to-end live checkout from Nora. This needs a test workspace on the `trial` plan: open checkout, cancel on Stripe's page (no charge), and confirm the session's success URL is norasdr.com. Then do one 100%-coupon run to prove the webhook flips the plan.

**Owner decisions:**
- Do the 17 `free` workspaces move to trial or paid, and on what date?
- Do we add a launch guard, a trial-ended email and an upgrade prompt?

## Unipile disconnects (done 14 Dec, owner approved)

Each account was disconnected with the console's operator disconnect (`account-disconnect`). That releases the account at Unipile, marks it disconnected and pauses its running campaigns. All data is kept, and each owner can reconnect with Connect LinkedIn.

| Workspace | Last login | 7-day sent / replies | Campaigns paused |
|---|---|---|---|
| Monic AI Systems | 10-23 | 56 / 53 | 2 |
| ShyMarketing LLC | 11-25 | 67 / 81 | 4 |
| Practice Success | 11-30 | 20 / 14 | 1 |
| Nova First Technologies | 11-28 | 37 / 7 | 4 |
| Freelancer (owner's own LinkedIn) | 10-05 | 76 / 1 | 13 |

Still connected (3): Glovecars, New York Life, Expressions In.

Expressions In cannot send while its trial is expired, so its seat costs money for nothing until the plan question is settled.

Note: `auth.users.last_sign_in_at` only changes on a fresh sign-in, so "last login" understates use. The app records no last-seen activity, which the plan should add (P1) before the next idle sweep.

Console bug: after a disconnect, the workspace page still shows "active" and gives no confirmation. The POST returns 303 and the database changes, but the page is served stale.
