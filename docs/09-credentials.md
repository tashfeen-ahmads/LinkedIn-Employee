# The collection worksheet

Everything to gather before Render, where each value comes from, and what it
has to look like. Work down the table; `node scripts/preflight.mjs` checks the
result.

**Three values cannot exist yet.** Unipile's two webhook URLs and the worker's
OAuth redirect URI all contain the worker's public address, and that address is
created by the Render deploy. They are in "After Render" at the bottom — not
forgotten, just genuinely out of order.

Nothing here should be pasted into a chat, a commit, or an issue. Secrets go
straight into the dashboard that needs them.

---

## 1. Supabase — already provisioned

Project `presence-prod`, schema `le`. Dashboard → Settings → API.

**This project rejects the legacy `anon` / `service_role` JWTs.** They are
listed in the dashboard and reported as enabled by the management API, but the
gateway answers `401 Invalid API key` to both. Verified 2026-09-11 by request,
not by reading the setting — which is the only way this is knowable, because
nothing in the dashboard says so.

Use the new key format throughout.

| Value | Where | Goes to | Shape |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Settings → Data API | Render + Netlify (set) | `https://eurlrgolgntdngyaexqr.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Settings → API Keys → **publishable** | Netlify (set) | `sb_publishable_…` — safe in a browser |
| `SUPABASE_SERVICE_ROLE_KEY` | Settings → API Keys → **secret** (create one) | Render only | `sb_secret_…` — bypasses RLS entirely |

The env var names keep saying "anon" and "service_role" because that is what
they mean to the SDK; only the key format changed.

The secret key never goes in Netlify. The web app runs as the signed-in user so
RLS applies; the worker is the only thing that bypasses it, and it does so on
the server.

**Exposed schemas** lives on Settings → **Data API**, not Settings → API Keys.
For this project `le` is already exposed and verified working — a request with
`Accept-Profile: le` returns 200.

**The signup trigger works — and only for new accounts.** Inserting a row into
`auth.users` creates the matching `le.profiles` row through
`on_auth_user_created_le`, carrying the email and `full_name` from the signup
metadata; deleting the user cascades the profile away. Tested against the live
database on 2026-09-11.

That test passed and proved less than it looked. The trigger fires `after insert
on auth.users`, so it has never run for an account that already existed — and
this project is shared with another product whose users predate the `le` schema
by months. They sign in rather than sign up, no trigger fires, and onboarding
died on `memberships_user_id_fkey`. Testing with a freshly inserted user is
exactly the case that works.

`le.create_workspace` now provisions the profile from `auth.users` when it is
missing, so the trigger is a fast path rather than the only one. Verified
against a real pre-existing account, in a transaction that was rolled back.

## 2. OpenAI

`platform.openai.com` → API keys → Create secret key.

| Value | Goes to | Shape |
| --- | --- | --- |
| `OPENAI_API_KEY` | Render | `sk-proj-…` or `sk-…` |
| `LLM_PROVIDER` | Render, already `openai` in render.yaml | — |

Scope the key to a project with a spend limit. **Everything runs on
`gpt-5.6-luna`** — writing and classification both (`MODELS` in
`packages/shared/src/constants.ts`). `gpt-5.6-terra` is priced and selectable
for a better writer. `gpt-5` and `gpt-5-mini` stay priced in
`packages/shared/src/pricing.ts` (`RETIRED_MODELS`) so past usage keeps its
cost, and are never called again: OpenAI ends them on 11 December 2026.
`OPENAI_MODEL` on the worker overrides both roles without a code deploy.

That choice is worth revisiting after the first fortnight. Approval mode means a
human reads every draft before it sends, so the quality of the prose is visible
immediately rather than inferred — and the eval will not tell you, because it
scores the classifier and never the writing.

Before the first campaign, spend a few dollars on the eval:
`OPENAI_API_KEY=sk-… pnpm --filter @le/agents eval:classify`. It has never been
run, and it is the number that says whether the human-handoff gate works.

## 3. Unipile

Dashboard → Access Tokens / API Keys.

| Value | Where | Goes to | Shape |
| --- | --- | --- | --- |
| `UNIPILE_DSN` | Dashboard, your dedicated subdomain | Render | `https://apiX.unipile.com:13xxx` — **scheme included**, no trailing slash, **includes the port** |
| `UNIPILE_ACCESS_TOKEN` | Access Tokens | Render | opaque string |
| `UNIPILE_WEBHOOK_SECRET` | **Unipile's dashboard** — check before generating one | Render | the value Unipile shows |

The DSN is per-account and is not `api.unipile.com`. Getting it wrong produces
connection errors rather than auth errors, which sends people looking in the
wrong place.

**Unipile's dashboard shows it without a scheme** — `api58.unipile.com:18893`
— and that is not a URL any HTTP client can use. `new URL()` does not reject
it either: it parses as the scheme `api58.unipile.com:` with the path `18893`,
so it survives every check short of an actual request. The worker now refuses
to boot on a DSN that is not an absolute http(s) URL, which is the only place
this can be caught before it becomes "could not reach the provider" on
somebody's screen.

The webhook secret is issued by Unipile, not invented here: their docs say to
verify the signature with "your webhook secret, which you can find in the Unipile
dashboard". Generating one and pasting it into Render produces a secret that
matches nothing, and the worker then rejects every delivery — silently, because
the gate fails closed. If your dashboard instead offers a field to *enter* a
secret when creating a webhook, then it is shared and `openssl rand -hex 32` is
the right way to make one; set the identical string on both sides.

That the gate fails closed is deliberate. A forged account webhook would bind a
stranger's LinkedIn account to a rep's row and send every campaign message from
it.

Unipile signs `<timestamp>.<body>` and sends `unipile-signature: t=…,v0=…`; the
worker verifies that form and the plain-body form both.

## 4. Resend

`resend.com` → Domains → add your sending domain → add the DKIM and SPF records
it prints → wait for Verified. Then API Keys → Create.

| Value | Goes to | Shape |
| --- | --- | --- |
| `RESEND_API_KEY` | Render | `re_…` |
| `EMAIL_FROM` | Render | `Nora <hello@norasdr.com>` |
| `EMAIL_REPLY_TO` | Render, optional | a mailbox a human reads |
| `EMAIL_PROVIDER` | Render, already `resend` in render.yaml | — |

Do the DNS first: it is the only item here with a waiting period, and an
unverified domain is what puts the welcome email in spam. The address in
`EMAIL_FROM` must be on the verified domain — Resend rejects the send otherwise,
and `trySend` swallows it, so the symptom is silence rather than an error.

## 5. Sentry

`sentry.io` → Projects → create a **Node.js** project → Settings → Client Keys
(DSN).

| Value | Goes to | Shape |
| --- | --- | --- |
| `SENTRY_DSN` | Render | `https://<key>@o<org>.ingest.sentry.io/<project>` |
| `SENTRY_ENVIRONMENT` | Render, already `production` | — |

Worker only. `@sentry/nextjs` pulls `@opentelemetry/api`, which splits
`@supabase/supabase-js` into two peer contexts and breaks every query's types in
the web app — documented in `apps/worker/src/observability.ts`. The web app is
where an error is visible immediately anyway; the worker is the process nobody
is watching.

## 6. Calendar and CRM connections (optional)

Google sign-in is configured in Supabase and is separate from everything below.

The Integrations section (`/app/profile/integrations`, rule 73) lists Google
Calendar, Outlook / Microsoft 365, HubSpot and Salesforce. Each one is shown as
**Coming soon** until the worker has both halves of its OAuth client **and**
`CREDENTIALS_KEY`; it says so in its boot heartbeat (`integrations`), so the web
app needs none of these values. Set a pair on the worker (Render), redeploy, and
that provider's Connect button appears.

| Provider | Worker variables | Redirect URI |
| --- | --- | --- |
| Google Calendar | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `<WORKER_URL>/auth/google/callback` |
| Outlook / Microsoft 365 | `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` (optional `MICROSOFT_TENANT`) | `<WORKER_URL>/auth/microsoft/callback` |
| HubSpot | `HUBSPOT_CLIENT_ID`, `HUBSPOT_CLIENT_SECRET` | `<WORKER_URL>/auth/hubspot/callback` |
| Salesforce | `SALESFORCE_CLIENT_ID`, `SALESFORCE_CLIENT_SECRET` (sandbox: `SALESFORCE_LOGIN_URL`) | `<WORKER_URL>/auth/salesforce/callback` |

Scopes are in `docs/07-deployment.md` section 4. Google Calendar scopes are
sensitive: until the consent screen is verified only test users can connect, and
in Testing the refresh token lapses after seven days. The own calendar
(`CALENDAR_PROVIDER=own`, rule 18) and the published ICS feed (rule 19) need none
of this and work on every deployment.

A connected calendar is read on any deployment that is not `mock`, with the own
calendar's busy time laid over it; one that stops refreshing offers no times
until the rep reconnects. CRM sync is an Autopilot (and `free` plan) feature.

## 7. Generated by you

```bash
openssl rand -hex 32   # CREDENTIALS_KEY — exactly 64 hex characters
```

`UNIPILE_WEBHOOK_SECRET` is not on this list: see section 3. Take Unipile's
value unless their dashboard asks you to supply one.

`CREDENTIALS_KEY` encrypts OAuth refresh tokens before they are stored
(`apps/worker/src/crypto.ts`). **Changing it later makes every stored
integration undecryptable** — every rep reconnects their calendar and CRM. Put
it somewhere you will still have in a year.

`INTERNAL_API_SECRET` is generated by Render itself. Copy it out afterwards: the
web app needs the identical value, and a mismatch makes the worker answer 503 to
every job the web app dispatches.

## 8. Stripe — skip for now

Trials work without it and nobody can subscribe. Fine for one rep and a first
campaign; needed before a second customer.

---

## The gathering checklist

- [x] `le` schema exposed — verified by request, 200
- [x] Netlify carries the publishable key (the legacy anon JWT was rejected)
- [ ] Supabase **secret key** created (`sb_secret_…`) and stored privately
- [x] Signup trigger verified against the live database
- [ ] Supabase Auth: Site URL and redirect URLs set to the Netlify domain
      (needed before the first login, not before Render)
- [ ] OpenAI key created, spend limit set
- [ ] Unipile DSN (with port) and access token copied
- [ ] Resend domain **verified** (DNS propagated), API key created, from-address on that domain
- [ ] Sentry Node project created, DSN copied
- [ ] Google Calendar API enabled (only if you are offering Google Calendar, section 6)
- [ ] Google consent screen in Testing, rep added as a test user
- [ ] Google OAuth client created with the Supabase redirect URI
- [ ] Google client id/secret pasted into Supabase → Auth → Providers → Google
- [ ] `CREDENTIALS_KEY` generated and stored somewhere durable
- [ ] `UNIPILE_WEBHOOK_SECRET` taken from Unipile (or generated, if their form asks for one)

Everything ticked → deploy Render (`docs/08-go-live.md` step 5).

---

## After Render exists

The worker's public URL is `WORKER_URL`, wired automatically inside Render from
its own external URL. Copy it out for these four:

- [ ] Unipile webhook → `<WORKER_URL>/webhooks/unipile/messages`, with the shared secret
- [ ] Unipile account webhook → `<WORKER_URL>/webhooks/unipile/accounts`, same secret
- [ ] Each OAuth client you created in section 6 → its `<WORKER_URL>/auth/<provider>/callback` redirect URI
- [ ] Netlify → `WORKER_URL` and `INTERNAL_API_SECRET`, then redeploy

Then `node scripts/preflight.mjs` with the production environment loaded. It
names every missing variable, probes the worker's `/health`, and asks the
database for one row from `le.workspaces` — which tells "migrations not applied"
apart from "wrong key" apart from "schema not exposed".
