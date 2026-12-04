---
name: feature
description: >
  Scaffold a complete coordinated slice across the template's real layers in dependency
  order: domain types/ports in @app/core (when cross-app) → service folder placed by its
  consumers, src/screens/<Name>/services/<Domain>/ or src/services/<Domain>/ (constant
  with error descriptor + query keys, service as one runner call, adapter, barrel) → query
  hook (useAppQuery) → component block(s) → screen block → route registration. Enforces all
  template conventions (arrow-only, alias imports, per-domain service folders, I-prefix,
  no-semi). De-businessified end-to-end. After product-discovery, this is the first
  implementation scaffold.
  USE WHEN: "scaffold feature", "create feature", "new feature [name]",
  "build the [name] feature end to end", "implement [name] from scratch".
  DO NOT USE: shaping a raw product idea before any code (use `product-discovery`), or
  one layer alone: a component (use `component`), a screen (use `screen`) or a service
  (use `service`).
---

# Feature Scaffold

> Generates a complete coordinated feature in one pass across the template's layers.
> The template has no `features/` fractal — a feature is a coordinated slice across
> `src/screens/{Name}/services/<Domain>/` (or `src/services/<Domain>/` when two or more blocks
> use the domain), `src/screens/{Name}/`, and `src/components/{Name}/`.
>
> Read `arch` before starting. If you haven't done product discovery, run the
> `product-discovery` skill first to clarify scope before scaffolding.

---

## Pre-flight

1. Read `arch` for all naming and structural rules.
2. Confirm these are known before generating:
   - Feature name (PascalCase for folders, camelCase for file prefixes)
   - Data shape (fields of the DTO from the API or DB)
   - Primary actions: list, detail, create, edit, delete (or a combination)
   - Platform: web (Next.js), mobile (Expo), or both
3. Check existing services for established query key prefixes and patterns.

---

## Generated Structure

```
src/screens/<Name>/services/<Domain>/   # src/services/<Domain>/ when shared
├── <domain>.service.ts          # one runner call per operation, returns raw DTOs
├── <Domain>.adapter.ts          # pure ({ dto }) => view
├── <domain>.constant.ts         # error descriptor + query keys
├── <domain>Source.helper.ts     # the source a service names
├── index.ts                     # barrel: service + adapter ONLY
└── __tests__/                   # each unit's test, named after it
    ├── <domain>.service.test.ts
    └── <Domain>.adapter.test.ts

src/lib/query/queryKeys.constant.ts
└── # add the domain's segment to QueryKeySegmentEnum

src/screens/<Name>/
├── <Name>.screen.tsx            # container — composes components, owns layout
├── <Name>.style.ts              # screen positioning only (local/style-positions-only)
├── index.ts                     # barrel
├── __tests__/<Name>.screen.test.tsx
├── hooks/
│   ├── use<Name>.hook.ts        # useAppQuery wrapper
│   └── __tests__/use<Name>.hook.test.ts
└── components/                  # optional — private screen components
    └── <Name>Row/
        ├── <Name>Row.component.tsx
        ├── <Name>Row.style.ts
        ├── index.ts
        └── __tests__/<Name>Row.component.test.tsx

src/app/{route}/page.tsx         # Next.js App Router entry (web)
app/(tabs)/{route}.tsx           # Expo Router entry (mobile)
```

---

## Step 1 — Types

Place in `<domain>.type.ts` of the service folder (domain-scoped) or
`@app/core` ports (if the type is used cross-app):

```typescript
// Raw DTO — wire format (snake_case matching API contract)
export interface I{Domain}Dto {
  id: string
  created_at: string
  context_id: string
  // ... all API fields
}

// Domain model — UI-ready, computed fields, camelCase
export interface I{Domain}ViewModel {
  id: string
  createdAt: Date
  createdAtDisplay: string
  contextId: string
  // ...
}

// Optional aggregate for dashboard cards
export interface I{Domain}Summary {
  totalCount: number
  // ...
}
```

---

## Step 2 — Constants (`<domain>.constant.ts`)

The error descriptor a failed read becomes, whose `messageKey` exists in every i18n catalog, and
the domain's query keys, built with `toQueryKey`: segments of `QueryKeySegmentEnum`, then one
trailing params object holding every dynamic value.

```typescript
import type { RunQueryErrorDescriptorType } from '@app/core'

import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.constant'

export const {DOMAIN}_FETCH_ERROR = {
  code: '{DOMAIN}_FETCH_FAILED',
  messageKey: '{featureName}.error.fetch'
} as const satisfies RunQueryErrorDescriptorType

export const {DOMAIN}_MUTATION_KEYS = {
  create: toQueryKey({
    segments: [
      QueryKeySegmentEnum.{FEATURE_NAME},
      QueryKeySegmentEnum.CREATE
    ]
  })
}

export const {DOMAIN}_QUERY_KEYS = {
  all: toQueryKey({ segments: [QueryKeySegmentEnum.{FEATURE_NAME}] }),
  list: ({ contextId }: { contextId: string | undefined }) =>
    toQueryKey({
      params: { contextId },
      segments: [
        QueryKeySegmentEnum.{FEATURE_NAME},
        QueryKeySegmentEnum.LIST
      ]
    })
}
```

---

## Step 3 — Source and service (`<domain>Source.helper.ts`, `<domain>.service.ts`)

The source builds the request and answers `{ data, error }`; the service is ONE runner call
from `@app/core` and never throws, catches, builds an error or branches on `error`
(`local/service-calls-runner`):

```typescript
import { runQuery } from '@app/core'

import { {DOMAIN}_FETCH_ERROR } from '@/screens/{Name}/services/{Domain}/{domain}.constant'
import type {
  I{Domain}Dto,
  IGet{Domain}ListParams
} from '@/screens/{Name}/services/{Domain}/{domain}.type'
import { request{Domain}List } from '@/screens/{Name}/services/{Domain}/{domain}Source.helper'

export const get{Domain}List = (
  params: IGet{Domain}ListParams
): Promise<I{Domain}Dto[]> =>
  runQuery({ error: {DOMAIN}_FETCH_ERROR, query: request{Domain}List(params) })
```

A port that resolves or rejects uses `runCall({ call })` instead. Write the source and the
`create{Domain}` service the same way; `service` § Step 3 has the source's code.

---

## Step 4 — Adapter (`<Domain>.adapter.ts`)

```typescript
import type { IAppQueryAdapterParams } from '@/lib/query/useAppQuery.type'
import type {
  I{Domain}Dto,
  I{Domain}ViewModel
} from '@/screens/{Name}/services/{Domain}/{domain}.type'

const formatDate = (iso: string): string =>
  new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(
    new Date(iso)
  )

export const adapt{Domain} = ({
  dto
}: IAppQueryAdapterParams<I{Domain}Dto>): I{Domain}ViewModel => ({
  id: dto.id,
  contextId: dto.context_id,
  createdAt: new Date(dto.created_at),
  createdAtDisplay: formatDate(dto.created_at)
})

export const adapt{Domain}s = ({
  dto
}: IAppQueryAdapterParams<I{Domain}Dto[]>): I{Domain}ViewModel[] =>
  dto.map((item) => adapt{Domain}({ dto: item }))
```

Nothing calls an adapter by hand: the hook hands it as the wrapper's `adapter` option
(`local/adapter-only-in-wrapper`).

---

## Step 5 — Barrel (`index.ts`)

```typescript
export {
  adapt{Domain},
  adapt{Domain}s
} from '@/screens/{Name}/services/{Domain}/{Domain}.adapter'
export {
  create{Domain},
  get{Domain}List
} from '@/screens/{Name}/services/{Domain}/{domain}.service'
```

Service + adapter exports only — never constants, types, or test utilities. A domain two or
more blocks use sits in `src/services/<Domain>/` and is imported as `@/services/<Domain>`;
`verify:pairing` fails a `src/services/` domain that one screen alone imports.

---

## Step 6 — Hook (`src/screens/<Name>/hooks/use<Name>.hook.ts`)

```typescript
'use client' // web only

import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook' // the same in both apps
import { useAppMutation } from '@/lib/query/useAppMutation.hook'
import { useAppQuery } from '@/lib/query/useAppQuery.hook'
import {
  adapt{Domain},
  adapt{Domain}s,
  create{Domain},
  get{Domain}List
} from '@/screens/{Name}/services/{Domain}'
import {
  {DOMAIN}_MUTATION_KEYS,
  {DOMAIN}_QUERY_KEYS
} from '@/screens/{Name}/services/{Domain}/{domain}.constant'

import type { IUse{Name} } from '@/screens/{Name}/hooks/use{Name}.type' // its params type (code-standards § 3.1)

export const use{Name} = ({ contextId }: IUse{Name}) => {
  const query = useAppQuery({
    adapter: adapt{Domain}s,
    key: {DOMAIN}_QUERY_KEYS.list({ contextId }),
    // Held until the context is known: never an id faked as ''
    query:
      contextId === undefined
        ? undefined
        : () => get{Domain}List({ contextId })
  })

  const { t } = useAppTranslator()
  const mutation = useAppMutation({
    adapter: adapt{Domain},
    invalidates: [{DOMAIN}_QUERY_KEYS.all],
    key: {DOMAIN}_MUTATION_KEYS.create,
    mutation: (payload: ICreate{Domain}Payload) => create{Domain}(payload),
    // A failure's toast is its AppError's messageKey (code-standards § 19), and
    // every user-facing string is a catalog message, never a literal (§ 15).
    successMessage: t('{featureName}.created')
  })

  return { mutation, query }
}
```

The options are the app's own (`src/lib/query/useAppQuery.type.ts` and `useAppMutation.type.ts`).
A query takes `key`, `query`, `adapter`, `keepPreviousData`, `networkMode` (`'online'`,
`'always'` or `'offlineFirst'`), `retry` and `staleTime`; `query: undefined` holds it, there is
no `enabled`. A mutation takes `key`, `mutation`, `adapter`, `invalidates`, `gcTime`,
`successMessage`, `errorMessage` and the callbacks `onMutate({ params })`,
`onSuccess({ params, result })`, `onError({ error, params })` and
`onSettled({ error, params, result })`. `invalidates` refreshes its keys once the mutation
succeeds, so a hook never reaches the query client. An option left out keeps the query client's
default. A control that waits on a keyed mutation reads `useIsAppMutating({ key })`. Each
hook returns the same result object while none of its fields changed.

A failed query queues no toast (`docs/code-standards.md` § 19): the screen reads
`isError` and renders `ErrorState`, or wraps the block in `AsyncBoundary`, with the
query's `refetch` as its retry. Only a mutation's failure is a toast.

---

## Step 7 — Component Block (`src/screens/<Name>/components/<Name>Row/`)

### `{Name}Row.style.ts`

```typescript
export const {NAME}_ROW = {
  CONTAINER: 'flex items-center gap-3 py-3',
  TITLE: 'font-body text-body font-medium text-text-primary',
  META: 'font-body text-caption text-text-tertiary'
} as const
```

A screen-local block owns its look, and its values are tokens (`local/style-token-values`); the
screen's own `<Name>.style.ts` only positions (`AGENTS.md` § Styling lives in the components).
Reach for `ui/Text` before writing a text recipe a second screen will want.

### `{Name}Row.component.tsx`

```typescript
import type { I{Domain}ViewModel } from '@/screens/{Name}/services/{Domain}/{domain}.type'
import { {NAME}_ROW } from './{Name}Row.style'

export interface I{Name}Row {
  item: I{Domain}ViewModel
  onPress?: () => void
}

export const {Name}Row = ({ item, onPress }: I{Name}Row) => (
  <button
    className={NAME}_ROW.CONTAINER}
    onClick={onPress}
    type="button"
  >
    <span className={{NAME}_ROW.TITLE}>{item.id}</span>
    <span className={{NAME}_ROW.META}>{item.createdAtDisplay}</span>
  </button>
)
```

---

## Step 8 — Screen (`src/screens/<Name>/<Name>.screen.tsx`)

```typescript
'use client' // web only

import { {Name}Row } from './components/{Name}Row'
import { use{Name} } from './hooks/use{Name}.hook'
import { {NAME}_SCREEN } from './{Name}.style'

export interface I{Name}Screen {
  /** From the route or the session; absent until it is known. */
  contextId?: string
}

export const {Name}Screen = ({ contextId }: I{Name}Screen) => {
  const { query } = use{Name}({ contextId })
  const { data, isError, isLoading } = query

  if (isLoading) return <LoadingState />
  if (isError) return <ErrorState message="Could not load {domain} data." />
  if (!data?.length) return <EmptyState />

  return (
    <main className={{NAME}_SCREEN.CONTAINER}>
      <section aria-label="{Domain} list" className={{NAME}_SCREEN.LIST}>
        {data.map((item) => (
          <{Name}Row item={item} key={item.id} />
        ))}
      </section>
    </main>
  )
}
```

---

## Step 9 — Route Registration

**Next.js** (`src/app/{route}/page.tsx`):

```typescript
import { {Name}Screen } from '@/screens/{Name}'

const {Name}Page = () => <{Name}Screen />

export default {Name}Page
```

**Expo Router** (`app/(tabs)/{route}.tsx`):

```typescript
import { {Name}Screen } from '@/screens/{Name}'

const {Name}Route = () => <{Name}Screen />

export default {Name}Route
```

---

## After Scaffold

- [ ] `pnpm typecheck` — verify all types resolve
- [ ] Register the screen in the router
- [ ] Register both the `<Domain>` service folder and `<Name>` screen folder in `docs/maps/global-map.md` — `pnpm validate` (verify-maps check D) will fail if either is missing.
- [ ] `pnpm lint:fix` — auto-sort imports and JSX props
- [ ] Write tests with the `test` skill
- [ ] Verify loading, empty, and error states are implemented
- [ ] Run `pnpm validate` — full gate
