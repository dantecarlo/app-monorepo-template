# Web architecture — Next.js 16 App Router (fractal, screen-centric)

> **Governs:** `apps/web/src/lib`, `apps/web/src/services`, `apps/web/src/stores`, `apps/web/src/components/ui`

<!-- region design-tokens -->
> **Governs:** `packages/tokens/src`, `packages/tokens/scripts`

<!-- endregion design-tokens -->
> **Verified against the code:** 2026-12-23 at `01030b05`

> Same **fractal screen-centric** philosophy as [mobile.md](mobile.md); the difference is the
> **routing layer** (Next App Router + RSC instead of Expo Router) and the **UI stack**
> (DOM + Tailwind CSS 4 instead of RN/NativeWind). General model: [shared.md](shared.md). Code
> rules: [../code-standards.md](../code-standards.md).

## 1. Philosophy

Identical to mobile: **shared at the root of `src/`**, **screen-specific inside
`src/screens/<Screen>/`**, build **by screen**, decision rule "used by >1 screen? → shared". The
only differences from mobile are the routing layer and the UI primitives.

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

- **The app root**: `next.config.ts`, which applies every `next-<capability>.config.ts` beside
  it, and `postcss.config.mjs`.
- **The root of `src/`**: `middleware.ts`, the origin lock (the originGuard adapter), the one
  root file the contract names.
- **`app/`**: routing only (RSC). `layout.tsx` is the root layout (fonts, the no-flash theme
  script, `ThemeProvider` and the providers); `providers.tsx`, `AuthProviders.tsx` and
  `LocaleProviders.tsx` wire `AppI18nProvider`, `AppQueryProvider`, `AuthProvider` and the
  Toast; `error.tsx` and `global-error.tsx` are the segment and root-layout boundaries;
  `globals.css` imports the generated `@app/tokens/theme.css`; `fonts/` holds Inter and
  Montserrat with their OFL texts; `api/turnstile/verify/route.ts` checks a Turnstile token;
  `layout.constant.ts` holds the root layout's site URL, title template and colour scheme; every
  other entry is a route that renders one screen.
- **`providers/`**: `AuthProvider` and `ThemeProvider`, the theme controller `lib/theme`
  declares, filled from the theme store.
- **`components/`**: the containers, such as `Toast`, which reads the toast store and renders
  `ui/Toast`; **`components/ui/`**: the presentational blocks, and `variants.helper.ts`, the one
  `tv` the blocks build with, its types in `variants.type.ts`.
- **`templates/`**: `ScreenTemplate`, `AuthTemplate`, `InfoTemplate` and `StatusTemplate`, each on
  its contract of `@app/ui-contracts` ([screen-templates.md](screen-templates.md)).
- **`services/`**: `Items`, with its summary, and `Auth`, sign-in through `IAuthGateway`.
- **`lib/`**: one wrapper per concern: analytics, auth, bot-protection, cache
  (`applyCachePolicy`, the one `next/cache` import), i18n (the translator over next-intl),
  image-delivery, observability, origin-guard, posthog (the one PostHog client), query (the query
  API over TanStack Query), routing (`useAppRouter`, the one `next/navigation` import), store
  (`createAppStore`, the one zustand import), supabase and theme.
- **`stores/`**: auth, theme, toast and ui; **`helpers/`**: `layout.style.ts`, positioning only,
  `joinClassNames` (`classNames.helper.ts`) and the preference cookie's format
  (`preferenceCookie.constant.ts`); **`validation/`**: the shared zod schemas; **`constants/`**: the
  state types of the auth, theme, toast and ui stores, the toast the store queues, a mutation
  raises and `ui/Toast` draws among them, how long a toast stays (`toast.constant.ts`), the
  session's statuses (`auth.constant.ts`), and the default nav item and the ui store's storage key
  (`ui.constant.ts`); **`test/`**: the setup, the test helper and the MSW mocks.

A constant one screen uses lives in `screens/<S>/<S>.constant.ts`; one two or more screens use
lives in `src/constants/`, as on mobile
([mobile.md § 3](mobile.md)).

<!-- region sentry -->

The optional `sentry` capability adds `next-sentry.config.ts`, `instrumentation.ts` and
`sentry.{client,server,edge}.config.ts` at the app root ([../observability.md](../observability.md)).

<!-- endregion sentry -->

Every folder that holds a unit keeps that unit's test in its own `__tests__/`, named after it:
`components/ui/Button/__tests__/Button.component.test.tsx`, `stores/__tests__/auth.store.test.ts`,
`app/__tests__/error.test.tsx` (Next treats a folder that starts with `_` as private, outside the
routes). `src/test/` holds the shared setup, test helper and MSW mocks
([code-standards § 9](../code-standards.md)).

A shared `src/hooks/` folder is created on first use; none ships on web today.

## 3. Routing — Next App Router (the key difference)

`src/app/` is **routing only** (RSC). A route delegates to its screen:

```tsx
// src/app/login/page.tsx  (Server Component by default)
import { LoginScreen } from '@/screens/Login'
const LoginPage = () => <LoginScreen />
export default LoginPage
```

- **RSC-first**: fetch server-side where possible; push interactivity into client
  islands marked `'use client'`. A screen renders a template at its root; server data reaches a
  client screen as a prop: `page.tsx` starts `getItemsSummary()` of the Items domain and hands its promise to the
  `ItemsSummary` part of `ItemsDashboardScreen`, which reads it with `use()` under `<Suspense>`.
- **Boundaries**: `page.tsx` wraps the screen's server-fed part in `<Suspense>`. `ui/AsyncBoundary`
  is the one renderer of a data state: a block that draws data takes one `state`, built by
  `toDataState` in the screen's hook, and renders it there, through the project's
  `LoadingSkeleton`, `EmptyState` and `ErrorState` or its own fallback per state
  (`local/data-state-contract`); without a `state` it wraps a client island as a Suspense and
  error boundary. A render crash below the root layout lands in `app/error.tsx`,
  and a crash of the root layout in `app/global-error.tsx`, which renders its own document; both
  show the `ErrorState` with a retry, and report the crash to observability once through
  `useReportBoundaryError` and `reportBoundaryError` in `src/lib/observability/`. A segment can add
  its own `error.tsx` or `loading.tsx`; none ships below the root.
- **Where an error shows** ([code-standards § 19](../code-standards.md)): a failed query queues no
  toast; the block that draws the data renders its `error` state through `AsyncBoundary`, as the
  dashboard's items list does with a Try again that refetches. A failed mutation is the toast, from its error's `messageKey`.
- **Sign-in**: a valid login submit runs the `useSignIn` mutation, which calls the auth gateway
  port through `src/services/Auth/` and replaces the route with `/`; a rejection is the mutation
  toast, never a field error. The browser gateway is `src/lib/auth/authGateway.adapter.ts`,
  shared by the auth provider and the auth service: the gateway of the backend capability the
  project keeps, which that capability lists there in its region, or a no-op gateway whose
  sign-in rejects with `NOT_CONFIGURED`. A gateway names each sign-in failure it knows as an
  `AppError` with its `auth.error` message key, so the toast says what went wrong; any other
  rejection stays generic.

<!-- region supabase -->

The `supabase` capability's gateway is `src/lib/supabase/authGateway.adapter.ts`: a no-op during
server rendering and without the Supabase settings, and otherwise a Supabase gateway that names
`INVALID_CREDENTIALS`, `EMAIL_NOT_CONFIRMED` and `RATE_LIMITED` from the Supabase Auth code, and
an unreachable Supabase as the network error.

<!-- endregion supabase -->

- **Queries and stores behind their seams**: a hook queries through
  `useAppQuery({ key, query, adapter })` and `useAppMutation({ key, mutation, adapter,
  invalidates })` of `src/lib/query/`, which take and return the app's own types: a query that
  cannot run yet is `query: undefined`, and a mutation refreshes the keys it `invalidates`. Each
  service is one `runQuery` or `runCall` of `@app/core`, and each domain builds its keys with
  `toQueryKey` in its `<domain>.constant.ts`
  ([ADR 0006](../decisions/0006-data-access-layering.md)). The providers render
  `AppQueryProvider`, which takes the opaque `AppQueryClientType`; only `src/lib/query/` imports
  TanStack Query. Every store under `src/stores/` is created through `createAppStore` of
  `src/lib/store/createAppStore.helper.ts`, the one file that imports zustand. A test that runs
  queries renders through `createQueryWrapper` of `src/test/query.helper.tsx`.
- **Navigation and the cache behind their seams**: a client block navigates through
  `useAppRouter` of `src/lib/routing/`, whose `IAppRouter` is only `push(href)`, `replace(href)`
  and `refresh()`, with an `href` the typed routes check; only `useAppRouter.hook.ts` imports
  `next/navigation`, and a test mocks `@/lib/routing` through `createRoutingDouble` of
  `src/test/routing.helper.ts`. A function under `'use cache'`, such as `getItemsSummary`, sets
  its life profile (`CACHE_LIFE`) and tags through `applyCachePolicy({ life, tags })` of
  `src/lib/cache/`, the one file that imports `next/cache`; its test mocks `@/lib/cache`.
- **Query keys**: each domain builds its keys with `toQueryKey` of
  `src/lib/query/queryKey.helper.ts`, from the `QueryKeySegmentEnum` words of
  `src/lib/query/queryKeys.type.ts`, and puts their dynamic values in one trailing params
  object (`['items', 'list', { limit, search }]`), which the error report always redacts. A key holds
  every value its query reads, so two items lists of different limits never share a cache entry.
- **Route segments**: organize by logical area (e.g. `/dashboard`, `/profile`, `/settings`) with
  server layouts. `src/middleware.ts` only enforces the origin lock today; it gates no route.

## 4. UI & i18n stack

<!-- region design-tokens -->

- **In-repo UI primitives** under `src/components/ui/` (no shadcn) + **Tailwind CSS 4**.
  `src/app/globals.css` imports `@app/tokens/theme.css`, which
  `packages/tokens/scripts/generate.mjs` writes from `packages/tokens/src/tokens.constant.ts`:
  the `--c-*` colours of both themes (flipped by `data-theme` on `<html>`), the `@theme` colour,
  font, shadow and motion variables, and the spacing, radius, font-size, layout-width, glyph and
  inset scales in `@theme inline`. The web loads no JavaScript config. A new value goes in the
  token source, then `pnpm --filter @app/tokens generate`; `pnpm verify:theme-sync` fails while
  the generated file differs from its regeneration. `globals.css` keeps by hand only what no
  `ui/` block can own (the `.glass-card` surface, the `<body>` and its aurora, the accent gradient
  and the shimmer), reading every colour, shadow, font and motion value through a generated
  variable.

<!-- endregion design-tokens -->

- **Fonts are self-hosted.** `src/app/layout.tsx` loads Inter (400 to 500) and Montserrat (400
  to 800) with `next/font/local` from `src/app/fonts/`, as `--font-inter` and `--font-montserrat`
  with `display: 'swap'`, so `next build` fetches nothing (`next/font/google` downloaded them at
  build time, and a network blip failed the build). Each family is one file: the Latin variable
  woff2 Google Fonts serves (`inter-latin.woff2`, 48 KB, and `montserrat-latin.woff2`, 36 KB),
  with its licence beside it (`inter-OFL.txt`, `montserrat-OFL.txt`). The Latin subset holds
  every letter Spanish needs (U+0000 to U+00FF). They came from Certifipago (its commit
  `70f653001`), whose files match what Google serves byte for byte. To update one, download the
  `latin` woff2 that the Google Fonts CSS for the family names, check its sha256 against a second
  download, replace the file, and keep the copyright line of its OFL text equal to the
  file's name record. `src/app/__tests__/layout.test.tsx` checks that every file the layout
  names exists and is a woff2, that both together stay under 128 KB, and that nothing loads from
  Google Fonts.
- **Styling lives in the components** (`AGENTS.md` LAW, `docs/code-standards.md` §22). A block
  under `components/ui/`, or a screen's own `components/`, owns its look; a screen, a route entry
  and a container only position, through their `*.style.ts` and `helpers/layout.style.ts`. Text
  is `ui/Text` (a variant, or a tone and a weight), a labelled rule is `ui/Divider`, and a
  screen's surface is `ui/Screen`. Every value is a token or a step of Tailwind's scale, and only
  `ui/` imports a UI kit or `tailwind-variants`. `local/style-positions-only`,
  `local/style-token-values` and `local/ui-kit-boundary` hold it. Every block builds its variants
  with the shared `tv` of `components/ui/variants.helper.ts`, which registers every token name
  with tailwind-merge from the generated `THEME_NAMES` of `@app/tokens`: of two token classes of
  one utility only the last stays (`p-sm p-lg` is `p-lg`), a token size (`text-button`) is never
  read as a colour, and a token shadow stays beside a shadow colour. A block's props name no kit
  type: its variants are unions its `*.type.ts` derives from the `as const` objects its
  `*.constant.ts` declares, whose members a call site passes, held to its `tv` config by
  `__tests__/<Block>.constant.test.ts` through `VariantUnionsType` of the helper, the one file
  that imports `tailwind-variants`. An image is `ui/Image`, the only file that imports
  `next/image`, and only the async boundary imports `react-error-boundary`; a
  test mocks those blocks, never the library.
- **i18n: `next-intl`, behind `src/lib/i18n/`**, reading the shared `@app/i18n` ICU catalogs —
  same keys and the same translator as mobile, a different runtime. A block calls
  `useAppTranslator()` (`useAppTranslator.hook.ts`), a server component awaits
  `getAppTranslator()` (`appTranslator.adapter.ts`), both the `IAppTranslator` of `@app/i18n`
  with full keys, and the client tree sits in `AppI18nProvider`, which adds the time zone. Only
  `src/lib/i18n/`, the request config and `next.config.ts` import next-intl (code-standards
  § 15). `src/lib/i18n/request.config.ts` is next-intl's request config, which the plugin loads by
  path; its resolution, `src/lib/i18n/requestConfig.helper.ts`, takes the locale from the
  `NEXT_LOCALE` cookie; there is no locale middleware and no locale segment in the URL. Every component, server
  or client, renders in that locale: the root layout keeps its document shell static (Cache
  Components blocks a route that reads a cookie outside `<Suspense>`) and renders the providers
  inside `<Suspense>` through `src/app/LocaleProviders.tsx`, which reads the request's locale and
  messages (`getAppLocale`, `getAppMessages`) and hands them to the client providers. So the routes'
  content renders per request and only the shell is prerendered. The shell writes the default
  language on `<html lang>`; `src/lib/i18n/noFlashLocale.constant.ts`, a pre-paint script beside the
  theme's, replaces it with the cookie's supported language, and the providers keep it in step
  after a switch (`useDocumentLanguage`). The language button writes the cookie and refreshes the
  router, which runs the request config again. `app/global-error.tsx`, which has no request
  config above it, reads the cookie on the client (`useCookieLanguage`). The cookie name, its
  lifetime and the time zone live in `src/lib/i18n/i18n.constant.ts`, and the reduction of a value to
  a supported language in `src/lib/i18n/locale.helper.ts`. Every user-facing string of a block is a
  catalog message, accessibility labels included; an adapter returns data, such as an item's age
  as a unit and a count, which the block words through the catalog.
- **Edge/security**: origin-lock middleware, security headers in `next.config.ts`, Turnstile on
  abuse-prone forms (see [../infrastructure.md](../infrastructure.md) for the full checklist).
- **Observability**: the composition root `src/lib/observability/observability.adapter.ts` binds
  the PostHog adapter, whose one client is `src/lib/posthog/posthogClient.adapter.ts`, the only
  file that imports `posthog-js`, by a dynamic `import()` only when PostHog may run, so the SDK
  is not among the chunks a page loads at start. The consent composition root `src/lib/observability/consent.adapter.ts` binds the
  consent API a banner calls, and `NEXT_PUBLIC_POSTHOG_CONSENT` picks PostHog's consent mode
  (see [../observability.md](../observability.md#consent)).

## 5. Differences vs mobile (quick reference)

| Concern        | Mobile (Expo)                    | Web (Next)                                       |
| -------------- | -------------------------------- | ------------------------------------------------ |
| Routing        | Expo Router `src/app/`           | Next App Router `src/app/` (RSC)                 |
| Route → screen | route file renders `<Screen/>`   | `page.tsx` renders `<Screen/>`                   |
| Navigation     | `useRouter` of expo-router       | `useAppRouter()`, behind `lib/routing`           |
| Boundaries     | per-route `ErrorBoundary` export | `error.tsx` / `global-error.tsx` / `loading.tsx` |
| UI             | React Native + NativeWind        | DOM + Tailwind CSS 4                             |
| i18n runtime   | react-i18next, behind `lib/i18n` | next-intl, behind `lib/i18n`                     |
| Translator     | `useAppTranslator()`             | `useAppTranslator()`, `getAppTranslator()` (RSC) |
| Native modules | project-specific                 | none (consumer surface)                          |

Everything else (screens fractal, shared `src/` root, services+adapters, `packages/*`) is the same.

## 6. The shipped sample

There is no `src/features/` folder; the sample code already follows the layout above.

| Unit                                                 | Where                                               |
| ---------------------------------------------------- | --------------------------------------------------- |
| Items dashboard and its screen-local components      | `screens/ItemsDashboard/`                           |
| Items summary (a part of the dashboard, fed by the route) | `screens/ItemsDashboard/components/ItemsSummary/` |
| Login form                                           | `screens/Login/`                                    |
| Items and items-summary data access                  | `src/services/Items/`                               |
| Sign-in through the auth gateway                     | `src/services/Auth/`, `screens/Login/hooks/`        |
