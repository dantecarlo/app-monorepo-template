---
name: screen
description: >
  Generate a screen (container) block that owns data fetching and loading/error/empty
  states, and renders a screen template it picks from the catalog first. Scaffolds
  {Name}.screen.tsx + index.ts (mandatory); optional {Name}.style.ts, components/,
  hooks/, models/, services/ subfolders.
  Uses useAppQuery/useAppMutation from @/lib/query and the QueryKeys constant.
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

In an app with `src/components/templates/`, a screen renders a template at its root and imports
nothing from `@/components/ui/` (`local/screen-imports-templates`, decision 0004). Open
`docs/architecture/screen-templates.md` and walk its decision tree, then **name the template** in
your reply before you write a file:

```
A sign-in or sign-up form?                         → AuthTemplate
A success that closes a flow, or a wall?           → StatusTemplate (preset)
Read-only label and value rows in sections?        → InfoTemplate (preset)
Anything else                                      → ScreenTemplate, one Section per data block
A layout a second screen repeats on ScreenTemplate → stop: the `component` skill adds it as a
                                                     template, with its catalog row, first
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
├── models/                  # optional — block-local *.type.ts
│   └── {Name}.type.ts
└── services/                # optional — when the screen owns its data layer
    └── {name}.service.ts + {Name}.adapter.ts
```

---

## Step 1 — Types (`models/{Name}.type.ts`) — only if needed

```typescript
// Route / URL params (if any)
export interface I{Name}RouteParams {
  id?: string
}

// Screen-level ViewModel if you aggregate multiple queries
export interface I{Name}ScreenData {
  items: I{Entity}ViewModel[]
  total: number
}
```

---

## Step 2 — Query Keys

Add to `src/lib/query/queryKeys.constant.ts`:

```typescript
// The existing enum, with one member added for the new feature:
export enum QueryKeySegmentEnum {
  DETAIL = 'detail',
  {FEATURE_NAME} = '{featureName}', // the new feature's segment
  ITEMS = 'items',
  LIST = 'list'
}

{featureName}: {
  all:    [QueryKeySegmentEnum.{FEATURE_NAME}] as const,
  list:   (contextId: string) =>
    [QueryKeySegmentEnum.{FEATURE_NAME}, QueryKeySegmentEnum.LIST, { contextId }] as const,
  detail: (id: string) =>
    [QueryKeySegmentEnum.{FEATURE_NAME}, QueryKeySegmentEnum.DETAIL, { id }] as const,
}
```

Write every hand-written segment as a member of `QueryKeySegmentEnum`. When a
query fails, the query client reports its key through `sanitizeQueryKey` from
`@app/core`, which keeps only the values of that enum: an id, a search text or
a hand-written segment missing from the enum shows up as `[redacted]`. Never
pass a live key through `sanitizeQueryKey` yourself: every item would share one
cache entry.

Put every dynamic value of a key, an id, a search text or a filter, in one trailing
params object, never as a bare segment: `sanitizeQueryKey` redacts the object whole,
while a bare value equal to a registered word (`list('list')`) would survive it. The
feature's `all` key stays the prefix of each of its keys, so invalidating it reaches
them all; `pnpm validate` runs a test that walks every factory of `QueryKeys`.

---

## Step 3 — Hook (`hooks/use{Name}.hook.ts`)

```typescript
'use client' // web only — remove for mobile

import { useAppQuery } from '@/lib/query/useAppQuery.hook'
import { QueryKeys } from '@/lib/query/queryKeys.constant'
import { getItems } from '@/services/Items'
import { adaptItems } from '@/services/Items'
import type { I{Entity}ViewModel } from '@/services/Items'

export interface IUse{Name} {
  contextId: string
}

export const use{Name} = ({ contextId }: IUse{Name}) => {
  return useAppQuery<I{Entity}ViewModel[]>({
    queryOptions: {
      queryKey: QueryKeys.{feature}.list(contextId),
      queryFn: async () => {
        const dtos = await getItems({ contextId })
        return adaptItems(dtos)
      }
    }
  })
}
```

The options are the app's own (`src/lib/query/useAppQuery.type.ts` and `useAppMutation.type.ts`).
Besides `queryKey` and `queryFn`, a query takes `enabled`, `staleTime`, `retry`, `networkMode`
(`'online'`, `'always'` or `'offlineFirst'`) and `keepPreviousData`; besides `mutationFn`, a mutation
takes `mutationKey`, `gcTime` and the callbacks `onMutate({ variables })`,
`onSuccess({ data, variables })`, `onError({ error, variables })` and
`onSettled({ data, error, variables })`. An option left out keeps the query client's default. A
control that waits on a keyed mutation reads `useIsAppMutating({ mutationKey })`. Each hook returns
the same result object while none of its fields changed.

A failed query queues no toast (`docs/code-standards.md` § 19): the screen reads
`isError` and renders `ErrorState`, or wraps the block in `AsyncBoundary`, with the
query's `refetch` as its retry. Only a mutation's failure is a toast.

---

## Step 4 — Styles (`{Name}.style.ts`) — only if needed

A screen on a template positions nothing the template does not: write this file only for a block
the screen places outside the template's parts, such as a nav docked over the content.

```typescript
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

```typescript
'use client' // web only — remove for mobile

import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { {Component} } from '@/screens/{Name}/components/{Component}'
import { use{Name} } from '@/screens/{Name}/hooks/use{Name}.hook'

export const {Name}Screen = () => {
  const { t } = useAppTranslator()
  // The hook maps the query to the section's state: loading, error (with
  // the query's refetch as its retry), empty, or ready.
  const { items, state } = use{Name}({
    contextId: /* from context, route param, or store */
  })

  return (
    <ScreenTemplate.Root>
      <ScreenTemplate.Header backLabel={t('common.back')} title={t('{name}.title')} />
      <ScreenTemplate.Content>
        <ScreenTemplate.Section state={state}>
          {items.map((item) => (
            <{Component} item={item} key={item.id} />
          ))}
        </ScreenTemplate.Section>
      </ScreenTemplate.Content>
    </ScreenTemplate.Root>
  )
}
```

Rules:
- Every `return` of the screen is the template of Step 0, or `null`
  (`local/screen-imports-templates`)
- No import from `@/components/ui/`: the template renders the `ui/` blocks; a screen-local block
  in `components/` may render them
- Each data block is a `Section` with its own `state`: one failing block leaves the others in
  place, and the template renders the skeleton, the empty message and the error with its retry
- No inline data transformation — all in hook/adapter
- No direct service calls in the screen — only hooks
- Arrow const named export — no `export default`, no `function` keyword
- No inline Tailwind strings — use the styles constant

---

## Step 6 — Barrel (`index.ts`)

```typescript
export { {Name}Screen } from './{Name}.screen'
export { use{Name} } from './hooks/use{Name}.hook'
export type { I{Name}RouteParams } from './models/{Name}.type'
```

---

## Step 7 — Route Registration

**Next.js App Router** — create `src/app/{route}/page.tsx`:

```typescript
import { {Name}Screen } from '@/screens/{Name}'

const {Name}Page = () => <{Name}Screen />

export default {Name}Page
```

**Expo Router** — create `app/(tabs)/{route}.tsx`:

```typescript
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
- [ ] Verify loading, empty, and error states are implemented (Rule 17 DoD), through the
      `Section` states of the template
- [ ] The screen renders the template named in Step 0; `pnpm lint` runs
      `local/screen-imports-templates` on it

---

## Common Mistakes

| Mistake                                             | Fix                                              |
| --------------------------------------------------- | ------------------------------------------------ |
| Data transformation inline in the screen JSX       | Move to adapter + hook                           |
| Direct `fetch()` or service call in the screen      | Use a hook that wraps `useAppQuery`              |
| Missing loading / error / empty guard               | Give each `ScreenTemplate.Section` its `state`; the template renders all three |
| A screen rendering `ui/` blocks or raw markup at its root | Render the template of Step 0; a missing look is the template's or a `ui/` block's to gain |
| Inline Tailwind class strings                       | Extract to `{Name}.style.ts`                     |
| A colour, type or radius class in the screen style  | Render the `ui/` block that owns it (`ui/Text`, `ui/Screen`) |
| `function {Name}Screen(...)` keyword               | Arrow const: `const {Name}Screen = () => ...`   |
| Default export on the screen component              | Named export on screen; default only for route page |
| `useRouter` of `next/navigation` in a screen hook (web) | `useAppRouter` of `@/lib/routing` (`push`, `replace`, `refresh`); its test mocks `@/lib/routing` through `createRoutingDouble` of `@/test/routing.helper` |
| An `expo-router` hook (`useRouter`, `useLocalSearchParams`) or its `router` in a screen (mobile) | The app's own hook of `@/lib/routing`, added there under the app's own types for its first caller; only `src/lib/routing/` imports them (`local/wrapped-import`). `Stack`, `Tabs`, `Slot`, `Redirect` and `Link` stay direct |
| `Text` of `react-native` in a screen or a screen-local block (mobile) | `Text` of `@/components/ui/Text/Text.component`; a primitive a `ui/` block is named after is imported only under that block (`local/wrapped-import`) |
