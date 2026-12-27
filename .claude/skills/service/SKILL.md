---
name: service
description: >
  Generate the data layer for a domain: a PascalCase service folder under
  src/services/<Domain>/, the one service layer whoever uses it, a paired service +
  adapter, a <domain>.type.ts with its DTO and view model, a
  <domain>.constant.ts with its error descriptor and query keys, an optional
  <domain>Source.helper.ts, an index.ts barrel (service + adapter only), and the
  useAppQuery / useAppMutation hook. A service is ONE runQuery or runCall call of
  @app/core and never throws or catches; the adapter is pure ({ dto }) => view,
  handed to the wrapper's adapter option. Supabase only via adapter (provider-behind-ports).
  USE WHEN: "create service", "new service [name]", "add data fetching for [name]",
  "hook for [name] API", "add [name] mutation", "scaffold the data layer for [name]".
  DO NOT USE: wrapping a third-party library behind a project API (use `lib`), the MSW
  mock of an endpoint (use `mock`), or a whole slice from domain types to route (use
  `feature`).
---

# Create Service

> Service + Adapter is a mandatory pair. Never create one without the other (Rule 6).
>
> Read `arch` for the full pattern contract and `docs/decisions/0006-data-access-layering.md`
> for why each layer knows only the one below it. After product discovery, this is
> the first implementation layer to scaffold.

---

## Architecture Overview

```
useAppQuery / useAppMutation  ← hook (screen or shared hooks layer)
    ↓ query: () => service call
service                        ← items.service.ts — ONE runQuery / runCall call
    ↓
runQuery | runCall (@app/core) ← returns the data or throws the AppError
    ↓
source                         ← itemsSource.helper.ts, a supabase adapter or a port
    adapter ({ dto }) => view  ← Items.adapter.ts — pure, the wrapper's `adapter` option
```

---

## Do You Need a New Service?

```
Does a service for this domain already exist?
├── YES → add a new function to the existing service file
└── NO  → create the domain folder under src/services/<Domain>/, whoever uses it
```

`src/services/` is the one service layer: `verify:pairing` fails a `services/` folder anywhere
under `src/screens/`. A read derived from an existing domain, such as a summary of its items, is
a second service of that domain with its own adapter, not a new domain.

---

## Generated Structure

```
src/services/
└── <Domain>/                     # PascalCase folder
    ├── <domain>.service.ts       # one runner call per operation, returns DTOs
    ├── <Domain>.adapter.ts       # pure ({ dto }) => view
    ├── <domain>.constant.ts      # error descriptor + query keys (+ domain constants)
    ├── <domain>Source.helper.ts  # optional: the source a service names
    ├── <domain>.type.ts          # its DTO, its view model, the service params
    ├── index.ts                  # barrel: service + adapter exports ONLY
    └── __tests__/                # each unit's test, named after it
        ├── <domain>.service.test.ts
        └── <Domain>.adapter.test.ts
```

---

Each code block below is one whole file that passes the lint rules; its first line is the file's
path, and stays out of the file.

## Step 1 — Constants: the error descriptor and the query keys (`<domain>.constant.ts`)

```typescript
// apps/{app}/src/services/{Domain}/{domain}.constant.ts
import type { RunQueryErrorDescriptorType } from '@app/core'

import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.type'
import type {
  I{Domain}DetailKeyParams,
  I{Domain}Dto,
  I{Domain}ListKeyParams
} from '@/services/{Domain}/{domain}.type'

export const {DOMAIN}_API_URL = 'http://localhost:3000/api/{domain}'

// How the adapter writes a date for display: the locale and the style.
export const {DOMAIN}_DATE_FORMAT = {
  locale: 'en-US',
  options: { dateStyle: 'medium' }
} as const

// The AppError a failed read becomes, and its catalog message.
export const {DOMAIN}_FETCH_ERROR = {
  code: '{DOMAIN}_FETCH_FAILED',
  messageKey: '{featureName}.error.fetch'
} as const satisfies RunQueryErrorDescriptorType

// The data of a failed request's answer.
export const NO_{DOMAIN}S: I{Domain}Dto[] = []

export const {DOMAIN}_MUTATION_KEYS = {
  create: toQueryKey({
    segments: [QueryKeySegmentEnum.{FEATURE_NAME}, QueryKeySegmentEnum.CREATE]
  })
}

// It holds functions, so it is behaviour and takes a camelCase name (§ 4)
export const {domain}QueryKeys = {
  all: toQueryKey({ segments: [QueryKeySegmentEnum.{FEATURE_NAME}] }),
  detail: ({ id }: I{Domain}DetailKeyParams) =>
    toQueryKey({
      params: { id },
      segments: [QueryKeySegmentEnum.{FEATURE_NAME}, QueryKeySegmentEnum.DETAIL]
    }),
  list: ({ contextId }: I{Domain}ListKeyParams) =>
    toQueryKey({
      params: { contextId },
      segments: [QueryKeySegmentEnum.{FEATURE_NAME}, QueryKeySegmentEnum.LIST]
    })
}
```

The `messageKey` must exist in every i18n catalog (a failure reaches the user as that
message, `docs/code-standards.md` § 19).

A domain owns its keys here, never in a central registry. Add the domain's segment as a member
of `QueryKeySegmentEnum` in `src/lib/query/queryKeys.type.ts`, the registry of the words a
key is built from. When a query fails, the query client reports its key through
`sanitizeQueryKey` from `@app/core`, which keeps only the values of that enum: an id, a search
text or a hand-written segment missing from the enum shows up as `[redacted]`. Never pass a live
key through `sanitizeQueryKey` yourself: every item would share one cache entry.

Put every dynamic value of a key, an id, a search text or a filter, in one trailing params
object (`toQueryKey`'s `params`), never as a bare segment: `sanitizeQueryKey` redacts the object
whole. The domain's `all` key stays the prefix of each of its keys, so invalidating it reaches
them all.

---

## Step 2 — Types (`<domain>.type.ts`)

```typescript
// apps/{app}/src/services/{Domain}/{domain}.type.ts
// Raw DTO — shape as it arrives from the API / DB (snake_case matching wire format)
export interface I{Domain}Dto {
  created_at: string
  id: string
  // ... exact API fields
}

// Domain model — UI-ready, computed, formatted (camelCase)
export interface I{Domain}ViewModel {
  createdAt: Date
  createdAtDisplay: string
  id: string
  // ...
}

// Service params
export interface IGet{Domain}ListParams {
  contextId: string
  limit?: number
}

export interface ICreate{Domain}Payload {
  contextId: string
}

// Query key params
export interface I{Domain}DetailKeyParams {
  id: string
}

export interface I{Domain}ListKeyParams {
  contextId: string | undefined
}
```

The domain owns its shapes: they live in the service folder as `{domain}.type.ts`, never in a
screen's `models/`, so no service imports a screen. A screen's `models/` keeps only its own view
contracts (a hook's params and result), importing the view model from the domain.

---

## Step 3 — Source and service (`<domain>Source.helper.ts`, `<domain>.service.ts`)

The source builds the request and answers `{ data, error }`, the shape a database client
answers. It is the seam a project replaces with its own backend; a table query or RPC of that
backend lives in its adapter, never in the service.

<!-- region supabase -->

With the `supabase` capability, that adapter lives in `packages/supabase`.

<!-- endregion supabase -->

```typescript
// apps/{app}/src/services/{Domain}/{domain}Source.helper.ts
import { type IQueryAnswer, URL_QUERY_SEPARATOR } from '@app/core'

import {
  {DOMAIN}_API_URL,
  NO_{DOMAIN}S
} from '@/services/{Domain}/{domain}.constant'
import type {
  IGet{Domain}ListParams,
  I{Domain}Dto
} from '@/services/{Domain}/{domain}.type'

/** The endpoint's answer: its data, or the status of a response that is not OK. */
export const request{Domain}List = async ({
  contextId
}: IGet{Domain}ListParams): Promise<IQueryAnswer<I{Domain}Dto[]>> => {
  const params = new URLSearchParams({ contextId })
  const response = await fetch(
    [{DOMAIN}_API_URL, params.toString()].join(URL_QUERY_SEPARATOR)
  )

  return response.ok
    ? { data: (await response.json()) as I{Domain}Dto[], error: null }
    : { data: NO_{DOMAIN}S, error: { status: response.status } }
}
```

The service is one runner call, from `@app/core`:

```typescript
// apps/{app}/src/services/{Domain}/{domain}.service.ts
import { runQuery } from '@app/core'

import { {DOMAIN}_FETCH_ERROR } from '@/services/{Domain}/{domain}.constant'
import type {
  IGet{Domain}ListParams,
  I{Domain}Dto
} from '@/services/{Domain}/{domain}.type'
import { request{Domain}List } from '@/services/{Domain}/{domain}Source.helper'

// A source that answers { data, error }: runQuery
export const get{Domain}List = ({
  ...params
}: IGet{Domain}ListParams): Promise<I{Domain}Dto[]> =>
  runQuery({
    error: {DOMAIN}_FETCH_ERROR,
    query: () => request{Domain}List(params)
  })
```

A port that resolves or rejects goes through `runCall` instead, as the auth service does:

```typescript
// apps/{app}/src/services/Auth/auth.service.ts
import {
  type IAuthSession,
  type ISignInWithPasswordParams,
  runCall
} from '@app/core'

import { getAuthGateway } from '@/lib/auth/authGateway.adapter'

export const signInWithPassword = ({
  ...credentials
}: ISignInWithPasswordParams): Promise<IAuthSession> =>
  runCall({ call: () => getAuthGateway().signIn(credentials) })
```

Rules:
- Arrow const, single-object params, ONE runner call per function
- Hand the runner a function that starts the work (`query: () => …`, `call: () => …`), never
  its promise: the runner calls it inside its own `try`, so a throw before the first answer
  still becomes an `AppError`
- Returns raw DTOs, never a ViewModel or a formatted string; no transformation here
- Never throws, catches, builds an `AppError` or an `Error`, or branches on `error`:
  `local/service-calls-runner` holds it. `runQuery` throws the `AppError` the descriptor
  names, `runCall` the `AppError` `buildServiceError` makes of a rejection
- For Supabase: access the client via the port (`IBackendClientProvider`), not a direct SDK import

---

## Step 4 — Adapter (`<Domain>.adapter.ts`)

```typescript
// apps/{app}/src/services/{Domain}/{Domain}.adapter.ts
import type { IAppQueryAdapterParams } from '@/lib/query/useAppQuery.type'
import { {DOMAIN}_DATE_FORMAT } from '@/services/{Domain}/{domain}.constant'
import type {
  I{Domain}Dto,
  I{Domain}ViewModel
} from '@/services/{Domain}/{domain}.type'

// Private helpers — pure, locale-aware formatting
const formatDate = ({ iso }: { iso: string }): string =>
  new Intl.DateTimeFormat(
    {DOMAIN}_DATE_FORMAT.locale,
    {DOMAIN}_DATE_FORMAT.options
  ).format(new Date(iso))

export const adapt{Domain} = ({
  dto
}: IAppQueryAdapterParams<I{Domain}Dto>): I{Domain}ViewModel => ({
  createdAt: new Date(dto.created_at),
  createdAtDisplay: formatDate({ iso: dto.created_at }),
  id: dto.id
  // map every field
})

export const adapt{Domain}s = ({
  dto
}: IAppQueryAdapterParams<I{Domain}Dto[]>): I{Domain}ViewModel[] =>
  dto.map((item) => adapt{Domain}({ dto: item }))
```

Rules:
- Pure arrow functions — no async, no side effects, no React/TanStack imports
- Formatting helpers are private (not exported)
- The only place where DTO fields become domain model fields
- Nothing calls an adapter by hand: a hook or a view hands it as the `adapter` option of
  `useAppQuery` / `useAppMutation` (`local/adapter-only-in-wrapper`). A server read, where no
  wrapper runs, adapts by hand

---

## Step 5 — Barrel (`index.ts`)

```typescript
// apps/{app}/src/services/{Domain}/index.ts
export {
  adapt{Domain},
  adapt{Domain}s
} from '@/services/{Domain}/{Domain}.adapter'
export { get{Domain}List } from '@/services/{Domain}/{domain}.service'
```

Barrel exports service functions and adapter functions **only**. Never export
constants, types, or test utilities from the barrel: a hook imports the keys from
`<domain>.constant`. Consumers import the barrel: `@/services/<Domain>`.

- **Register**: add the new `<Domain>` folder to `docs/maps/global-map.md` — `pnpm validate` (verify-maps check D) will fail if it's missing.

---

## Step 6 — Query Hook (`use{Domain}List.hook.ts` — in screen hooks/ or shared hooks/)

```typescript
// apps/{app}/src/screens/{Screen}/hooks/use{Domain}List.hook.ts
'use client' // web only

import { useAppQuery } from '@/lib/query/useAppQuery.hook'
import type { IUse{Domain}List } from '@/screens/{Screen}/hooks/use{Domain}List.type' // its params type (code-standards § 3.1)
import { adapt{Domain}s, get{Domain}List } from '@/services/{Domain}'
import { {domain}QueryKeys } from '@/services/{Domain}/{domain}.constant'

// Query (read)
export const use{Domain}List = ({ contextId }: IUse{Domain}List) =>
  useAppQuery({
    adapter: adapt{Domain}s,
    key: {domain}QueryKeys.list({ contextId }),
    query: () => get{Domain}List({ contextId })
  })
```

```typescript
// apps/{app}/src/screens/{Screen}/hooks/useCreate{Domain}.hook.ts
'use client' // web only

import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook' // the same in both apps
import { useAppMutation } from '@/lib/query/useAppMutation.hook'
import { adapt{Domain}, create{Domain} } from '@/services/{Domain}'
import {
  {DOMAIN}_MUTATION_KEYS,
  {domain}QueryKeys
} from '@/services/{Domain}/{domain}.constant'
import type { ICreate{Domain}Payload } from '@/services/{Domain}/{domain}.type'

// Mutation (write)
export const useCreate{Domain} = () => {
  const { t } = useAppTranslator()

  return useAppMutation({
    adapter: adapt{Domain},
    invalidates: [{domain}QueryKeys.all],
    key: {DOMAIN}_MUTATION_KEYS.create,
    mutation: ({ ...payload }: ICreate{Domain}Payload) =>
      create{Domain}(payload),
    // A failure's toast is its AppError's messageKey (code-standards § 19), and
    // every user-facing string is a catalog message, never a literal (§ 15).
    successMessage: t({ key: '{featureName}.created' })
  })
}
```

A query whose input is not known yet is `query: undefined`, which holds it (`skipToken`
inside): there is no `enabled`, and an id is never faked as `''`
(`local/no-empty-id-fallback`).

The options are the app's own (`src/lib/query/useAppQuery.type.ts` and `useAppMutation.type.ts`).
A query takes `key`, `query`, `adapter`, `keepPreviousData`, `networkMode` (`'online'`,
`'always'` or `'offlineFirst'`), `retry` and `staleTime`; a mutation takes `key`, `mutation`,
`adapter`, `invalidates`, `gcTime`, `successMessage`, `errorMessage` and the callbacks
`onMutate({ params })`, `onSuccess({ params, result })`, `onError({ error, params })` and
`onSettled({ error, params, result })`. An option left out keeps the query client's default.
`invalidates` refreshes every key it lists once the mutation succeeds, before the success
toast, so a hook never reaches the query client. A mutation key is built like a query key, in
the domain's constant (`AUTH_MUTATION_KEYS.signIn`). A control that waits on a keyed mutation
reads `useIsAppMutating({ key })`. Each hook returns the same result object while none
of its fields changed.

A failed query queues no toast (`docs/code-standards.md` § 19): the screen reads
`isError` and renders `ErrorState`, or wraps the block in `AsyncBoundary`, with the
query's `refetch` as its retry. Only a mutation's failure is a toast.

A test of a hook or a screen that runs queries renders it inside `createQueryWrapper()` from
`@/test/query.helper`; `createTestQueryClient()` is the client it reads.

---

## DO vs DON'T

| DO                                            | DON'T                                      |
| --------------------------------------------- | ------------------------------------------ |
| Return raw DTOs from service functions        | Map/transform inside service functions     |
| Keep adapter functions pure (no async), handed as the wrapper's `adapter` | Call async functions in adapters, or call an adapter by hand |
| Hold a query with `query: undefined`          | Add `enabled`, or fake an id as `''`       |
| Name the keys a mutation refreshes in `invalidates` | Reach the query client from a hook   |
| Use `useAppQuery` / `useAppMutation`          | Call `useQuery`/`useMutation` directly     |
| Own the keys in `<domain>.constant.ts` with `toQueryKey` | Inline array literals in `key`, or a central registry |
| Single-object params in service functions     | Positional arguments                       |
| Make a service one `runQuery` / `runCall` call | Throw, catch or build an error in a service |
| Access Supabase only via port/adapter         | Import Supabase SDK directly in features   |
| Export service + adapter only from barrel     | Export constants or tests from the barrel  |
| Write key segments from `QueryKeySegmentEnum` | Wrap a live key in `sanitizeQueryKey`      |
| Set a `'use cache'` service's life and tags with `applyCachePolicy({ life: CACHE_LIFE.MINUTES, tags })` of `@/lib/cache` (web), and mock `@/lib/cache` in its test | Call `cacheLife` or `cacheTag` of `next/cache` |
