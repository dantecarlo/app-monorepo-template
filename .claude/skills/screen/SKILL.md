---
name: screen
description: >
  Generate a screen (container) block that owns data fetching and loading/error/empty
  states, and renders a screen template it picks from the catalog first. Scaffolds
  {Name}.screen.tsx + index.ts (mandatory); optional {Name}.style.ts, components/,
  hooks/, models/ subfolders.
  Uses useAppQuery/useAppMutation from @/lib/query with the query keys of its
  domain's constant; every domain lives in src/services/, never under the screen.
  Arrow-only, alias imports, named export. Handles Next.js app/ and Expo Router
  registration.
  USE WHEN: "create screen", "new screen [name]", "build the [name] page/screen",
  "scaffold the [name] route", "generate container for [name]".
  DO NOT USE: presentational components (use `component`), or changing a screen that
  already exists (use `modify`).
---

# Create Screen

> Screens are containers. They fetch data, handle loading/error/empty states,
> and compose presentational components. They own no rendering logic — they
> delegate to components.
>
> Read `arch` before starting. For presentational components, use `component`.

---

## Step 0 — Pick the template (before writing any file)

In an app with `src/templates/`, a screen renders a template at its root, its JSX
made only of template elements, its own `components/`, `Suspense` and fragments, and imports
nothing from `@/components/` (`local/screen-imports-templates`, decision 0004). Open
`docs/architecture/screen-templates.md` and walk its decision tree, then **name the template** in
your reply before you write a file:

```
A sign-in or sign-up form?                               → AuthTemplate
A success that closes a flow, a notice, or a wall?       → StatusTemplate (preset)
Read-only information: a hero, sections, a footer action → InfoTemplate (preset)
Anything else                                            → ScreenTemplate: Root, Header,
                                                           Content or List, Footer
A layout a second screen repeats on ScreenTemplate       → stop: the `component` skill adds it
                                                           as a template, with its contract in
                                                           @app/ui-contracts and its table, first
```

A preset the project pruned (`screen-templates` absent from `template.manifest.json`) is not
there: build on `ScreenTemplate`. The look a screen needs that no template carries is the
template's to gain, never the screen's.

---

## Screen vs Component

| Screen                              | Component                         |
| ----------------------------------- | --------------------------------- |
| Owns data fetching (via hooks)      | Receives data via props            |
| Handles loading, error, empty states | Renders one visual concern        |
| Lives in `src/screens/{Name}/`      | Lives in `src/components/{Name}/` |
| Maps to a route                     | Not directly routable             |
| Thin render — only composition      | All rendering logic self-contained |

---

## Generated Structure

The shape is the `screens` row of the layer contract, `.agents/contracts/architecture.json`: the
entry `{Name}.screen.tsx`, the barrel, and only the child folders `components/`, `hooks/` and
`models/`; the suffixes its files may carry; and the layers it may import: `templates`, the
`containers` and `ui` blocks its own `components/` render, and the data layers, never another
screen. `verify:architecture` and `local/layer-imports` fail a screen that strays from it.

```
src/screens/{Name}/
├── {Name}.screen.tsx        # mandatory — renders the template of Step 0 at its root
├── {Name}.style.ts          # optional — positioning of what sits outside the template only
├── index.ts                 # mandatory — barrel
├── components/              # optional — private components of this screen
│   └── {Name}Row/
│       ├── {Name}Row.component.tsx
│       ├── {Name}Row.style.ts
│       └── index.ts
├── hooks/                   # optional — logic hooks (use*.hook.ts)
│   └── use{Name}.hook.ts
└── models/                  # optional — block-local *.type.ts
    └── {Name}.type.ts
```

---

Each code block below is one whole file that passes the lint rules; its first line is the file's
path, and stays out of the file.

## Step 1 — Types (`models/{Name}.type.ts`) — only if needed

```typescript
// apps/{app}/src/screens/{Name}/models/{Name}.type.ts
import type { I{Domain}ViewModel } from '@/services/{Domain}/{domain}.type'

// Route / URL params (if any)
export interface I{Name}RouteParams {
  id?: string
}

export interface I{Name}ScreenProps {
  /** From the route, a context or a store; absent until it is known. */
  contextId?: string
}

// Screen-level ViewModel if you aggregate multiple queries
export interface I{Name}ScreenData {
  items: I{Domain}ViewModel[]
  total: number
}
```

---

## Step 2 — Query Keys (`src/services/{Domain}/{domain}.constant.ts`)

The domain owns its keys, built with `toQueryKey` from `@/lib/query/queryKey.helper`. Every
domain sits in `src/services/{Domain}/`, the one service layer; a screen holds no `services/`
folder (`service` skill, `verify:pairing`).

```typescript
// apps/{app}/src/services/{Domain}/{domain}.constant.ts
import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.type'
import type { I{Domain}ListKeyParams } from '@/services/{Domain}/{domain}.type'

export const {domain}QueryKeys = {
  all: toQueryKey({ segments: [QueryKeySegmentEnum.{FEATURE_NAME}] }),
  list: ({ contextId }: I{Domain}ListKeyParams) =>
    toQueryKey({
      params: { contextId },
      segments: [QueryKeySegmentEnum.{FEATURE_NAME}, QueryKeySegmentEnum.LIST]
    })
}
```

Add the domain's segment as a member of `QueryKeySegmentEnum` in
`src/lib/query/queryKeys.type.ts`, the registry of the words a key is built from. When a
query fails, the query client reports its key through `sanitizeQueryKey` from `@app/core`, which
keeps only the values of that enum: an id, a search text or a hand-written segment missing from
the enum shows up as `[redacted]`. Never pass a live key through `sanitizeQueryKey` yourself:
every item would share one cache entry.

Put every dynamic value of a key, an id, a search text or a filter, in one trailing params
object, never as a bare segment: `sanitizeQueryKey` redacts the object whole. The domain's `all`
key stays the prefix of each of its keys, so invalidating it reaches them all.

---

## Step 3 — Hook (`hooks/use{Name}.hook.ts`)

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
'use client' // web only — remove for mobile

import { toDataState } from '@app/ui-contracts'

import { useAppQuery } from '@/lib/query/useAppQuery.hook'
import { EMPTY_ITEMS } from '@/screens/{Name}/hooks/use{Name}.constant'
import type { IUse{Name} } from '@/screens/{Name}/hooks/use{Name}.type'
import { adapt{Domain}s, get{Domain}List } from '@/services/{Domain}'
import { {domain}QueryKeys } from '@/services/{Domain}/{domain}.constant'

export const use{Name} = ({ contextId }: IUse{Name}) => {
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
  const onRetry = () => {
    void refetch()
  }

  return {
    items,
    // One data state for the block that draws the items (`toDataState` of
    // @app/ui-contracts): loading, empty, error with its retry, refreshing or ready.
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
`'always'` or `'offlineFirst'`), `retry` and `staleTime`; `query: undefined` holds it until an
input is known (there is no `enabled`, and an id is never faked as `''`). A mutation takes
`key`, `mutation`, `adapter`, `invalidates`, `gcTime` and the callbacks `onMutate({ params })`,
`onSuccess({ params, result })`, `onError({ error, params })` and
`onSettled({ error, params, result })`. An option left out keeps the query client's default. A
control that waits on a keyed mutation reads `useIsAppMutating({ key })`. Each hook returns
the same result object while none of its fields changed.

A failed query queues no toast (`docs/code-standards.md` § 19): the hook hands the query's
`refetch` to `toDataState` as the error's retry, and the block that draws the data renders the
state with `AsyncBoundary`. Only a mutation's failure is a toast. Never return `isLoading`,
`isError` and `isEmpty` side by side for a view to branch on: the state travels as one
`DataStateType` (`local/data-state-contract`).

---

## Step 4 — Styles (`{Name}.style.ts`) — only if needed

A screen on a template positions nothing the template does not: write this file only for a block
the screen places outside the template's parts, such as a nav docked over the content.

```typescript
// apps/web/src/screens/{Name}/{Name}.style.ts
export const {NAME}_SCREEN = {
  CONTAINER: 'flex flex-col gap-4 p-4',
  HEADER: 'flex items-center justify-between',
  LIST: 'flex flex-col gap-2'
} as const
```

The styling pillar (`AGENTS.md` § Styling lives in the components,
`docs/code-standards.md` §22): a `ui/` block, or a block in a screen's own `components/`, owns its
look; a screen, a route entry and a container only position. So this file holds flex and grid, gap,
alignment, position, z-index, placing size and spacing, and nothing else:
`local/style-positions-only` fails a colour, a type size or weight, a border, a radius, a shadow
or an opacity here, and the same in an inline `style` or a `*Style` constant of the screen. The
look comes from the blocks the screen renders: `ui/Text` for text, `ui/Screen` for the surface,
`ui/Divider`, `ui/Button`, `ui/GlassCard`, or a block in the screen's own `components/`. A look no
block has becomes a variant of the `ui/` block (`modify`) or a new block (`component`). The screen
imports no UI kit (`local/ui-kit-boundary`).

---

## Step 5 — Screen (`{Name}.screen.tsx`)

```tsx
// apps/{app}/src/screens/{Name}/{Name}.screen.tsx
'use client' // web only — remove for mobile

import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { {Component} } from '@/screens/{Name}/components/{Component}'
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
      <ScreenTemplate.Content>
        <{Component}
          items={items}
          state={state}
          title={t({ key: 'screens.{Name}.listTitle' })}
        />
      </ScreenTemplate.Content>
    </ScreenTemplate.Root>
  )
}
```

Its keys hang from the screen, `screens.{Name}.<name>`, and a block of its own `components/`
words its text under `screens.{Name}.components.{Component}.<name>`; text every screen shares,
such as the back label, sits under `helper` (`pnpm verify:i18n-keys` checks both).

The block in the screen's own `components/` keeps its frame and hands its `state` to
`AsyncBoundary`, which renders the project's `LoadingSkeleton`, `EmptyState` or `ErrorState`,
or the block's own fallback for a state:

```tsx
// apps/{app}/src/screens/{Name}/components/{Component}/{Component}.component.tsx
import { AsyncBoundary } from '@/components/ui/AsyncBoundary'
import { GlassCard } from '@/components/ui/GlassCard'
import { Text } from '@/components/ui/Text'
import { TEXT_VARIANT } from '@/components/ui/Text/Text.constant'
import type { I{Component}Props } from '@/screens/{Name}/components/{Component}/{Component}.type'
import { {Component}Row } from '@/screens/{Name}/components/{Component}Row'

// A fallback of the block's own goes in AsyncBoundary's `fallbacks`
export const {Component} = ({ items, state, title }: I{Component}Props) => (
  <GlassCard>
    <Text variant={TEXT_VARIANT.HEADING}>{title}</Text>
    <AsyncBoundary state={state}>
      {items.map((item) => (
        <{Component}Row item={item} key={item.id} />
      ))}
    </AsyncBoundary>
  </GlassCard>
)
```

A screen that is one list renders `ScreenTemplate.List` instead of `Content`: its `header`
stays whatever the state, and the state renders under it in place of the items.

Rules:
- Every `return` of the screen is the template of Step 0, or `null`, and its JSX holds only
  template elements, its own `components/`, `Suspense` and fragments
  (`local/screen-imports-templates`)
- No import from `@/components/` in the screen file: templates live in `@/templates/`, the
  template renders the `ui/` blocks, and a screen-local block in `components/` may render them
- Each block that draws data takes one `state` and renders it with `AsyncBoundary`: a failing
  block keeps its frame and leaves the others in place (`local/data-state-contract`)
- No inline data transformation — all in hook/adapter
- No direct service calls in the screen — only hooks
- Arrow const named export — no `export default`, no `function` keyword
- No inline Tailwind strings — use the styles constant

---

## Step 6 — Barrel (`index.ts`)

```typescript
// apps/{app}/src/screens/{Name}/index.ts
export { use{Name} } from './hooks/use{Name}.hook'
export type { I{Name}RouteParams } from './models/{Name}.type'
export { {Name}Screen } from './{Name}.screen'
```

---

## Step 7 — Route Registration

**Next.js App Router** — create `src/app/{route}/page.tsx`:

```tsx
// apps/web/src/app/{route}/page.tsx
import { {Name}Screen } from '@/screens/{Name}'

const {Name}Page = () => <{Name}Screen />

export default {Name}Page
```

**Expo Router** — create `src/app/{route}.tsx`, inside a group folder such as `(tabs)/` when the
route belongs to one:

```tsx
// apps/mobile/src/app/{route}.tsx
import { {Name}Screen } from '@/screens/{Name}'

const {Name}Route = () => <{Name}Screen />

export default {Name}Route
```

Note: Expo Router pages require default exports. The screen component itself
keeps a named export.

---

## After Creation

- [ ] Register in the router (see Step 7)
- [ ] Register the new `{Name}` folder in `docs/maps/global-map.md` — `pnpm validate` (verify-maps check D) will fail if it's missing.
- [ ] Run `pnpm typecheck`
- [ ] Run `pnpm lint:fix`
- [ ] Write tests with the `test` skill: `__tests__/{Name}.screen.test.tsx` in the screen folder,
      and each sub-block's test in its own folder's `__tests__/`
- [ ] Verify loading, empty, and error states are implemented (Rule 17 DoD): the hook builds
      each block's `state` with `toDataState`, and each block renders it with `AsyncBoundary`
- [ ] The screen renders the template named in Step 0; `pnpm lint` runs
      `local/screen-imports-templates` on it

---

## Common Mistakes

| Mistake                                             | Fix                                              |
| --------------------------------------------------- | ------------------------------------------------ |
| Data transformation inline in the screen JSX       | Move to adapter + hook                           |
| Direct `fetch()` or service call in the screen      | Use a hook that wraps `useAppQuery`              |
| Missing loading / error / empty guard               | Build the `state` with `toDataState` in the hook and hand it to the block that draws the data, which renders it with `AsyncBoundary` |
| A screen rendering `ui/` blocks or raw markup at its root | Render the template of Step 0; a missing look is the template's or a `ui/` block's to gain |
| Inline Tailwind class strings                       | Extract to `{Name}.style.ts`                     |
| A colour, type or radius class in the screen style  | Render the `ui/` block that owns it (`ui/Text`, `ui/Screen`) |
| `function {Name}Screen(...)` keyword               | Arrow const: `const {Name}Screen = () => ...`   |
| Default export on the screen component              | Named export on screen; default only for route page |
| `useRouter` of `next/navigation` in a screen hook (web) | `useAppRouter` of `@/lib/routing` (`push`, `replace`, `refresh`); its test mocks `@/lib/routing` through `createRoutingDouble` of `@/test/routing.helper` |
| An `expo-router` hook (`useRouter`, `useLocalSearchParams`) or its `router` in a screen (mobile) | The app's own hook of `@/lib/routing`, added there under the app's own types for its first caller; only `src/lib/routing/` imports them (`local/wrapped-import`). `Stack`, `Tabs`, `Slot`, `Redirect` and `Link` stay direct |
| `Text` of `react-native` in a screen or a screen-local block (mobile) | `Text` of `@/components/ui/Text/Text.component`; a primitive a `ui/` block is named after is imported only under that block (`local/wrapped-import`) |
