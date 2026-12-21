# @app/supabase

The default data and authentication provider adapter for the monorepo.
Implements the `@app/core` ports (`IAuthGateway`, `IBackendClientProvider`,
`IServiceErrorMapper`) using [Supabase](https://supabase.com) and the
`@supabase/supabase-js` SDK.

Apps depend on the **port types** from `@app/core` for type safety and import
the concrete factories from this package in their `src/lib` adapter layer.
No app declares a Supabase SDK: `@supabase/supabase-js` and `@supabase/ssr` are
this package's dependencies alone, and only its `src/*.adapter.ts` import them.
To swap providers, implement the same ports in a new adapter package and
update `src/lib/supabase/*.adapter.ts` in each app to point at it.

## Usage

```ts
// Browser / client component / React Native
import { createSupabaseClient } from '@app/supabase'

// The opaque BackendClientType: hand it to this package's adapters, which
// alone reach the SDK through it.
const supabase = createSupabaseClient({ anonKey, url })
```

```ts
// Server Component / Route Handler (auth-aware SSR via @supabase/ssr)
import { cookies } from 'next/headers'
import { createSupabaseServerClient } from '@app/supabase/server'

const cookieStore = await cookies()
const supabase = createSupabaseServerClient({
  anonKey,
  cookies: {
    getAll: () => cookieStore.getAll(),
    setAll: ({ cookies: toSet }) =>
      toSet.forEach(({ name, options, value }) =>
        cookieStore.set(name, value, options)
      )
  },
  url
})
```

```ts
// Auth gateway (IAuthGateway over a provisioned client)
import { createSupabaseAuthGateway, createSupabaseClient } from '@app/supabase'

const client = createSupabaseClient({ anonKey, url })
const authGateway = createSupabaseAuthGateway({ client })
```

```ts
// Error mapping in service layer
import { buildSupabaseServiceError } from '@app/supabase'

try {
  // ... supabase data call
} catch (err) {
  throw buildSupabaseServiceError({ error: err })
}
```

## Ports this package satisfies

| Port                     | Location in `@app/core`                                         | Adapter                                |
| ------------------------ | --------------------------------------------------------------- | -------------------------------------- |
| `IAuthGateway`           | `packages/core/src/ports/auth/IAuthGateway.type.ts`            | `createSupabaseAuthGateway`            |
| `IBackendClientProvider` | `packages/core/src/ports/client/IBackendClientProvider.type.ts` | `createSupabaseClient` (type-verified) |
| `IServiceErrorMapper`    | `packages/core/src/errors/IServiceErrorMapper.type.ts`          | `mapSupabaseError`                     |

## Swapping the backend provider

The service seam is the single place the provider client is touched.
Swapping Supabase for another backend requires three steps:

1. **Implement the `@app/core` ports** in a new workspace package (e.g.
   `@app/firebase`). Provide the equivalent of `createFirebaseAuthGateway`,
   `mapFirebaseError`, and `buildFirebaseServiceError`.

2. **Repoint each app's `src/lib` adapter** (`src/lib/supabase/*.adapter.ts`)
   to import from the new adapter package instead. This is the only file that
   picks the concrete adapter and wires app env into it.

3. **Keep service signatures unchanged.** The client leaves the package as the
   opaque `BackendClientType`, so an app holds it without reaching the SDK:
   every call to the provider lives in an adapter of the provider package,
   which alone unwraps the client (`src/backendClient.adapter.ts` here), and
   error handling goes through the provider's builder (e.g.
   `buildFirebaseServiceError`). The service contract does not change.

RLS policies, SQL migrations, and `supabase/config.toml` are **not
abstracted** — they are inherently adapter-owned. Swapping providers means
owning the equivalent configuration in the new adapter package.

## Prerequisites

The template targets Supabase Cloud for development; there is no local Docker
stack (`AGENTS.md`, Supabase workflow — Cloud only).

- [Supabase CLI](https://supabase.com/docs/guides/cli) (`brew install supabase/tap/supabase`)
- A Supabase Cloud project, and `packages/supabase/.env` (gitignored) holding
  `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` and `SUPABASE_PROJECT_REF`
- Docker, for `test:db` only (see below)

## Common workflows

The CLI does not read `.env` on its own: load it in the shell first. Every
script targets the linked project, and `test:db` the one `config.testDbTarget`
names (linked by default).

```bash
cd packages/supabase
set -a; source .env; set +a

# Link the cloud project once per checkout
supabase link --project-ref "$SUPABASE_PROJECT_REF"

# Apply the pending migrations, in number order
pnpm db:push

# Generate TypeScript types from the linked project into src/types.ts
# (written to src/types.ts.tmp first, and moved over src/types.ts only when the
# CLI succeeds: a failed run leaves src/types.ts as it was and exits 1)
pnpm gen:types

# Run the pgTAP tests on the linked project, over this checkout's migrations
# (needs Docker, see below); --dry-run writes the bundle and runs nothing
pnpm test:db --dry-run
pnpm test:db
```

`test:db` (`scripts/supabase-test-db.mjs`) copies every pgTAP file into a
temporary bundle, with a `do` block right after its `begin;` that applies every
migration of the checkout the database's ledger lacks, inside the file's own
transaction: its `rollback;` takes them with it, so a branch tests its own
migrations and the project keeps only what was pushed to it. It refuses, before
anything reaches the database, a pgTAP file that does not open with a plain
`begin;` and end with `rollback;`, that controls its transaction in between, or
that holds a psql meta-command. It then runs
`supabase test db` over the bundle, which first runs `create extension if not
exists pgtap with schema extensions` on the target, then runs `pg_prove` in the
`supabase/pg_prove:3.36` Docker container against it (CLI 2.109.1 does so for
every target, `--linked` included), and drops `pgtap` again when it was not
installed before. Because it needs Docker and a project, it is not part of the
offline `pnpm validate` gate, and since `AGENTS.md` forbids an agent to start
Docker, a person or a CI job with Docker runs it.

`config.testDbTarget` in this package's `package.json` sets the target:
`linked` (the default, also when unset), `local` (`supabase test db --local`,
for a downstream project that chose Docker and a local stack; this template
never runs it) or `off` (a project that keeps Supabase and runs no database
tests). Any other value, `null` included, exits 1. `docs/database.md` § 9 has the rules. A project
with its own backend has no `packages/supabase`, and none of this.

There is no reset script: `supabase db reset --linked` rebuilds the linked
project's database from the local migrations, and its data is lost. Run it by
hand, and only on a disposable development project.

## Layout

- `src/client.adapter.ts` — typed browser/client factory; satisfies `IBackendClientProvider`
- `src/server.adapter.ts` — typed server factory (`@supabase/ssr`, single-object param)
- `src/supabaseAuth.adapter.ts` — `createSupabaseAuthGateway`; implements `IAuthGateway`
- `src/mapSupabaseError.adapter.ts` — `mapSupabaseError`; implements `IServiceErrorMapper`
- `src/buildSupabaseServiceError.helper.ts` — wired convenience: `buildServiceError` + `mapSupabaseError`
- `src/types.ts` — generated `Database` type (placeholder until `gen:types`)
- `src/findMigrationOrderViolations.helper.ts`, `src/sqlCode.helper.ts` — the offline order
  check of the migrations; `src/__tests__/findMigrationOrderViolations.helper.test.ts` runs it
  over the migrations, and `supabase/tests/__tests__/tests.test.ts` checks the pgTAP files, in
  `pnpm validate` (`src/test/sqlFiles.ts` reads the files)
- `src/pgTapBundle.helper.ts`, `src/testDbRun.helper.ts` — `test:db`: the bundle of the
  pgTAP files with the checkout's migrations, and the run on the target `config.testDbTarget`
  names; `scripts/supabase-test-db.mjs`, at the repository root, wires Node into them
- `supabase/config.toml` — CLI config (the API schemas and search path)
- `supabase/migrations/` — SQL migrations, applied in number order; conventions in `docs/database.md`
- `supabase/tests/` — pgTAP tests, run by `test:db`

## Notes

- The **SERVICE ROLE** key bypasses RLS entirely — only use it server-side
  (Edge Functions, privileged writes). Never expose it to the client.
- `src/types.ts` is a placeholder until you run `gen:types` against the linked
  project with the migrations applied. Commit the generated file afterwards.
