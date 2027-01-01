# 07 · Deployment and provisioning

Everything here is configuration, not code. Done in order it takes about an
hour; done out of order the OAuth callbacks fail in ways that are tedious to
diagnose, because each provider needs a URL that only exists once the worker is
deployed.

## Order matters

The worker's public URL is the redirect target for four OAuth apps, so it has
to exist before those apps are registered. Deploy the worker with placeholder
credentials first, then register the apps against its real URL.

```
1. Supabase          →  gives you the database URL and keys
2. Redis             →  gives you REDIS_URL
3. Worker            →  gives you WORKER_URL, needed by everything below
4. OAuth apps        →  Google, Microsoft, HubSpot, Salesforce
5. Unipile           →  needs WORKER_URL for its webhook
6. Stripe            →  needs WORKER_URL for its webhook
7. Resend            →  domain verification takes longest; start it early
8. Web app           →  needs all of the above
```

## 1. Supabase

Create a project, then apply the schema in order:

```bash
supabase link --project-ref <ref>
supabase db push          # applies packages/db/supabase/migrations/*.sql
pnpm db:types             # regenerates the TypeScript types from the live schema
```

Four migrations run: the initial schema with row-level security on all 18
tables, billing columns, invitations, and the RLS fixes. **Do not skip the
fourth** — without it nobody can create a workspace or accept an invitation,
because a new user has no membership for the policies to check them against.

From Settings → API, take `NEXT_PUBLIC_SUPABASE_URL`, the anon key, and the
service-role key. The service-role key bypasses row-level security entirely and
belongs only in the worker's environment, never in the web app's client bundle.

## 2. Redis

Any managed Redis works; BullMQ needs nothing special. Set `REDIS_URL`.

**Do not skip this and deploy anyway.** Everything the worker does that is not
a webhook goes through the queue, and a worker without one fails silently in
the most complete way this product has managed: the process boots, the platform
reports the service healthy and Live, the HTTP API answers every request, and
not one queued job is ever consumed. A campaign launched into it sits at
`running` with nobody invited, which is also what a correctly paced campaign
looks like for the first quarter of an hour. That cost a live launch.

Two things now catch it, and they catch it at different moments:

- `loadEnv` refuses to boot a production worker whose `REDIS_URL` points at
  localhost, which is what an unset variable falls back to.
- `/health` pings the queue with a deadline and answers 503 when it cannot
  reach it, so the platform restarts the worker instead of trusting it. Its
  body says `"queue": "unreachable"` in words.

If you are deploying from `render.yaml`, the Key Value service and the
`REDIS_URL` wiring are both in the blueprint — but only a **Blueprint** deploy
creates them. A worker created by hand in the Render UI has neither, and that
is the shape this failure took here.

## 3. Worker

```bash
fly launch --config apps/worker/fly.toml --no-deploy
fly secrets set \
  NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
  ANTHROPIC_API_KEY=... REDIS_URL=... \
  CREDENTIALS_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))") \
  INTERNAL_API_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
fly deploy --config apps/worker/fly.toml
```

Two generated secrets matter:

- **`CREDENTIALS_KEY`** encrypts every OAuth token before it reaches Postgres.
  Losing it means every customer reconnects every integration. Back it up
  somewhere that is not this database.
- **`INTERNAL_API_SECRET`** is shared with the web app and authenticates job
  dispatch. Without it the worker returns 503 rather than accepting unsigned
  work, which is deliberate.

Always on. The LinkedIn action queue runs at concurrency 1 to keep one
account's actions properly paced, but the per-account counters are incremented
by `record_linkedin_action` in one statement, so a second instance does not
double-send or lose a count. Sends are paced per account either way; more
machines buy throughput across accounts, not within one.

Confirm it is up: `curl https://<worker>/health` returns `{"ok":true}`.

**Check the whole thing at once** rather than reading the rest of this file
twice:

```bash
node scripts/preflight.mjs --worker https://<worker>
```

It reads every credential this deployment needs, says what each one is for and
where to get it, probes the worker, and asks Supabase whether the migrations
have actually been applied. It exits non-zero while anything is blocking, so it
can sit in a deploy pipeline as well as in a terminal.

### Putting the site up before anything else exists

The landing page is static and the app behind it reports its own absence, so the
site can be live before Supabase is. On Netlify: **Add new site → Import an
existing project**, pick this repository, and accept what it offers — the
`netlify.toml` at the repository root already sets the base directory, the build
command and the Next.js plugin, so there is nothing to type.

Leave `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` unset until
step 1 is done. Sign-in then says the trial is not open yet rather than
returning a 500, and every screen behind it sends people there. Setting those
two variables is what opens the app; nothing else changes.

## 4. OAuth applications

Optional: each one lights up its card on Integrations (rule 76) once the
worker has its client id **and** secret and `CREDENTIALS_KEY`; until then the
card says "Coming soon". The worker reports which in its boot heartbeat, so
nothing here goes on the web host. Each callback is
`$WORKER_URL/auth/<provider>/callback`, and each sends the person back to
`$APP_URL/app/profile/integrations`.

| Provider | Where | Scopes |
|---|---|---|
| Google | Cloud Console → OAuth client (Web) | `calendar.freebusy`, `calendar.events` |
| Microsoft | Entra ID → App registration | `offline_access`, `Calendars.ReadWrite` |
| HubSpot | Developer account → App | `crm.objects.contacts.read`, `.write` |
| Salesforce | Setup → Connected App | `api`, `refresh_token`, `offline_access` |

Google needs the consent screen published, or refresh tokens stop arriving
after seven days and every calendar silently disconnects. Salesforce sandboxes
need `SALESFORCE_LOGIN_URL=https://test.salesforce.com`.

## 5. Unipile

Create an account, take the DSN and an access token, and point its
new-messages webhook at `$WORKER_URL/webhooks/unipile/messages` with a signing
secret.

The hosted-auth notification goes to `$WORKER_URL/webhooks/unipile/accounts`.
The worker passes that URL with every connect link, so there is nothing to
configure, but the URL has to be reachable from Unipile: this delivery is what
binds a rep's LinkedIn account to their row, and until it arrives their account
has no provider id and every job skips it. A rep who completes the hosted login
and then finds that nothing ever sends is almost always this.

**Set `UNIPILE_WEBHOOK_SECRET`.** The worker rejects unsigned deliveries rather
than trusting them, so an unset secret means inbound replies are refused and no
account can finish connecting — which is the right failure, but it looks like
the integration is broken.

## 6. Stripe

`node scripts/stripe-prices.mjs` prints what it would change and
`--apply` does it: eight prices (Pro and Autopilot, monthly and yearly, public
and Referral Nova member), each with the lookup key the webhook maps onto a
plan, and the two sets of portal settings. It prints the variables to set on
the worker. Run it where `STRIPE_SECRET_KEY` already is, such as the worker's
shell. The member price also needs `NORA_MEMBER_CHECK_SECRET` here and the
same value on Referral Nova's API (one Render environment group, `referralnova-nora-member-check`,
linked to both). Nora's key may not create prices, on purpose: add those in the
Stripe dashboard. Then `node scripts/stripe-live-check.mjs` in the worker's shell
proves what each price charges, without charging anybody. Point the webhook at
`$WORKER_URL/webhooks/stripe` and subscribe to `checkout.session.completed` and
`customer.subscription.*`.

## 7. Resend

Verify the sending domain — this takes longest because DNS propagates on its
own schedule, so start it before you need it. Set `EMAIL_FROM` to a real
address at that domain. Until it verifies, leave `EMAIL_PROVIDER=off`: the
product works, invitations simply show a link to copy instead of arriving by
email. Once it verifies, set `EMAIL_PROVIDER=resend` and `RESEND_API_KEY` on
the worker — `off` is honoured even when a key is present, so both are needed.

The worker also refuses to boot without `UNIPILE_DSN` and
`UNIPILE_ACCESS_TOKEN` (unless `LINKEDIN_PROVIDER=mock`); where to find them is
in `docs/09-credentials.md`.

## 8. Web app

Deploy to Netlify from `netlify.toml` at the repository root (its `base` points at `apps/web`). It needs the Supabase URL and
anon key, `APP_URL`, `WORKER_URL`, and the same `INTERNAL_API_SECRET` the
worker has. In Supabase → Authentication → URL Configuration, add
`$APP_URL/auth/callback` as a redirect URL or magic links will not return.

**Signing up hands back a session only when the project does not require a
confirmed address.** With Authentication → Sign In / Providers → Email →
*Confirm email* on, `signUp` returns a user and no session, and `/signup`
correctly sends the person to their inbox; the link lands on `/auth/callback`,
which exchanges it for a session and continues to onboarding. Turning it off is
what makes "set a password and carry on" carry on in one step.

This is a project setting and not a code path, and it is worth knowing which
credential reaches it. The database is reachable with the service key and the
connection string; **the project's auth configuration is not** — it lives
behind the Management API, which takes a personal access token. So it cannot
be changed from a migration, from SQL, or from anything this repo holds.

It could be worked around in code — the worker has the service key and could
stamp `email_confirmed_at` on the account signup just made — but that is an
email-verification bypass wearing a convenience's clothes, and it should be a
decision somebody makes on purpose rather than a thing that appears in a diff.
As of this deployment, confirmation is **on**: `auth.users` shows
`confirmation_sent_at` populated and `email_confirmed_at` arriving eight to
twenty-six seconds later, which is somebody clicking a link.

### The domain: two hosts, one site

`norasdr.com` is the marketing site and `app.norasdr.com` is the dashboard.
They are one Netlify project and one Next.js app; the split is the block of
absolute-URL redirects at the bottom of `netlify.toml`. Without them every
screen answers on both domains, which is duplicate content to a search engine
and a coin toss to a person — and worse than either, the session cookie is set
on whichever host they arrived at, so signing in on one leaves them signed out
on the other.

DNS stays where the domain's nameservers already point (`ns1`/`ns2.vercel-dns.com`
for this one). Nothing has to move to Netlify DNS; three records do the job:

| Host | Type | Value |
| --- | --- | --- |
| `@` (apex) | `A` | `75.2.60.5` |
| `www` | `CNAME` | `<netlify-site>.netlify.app` |
| `app` | `CNAME` | `<netlify-site>.netlify.app` |

Remove any existing `A`/`AAAA`/`CNAME` on those three names first, or the old
host keeps answering for as long as its records are cached. Then add all three
in **Netlify → Domain management → Add domain**: the apex as the primary, `www`
and `app` as aliases. Certificates are issued per host, so `app.` has no HTTPS
until it is named there — a DNS record on its own gets a certificate error, not
a site.

Three things break if they are not changed at the same time:

- **`APP_URL` must be `https://app.norasdr.com`.** It is the origin Supabase
  redirects to after a sign-in. Pointed at the apex, the redirect lands on a
  host that gets 301'd to `app.` — and the hash fragment carrying the session
  does not survive a redirect, so the person arrives signed out with no error
  anywhere.
- **`NEXT_PUBLIC_SITE_URL` must be `https://norasdr.com`.** Every canonical,
  the sitemap and the OG images are built from it.
- **Supabase → Authentication → URL Configuration.** Site URL becomes
  `https://app.norasdr.com` and `https://app.norasdr.com/auth/callback` goes in
  the redirect allowlist. This is the one that cannot be done from this repo:
  it lives behind the Management API, which takes a personal access token.
  Until it is changed, every sign-in bounces back to the old host.

The old `*.netlify.app` address keeps working and is not redirected away.
Breaking it would mean a bad DNS afternoon leaves no way in at all.

### Builds cost money, so batch them

The production branch on Netlify is the working branch, not `main` — a push to
it builds and deploys. Two things worth knowing before pushing five times in an
afternoon:

- `[skip ci]` anywhere in the commit message takes the commit without building
  it. That is how work gets off an ephemeral container without spending a
  build, and the next ordinary push deploys the batch.
- **A force-push does trigger a build**, and it is slower to show than you
  expect. The project's `currentDeploy` reports the last *published* deploy, so
  a build in flight is invisible through it — a held commit released by
  amending out the marker and force-pushing looks for several minutes exactly
  like a push that did nothing. Wait for it rather than pushing again to force
  the issue; that is how one release becomes two builds.

## Verifying it end to end

Run this before the first real prospect:

1. `curl $WORKER_URL/health` → `{"ok":true}`
2. Sign up, and confirm the Strategy Agent produces profiles from your own site.
3. `ANTHROPIC_API_KEY=... pnpm --filter @le/agents eval:classify` → must pass at
   95% needs-human recall. **Do not skip this.** It is the only measurement of
   whether the reply gate makes the right call, as opposed to being wired
   correctly.
4. Connect a LinkedIn account and launch a campaign against a list of five
   people you know. Watch the pacing: invitations should arrive minutes apart
   inside working hours, not in a burst.
5. Reply to one from the other account with a pricing question, and confirm it
   lands in the approval inbox rather than being answered.

## Seeing it without any of this

```bash
cd packages/db && supabase start && cd ../..
node scripts/schema-install.mjs | docker exec -i supabase_db_nora psql -U postgres -v ON_ERROR_STOP=1
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=<from supabase status> \
  pnpm --filter @le/db seed
LINKEDIN_PROVIDER=mock CALENDAR_PROVIDER=mock CRM_PROVIDER=mock EMAIL_PROVIDER=mock \
  pnpm --filter @le/worker dev
pnpm --filter @le/web dev
```

Sign in as `demo@northwind.test`; the magic link appears in the local mail
catcher at `http://127.0.0.1:54324`. The seed puts a workspace a week into a
campaign on every screen, including one reply held back over a pricing question
— which is the thing worth showing anyone.

## Rollback

The web app rolls back through Netlify's deploy history. The worker rolls back
with `fly releases` and `fly deploy --image <previous>`. Migrations are
forward-only: none of them drop a column, so an older build runs against a
newer schema, but write a compensating migration rather than editing one that
has already been applied.
