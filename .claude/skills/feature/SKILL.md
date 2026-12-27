---
name: feature
description: >
  Scaffold a complete coordinated slice across the template's real layers in dependency
  order: domain types/ports in @app/core (when cross-app) → service folder
  src/services/<Domain>/, the one service layer (types, constant with error descriptor +
  query keys, service as one runner call, adapter, barrel) → query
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
> `src/services/<Domain>/` (the one service layer, whoever uses the domain),
> `src/screens/{Name}/`, and `src/components/{Name}/`.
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
src/services/<Domain>/           # the one service layer, never under a screen
├── <domain>.service.ts          # one runner call per operation, returns raw DTOs
├── <Domain>.adapter.ts          # pure ({ dto }) => view
├── <domain>.type.ts             # its DTO, its view model, the service params
├── <domain>.constant.ts         # error descriptor + query keys
├── <domain>Source.helper.ts     # the source a service names
├── index.ts                     # barrel: service + adapter ONLY
└── __tests__/                   # each unit's test, named after it
    ├── <domain>.service.test.ts
    └── <Domain>.adapter.test.ts

src/lib/query/queryKeys.type.ts
└── # add the domain's segment to QueryKeySegmentEnum

src/screens/<Name>/
├── <Name>.screen.tsx            # container — composes components, owns layout
├── index.ts                     # barrel
├── __tests__/<Name>.screen.test.tsx
├── hooks/
│   ├── use<Name>.hook.ts        # useAppQuery and useAppMutation wrapper
│   ├── use<Name>.type.ts        # its params
│   ├── use<Name>.constant.ts    # its empty list
│   └── __tests__/use<Name>.hook.test.ts
├── models/<Name>.type.ts        # the screen's props
└── components/                  # optional — private screen components
    └── <Name>Row/
        ├── <Name>Row.component.tsx
        ├── <Name>Row.style.ts
        ├── <Name>Row.type.ts
        ├── index.ts
        └── __tests__/<Name>Row.component.test.tsx

src/app/{route}/page.tsx         # Next.js App Router entry (web)
src/app/{route}.tsx              # Expo Router entry (mobile)
```

Each code block below is one whole file that passes the lint rules; its first line is the file's
path, and stays out of the file.

---

## Step 1 — Types

Place in `<domain>.type.ts` of the service folder (domain-scoped) or
`@app/core` ports (if the type is used cross-app):

```typescript
// apps/{app}/src/services/{Domain}/{domain}.type.ts
// Raw DTO — wire format (snake_case matching API contract)
export interface I{Domain}Dto {
  context_id: string
  created_at: string
  id: string
  // ... all API fields
}

// Domain model — UI-ready, computed fields, camelCase
export interface I{Domain}ViewModel {
  contextId: string
  createdAt: Date
  id: string
  // ...
}

// Service params
export interface IGet{Domain}ListParams {
  contextId: string
}

export interface ICreate{Domain}Payload {
  contextId: string
}

// Query key params
export interface I{Domain}ListKeyParams {
  contextId: string | undefined
}
```

---

## Step 2 — Constants (`<domain>.constant.ts`)

The error descriptor a failed read becomes, whose `messageKey` exists in every i18n catalog, and
the domain's query keys, built with `toQueryKey`: segments of `QueryKeySegmentEnum`, then one
trailing params object holding every dynamic value.

```typescript
// apps/{app}/src/services/{Domain}/{domain}.constant.ts
import type { RunQueryErrorDescriptorType } from '@app/core'

import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.type'
import type { I{Domain}ListKeyParams } from '@/services/{Domain}/{domain}.type'

export const {DOMAIN}_FETCH_ERROR = {
  code: '{DOMAIN}_FETCH_FAILED',
  messageKey: 'services.{Domain}.error.fetch'
} as const satisfies RunQueryErrorDescriptorType

export const {DOMAIN}_MUTATION_KEYS = {
  create: toQueryKey({
    segments: [QueryKeySegmentEnum.{FEATURE_NAME}, QueryKeySegmentEnum.CREATE]
  })
}

// It holds functions, so it is behaviour and takes a camelCase name (§ 4)
export const {domain}QueryKeys = {
  all: toQueryKey({ segments: [QueryKeySegmentEnum.{FEATURE_NAME}] }),
  list: ({ contextId }: I{Domain}ListKeyParams) =>
    toQueryKey({
      params: { contextId },
      segments: [QueryKeySegmentEnum.{FEATURE_NAME}, QueryKeySegmentEnum.LIST]
    })
}
```

---

## Step 3 — Source and service (`<domain>Source.helper.ts`, `<domain>.service.ts`)

The source builds the request and answers `{ data, error }`; the service is ONE runner call
from `@app/core` and never throws, catches, builds an error or branches on `error`
(`local/service-calls-runner`):

```typescript
// apps/{app}/src/services/{Domain}/{domain}.service.ts
import { runQuery } from '@app/core'

import { {DOMAIN}_FETCH_ERROR } from '@/services/{Domain}/{domain}.constant'
import type {
  IGet{Domain}ListParams,
  I{Domain}Dto
} from '@/services/{Domain}/{domain}.type'
import { request{Domain}List } from '@/services/{Domain}/{domain}Source.helper'

export const get{Domain}List = ({
  ...params
}: IGet{Domain}ListParams): Promise<I{Domain}Dto[]> =>
  runQuery({
    error: {DOMAIN}_FETCH_ERROR,
    query: () => request{Domain}List(params)
  })
```

A port that resolves or rejects uses `runCall({ call: () => … })` instead. Each runner takes a
function that starts the work, never its promise, so a throw before it answers is caught too. Write the source and the
`create{Domain}` service the same way; `service` § Step 3 has the source's code.

---

## Step 4 — Adapter (`<Domain>.adapter.ts`)

```typescript
// apps/{app}/src/services/{Domain}/{Domain}.adapter.ts
import type { IAppQueryAdapterParams } from '@/lib/query/useAppQuery.type'
import type {
  I{Domain}Dto,
  I{Domain}ViewModel
} from '@/services/{Domain}/{domain}.type'

export const adapt{Domain} = ({
  dto
}: IAppQueryAdapterParams<I{Domain}Dto>): I{Domain}ViewModel => ({
  contextId: dto.context_id,
  createdAt: new Date(dto.created_at),
  id: dto.id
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
// apps/{app}/src/services/{Domain}/index.ts
export {
  adapt{Domain},
  adapt{Domain}s
} from '@/services/{Domain}/{Domain}.adapter'
export {
  create{Domain},
  get{Domain}List
} from '@/services/{Domain}/{domain}.service'
```

Service + adapter exports only — never constants, types, or test utilities. Every domain sits
in `src/services/<Domain>/` and is imported as `@/services/<Domain>`; `verify:pairing` fails a
`services/` folder under a screen.

---

## Step 6 — Hook (`src/screens/<Name>/hooks/use<Name>.hook.ts`)

```typescript
// apps/{app}/src/screens/{Name}/hooks/use{Name}.type.ts
export interface IUse{Name} {
  contextId: string | undefined
}
```

```typescript
// apps/{app}/src/screens/{Name}/hooks/use{Name}.constant.ts
import type { I{Domain}ViewModel } from '@/services/{Domain}/{domain}.type'

export const EMPTY_ITEMS: I{Domain}ViewModel[] = []
```

```typescript
// apps/{app}/src/screens/{Name}/hooks/use{Name}.hook.ts
'use client' // web only

import { toDataState } from '@app/ui-contracts'

import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook' // the same in both apps
import { useAppMutation } from '@/lib/query/useAppMutation.hook'
import { useAppQuery } from '@/lib/query/useAppQuery.hook'
import { EMPTY_ITEMS } from '@/screens/{Name}/hooks/use{Name}.constant'
import type { IUse{Name} } from '@/screens/{Name}/hooks/use{Name}.type'
import {
  adapt{Domain},
  adapt{Domain}s,
  create{Domain},
  get{Domain}List
} from '@/services/{Domain}'
import {
  {DOMAIN}_MUTATION_KEYS,
  {domain}QueryKeys
} from '@/services/{Domain}/{domain}.constant'
import type { ICreate{Domain}Payload } from '@/services/{Domain}/{domain}.type'

export const use{Name} = ({ contextId }: IUse{Name}) => {
  const { t } = useAppTranslator()
  const {
    data: items = EMPTY_ITEMS,
    isError,
    isFetching,
    isLoading,
    refetch
  } = useAppQuery({
    adapter: adapt{Domain}s,
    key: {domain}QueryKeys.list({ contextId }),
    // Held until the context is known: never an id faked as ''
    query:
      contextId === undefined
        ? undefined
        : () => get{Domain}List({ contextId })
  })

  const { isPending, mutate } = useAppMutation({
    adapter: adapt{Domain},
    invalidates: [{domain}QueryKeys.all],
    key: {DOMAIN}_MUTATION_KEYS.create,
    mutation: ({ ...payload }: ICreate{Domain}Payload) =>
      create{Domain}(payload),
    // A failure's toast is its AppError's messageKey (code-standards § 19), and
    // every user-facing string is a catalog message, never a literal (§ 15).
    successMessage: t({ key: 'screens.{Name}.created' })
  })

  const onRetry = () => {
    void refetch()
  }

  return {
    isCreating: isPending,
    items,
    onCreate: mutate,
    state: toDataState({
      error: { onRetry },
      isEmpty: items.length === 0,
      query: { isError, isFetching, isLoading }
    })
  }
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

A failed query queues no toast (`docs/code-standards.md` § 19): the hook hands the query's
`refetch` to `toDataState` as the error's retry, and the block that draws the items renders the
`state` (`local/data-state-contract`). Only a mutation's failure is a toast.

---

## Step 7 — Component Block (`src/screens/<Name>/components/<Name>Row/`)

### `{Name}Row.style.ts`

```typescript
// apps/web/src/screens/{Name}/components/{Name}Row/{Name}Row.style.ts
export const {NAME}_ROW = {
  CONTAINER: 'flex items-center gap-3 py-3',
  META: 'font-body text-caption text-text-tertiary',
  TITLE: 'font-body text-body font-medium text-text-primary'
} as const
```

A screen-local block owns its look, and its values are tokens (`local/style-token-values`); a
screen's own `<Name>.style.ts`, when it has one, only positions (`AGENTS.md` § Styling lives in
the components). Reach for `ui/Text` before writing a text recipe a second screen will want.

### `{Name}Row.type.ts`

```typescript
// apps/{app}/src/screens/{Name}/components/{Name}Row/{Name}Row.type.ts
import type { I{Domain}ViewModel } from '@/services/{Domain}/{domain}.type'

export interface I{Name}Row {
  item: I{Domain}ViewModel
  onPress?: () => void
}
```

### `{Name}Row.component.tsx`

```tsx
// apps/web/src/screens/{Name}/components/{Name}Row/{Name}Row.component.tsx
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { {NAME}_ROW } from '@/screens/{Name}/components/{Name}Row/{Name}Row.style'
import type { I{Name}Row } from '@/screens/{Name}/components/{Name}Row/{Name}Row.type'

export const {Name}Row = ({ item, onPress }: I{Name}Row) => {
  const { t } = useAppTranslator()

  return (
    <button className={{NAME}_ROW.CONTAINER} onClick={onPress} type="button">
      <span className={{NAME}_ROW.TITLE}>{item.id}</span>
      <span className={{NAME}_ROW.META}>
        {t({
          key: 'screens.{Name}.components.{Name}Row.createdOn',
          params: { created: item.createdAt.getTime() }
        })}
      </span>
    </button>
  )
}
```

The adapter returns the date as data, never a sentence: the view words it through the catalog,
whose `screens.{Name}.components.{Name}Row.createdOn` message formats it in the reader's
language with an ICU date
argument, `"Created {created, date, medium}"`, in every locale.

Each key hangs from the block that words it, as `pnpm verify:i18n-keys` checks:
`screens.{Name}.<name>` for the screen and its hooks,
`screens.{Name}.components.{Name}Row.<name>` for its row,
`services.{Domain}.<name>` for the service's errors, and `helper.<name>` for text every screen
shares, such as the back label.

---

## Step 8 — Screen (`src/screens/<Name>/<Name>.screen.tsx`)

The `screen` skill, Step 0, picks the template; a screen that is one list renders
`ScreenTemplate.List`, which draws the data state under its header:

```typescript
// apps/{app}/src/screens/{Name}/models/{Name}.type.ts
export interface I{Name}ScreenProps {
  /** From the route or the session; absent until it is known. */
  contextId?: string
}
```

```tsx
// apps/{app}/src/screens/{Name}/{Name}.screen.tsx
'use client' // web only

import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { {Name}Row } from '@/screens/{Name}/components/{Name}Row'
import { use{Name} } from '@/screens/{Name}/hooks/use{Name}.hook'
import type { I{Name}ScreenProps } from '@/screens/{Name}/models/{Name}.type'
import * as ScreenTemplate from '@/templates/ScreenTemplate'

export const {Name}Screen = ({ contextId }: I{Name}ScreenProps) => {
  const { t } = useAppTranslator()
  const { items, state } = use{Name}({ contextId })

  return (
    <ScreenTemplate.Root>
      <ScreenTemplate.Header
        backLabel={t({ key: 'helper.back' })}
        title={t({ key: 'screens.{Name}.title' })}
      />
      <ScreenTemplate.List
        items={items}
        keyOf={({ id }) => id}
        renderItem={(item) => <{Name}Row item={item} />}
        state={state}
      />
    </ScreenTemplate.Root>
  )
}
```

---

## Step 9 — Route Registration

**Next.js** (`src/app/{route}/page.tsx`):

```tsx
// apps/web/src/app/{route}/page.tsx
import { {Name}Screen } from '@/screens/{Name}'

const {Name}Page = () => <{Name}Screen />

export default {Name}Page
```

**Expo Router** (`src/app/{route}.tsx`, inside a group folder such as `(tabs)/` when the route
belongs to one):

```tsx
// apps/mobile/src/app/{route}.tsx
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
