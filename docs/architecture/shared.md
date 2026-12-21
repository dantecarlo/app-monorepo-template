# Monorepo architecture — shared foundation (general)

> **Governs:** `.agents/contracts/dependencies.json`, `packages/core/src`, `pnpm-workspace.yaml`, `turbo.json`
> **Verified against the code:** 2026-12-19 at `74bde380`

> The cross-platform doc. Per-platform detail: [mobile.md](mobile.md) (Expo) and
> [web.md](web.md) (Next.js). Binding code rules: [../code-standards.md](../code-standards.md).

## 1. Workspace layout

```
app/                              # pnpm workspaces + Turborepo
├── apps/
│   ├── mobile/   # Expo (React Native) — see mobile.md
│   └── web/      # Next.js 16 (App Router) — see web.md
└── packages/                     # SHARED, framework-agnostic only
    ├── tokens/    # design tokens (colors/spacing/type) + tailwind preset — VALUES, no components
    ├── core/      # domain/app logic: AppError, scrubPII, shared types/contracts (no React/RN/DOM)
    ├── i18n/      # shared ICU catalogs (es/en) + locale constants
    ├── supabase/  # Supabase clients (handed out as the opaque BackendClientType), schema types,
    │              # the auth gateway and the service-error mapper (backend adapter)
    └── cloudflare/ # Cloudflare adapters: origin guard, Turnstile, R2 and image delivery
```

## 2. The fractal, screen-centric philosophy (applies to BOTH apps)

Same shape at every level: **shared lives at the root of `src/`** (`providers`, `components`,
`templates`, `services`, `hooks`, `helpers`, `stores`, `lib`, `validation`, `constants`), each a
layer of the contract below; **screen-specific lives inside
`src/screens/<Screen>/`** (its own `components`, `hooks`, `models`, `styles`). We build **by
screen**, not by feature: take a view, build its screen, and for each thing it needs apply:

> **"Used by more than this screen?"** → yes = shared (`src/…`), no = screen-local
> (`src/screens/<S>/…`). **Services are the one exception: one service layer** — every domain
> lives in `src/services/<Domain>/` (PascalCase), whoever uses it, with its **adapter**, a
> barrel `index.ts`, its types (DTO, view model) and its constants (error descriptors, query
> keys); `verify:pairing` fails a `services/` folder under a screen. External consumers import
> from the barrel; internal files use the full alias path. **Never `fetch` in a component.**
> Data flows
> `screen → hook → useAppQuery → service → runQuery | runCall → source`, the adapter handed to
> `useAppQuery` ([ADR 0006](../decisions/0006-data-access-layering.md)).

The layers of `src/` are one list, the layer contract `.agents/contracts/architecture.json`, the
same for every app. Each layer imports through `@/` only the layers its row lists, and reaches its
own layer only as far as its row allows: `local/layer-imports` holds every import to this matrix,
and `verify:architecture` holds every folder and file of `src/` to the contract. The matrix is
written from the contract by `pnpm docs:generate`:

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

## 3. Shared vs per-app — the sharing model ("intermediate")

The deliberate middle ground: a **shared base** + **everything UI-specific separated per app**.

<!-- region design-tokens -->

| Layer                                     | Where                    | Shared? | Why                                                                                |
| ----------------------------------------- | ------------------------ | :-----: | ---------------------------------------------------------------------------------- |
| Design tokens (values)                    | `packages/tokens`        |   ✅    | Platform-agnostic values; consumed by NativeWind (mobile) + Tailwind (web) presets |
| Domain/app logic, `AppError`, contracts   | `packages/core`          |   ✅    | Pure TS, no framework                                                              |

<!-- endregion design-tokens -->

<!-- region i18n -->

| Layer                                     | Where                    | Shared? | Why                                                                                |
| ----------------------------------------- | ------------------------ | :-----: | ---------------------------------------------------------------------------------- |
| i18n catalogs (ICU JSON)                  | `packages/i18n`          |   ✅    | Same keys both apps; adapter differs (react-i18next vs next-intl)                  |
| Optional backend client + generated types | project-specific package |   ✅    | One backend contract; the client is opaque to the apps (`BackendClientType`)       |
| Test and process tooling                  | `packages/tooling`       |   ✅    | Plain ESM every workspace imports by name: Vitest base, shuffled order, tree kill  |
| **UI components, screens, navigation**    | `apps/<app>/src`         |   ❌    | **RN/NativeWind vs DOM/Tailwind — never shared**                                   |
| Hooks/stores/lib wiring                   | `apps/<app>/src`         |   ❌    | App-specific (Expo Router vs Next App Router)                                      |

<!-- endregion i18n -->

**Rule of thumb:** imports React/RN/DOM or a UI lib → **per-app**. Pure logic / values / contracts
→ **`packages/`**. (We never share React components across the DOM↔RN boundary.)

## 4. Cross-cutting standards (both apps)

- **i18n-first** — all user-facing strings from the shared catalogs.
- **Error-handling DoD** — every screen handles loading/empty/error + boundary; PII scrubbed.
- **Code standards** — arrow-only, alias imports, suffixes, naming, single-object params
  ([code-standards.md](../code-standards.md)), enforced by ESLint/Prettier/Husky. One ESLint
  config applies every shared rule set to `apps/*` and `packages/*` by pattern, and each
  framework's rules to the apps that declare it, so a new app inherits them all
  ([code-standards.md §24](../code-standards.md#24-one-rule-set-for-every-app-and-package)).
- **Every library behind an adapter** — a package outside the core stack is imported only
  inside the seam `.agents/contracts/dependencies.json` names for it: a `ui/` block for a UI kit,
  a `src/lib/<name>/` wrapper for an infrastructure library, a port and its `*.adapter.ts` for a
  vendor SDK. `local/dependency-seam`, `local/wrapped-import` and `pnpm verify:dependency-seams`
  hold it, a test mocks the project module, and the `lib` skill wraps a new library
  ([ADR 0002](../decisions/0002-every-library-behind-an-adapter.md),
  [code-standards.md §23](../code-standards.md#23-every-library-behind-its-seam)).
- **Imports inside a package** — a package's sources reach each other through the `#src/` key
  of its `package.json` `"imports"`, never `@/` (it resolves in the consuming app) or a relative
  path ([code-standards.md §2](../code-standards.md#2-imports--alias-only-never-relative)).
- **Validation gate** — nothing is done until `pnpm validate` + the grouped validators are green.

### Ports and adapter seam

The adapter seam is the single most important architectural constraint:

- `packages/core/src` — domain and application layers; zero framework imports.

<!-- region supabase -->

- `*.adapter.ts` files in `apps/` and `packages/supabase/` — the only place
  framework or vendor SDKs may appear.

<!-- endregion supabase -->

- `*.service.ts` — defines the port interface; always paired with an adapter.

Verify the seam is intact:

```bash
rg "from 'react'|from 'next'|from '@supabase" packages/core/src \
  --type-add 'ts:*.ts' --type-add 'tsx:*.tsx' -l
```

Zero matches = seam intact.

### Host APIs in `packages/core`

`packages/core` compiles under `lib: ["ES2022"]` with **no DOM lib and no
`@types/node`**, because it must run unchanged in Node, the browser, and React
Native. That is deliberate: anything the ES language does not define — `console`,
`fetch`, `setTimeout`, `process`, `crypto` — has no type in this layer, so
reaching for it is a compile error.

**Do not fix that error by widening the package.** Adding `@types/node` hands
this layer `process` and `Buffer`; adding the DOM lib hands it `window` and
`document`. Either one lets code call APIs that do not exist in every target
runtime, and the type system stops enforcing the contract the package exists to
hold.

**Declare the dependency narrowly and locally instead.** The pattern lives in
[`packages/core/src/utils/hostConsole.helper.ts`](../../packages/core/src/utils/hostConsole.helper.ts),
its interface in `hostConsole.type.ts` beside it:

```ts
// hostConsole.type.ts
export interface IHostConsole {
  error: (...args: readonly unknown[]) => void
  warn: (...args: readonly unknown[]) => void
}
```

```ts
// hostConsole.helper.ts
import type { IHostConsole } from '#src/utils/hostConsole.type'

// Module-scoped: shadows nothing globally, so it cannot collide with the real
// console types that apps/web (DOM) and apps/mobile already carry.
declare const console: IHostConsole

export const hostConsole: IHostConsole = console
```

Three rules for a new host API:

1. Declare only the members actually used — never the whole interface.
2. Keep the declaration **module-scoped**. A `declare global` would leak into
   every consumer and collide with their real DOM or Node types.
3. Only do this for an API that genuinely exists in **every** target runtime. If
   it does not, it belongs behind a port in `packages/core/src/ports/` with a
   per-app adapter — see the observability, bot-protection, and origin-guard
   ports for the shape.

Tests spy on the seam (`vi.spyOn(hostConsole, 'error')`), not on the bare global.

## 5. Adding a new app (or new project)

Clone the per-app structure from [mobile.md](mobile.md) / [web.md](web.md), depend on the shared
`packages/*`, and inherit the standards from the template. The shared
base travels; each app keeps its own UI/screens.
