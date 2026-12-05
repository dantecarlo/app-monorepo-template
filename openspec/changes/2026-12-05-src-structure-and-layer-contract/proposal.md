# Proposal: the target `src/` structure of every app, and the one layer contract that holds it

> **Status:** open

## Why

The layers of an app's `src/` are written down in five places that are not the same list: the hand
trees of `docs/architecture/web.md` and `docs/architecture/mobile.md`, the tree of the `arch`
skill, the constants of `scripts/verify-structure.mjs`, and the folder names inside the lint rules.
No check reads them as one. `verify:structure` checks only the screen and component blocks, and
nothing reads which layer may import which, so a ui block can import a store and the gate stays
green. Templates and root providers sit inside `components/` beside the containers, and the web app
keeps its next-intl files in `src/i18n/` beside `src/lib/i18n/`.

Measured over the `@/` imports of every non-test source file of both apps, on `main` at `76e26ac`
and on the head of the data-layer pull request (#106, `30d28d8`) that merges first, against the
matrix below: five places break it on #106's head (they are listed with their fix under
Decisions, D7). Three of them #106 leaves to this change by name: "the summary loader under a
screen component (`loadItemsSummary.service.ts`) and lib/query importing the toast store".

The owner's words, verbatim:

- 2026-11-30 (translated from Spanish), on taking a screen structure from another project: "That
  has to be analysed well, because I do not want its cell system, molecules, etc., but that it
  fits with what we have" (recorded in `docs/decisions/0004-screens-are-templates.md`).
- 2026-12-03 (translated from Spanish), checked against the target source structure where
  `src/services/<Domain>/` is the one service layer and a service imports only lib and helpers:
  "I approve it" (recorded in ADR 0006 of #106).
- 2026-12-03 (translated from Spanish), approving stage 4.2 of `docs/INIT_AND_HARNESS_PLAN.md`
  with the target `src/` structure and its layer contract: "I approve it all, and also start the
  services work and the rest the Arquitecto has been advancing, so we leave a solid base".

The decision the owner approved that day, as the template's main session relayed it to this
session on 2026-12-05: the target tree below in both apps, not Atomic Design but fractal, each
thing in its place; one contract, `.agents/contracts/layers.json`, read by a new lint rule
`local/layer-imports` at `error`, by `verify:structure`, by the generated doc trees, by the `arch`,
`fractal-verify`, `component`, `screen` and `modify` skills and by a new validator group
G-architecture of `validate-all`; every rule ending in a lint rule or a gate, or in review with a
written reason; decision 0004 and the screen-templates part of the LAW "Look in `ui/` before
creating a component" kept true through the move, with the lint rules that name
`src/components/templates/` updated in the same change.

## What changes

1. **The target tree, in `apps/web/src` and `apps/mobile/src`:**

   ```text
   src/
   ├── app/                  routes only; each renders one screen (Next App Router, Expo Router)
   ├── screens/<Screen>/     <Screen>.screen.tsx + index.ts; components/, hooks/, models/ of that screen only
   ├── templates/<Name>/     what a screen renders at its root, on its @app/ui-contracts contract (decision 0004)
   ├── components/
   │   ├── ui/<Block>/       the look and the kit: presentational blocks
   │   └── <Container>/      renders a ui block and adds what the block must not know: data, domain, router
   ├── providers/<Name>/     root wiring, entry <Name>.provider.tsx: AuthProvider, ThemeProvider, RootErrorBoundary
   ├── hooks/                hooks two or more screens share
   ├── services/<Domain>/    service + adapter + the domain's types and constants (ADR 0006 of #106)
   ├── stores/               app state slices, each through createAppStore
   ├── lib/<name>/           one wrapper per vendor or framework concern; its vendor provider stays here
   ├── validation/           zod schemas two or more screens share
   ├── helpers/              pure helpers and layout.style.ts
   └── test/                 setup, test helpers, MSW and native-module mocks
   ```

   The web app keeps `src/middleware.ts`, where Next.js loads it. The moves: `components/templates/*`
   to `templates/` (both apps); `components/AuthProvider` (both), `components/ThemeProvider` (web)
   and `components/RootErrorBoundary` (mobile) to `providers/`, each entry renamed
   `<Name>.provider.tsx`; web `src/i18n/*` into `src/lib/i18n/`, its request config loaded by the
   new path from `apps/web/next.config.ts`. Every test moves with its unit.

2. **The layer contract, `.agents/contracts/layers.json`**: per layer its id, its folder, one line
   of what it holds, its block shape (entry file, barrel, folder casing, the child folders and the
   file suffixes it allows), the layers it may import, how far it may import its own layer, and
   what no rule reads, for review. It is the one layer list; every reader below takes it from
   there.

3. **The import matrix** (the importing layer's row lists what it may import through `@/`;
   every row only imports layers further down the table, `test` aside, so it has no cycle):

   | Layer        | Folder                  | May import                                                                                   | Its own layer                         |
   | ------------ | ----------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------- |
   | `app`        | `app/`                  | screens, providers, containers, ui, hooks, services, stores, lib, validation, helpers        | any route file                        |
   | `screens`    | `screens/<Screen>/`     | templates, containers, ui, hooks, services, stores, lib, validation, helpers                 | its own screen only                   |
   | `providers`  | `providers/<Name>/`     | ui, hooks, services, stores, lib, helpers                                                    | its own provider only                 |
   | `containers` | `components/<Name>/`    | ui, hooks, services, stores, lib, validation, helpers                                        | any container                         |
   | `templates`  | `templates/<Name>/`     | ui, helpers                                                                                  | another template by its barrel        |
   | `ui`         | `components/ui/<Block>/`| lib, helpers                                                                                 | any ui block                          |
   | `hooks`      | `hooks/`                | services, stores, lib, validation, helpers                                                   | any hook                              |
   | `services`   | `services/<Domain>/`    | lib, helpers                                                                                 | its own domain only                   |
   | `stores`     | `stores/`               | lib, helpers                                                                                 | none                                  |
   | `lib`        | `lib/<name>/`           | helpers                                                                                      | any lib folder                        |
   | `validation` | `validation/`           | helpers                                                                                      | any                                   |
   | `helpers`    | `helpers/`              | nothing                                                                                      | any                                   |
   | `test`       | `test/`                 | every layer                                                                                  | any                                   |

   `src/middleware.ts` may import lib and helpers. A screen file is further held to templates by
   `local/screen-imports-templates`, and a template to its ui blocks, `react`, its contract and the
   layout by `local/template-imports-ui` (decision 0004); the matrix is the coarse rule and those
   two the fine ones.

4. **`local/layer-imports`** at `error` on `apps/*/src/**`, every app by pattern, reading the
   contract: every `@/` specifier of a non-test file, a static import, a re-export, a side-effect
   import, an `import()` and a type-only import alike, against the row of the importing file's
   layer and its own-layer scope.

5. **`verify:structure` reads the contract** and becomes the one structure gate: it refuses a
   folder under `src/` no layer names, a block without its entry or barrel or with the wrong
   casing, a child folder its block does not allow, and a file whose suffix its layer does not
   allow. Its new companion `verify:structure:test` is a step of the gate.

6. **The suffix `.provider.tsx`**, the entry of a providers block, judged as a view the way
   `.component.tsx` is: the suffix list, `local/suffix-contract`, `local/logic-in-view`, the fetch
   and async-view bans, and `verify:tests`.

7. **The generated docs**: a `layers` generator in `scripts/docs-generators/` writes, from the
   contract alone, the `src/` tree into `docs/architecture/web.md`, `docs/architecture/mobile.md`
   and the `arch` skill, and the import matrix into `docs/architecture/shared.md` and the `arch`
   skill; `docs:generate:check` fails a stale one.

8. **The skills**: `arch`, `fractal-verify`, `component`, `screen` and `modify` cite the contract as
   where a new file's layer, folder and imports come from; `validate-all` and the `validator`
   agent gain the group G-architecture, which judges what the contract's review notes name.

9. **The docs**: ADR 0007 records the layer contract; the LAW "Look in `ui/`" in `AGENTS.md` names
   `src/templates/` instead of `src/components/templates/`, nothing else in it changes, and one
   line of its Conventions names the contract; `docs/code-standards.md` § 0, § 3, § 12 and § 21
   (one row per rule of the table in D13); `docs/architecture/*.md`; `docs/harness.md`; the maps;
   `README.md`; stage 4.2 and decision 32 of `docs/INIT_AND_HARNESS_PLAN.md`; and
   `openspec/README.md`, which lists the new spec.

## Decisions

Each is the session's, taken inside what the owner approved; the owner's review of this commit
confirms or changes it.

- **D1 — Not a second gate.** Decision 32 of `docs/INIT_AND_HARNESS_PLAN.md` names an
  architecture contract (a file never created) and a `verify:architecture` run in pre-commit; the
  owner's decision of 2026-12-03 names `.agents/contracts/layers.json` and `verify:structure`. The newer
  words win: `verify:structure` reads the contract and no `verify:architecture` is added; the plan's
  decision 32 and stage 4.2 row are updated to say so.
- **D2 — The matrix above**, a directed graph with no cycle that `verify:structure` refuses to
  accept with one. Rationale per row: a route is the composition root, so it may bind stores and
  services; a service imports only lib and helpers (the owner, 2026-12-03); a ui block knows only
  the kit, its sibling blocks and the vendor seams of `lib/` (copy, theme, routing), never app
  state.
- **D3 — What the rule judges.** Every `@/` specifier, type-only ones included: a type couples two
  layers as a value does. A file under `__tests__/` is not judged, as the screen-template rules do
  not judge one: a test mocks what its unit reaches, transitively included. Package imports stay
  with `local/dependency-seam`; a relative import is already refused by the alias rule.
- **D4 — Own-layer scope.** A screen, a service domain and a provider import only their own
  block; a store imports no other store (a hook combines them); every other layer may import
  across its blocks; a template reaches another only by its barrel, which `local/template-imports-ui`
  already holds.
- **D5 — The block shapes.** Entries: `<Name>.screen.tsx` (screens), `<Name>.component.tsx`
  (templates, ui blocks, containers and a screen's own components), `<Name>.provider.tsx`
  (providers), `index.ts` and the service and adapter pair (services, `verify:pairing`). A barrel
  `index.ts` in every block. PascalCase block folders, kebab-case `lib/<name>/`. Child folders:
  a screen's `components/`, `hooks/`, `models/`; a template's `hooks/`, `models/`; none elsewhere
  but `__tests__/`; `app/` and `test/` are free. Suffixes per layer, `app/` and `test/` aside,
  since a route or a mock takes its framework's file name.
- **D6 — Every provider in `providers/` takes `.provider.tsx`**, `RootErrorBoundary` included: it
  is Expo Router's root error fallback rather than a context provider, but the owner placed it
  among the providers and a layer has one entry suffix. The vendor providers of `lib/` are Q1.
- **D7 — The five measured breaks and their fixes**, each built test first:
  1. `ui/Toast` imports `@/stores/toast.store` (both apps): `ui/Toast` renders the toasts and the
     dismiss it is given, and a container `components/Toast/` reads the store and renders it;
     the root renders the container. This is the one shape the LAW allows a same-named component
     outside `ui/`.
  2. `lib/query/useAppMutation.hook.ts` imports `@/stores/toast.store` (both apps): the mutation
     hands its toast to a notifier the root gives `AppQueryProvider`, bound there to the toast
     store, so lib imports no store (WEB-100, MOBILE-94).
  3. Mobile `lib/theme/useRootTheme.type.ts` imports `StatusBarStyleType` from `ui/StatusBar`: the
     union is declared by the theme seam beside `useRootTheme`, which derives it, and `ui/StatusBar`
     takes it from there (MOBILE-72).
  4. Web `ui/ThemeToggle` imports `useTheme` from `components/ThemeProvider/`, which reads the
     theme store: `lib/theme/` declares the theme controller's context and its `useTheme`, and
     `providers/ThemeProvider` fills that context from the theme store; the ui block reads only
     `lib/theme`, as mobile's already does. Rejected: letting `ui` import `hooks/`, which would let
     a ui block reach a store or a query through a hook.
  5. Web `screens/ItemsDashboard/components/ItemsSummary/loadItemsSummary.service.ts`, a
     `.service.ts` outside `services/` that only calls the Items domain's summary service: removed;
     the home route calls that service, as the matrix lets a route do.
- **D8 — The rules that name a moved folder.** `local/screen-imports-templates` and
  `local/template-imports-ui` read the templates folder from the contract and judge an app with
  `src/templates/`; a screen imports nothing from `@/components/`, since no template is there any
  more. `local/data-state-contract` judges `src/templates/` and `src/providers/` as it judged them
  under `src/components/`. The casing globs of `eslint.rules.mjs`, the `@app/ui-contracts` and
  `next-intl` seams of `.agents/contracts/dependencies.json` and the prune paths of
  `template.manifest.json` follow the moves. Rules whose folder does not move (`ui/`) keep their
  constant.
- **D9 — Generated from the contract alone**, never from a scan of the tree: a generated tree that
  listed blocks would hold entries of several capabilities, each needing its own region
  (DOCDRIFT-06). The blocks of each app stay in the hand prose, which `verify:doc-paths` checks.
- **D10 — G-architecture** loads `arch` and `fractal-verify`, reads the contract's review notes,
  and judges the changed files only; it reports, it never edits.
- **D11 — ADR 0007, not an edit of ADR 0004.** An ADR is superseded, never edited (change
  `2026-12-03-doc-drift`); 0004's decision holds unchanged and 0007 records that its folder is now
  `src/templates/`.
- **D12 — Built on #106.** Apply starts by merging `origin/main` with #106 in it; the measurement
  above is #106's head, and the deltas below avoid every requirement #106 rewrites.
- **D13 — What backs each rule:**

  | Rule | Backed by | Not covered, and why |
  | ---- | --------- | -------------------- |
  | Every folder under `src/` is a layer, a block or a child its block allows | `verify:structure` | a loose file at a layer's root: its suffix is still checked |
  | A block has its entry, its barrel and its casing | `verify:structure`; `check-file` casing on ui, templates and providers | — |
  | A file's suffix is one its layer allows | `verify:structure` | `app/` and `test/`, named by their frameworks |
  | A file imports only its row of the matrix | `local/layer-imports` | a specifier built at run time; tests (D3) |
  | A block reaches its own layer only as far as allowed | `local/layer-imports` | — |
  | A screen renders a template; a template composes ui | `local/screen-imports-templates`, `local/template-imports-ui` | as TMPL-02 and TMPL-03 say |
  | A provider is a view with its test | `check-file`, the view overrides, `verify:tests` | — |
  | The contract has no duplicate layer, unknown target or cycle | `verify:structure` | — |
  | The docs show the contract | `docs:generate:check` | the prose around the blocks |
  | The placing skills cite the contract | `verify:structure:test` | a layer list restated by hand: review, since no check tells a restated list from a quoted example |
  | Shared at the root only when more than one screen uses it | review, G-architecture | no check knows the next consumer: a shared unit with one consumer may be waiting for its second |
  | A ui block holds no domain; a container adds it; a provider holds only root wiring | the matrix in part; the rest review, G-architecture | needs the intent of the code |

## Out of scope

- **The rest of stage 4.2** (a contract per package, skill completeness, project facts) and
  decision 32's pre-commit run over the staged index: each its own change (Q3). The pre-push gate
  and CI run `verify:structure` meanwhile.
- **Barrel-only imports across layers**: today's code imports a block's files by path in both
  apps, and the owner's decision does not ask for barrels.
- **Reading the `ui/` folder constant of `local/wrapped-import`, `local/ui-kit-boundary` and
  `local/style-positions-only` from the contract**: that folder does not move.
- **Whether a test imports what its unit may import**: tests are not judged (D3).
- **The Certifipago parity row**: the change lands in the template, and the downstream copy
  follows `docs/propagation.md`.

## Open questions

- **Q1** — The vendor providers that stay in `lib/` (`AppI18nProvider`, `AppQueryProvider` and,
  on mobile, `AppSafeAreaProvider`, today `*.component.tsx`): rename them `*.provider.tsx` too?
  Recommended: yes, one suffix per kind of file (`docs/code-standards.md` § 3), so the view rules
  and the test pairing read one name for every provider. Without an answer they keep
  `.component.tsx`.
- **Q2** — `src/constants/`, which `docs/architecture/mobile.md` says is "created on first use",
  is not in the target tree, so `verify:structure` would refuse it. Recommended: drop it; a shared
  constant lives with its owner (a domain's in `services/<Domain>/`, a block's in its block, a
  layout value in `helpers/layout.style.ts`, anything else in `helpers/`).
- **Q3** — Leave the rest of stage 4.2 (a contract per package, skill completeness, project facts,
  the pre-commit run) to their own changes after this one? Recommended: yes.

## Affected specs

- `openspec/specs/harness/architecture` (new, prefix `ARCH`): added ARCH-01 to ARCH-10
- `openspec/specs/harness/screen-templates`: modified TMPL-02, TMPL-03
- `openspec/specs/harness/dependency-seams`: modified SEAM-09
- `openspec/specs/harness/doc-drift`: modified DOCDRIFT-06
- `openspec/specs/packages/ui-contracts`: modified UIC-02
- `openspec/specs/apps/web`: added WEB-100; modified WEB-60, WEB-91, WEB-92, WEB-93
- `openspec/specs/apps/mobile`: added MOBILE-94; modified MOBILE-72, MOBILE-86, MOBILE-87,
  MOBILE-88

Every other requirement of apps/web and apps/mobile whose evidence or test sits in a moved file
keeps its words; the archive re-verifies both specs and moves those citations.

<!--
Status is one of: open; archived — <date>; discarded — <date>, <reason>.
A discarded change moves to openspec/changes/archive/ with no delta merged.
A quote is in English. A request written in another language is translated faithfully and
completely, and the date is marked with the language it came from:
- 2026-01-01 (translated from Spanish): "<the whole request, in English>"
-->
