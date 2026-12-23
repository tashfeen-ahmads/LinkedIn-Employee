# Supabase

`migrations/` is the source of truth for the database. `config.jsonc` is for a
local stack only.

## Run it locally

Needs Docker and the Supabase CLI. From the repo root:

```bash
cd packages/db && supabase start && cd ../..
node scripts/schema-install.mjs | docker exec -i supabase_db_nora psql -U postgres -v ON_ERROR_STOP=1
SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=<from supabase status> \
  pnpm --filter @le/db seed
```

The app reads the `le` schema. The migrations are written unqualified, so the
CLI would install them into `public`; `scripts/schema-install.mjs` puts them in
`le` with the right grants. That is why migrations are switched off in
`config.jsonc`.

## Never run against production

- `supabase config push`: it would replace the live sign-in URLs and auth
  settings with the localhost ones in this file.
- `supabase db push`: it would run the unqualified migrations against `public`,
  which belongs to another product in the same project.

Keep secrets out of this folder. `config.jsonc` reads them with `env(NAME)`.
