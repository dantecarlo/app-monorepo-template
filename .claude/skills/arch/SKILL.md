---
name: arch
description: >
  Foundational architecture reference and navigational map for the template
  monorepo. Encodes the fractal layer contract, file-naming suffixes, TypeScript
  naming conventions, import policy, Tailwind-in-constants pattern, service+adapter
  pairing, TanStack Query wrappers, Zustand state, and the agnostic domain layer
  (@app/core ports, errors, PII scrubbing).
  USE WHEN: "what's the architecture?", "what are the conventions?",
  "how should I name this?", "what layer does X belong to?", any coding task,
  "show me the folder structure", "what are the rules?".
  DO NOT USE: auditing the structure of one built block (use `fractal-verify`), or
  drawing the architecture as a diagram (use `archify`).
---

# Architecture Reference

> The binding source of truth is `docs/code-standards.md`. This skill is the
> navigational map on top of it — it explains the WHY and shows the complete
> layout. When any rule here conflicts with `docs/code-standards.md`, the
> doc file wins.
>
> Stack defaults: React + TypeScript + Tailwind + Zustand + TanStack Query.
> Web = Next.js (App Router). Mobile = Expo (Expo Router).

<!-- region web-next -->
> The web app lives in the monorepo under `apps/web`.

<!-- endregion web-next -->

<!-- region mobile-expo -->
> The mobile app lives in the monorepo under `apps/mobile`.

<!-- endregion mobile-expo -->

For structural audits of a specific block, use `fractal-verify` instead.

---

## 1. Directory Layout

Both apps share one `src/` tree, one line per layer with what it holds, written from the layer
contract, `.agents/contracts/architecture.json`, by `pnpm docs:generate`; `verify:architecture`
fails while it differs.

<!-- generated:layers/tree -->

```text
└── src/
    ├── app/  # routes only; each renders one screen (Next App Router, Expo Router)
    ├── components/  # renders a ui block and adds what the block must not know: data, domain, router; one helper per block, <Name>.helper.ts
    │   └── ui/  # the look and the kit: presentational blocks; one helper per block, <Name>.helper.ts
    ├── constants/  # constants two or more screens share; created with the first one
    ├── helpers/  # pure helpers and layout.style.ts
    ├── hooks/  # hooks two or more screens share; one helper per hook, <useName>.helper.ts
    ├── lib/  # one wrapper per vendor or framework concern; its vendor provider stays here
    ├── providers/  # root wiring, entry {Name}.provider.tsx: the auth session, the theme, the root error boundary; one helper per block, <Name>.helper.ts
    ├── screens/  # one folder per screen: its entry and barrel, and the components/, hooks/ and models/ of that screen only; one helper per block, <Name>.helper.ts
    ├── services/  # one folder per domain: service, adapter, the domain's types and constants (ADR 0006); one helper per block, <name>Source.helper.ts
    ├── stores/  # app state slices, each through createAppStore
    ├── templates/  # what a screen renders at its root, on its @app/ui-contracts contract (decision 0004); one helper per block, <Name>.helper.ts
    ├── test/  # setup, test helpers, MSW and native-module mocks
    └── validation/  # zod schemas two or more screens share
```

<!-- /generated:layers/tree -->

The packages:

```
packages/
├── core/                # @app/core — agnostic domain layer (ports, errors, PII)
├── i18n/                # @app/i18n — translation catalog
├── tokens/              # @app/tokens — design tokens
└── supabase/            # @app/supabase — Supabase client factories (the opaque BackendClientType)
```

**Key rule**: folders are optional — create them only when needed. When they
exist, naming and structure are mandatory.

---

## 2. Layer Contract

| Layer           | Contents                                              | Rule                                              |
| --------------- | ----------------------------------------------------- | ------------------------------------------------- |
| Domain / Core   | Ports (IAuthGateway, IBackendClientProvider), AppError, scrubPII | No framework or vendor imports. Lives in `@app/core`. |
| Application     | Hooks that orchestrate ports, the `lib/query` hooks   | No UI framework imports in business logic         |
| Infrastructure  | Service functions, adapters, store slices             | Reach TanStack Query through `lib/query`, zustand through `createAppStore`, Supabase through its port, on web Next's router and cache through `lib/routing` and `lib/cache`, and on mobile the expo-router hooks through `lib/routing` |
| Presentation    | Components, screens, pages                            | Imports only what its layer's row of the matrix below lists; no direct data fetching |

**Dependency direction**: inward only. Domain depends on nothing. Outer layers
depend inward through ports/interfaces, never the reverse.

Inside an app's `src/`, each layer imports through `@/` only the layers its row of the layer
contract lists, and reaches its own layer only as far as its row allows; `local/layer-imports`
holds every import to this matrix, written from the contract by `pnpm docs:generate`:

<!-- generated:layers/matrix -->

| Layer | Folder | May import through `@/` | Its own layer |
| --- | --- | --- | --- |
| `app` | `src/app/` | `screens`, `providers`, `containers`, `ui`, `hooks`, `services`, `stores`, `lib`, `validation`, `helpers`, `constants` | any file of it |
| `screens` | `src/screens/` | `templates`, `containers`, `ui`, `hooks`, `services`, `stores`, `lib`, `validation`, `helpers`, `constants` | its own block only |
| `providers` | `src/providers/` | `ui`, `hooks`, `services`, `stores`, `lib`, `helpers`, `constants` | its own block only |
| `containers` | `src/components/` | `ui`, `hooks`, `services`, `stores`, `lib`, `validation`, `helpers`, `constants` | any file of it |
| `templates` | `src/templates/` | `ui`, `helpers` | any file of it |
| `ui` | `src/components/ui/` | `lib`, `helpers`, `constants` | any file of it |
| `hooks` | `src/hooks/` | `services`, `stores`, `lib`, `validation`, `helpers`, `constants` | any file of it |
| `services` | `src/services/` | `lib`, `helpers`, `constants` | its own block only |
| `stores` | `src/stores/` | `lib`, `helpers`, `constants` | none |
| `lib` | `src/lib/` | `helpers`, `constants` | any file of it |
| `validation` | `src/validation/` | `helpers`, `constants` | any file of it |
| `helpers` | `src/helpers/` | `constants` | any file of it |
| `constants` | `src/constants/` | — | any file of it |
| `test` | `src/test/` | every layer | any file of it |

<!-- /generated:layers/matrix -->

---

## 3. File Suffixes (Rule 3 of `docs/code-standards.md`)

| File type                   | Suffix + extension       | Example                      |
| --------------------------- | ------------------------ | ---------------------------- |
| Presentational component    | `Name.component.tsx`     | `ItemCard.component.tsx`     |
| Screen (container)          | `Name.screen.tsx`        | `Dashboard.screen.tsx`       |
| Custom hook                 | `useName.hook.ts`        | `useItems.hook.ts`           |
| Service (API calls)         | `name.service.ts`        | `items.service.ts`           |
| Adapter (DTO → domain)      | `Name.adapter.ts`        | `Items.adapter.ts`           |
| TypeScript types/interfaces | `Name.type.ts`           | `Item.type.ts`               |
| Constants                   | `Name.constant.ts`       | `queryKeys.constant.ts`      |
| Tailwind class constants     | `Name.style.ts`          | `ItemCard.style.ts`          |
| Helper / pure utility       | `name.helper.ts`         | `formatDate.helper.ts`       |
| Store (createAppStore)      | `name.store.ts`          | `ui.store.ts`                |
| Test file                   | `__tests__/<unit>.test.tsx` | `__tests__/ItemCard.component.test.tsx` |
| Barrel export               | `index.ts`               |                              |

---

## 4. TypeScript Naming Conventions (Rule 4)

```typescript
// Interfaces — I prefix
interface IItemCard { ... }
interface IUseItems { ... }

// Type aliases — Type suffix
type ItemRowType = { ... }
type StatusType = 'active' | 'inactive'

// Enums — Enum suffix, UPPER_SNAKE_CASE members
enum ItemStatusEnum {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
}

// Constants — ALL_CAPS, named by PURPOSE not VALUE
const MAX_RETRY_ATTEMPTS = 3   // purpose-named ✅
const NUMBER_THREE = 3         // value-named ❌
```

---

## 5. Constant Naming — Purpose Over Value

```typescript
// ❌ Value-named (banned)
const NUMBER_FIVE = 5
const COLOR_RED = '#ef4444'

// ✅ Purpose-named
const PASSWORD_MIN_LENGTH = 5
const DANGER_COLOR = '#ef4444'
```

---

## 6. Service + Adapter — Per-Domain Folder (Rule 6)

A domain lives in a dedicated PascalCase folder under `src/services/<Domain>/`, the one service
layer, whoever uses it; a screen holds no `services/` folder (`verify:pairing` fails one). The
domain owns its shapes, so no service imports a screen's `models/`, and a read derived from a
domain is a second service of that domain (the Items summary sits beside the Items list).

```
src/services/
└── Items/
    ├── items.service.ts       # one runner call per operation, returns raw DTOs
    ├── Items.adapter.ts       # pure ({ dto }) => view (no async, no I/O)
    ├── items.type.ts          # its DTO, its view model, the service params
    ├── items.constant.ts      # error descriptor + query keys (+ domain constants)
    ├── itemsSource.helper.ts  # optional: the source a service names
    ├── index.ts               # barrel: exports service + adapter ONLY
    └── __tests__/             # each unit's test, named after it
        ├── items.service.test.ts
        └── Items.adapter.test.ts
```

- The barrel (`index.ts`) exports service functions and adapter functions only.
  Never exports constants, types, or test utilities.
- External consumers import from the barrel: `import { ... } from '@/services/Items'`.
- Internal files use full alias paths: `@/services/Items/<file>` (no `../`).
- Service and adapter are **always paired**. Never create one without the other.
- A service is **one runner call**: `runQuery({ error, query })` for a source that answers
  `{ data, error }`, `runCall({ call })` for a port that resolves or rejects, both from
  `@app/core`, each handed a function that starts the work (`query: () => answerItems(params)`),
  never its promise, so a throw before the first answer becomes an `AppError` too. It never throws, catches, builds an error or branches on `error`
  (`local/service-calls-runner`). Its error descriptor, `{ code, messageKey } as const satisfies
  RunQueryErrorDescriptorType`, lives in `<domain>.constant.ts`.
- The adapter is pure and a hook hands it to the wrapper as the `adapter` option; nothing calls
  it by hand (`local/adapter-only-in-wrapper`).

Data flow: `View → Hook → useAppQuery / useAppMutation → Service → runQuery | runCall → Source`,
with the adapter as the wrapper's `adapter` option
(`docs/decisions/0006-data-access-layering.md`).

---

## 7. Import Policy — Alias Only (Rule 2)

```typescript
// ❌ Relative imports (banned outside barrel index.ts)
import { Item } from '../../domain/Item.type'

// ✅ Alias imports
import { IAuthGateway } from '@app/core'          // workspace package
import { ItemCard } from '@/components/ui/ItemCard' // app-local alias
import { getItems } from '@/services/Items'     // domain barrel
```

Available aliases:

<!-- region web-next -->

- `@/*` → `src/*` inside the web app (`apps/web/src`)

<!-- endregion web-next -->

<!-- region mobile-expo -->

- `@/*` → `src/*` inside the mobile app (`apps/mobile/src`)

<!-- endregion mobile-expo -->

- `@app/*` → workspace packages (`@app/core`, `@app/tokens`, `@app/i18n`, etc.)
- `#src/*` → `src/*` of the package that holds the file, for a package's own sources

Exception: an app's `index.ts` barrel may re-export its block's files by `./`. A
package barrel re-exports through `#src/*`, like every other package source.

---

## 8. Arrow Functions Only (Rule 1)

No `function` keyword anywhere — arrow expressions only.

```typescript
// ❌
function formatDate(iso: string): string { ... }
export function ItemCard({ label }: IItemCard) { ... }

// ✅
const formatDate = ({ iso }: IFormatDate): string => { ... }
export const ItemCard = ({ label }: IItemCard) => { ... }
```

---

## 9. Single-Object Parameters (Rule 5)

Every function, hook, service, and component takes one object argument.

```typescript
// ❌
const useItems = (limit: number, search: string) => { ... }

// ✅
const useItems = ({ limit, search }: IUseItems) => { ... }
```

A positional parameter stays only where another API dictates it: the callback of an array, promise
or event method, a JSX attribute, a function typed by or handed to a package's export (an MSW
handler), a type predicate or a setter, or an export a framework reads from its route file. The
whole list is in [§5](../../../docs/code-standards.md#5-single-object-parameters). A callback of our
own wrapper is ours: `onSuccess: ({ params, result }) => …`.

---

## 9a. Recipes of the Hardening Rules

Each rule reports at `error` in every file, tests and the root tooling
included. Write the shape on the left the first time; the recipe shows it
wrong and right for each kind of finding.

| Write                                                                | Rule                                      | Recipe |
| -------------------------------------------------------------------- | ----------------------------------------- | ------ |
| A `const` bound once, an array method for a loop, a `reduce` that awaits the step before it for awaits in sequence (`runSequentially` in tests and tooling) | `local/no-let`, `local/no-loop` | [§1.1](../../../docs/code-standards.md#11-es6-over-es5) |
| Every type in `*.type.ts`, every fixed value in `*.constant.ts`      | `local/type-placement`, `local/constant-placement` | [§3.1](../../../docs/code-standards.md#31-type-placement) |
| `ALL_CAPS` for a fixed value, camelCase for one made at run time     | `local/constant-case`                     | [§4](../../../docs/code-standards.md#4-typescript-naming-conventions) |
| One destructured object, even for one parameter                      | `local/single-object-params`              | [§5](../../../docs/code-standards.md#5-single-object-parameters) |
| A `test.each` title that names its row                               | `local/test-each-title`                   | [§9](../../../docs/code-standards.md#9-tests--test--semantic-queries) |
| Every prop by its name, never a spread                               | `local/no-jsx-spread`                     | [§11](../../../docs/code-standards.md#11-no-jsx-prop-spreading) |
| The shape a check asks for, never a comment or an option that silences it | `local/no-inline-directive`, `verify:no-force` | [§20](../../../docs/code-standards.md#20-lint-severity-ratchet) |

## 9b. Recipes of the Literal Family

These rules report at `error` in the source under `src/` of every app and package, tests aside.
Each report names the file its literal goes to; the rule is §7 of the code standards, and the
recipes, every kind wrong and right, are in `docs/literal-recipes.md`, read when a report sends
you there.

| Write                                                                | Rule                                      | Recipe |
| -------------------------------------------------------------------- | ----------------------------------------- | ------ |
| A string or a number read by name from its constant file, never written in place | `local/no-magic-value` | [no-magic-value](../../../docs/literal-recipes.md#no-magic-value) |
| A colour read from its token, a palette colour as a token utility, a size as a scale step | `local/style-token-values` | [style-token-values](../../../docs/literal-recipes.md#style-token-values) |
| Copy read from the catalogs through the translator, `t({ key })`, never written in a view | `local/no-ui-literal` | [no-ui-literal](../../../docs/literal-recipes.md#no-ui-literal) |
| A catalog key under the block that owns its text, named by a file, cased as its place takes | `pnpm verify:i18n-keys` | [verify-i18n-keys](../../../docs/literal-recipes.md#verify-i18n-keys) |

Check one file before the full gate: `pnpm exec eslint <path>` from the
repository root, and `pnpm verify:no-force --path <path>` for a script, a
config, a workflow or a doc.

---

## 10. Tailwind Classes in Constants (no inline class strings)

```typescript
// ❌ Inline class soup in JSX
<div className="flex items-center gap-3 py-3 border-t">

// ✅ Named constants in *.style.ts
// ItemCard.style.ts
export const ITEM_CARD = {
  CONTAINER: 'flex items-center gap-3 py-3',
  DIVIDER: 'border-t border-divider first:border-t-0',
  AVATAR: 'flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-surface',
} as const

// In component
import { ITEM_CARD } from '@/components/ItemCard/ItemCard.style'
<div className={`${ITEM_CARD.CONTAINER} ${ITEM_CARD.DIVIDER}`}>
```

Constants describe purpose: `CONTAINER`, `AVATAR` — not `FLEX_ROW`, `ROUNDED`.

### 10b. Styling lives in the components (LAW)

<!-- region design-tokens -->

| Layer                                               | Its style files hold                                   | Held by                      |
| --------------------------------------------------- | ------------------------------------------------------ | ---------------------------- |
| `components/ui/**`, a screen's own `components/**`  | The look: colour, type, border, radius, shadow, states | `local/style-token-values`   |
| A screen, a route entry, `components/<Name>/`       | Positioning only                                       | `local/style-positions-only` |
| `helpers/layout.style.ts`                           | The shared positioning classes                         | `local/style-positions-only` |
| `packages/tokens/src/tokens.constant.ts`            | Every value, the one source                            | `verify:theme-sync`          |

**Adding a token.** Write the value in `packages/tokens/src/tokens.constant.ts`, run
`pnpm --filter @app/tokens generate`, and commit the source with what it writes: `theme.css` (the
web theme), `tailwind-preset.cjs` (the NativeWind
preset), `src/themeVars.constant.ts` (the mobile theme variables) and `src/themeNames.constant.ts`
(the name of every token utility, which the web's shared `tv` registers with tailwind-merge).
Never edit those four by hand: `verify:theme-sync` fails while one differs from its regeneration. The utility is the key in
kebab case (`spacing.pillX` is `px-pill-x`); see `packages/tokens/README.md`.

<!-- endregion design-tokens -->

<!-- region design-tokens+web-next -->

The web app imports `theme.css` in `apps/web/src/app/globals.css`.

<!-- endregion design-tokens+web-next -->

Only `components/ui/**` imports a UI kit or its helpers (`tailwind-variants`, Radix,
`class-variance-authority`, `expo-linear-gradient`, `react-native-svg`): `local/ui-kit-boundary`.
The look and the kit are one replaceable layer. Text is `ui/Text`, a labelled rule `ui/Divider`, a
screen surface `ui/Screen`. A `react-native` primitive a `ui/` block is named after (`Text`,
`Modal`, `Button`, `StatusBar`) is imported only under that block, so every other file, another
block included, renders the block: `local/wrapped-import`, which reads the blocks from disk. See
`AGENTS.md` § Styling lives in the components and
`docs/code-standards.md` §22.

---

## 10a. Logic in Hooks — Views Stay Render-Only (Rule 14a)

A `*.component.tsx` / `*.screen.tsx` is **render + composition ONLY**. When a
view holds logic, that logic moves into a colocated `use{Name}.hook.ts`. The
view consumes the hook's result and stays render-only.

```
View (.component/.screen) → useName.hook.ts → Service → Adapter
```

A `use{Name}.hook.ts` is **REQUIRED** when the view holds LOGIC:

1. 2+ `useState`, OR a single `useState` holding derived/business/multi-value
   state (NOT a trivial boolean toggle).
2. Any `useEffect` / `useMemo` / `useCallback` / `useRef` carrying behaviour.
3. An event-handler body that branches or has 2+ statements / `await`.
4. A captured `.map` / `.filter` / `.sort` / `.reduce` derivation producing a
   NEW shape (i18n view-model mapping counts).
5. Client-side `async` / `await` / `.then` / `fetch`.

ALLOWED INLINE: pure render; ONE trivial boolean toggle `useState`; prop
pass-through handlers (`onPress={onPress}`); `.map` inline in JSX that only
renders JSX; RSC async **server** screens calling a data/use-case layer. A route
starts a server read through the domain's own service in `src/services/`, never a
loader under a screen (`app/page.tsx` starts `getItemsSummary()` of the Items
domain).

```typescript
// ❌ Logic stranded in the view
const ItemsDashboardScreen = () => {
  const [activeNav, setActiveNav] = useState('home') // business state in view
  const labels = NAV.map((n) => ({ ...n, label: t({ key: n.key }) })) // captured derivation
  // ...
}

// ✅ Logic owned by the hook; view renders the result
const ItemsDashboardScreen = () => {
  const { activeNav, items, onNavChange } = useItems()
  return <DashboardNav activeId={activeNav} onItemPress={onNavChange} />
}
```

<!-- region web-next -->

The deterministic subset is a hard ESLint gate: `local/logic-in-view` (ERROR —
2+ useState, branching handlers, captured derivations), `local/single-use-state`
(WARN — single useState guidance), `useRef`/`useEffect`/`useMemo`/`useCallback`
and client `async`/`.then` bans via `no-restricted-syntax`. `apps/web` RSC async
screens are an explicit allowlist (`RSC_ASYNC_SCREEN_OVERRIDE`). See
`docs/code-standards.md` Rule 14a.

<!-- endregion web-next -->

---

## 11. TanStack Query Wrappers

Use `useAppQuery` and `useAppMutation` from `@/lib/query`. Never call
`useQuery`/`useMutation` directly in features: only `src/lib/query/` imports TanStack Query,
and its public types are vendor-free (`local/seam-type-vendor-free`): the query client is the
opaque `AppQueryClientType`.
Both take and return the app's own types (`IAppQueryParams` → `IAppQueryResult`: `data`,
`error`, `isError`, `isFetching`, `isLoading`, `isSuccess`, `refetch`; `IAppMutationParams` →
`IAppMutationResult`: `data`, `error`, `isError`, `isPending`, `isSuccess`, `mutate`, `reset`),
and every mutation callback (`onMutate`, `onSuccess`, `onError`, `onSettled`) receives one object:
`{ params }`, `{ params, result }`, `{ error, params }`, `{ error, params, result }`.
A query takes `key`, `query`, `adapter`, `keepPreviousData`, `networkMode`, `retry` and
`staleTime`; `query: undefined` holds it until an input is known (`skipToken` inside), so there is
no `enabled`, and an id is never faked as `''` (`local/no-empty-id-fallback`). A mutation takes
`key`, `mutation`, `adapter`, `invalidates`, `gcTime`, `successMessage` and `errorMessage`, and
`useIsAppMutating({ key })` tells whether a keyed mutation runs. The app root renders
`AppQueryProvider`; a mutation refreshes a domain's keys through `invalidates`, so no hook reaches
the query client:

```typescript
const useItemList = ({ limit, search }: IUseItemList) =>
  useAppQuery({
    adapter: adaptItems,
    key: itemsQueryKeys.list({ limit, search }),
    query: () => getItems({ limit, search })
  })

const useCreateItem = () =>
  useAppMutation({
    adapter: adaptItem,
    invalidates: [itemsQueryKeys.all],
    key: ITEMS_MUTATION_KEYS.create,
    mutation: ({ ...payload }: ICreateItemPayload) => createItem(payload)
  })
```

A failed query queues no toast (`docs/code-standards.md` § 19): the screen reads
`isError` and renders `ErrorState`, or wraps the block in `AsyncBoundary`, with the
query's `refetch` as its retry. Only a mutation's failure is a toast.

A domain owns its query keys, in its `<domain>.constant.ts`, built with
`toQueryKey({ segments, params })` from `@/lib/query/queryKey.helper`. Its segments are members
of `QueryKeySegmentEnum` (`@/lib/query/queryKeys.type.ts`, the registry of words), never
inline strings. When a query fails, the query client reports its key through `sanitizeQueryKey`
from `@app/core`, which keeps only the values of that enum: an id, a search text or a
hand-written segment missing from the enum shows up as `[redacted]`. Never pass a live key
through `sanitizeQueryKey` yourself: every item would share one cache entry.

Put every dynamic value of a key, an id, a search text or a filter, in one trailing
params object, never as a bare segment: `sanitizeQueryKey` redacts the object whole. The
domain's `all` key stays the prefix of each of its keys, so invalidating it reaches them all.

A key holds every value its `query` reads, so two queries that read different values
never share a cache entry: the items list is keyed by
`itemsQueryKeys.list({ limit, search })`, because `getItems` reads both.

A test of a hook or a screen that runs queries wraps it in `createQueryWrapper()` and reads
its client from `createTestQueryClient()`, both of `@/test/query.helper`.

---

## 12. Store State

Use a store for cross-feature UI state, created through `createAppStore` of
`src/lib/store/createAppStore.helper.ts`, the only file that imports zustand. The query cache,
through `lib/query`, owns all async/server state. Context is only for framework-required
providers (theme, auth session).

```typescript
// src/stores/ui.store.ts; IUiState lives in src/constants/ui.type.ts
import type { IUiState } from '@/constants/ui.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'

export const selectSidebarCollapsed = ({
  state
}: {
  state: IUiState
}): boolean => state.sidebarCollapsed

export const useUiStore = createAppStore<IUiState>({
  initializer: ({ set }) => ({
    setSidebarCollapsed({ collapsed }) {
      set({ sidebarCollapsed: collapsed })
    },
    sidebarCollapsed: false
  })
})
```

Consumers subscribe to one selector at a time: `useUiStore({ select: selectSidebarCollapsed })`. An
object of several fields goes through `useUiStore.useShallow({ select })`, the same object while
they are unchanged.
`persist: { name, partialize }` keeps fields in local storage on the web and through
`keyValueStorage` on mobile.

---

## 13. @app/core — Agnostic Domain Layer

The `@app/core` package holds everything that must stay framework-agnostic:

```typescript
// Ports — define the contract, not the implementation
import type { IAuthGateway } from '@app/core'
import type { IBackendClientProvider } from '@app/core'

// Error handling and the runners a service calls
import { AppError, runCall, runQuery } from '@app/core'

// PII scrubbing (before any logging; the query client sanitizes failed keys)
import { scrubPII, PII_KEYS, sanitizeQueryKey } from '@app/core'
```

- Vendor SDKs (Supabase, etc.) are accessed only through these ports.
  Never import a vendor SDK directly in a feature or hook.
- Which file may import which package is `.agents/contracts/dependencies.json`: every package's
  category and seam, held by `local/dependency-seam` (`docs/code-standards.md` §23).
- `IBackendClientProvider` is the port for the database client, whose client is the opaque
  `BackendClientType` of `@app/supabase`: only that package's adapters unwrap it, so no app type
  names the vendor's client. `IAuthGateway` is the port for authentication, which each app serves
  from `src/lib/auth/authGateway.adapter.ts`, its backend-neutral seam: it lists the gateway a
  backend adapter builds (`src/lib/supabase/authGateway.adapter.ts` for Supabase) in that
  backend's region, or serves a no-op gateway when the project keeps none.
- `runQuery` / `runCall` are what a service calls: they return the data or throw the `AppError`
  the service's descriptor names (`buildServiceError` is what they use inside for a rejection).
  A service never builds an error itself.

---

## 14. Prettier Contract (Rule 13)

```json
{
  "semi": false,
  "singleQuote": true,
  "printWidth": 75,
  "tabWidth": 2,
  "trailingComma": "none"
}
```

No semicolons. Single quotes. 75-character print width. Prettier formats code
and JSON, never Markdown (`.prettierignore` lists `*.md`): align a Markdown
table by hand when you edit it.

---

## 15. i18n

UI copy goes through `@app/i18n`. Never hardcode user-facing strings as
inline literals. Define keys in the translation catalog; read them through
the app's translator, `useAppTranslator()` of
`@/lib/i18n/useAppTranslator.hook` (`getAppTranslator()` in a web server
component), with full keys and one object: `t({ key: 'screens.ItemsDashboard.title' })`. It is the same
`IAppTranslator` in both apps; never import next-intl or react-i18next.

A key hangs from the block that owns its text: its layer, its block, and the child block
that holds it (`ui.<Block>.<name>`, `screens.<Screen>.components.<Component>.<name>`); text two
or more blocks share goes under `helper`, and the product's name under `brand`.
`pnpm verify:i18n-keys` names the path a misplaced key moves to, and `pnpm i18n:move-key` moves
it in every catalog and at every reader.

---

## 16. Web vs Mobile

| Concern       | Web (Next.js App Router) | Mobile (Expo Router)               |
| ------------- | ------------------------ | ---------------------------------- |
| Routing       | `app/` directory         | `app/` directory                   |
| Styling       | Tailwind + `*.style.ts`  | NativeWind or StyleSheet + `*.style.ts`  |
| Nav hook      | `useAppRouter` of `lib/routing` (over next/navigation) | the app's own hook of `lib/routing`, the one importer of the expo-router hooks and `router` (`local/wrapped-import`); none yet |
| State/query   | `createAppStore` + `lib/query` (zustand + TanStack Query) | Same, persisting through `keyValueStorage` |
| `'use client'`| Required for hooks/interactivity | Not applicable             |

All business logic in hooks and services is framework-agnostic.

---

## Audit counterpart

Use `fractal-verify` to audit the structure of a specific screen or component
block. Use `validate-all` for a full post-generation harness (standards,
tests, security, a11y).
