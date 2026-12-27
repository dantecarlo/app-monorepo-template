# Mobile architecture — Expo (fractal, screen-centric)

> **Governs:** `apps/mobile/src/lib`, `apps/mobile/src/services`, `apps/mobile/src/stores`, `apps/mobile/src/components/ui`
> **Verified against the code:** 2026-12-27 at `a8fc3e41`

> Companion docs: [shared.md](shared.md) (monorepo + what's shared vs per-app) and
> [web.md](web.md) (Next.js). Binding code rules: [../code-standards.md](../code-standards.md).

## 1. Philosophy — fractal, screen-centric

The structure is **fractal**: the _same folder shape_ repeats at every level, from the root of
`src/` down to each screen. There are two homes for everything:

- **Shared / transversal** → lives at the **root of `src/`** (`src/providers`, `src/components`,
  `src/templates`, `src/services`, `src/hooks`, `src/helpers`, `src/stores`, `src/lib`,
  `src/constants`), each a layer of `.agents/contracts/architecture.json`. Used by many screens.
- **Screen-specific** → lives **inside that screen's folder** (`src/screens/<Screen>/components`,
  `/hooks`, `/models`, `/styles`, …). Used only by that one screen.

We build **by screen** (not by feature): take a view, build its screen, and for each thing it
needs apply the **decision rule** below.

## 2. Directory layout

The `src/` tree, one line per layer with what it holds, is written from the layer contract,
`.agents/contracts/architecture.json`, by `pnpm docs:generate`, and `verify:architecture` fails
while it differs. What each layer may import: the matrix of [shared.md § 2](shared.md).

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

What this app keeps in them:

- **The app root**: `app.json`, `metro.config.js`, `babel.config.js`, `tailwind.config.js` and
  `global.css`.
- **`app/`**: Expo Router routes only, each thin and delegating to a screen. `_layout.tsx` is the
  root Stack with the providers (`AppSafeAreaProvider`, `AppQueryProvider`, `AuthProvider`), the
  Toast and the root `ErrorBoundary` export; `index.tsx` renders `ItemsDashboardScreen` and
  `login.tsx` renders `LoginScreen`.
- **`screens/<ScreenName>/`**: `<ScreenName>.screen.tsx`, its `.style.ts` and `.constant.ts` when
  needed, the `components/`, `hooks/` and `models/` only that screen uses, and its barrel
  `index.ts`.
- **`providers/`**: `AuthProvider`, the session bootstrap from the `@app/core` auth gateway, and
  `RootErrorBoundary`, the render-crash fallback: ErrorState and retry on the theme background.
- **`components/`**: the containers, such as `Toast`, which reads the toast store and renders
  `ui/Toast`; **`components/ui/`**: Button, Chip, GlassCard, AsyncBoundary, ErrorState,
  EmptyState and the other presentational blocks.
- **`templates/`**: `ScreenTemplate`, `AuthTemplate`, `InfoTemplate` and `StatusTemplate`, each on
  its contract of `@app/ui-contracts` ([screen-templates.md](screen-templates.md)).
- **`services/<Domain>/`**: one folder per domain, such as `Items/`: `<domain>.service.ts` and
  `<Domain>.adapter.ts`, `<domain>.type.ts` (its DTO, view model and params),
  `<domain>.constant.ts` (error descriptors, query keys) and the barrel `index.ts`, which
  consumers import from `@/services/<Domain>`.
- **`hooks/`**: the hooks two or more screens share, such as `useSession`; **`stores/`**: auth,
  toast and ui, through `createAppStore`.
- **`lib/`**: framework wiring: bootstrap/ (the fonts, the splash screen and the safe area the
  root boots with), i18n/ (the translator over react-i18next), observability/, posthog/, query/
  (the query API over TanStack Query), storage/ (the device key-value storage), store/
  (`createAppStore`, the one zustand import), supabase/ (the opaque client and the auth gateway)
  and theme/; routing/ is where a hook over expo-router goes, none yet.
- **`helpers/`**: the shared pure helpers and `layout.style.ts`, positioning only;
  **`validation/`**: the shared zod schemas; **`test/`**: the test helper, the setup, the MSW and
  native-module mocks.

Every folder that holds a unit keeps that unit's test in its own `__tests__/`, named after it:
`components/ui/Toast/__tests__/Toast.component.test.tsx`, `stores/__tests__/auth.store.test.ts`.
A route test sits in the `__tests__/` of its route's folder and is named after its route file as
`<route>.route.test.tsx`: `app/__tests__/layout.route.test.tsx` tests `app/_layout.tsx`. Metro's
default `resolver.blockList` keeps `__tests__/` out of the bundle
([code-standards § 9](../code-standards.md)).

`src/constants/` holds what two or more layers share: the state types of the auth, toast and ui
stores (`auth.type.ts`, `toast.type.ts`, `ui.type.ts`), the session's statuses
(`auth.constant.ts`), the navigation tabs (`ui.constant.ts`), the toast the store queues, a
mutation raises and `ui/Toast` draws among them, and how long a toast stays
(`toast.constant.ts`). It also holds the root stack's animation (`navigation.constant.ts`), which
only `app/` reads and which cannot live there, where Expo Router reads every file as a route.

## 3. The decision rule (shared vs specific)

When a screen needs something, ask **"is it used by more than this screen?"**

| Need         | Used by 1 screen               | Used by ≥2 screens                                       |
| ------------ | ------------------------------ | -------------------------------------------------------- |
| Component    | `screens/<S>/components/`      | `src/components/`                                        |
| Hook         | `screens/<S>/hooks/`           | `src/hooks/`                                             |
| Type / model | `screens/<S>/models/`          | `src/<domain>` types or `packages/core`                  |
| Service      | — (never under a screen)       | **`src/services/<Domain>/`** (the one service layer)     |
| Constants    | `screens/<S>/<S>.constant.ts`  | `src/constants/`                                         |

**Services are the one exception to the question**: every domain lives in
`src/services/<Domain>/`, the one service layer, whoever uses it, and `verify:pairing` fails a
`services/` folder under a screen. One folder per domain holds the service, its **adapter**
(`({ dto }) => view`, pure), its types (the DTO and the view model it maps), its constants (error
descriptors, query keys) and a barrel `index.ts`. Consumers import from the barrel
(`@/services/Items`). **Never `fetch` in a component** — data flows
`screen → hook → useAppQuery → service → runQuery | runCall → source`, the adapter handed to
`useAppQuery` ([ADR 0006](../decisions/0006-data-access-layering.md)). Adapters are created
**per service/shape**, not shared.

## 4. Routing

`src/app/` is the **routing layer only** (Expo Router file-based). A route file is thin and
delegates to its screen:

```tsx
// src/app/index.tsx
import { ItemsDashboardScreen } from '@/screens/ItemsDashboard'
const HomePage = () => <ItemsDashboardScreen />
export default HomePage
```

Expo Router resolves `src/app/` automatically (no root `app/`). The shipped routes are flat —
`/` and `/login` under the root `Stack` in `_layout.tsx`, with no route guard. When an area needs
shared chrome, add a route group (`(auth)`, `(tabs)`, …) with its own `_layout.tsx`. The layout
components of `expo-router` (`Stack`, `Tabs`, `Slot`, `Redirect`, `Link`) and its types are
imported directly; its hooks and its `router` only under `src/lib/routing/`
(`local/wrapped-import`), where the app's own hook over them goes, under its own types, with its
first caller: the app calls none yet. The root
`_layout.tsx` boots through `src/lib/bootstrap/` and imports project modules only: it holds the
splash screen with `holdSplashScreen` as it loads, renders nothing until `useAppBootstrap` has
loaded the faces `APP_FONTS` names (or one failed to load) and hidden the splash, and wraps its tree
in `AppSafeAreaProvider`. Only those files import `expo-splash-screen`, the font packages and, with
`ui/Screen`, `react-native-safe-area-context`, so the route's test mocks `@/lib/bootstrap/*`,
never a vendor. The auth provider receives `authGateway` of `src/lib/auth/authGateway.adapter.ts`:
the gateway of the backend capability the project keeps, which that capability lists in its region
of that file, or a no-op gateway with no session; the route's test mocks that module.

<!-- region supabase -->

The `supabase` capability's gateway is `src/lib/supabase/authGateway.adapter.ts`, a Supabase auth
gateway over the app's one client, which is the opaque `BackendClientType` of `@app/supabase`;
only `src/lib/supabase/*.adapter.ts` imports that package.

<!-- endregion supabase -->

The root `_layout.tsx` exports `RootErrorBoundary` as its `ErrorBoundary` (Expo
Router convention), so a
render crash in any route shows the `ErrorState` with a retry and is reported to observability
once, through `useReportBoundaryError` and `reportBoundaryError` in `src/lib/observability/`; a
route can export its own `ErrorBoundary`, re-exported from its screen barrel, to catch its crashes
closer. A failed query adds no toast: the block that draws the data takes one `state`, built by
`toDataState` in the screen's hook, and renders it with `ui/AsyncBoundary`, the project's
`LoadingSkeleton`, `EmptyState` or `ErrorState` or its own fallback per state
(`local/data-state-contract`), as the dashboard's items list does with a retry that refetches; a failed mutation is the toast
([code-standards § 19](../code-standards.md)). A query key holds its dynamic values in one trailing
params object (`['items', 'list', { limit, search }]`), which the error report always redacts. A
key holds every value its query reads, so two items lists of different limits never share a cache
entry. A hook queries through `useAppQuery({ key, query, adapter })` and
`useAppMutation({ key, mutation, adapter, invalidates })` of `src/lib/query/`, which take and
return the app's own types: a query that cannot run yet is `query: undefined`, and a mutation
refreshes the keys it `invalidates`. Each domain builds its keys with `toQueryKey` in its
`<domain>.constant.ts`; the root layout renders `AppQueryProvider`, which takes the opaque
`AppQueryClientType`, and only `src/lib/query/` imports TanStack Query. Every store under
`src/stores/` is created through `createAppStore` of `src/lib/store/createAppStore.helper.ts`, the
one file that imports zustand, and a persisted store keeps its fields on the device through
`keyValueStorage` of `src/lib/storage/`, as the theme and language choices do; only that adapter
imports AsyncStorage. The observability port is bound to PostHog in
`src/lib/observability/observability.adapter.ts`; its one client, `src/lib/posthog/posthogClient.adapter.ts`, is the only file that imports
`posthog-react-native` and constructs the client only when PostHog may run (in `opt-in` mode,
after a grant). The consent API a
banner calls is bound in `src/lib/observability/consent.adapter.ts`, and
`EXPO_PUBLIC_POSTHOG_CONSENT` picks PostHog's consent mode
([../observability.md](../observability.md#consent)).

## 5. Conventions

All of [../code-standards.md](../code-standards.md) applies: arrow-only, alias imports (`@/*`),
file suffixes (`.screen.tsx`/`.component.tsx`/`.hook.ts`/`.service.ts`/`.adapter.ts`/`.type.ts`/
`.style.ts`/`.constant.ts`), `I{Name}`/`{Name}Type`/`{Name}Enum`, single-object params, UI
strings via i18n, screens handle loading/empty/error states. Every user-facing string of a block
is a catalog message of the active language, accessibility labels included (the toast's dismiss
control, the busy labels of `Button`, `LoadingSkeleton` and the async boundary); an adapter
returns data, never a sentence, so the items adapter gives an item's age as a unit and a count,
which the item card words through `items.age`. A block reads its copy through
`useAppTranslator()` of `src/lib/i18n/useAppTranslator.hook.ts`, the `IAppTranslator` of
`@app/i18n` the web gives too, with full keys (`t({ key: 'items.dashboard.title' })`); only
`src/lib/i18n/` imports react-i18next, i18next, its ICU plugin, the plural rules polyfill and
expo-localization, and the language setter is `setLanguage` of `src/lib/i18n/i18n.config.ts`
(code-standards § 15). A component test reads that copy through `renderWithI18n` in
`src/test/i18n.helper.tsx`, an i18next instance on the real catalogs, or mocks
`@/lib/i18n/useAppTranslator.hook`, never react-i18next.

**Styling lives in the components** (`AGENTS.md` LAW, `docs/code-standards.md` §22). A block under
`src/components/ui/`, or a screen's own `components/`, owns its look, in NativeWind classes or a
StyleSheet built from `@app/tokens`. A screen, a route file and a container under
`src/components/<Name>/` only position: their StyleSheet entries and style props carry flex,
gap, alignment, position, size and spacing, never a colour, a font or a radius. Text is
`ui/Text`, a labelled rule `ui/Divider`, a screen's surface `ui/Screen` (the active theme's
base), a gradient `ui/Gradient`, the accent gradient `ui/AccentGradient` and the status bar
`ui/StatusBar`; every block that shows text renders `ui/Text`, which takes the block's classes
(`className`) and its `accessibilityRole`, because a `react-native` primitive a `ui/` block is
named after (`Text`, `Modal`, `Button`, `StatusBar`) is imported only under that block's folder
(`local/wrapped-import`, reading the blocks from disk), while `View`, `ScrollView`, `Pressable`
and `TextInput` stay direct; the navigator's themed background and the status bar's glyphs come from
`useRootTheme`. Only `ui/` imports a UI kit or a drawing primitive
(`expo-linear-gradient`, `react-native-svg`), and a primitive with a wrapper only through it:
`ui/Gradient` alone imports `expo-linear-gradient`, `ui/StatusBar` alone `expo-status-bar`, whose
style type, `StatusBarStyleType`, the theme seam `lib/theme/` declares beside
`useRootTheme`, and the async boundary alone
`react-error-boundary`, whose error renders `ErrorState`. `local/style-positions-only`,
`local/style-token-values` and `local/ui-kit-boundary` hold it; a number in a StyleSheet is not
read.

**Tokens and the light theme.** The light theme reaches the whole app from the root. The root
layout wraps the routes in a view carrying `THEME_VARS[active]` through NativeWind's `vars()`
(`useRootTheme`), so every NativeWind colour class follows the theme: the preset
(`@app/tokens/tailwind-preset.cjs`, which `tailwind.config.js` loads) writes each themed colour
as `var(--c-<name>)` and each shared colour as its literal. A StyleSheet that paints a themed
colour is built once per theme with `createThemedStyles` (or `createThemedValues` for a colour
map) from `src/lib/theme/`, and the block reads the active one through `useThemedStyles`; a view
that reads a colour inline takes the palette from `useThemeTokens`. `applyTheme` of
`src/lib/theme/colorScheme.adapter.ts` applies a theme to the live scheme without storing it; the
theme config applies the start-up and the chosen theme through it, and a block's or a route's test
switches the theme through it, never through nativewind. A module-level StyleSheet over
the static `COLORS` stays dark, and `createThemedStyles.helper.test.ts` fails on one. `SPACING`,
`RADIUS`, `FONT_SIZE` and the shared colours are read from `@app/tokens` directly. A new value goes
in the token source, then `pnpm --filter @app/tokens generate`; never edit a generated file
(`pnpm verify:theme-sync`).

## 6. The shipped sample

There is no `src/features/` folder; the sample code already follows the layout above.

| Unit                                                                              | Where                                                      |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Items dashboard and its five screen-local components (`ItemCard`, `StatsCard`, …) | `screens/ItemsDashboard/`                                  |
| Login form                                                                        | `screens/Login/`                                           |
| Items data access                                                                 | `src/services/Items/`                                      |
| Session state                                                                     | `src/hooks/useSession.hook.ts`, `src/stores/auth.store.ts` |

## What an optional capability adds

Each capability below adds files to the app; its region here goes with its prune, and this
doc with the `mobile-expo` prune.

<!-- region supabase -->

The `supabase` capability adds the app's wiring of `@app/supabase`:

| Thing                         | Path                                                                            | Suffix           | What it holds                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase client wiring        | `apps/mobile/src/lib/supabase/client.adapter.ts`                                | `.adapter.ts`    | App-local client adapter over `@app/supabase`; the client is the opaque `BackendClientType`                                                                                                                                                                                                                                                       |
| Auth gateway wiring (mobile)  | `apps/mobile/src/lib/supabase/authGateway.adapter.ts`                           | `.adapter.ts`    | The Supabase auth gateway over the app's client, which lib/auth lists |

<!-- endregion supabase -->

<!-- region sentry -->

The optional `sentry` capability adds its adapter beside the observability root:

| Thing                   | Path                                                                     | Suffix        | What it holds                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------ | ------------- | -------------------------------------------------------------------------------------------------------------------- |
| Sentry adapter (mobile) | `apps/mobile/src/lib/observability/createSentryObservability.adapter.ts` | `.adapter.ts` | `IObservabilityPort` over `@sentry/react-native`; module-scope init; scrubPII; no-ops without EXPO_PUBLIC_SENTRY_DSN |

<!-- endregion sentry -->
