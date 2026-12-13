# Delta: harness/architecture

> **Change:** `2026-12-05-src-structure-and-layer-contract`

A new living spec. At archive it is written from `openspec/templates/spec.md` with the ID prefix
`ARCH`, governing `.agents/contracts/architecture.json` and its reader, the rule
`local/layer-imports` and its detector and cases under `eslint-local-rules/`,
`scripts/verify-architecture.mjs`, `scripts/verify-structure.mjs` and their tests, and the
`layers` generator under `scripts/docs-generators/`; its `Derived from` line names decision 32 of
`docs/INIT_AND_HARNESS_PLAN.md`, ADR 0007 (the layer contract), `docs/architecture/shared.md`,
`docs/code-standards.md` and `AGENTS.md`. The
`layers` generator is one entry of the registry that harness/doc-drift states as DOCDRIFT-05, so
the two specs govern `scripts/docs-generators` together, as harness/screen-templates already does.

## ADDED Requirements

### Requirement: ARCH-01 — One contract names the layers of every app's `src/`

The harness SHALL hold the layers of every app's `src/` in one contract,
`.agents/contracts/architecture.json`, from which every check of this unit reads them: per layer its id,
its folder under `src/`, one line of what it holds, the shape of its blocks (the entry file, the
barrel, the folder casing, the child folders and the file suffixes it allows), the layers it may
import, how far it may import its own layer, and what no rule reads, for review; and
`verify:architecture` SHALL refuse a contract that names a layer twice, names an import target that
is no layer, or whose layers import each other in a cycle.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the contract of this repository

- **GIVEN** the repository's contract
- **WHEN** `verify:architecture` reads it
- **THEN** it accepts it: every layer named once, every import target a layer, no cycle
- **Test:** `scripts/verify-architecture.test.mjs` › "the layer contract of this repository is well formed"

#### Scenario: a layer named twice, or an unknown target

- **GIVEN** a contract naming the `ui` layer twice, and another whose `hooks` row imports a layer
  `features` it does not name
- **WHEN** `verify:architecture` reads each
- **THEN** it names the duplicate and the unknown target, and exits 1
- **Test:** `scripts/verify-architecture.test.mjs` › "a contract that names a layer twice or imports an unknown layer is refused"

#### Scenario: a cycle between layers

- **GIVEN** a contract whose `lib` row imports `stores` while `stores` imports `lib`
- **WHEN** `verify:architecture` reads it
- **THEN** it names the cycle and exits 1
- **Test:** `scripts/verify-architecture.test.mjs` › "a contract whose layers import each other in a cycle is refused"

### Requirement: ARCH-02 — Every folder and file under an app's `src/` belongs to a layer

`verify:architecture` SHALL refuse, in every app under `apps/`, a folder under `src/` that is
neither a layer of the contract, a block of a layer that holds blocks, a child folder its block's
layer allows, nor a `__tests__/` folder, and a source file whose suffix its layer does not allow,
such as a `*.service.ts` under `src/screens/`; the folders and files under `src/app/` and
`src/test/` are free, since a route or a mock takes its framework's file name.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the apps of this repository

- **GIVEN** `apps/web` and `apps/mobile`
- **WHEN** `verify:architecture` runs
- **THEN** it reports nothing and exits 0
- **Test:** `scripts/verify-architecture.test.mjs` › "the apps of this repository match the layer contract"

#### Scenario: a folder no layer names

- **GIVEN** an app with `src/features/` and with `src/components/templates/`
- **WHEN** `verify:architecture` runs
- **THEN** it names both folders and exits 1
- **Test:** `scripts/verify-architecture.test.mjs` › "a folder under src that no layer names is refused"

#### Scenario: the global constants

- **GIVEN** an app with `src/constants/routes.constant.ts`
- **WHEN** `verify:architecture` runs
- **THEN** it reports nothing
- **Test:** `scripts/verify-architecture.test.mjs` › "a shared constant under src/constants passes"

#### Scenario: a child folder its block does not allow

- **GIVEN** a screen with a `services/` folder, and a ui block with a `hooks/` folder
- **WHEN** `verify:architecture` runs
- **THEN** it names both folders and exits 1
- **Test:** `scripts/verify-architecture.test.mjs` › "a child folder its block does not allow is refused"

#### Scenario: a suffix the layer does not allow

- **GIVEN** a `loadSummary.service.ts` in a screen's component, and an `auth.store.ts` in `hooks/`
- **WHEN** `verify:architecture` runs
- **THEN** it names both files and exits 1
- **Test:** `scripts/verify-architecture.test.mjs` › "a file whose suffix its layer does not allow is refused"

### Requirement: ARCH-03 — Every block has its layer's entry, barrel and casing

`verify:structure` SHALL read from the contract which layers hold blocks, the entry file each
names (`<Name>.screen.tsx` for a screen; `<Name>.component.tsx` for a template, a ui block, a
container and a screen's own component; `<Name>.provider.tsx` for a provider) and the casing of
its block folders, keeping no list of its own, and SHALL refuse a block without its entry or its
`index.ts` barrel, and a block folder whose name breaks its layer's casing.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the apps of this repository

- **GIVEN** `apps/web` and `apps/mobile`
- **WHEN** `verify:structure` runs
- **THEN** it reports nothing and exits 0
- **Test:** `scripts/verify-structure.test.mjs` › "the blocks of this repository have their entries and barrels"

#### Scenario: a block without its entry or barrel

- **GIVEN** a ui block with no `index.ts`, and a container with no `<Name>.component.tsx`
- **WHEN** `verify:structure` runs
- **THEN** it names both blocks and exits 1
- **Test:** `scripts/verify-structure.test.mjs` › "a block without its entry or its barrel is refused"

#### Scenario: a provider without its provider entry

- **GIVEN** a block `providers/AuthProvider/` whose entry is `AuthProvider.component.tsx`
- **WHEN** `verify:structure` runs
- **THEN** it names the block and the entry it expects, and exits 1
- **Test:** `scripts/verify-structure.test.mjs` › "a provider block without its provider entry is refused"

#### Scenario: a block layer the contract adds

- **GIVEN** a contract whose `templates` layer moves to another folder, and a template block there
  with no barrel
- **WHEN** `verify:structure` runs on that contract
- **THEN** it names the block, read from the contract's folder
- **Test:** `scripts/verify-structure.test.mjs` › "the block layers come from the contract"

### Requirement: ARCH-04 — A file imports only the layers its layer may import

`local/layer-imports` SHALL report, at `error`, in every app under `apps/` by pattern, every `@/`
specifier of a source file under `src/` (a static import, a re-export, a side-effect import, an
`import()` and a type-only import alike) that resolves to a layer the importing file's layer does
not list in the contract, and a file under `__tests__/` SHALL not be judged.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a ui block that reads a store

- **GIVEN** `components/ui/Toast/Toast.component.tsx` importing `@/stores/toast.store`
- **WHEN** ESLint runs
- **THEN** it reports the import, naming the two layers and the contract
- **Test:** `eslint-local-rules/layer-imports.cases.mjs` › "a ui block that imports a store is refused"

#### Scenario: an import its row lists

- **GIVEN** a screen's hook importing `@/services/Items`, `@/lib/query` and `@/stores/ui.store`
- **WHEN** ESLint runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/layer-imports.cases.mjs` › "an import of a layer its row lists passes"

#### Scenario: every form of a specifier

- **GIVEN** a lib file with a type-only import, a re-export and an `import()` of `@/stores/toast.store`
- **WHEN** ESLint runs
- **THEN** it reports each of the three
- **Test:** `eslint-local-rules/layer-imports.cases.mjs` › "a type-only import, a re-export and an import() are judged"

#### Scenario: a test

- **GIVEN** a file under a ui block's `__tests__/` importing `@/stores/toast.store`
- **WHEN** ESLint runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/layer-imports.cases.mjs` › "a test file is not judged"

#### Scenario: the apps of this repository

- **GIVEN** every source file of `apps/web` and `apps/mobile`
- **WHEN** the rule runs over each
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/layer-imports.cases.mjs` › "every file of the repository's apps passes"

### Requirement: ARCH-05 — A block reaches its own layer only as far as the contract allows

`local/layer-imports` SHALL report, at `error`, an import from a block of a layer whose own-layer
scope is its block (a screen, a service domain, a provider) into another block of that layer, and
an import between two files of a layer whose own-layer scope is none (the stores).

**Evidence:** written at apply time, when the code exists.

#### Scenario: a screen that reaches another screen

- **GIVEN** a component of `screens/Login/` importing `@/screens/About/hooks/useAbout.hook`
- **WHEN** ESLint runs
- **THEN** it reports the import
- **Test:** `eslint-local-rules/layer-imports.cases.mjs` › "a screen that imports another screen is refused"

#### Scenario: a service domain that reaches another domain

- **GIVEN** `services/Auth/auth.service.ts` importing `@/services/Items/items.type`
- **WHEN** ESLint runs
- **THEN** it reports the import
- **Test:** `eslint-local-rules/layer-imports.cases.mjs` › "a service domain that imports another domain is refused"

#### Scenario: a ui block that renders another

- **GIVEN** `components/ui/Toast/Toast.component.tsx` importing `@/components/ui/Text/Text.component`
- **WHEN** ESLint runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/layer-imports.cases.mjs` › "a ui block that renders another ui block passes"

### Requirement: ARCH-06 — A provider's entry is a view

The harness SHALL accept `<Name>.provider.tsx` as a fractal suffix and judge it as a view, as it
judges a `*.component.tsx`: `local/suffix-contract`, `local/logic-in-view`, the fetch and
async-view bans, and `verify:tests`, which looks for its test at
`__tests__/<Name>.provider.test.tsx`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the suffix

- **GIVEN** a file `AuthProvider.provider.tsx`
- **WHEN** the filename rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/index.test.mjs` › "a provider file passes the suffix rule"

#### Scenario: a provider holding its own logic

- **GIVEN** a `*.provider.tsx` that declares an interface and calls `useEffect` in its body
- **WHEN** ESLint runs
- **THEN** it reports both, as it would in a `*.component.tsx`
- **Test:** `eslint-local-rules/index.test.mjs` › "a provider file is judged as a view"

#### Scenario: a provider with no test

- **GIVEN** an app with `providers/AuthProvider/AuthProvider.provider.tsx` and no test of it
- **WHEN** `verify:tests` runs
- **THEN** it lists the provider as missing its test
- **Test:** `scripts/verify-tests.test.mjs` › "a provider with no test is reported missing"

### Requirement: ARCH-07 — The `src/` tree and the import matrix of the docs come from the contract

The `layers` generator of the docs registry SHALL write, from the contract alone, the `src/`
tree, one line per layer with what it holds, between its markers in `docs/architecture/web.md`,
`docs/architecture/mobile.md` and `.claude/skills/arch/SKILL.md`, and the import matrix, one row
per layer with the layers it may import and its own-layer scope, between its markers in
`docs/architecture/shared.md` and `.claude/skills/arch/SKILL.md`, so `pnpm docs:generate --check`
and `verify:architecture`, which runs that generator over the architecture docs, each fail while
one of them differs from the contract.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the blocks of this repository

- **GIVEN** the repository
- **WHEN** `pnpm docs:generate --check` runs
- **THEN** the tree and matrix blocks equal what the generator writes, and it exits 0
- **Test:** `scripts/docs-generate.test.mjs` › "the layer tree and the import matrix match the contract"

#### Scenario: a layer added with no regeneration

- **GIVEN** a contract that gains a layer the tree does not show
- **WHEN** the generator runs in check mode
- **THEN** it names the tree and the matrix blocks as stale and fails
- **Test:** `scripts/docs-generate.test.mjs` › "a layer added to the contract leaves the layer tree stale"

#### Scenario: the architecture gate reads the docs

- **GIVEN** a fixture whose `docs/architecture/web.md` holds a layer tree that differs from its
  contract
- **WHEN** `verify:architecture` runs
- **THEN** it names the stale block and exits 1
- **Test:** `scripts/verify-architecture.test.mjs` › "an architecture doc whose layer tree differs from the contract is refused"

### Requirement: ARCH-08 — The skills that place code read the contract

The `arch`, `fractal-verify`, `component`, `screen` and `modify` skills SHALL name
`.agents/contracts/architecture.json` as the source of a new file's layer, folder and allowed imports,
which `verify:architecture:test` checks of each.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the five skills

- **GIVEN** the five skills
- **WHEN** the structure suite runs
- **THEN** each cites the contract, and a skill that does not is named
- **Test:** `scripts/verify-architecture.test.mjs` › "the skills that place code cite the layer contract"

#### Scenario: a layer list restated by hand

- **GIVEN** a skill that lists the layers in its own words
- **WHEN** it is reviewed
- **THEN** the reviewer asks for the generated block or a citation of the contract instead
- **Test:** Not covered — no check tells a restated list from a quoted example; the pull request
  review and G-architecture (ARCH-09) read it

### Requirement: ARCH-09 — validate-all judges what the contract leaves to review

The `validate-all` skill and its `validator` agent SHALL run a fourth group, `G-architecture`,
which reads the contract's review notes and the `arch` and `fractal-verify` skills and judges,
over the changed files only, what no check of this unit reads: whether a unit shared at the root
of `src/` has more than one consumer and a screen-local one only its screen, whether a ui block
holds domain knowledge a container should add, and whether a provider holds only root wiring.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a hook one screen uses, placed at the root

- **GIVEN** a change that adds `src/hooks/useLoginForm.hook.ts`, imported only by the Login screen
- **WHEN** `validate-all` runs its groups
- **THEN** G-architecture reports it, citing the contract's review note for `hooks`
- **Test:** Not covered — a validator's verdict is an agent's; no runner replays it over a fixture,
  and `validate-all` has no evals yet

### Requirement: ARCH-10 — The checks of this unit are steps of the gate

`pnpm validate` SHALL run `verify:architecture:test`, `verify:architecture`,
`verify:structure:test` and `verify:structure` as steps of `.agents/contracts/gates.json`, owned
by the `core` capability, and `local/layer-imports` inside `pnpm lint`, so a folder outside the
contract, a block without its entry and an import against the matrix each stop the gate.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the registry of this repository

- **GIVEN** both steps in the registry and their scripts in the root `package.json`
- **WHEN** the registry gate runs
- **THEN** it passes: every verify and test script is a step or listed outside
- **Test:** `scripts/validate.test.mjs` › "the registry of this repository passes its gate"

<!--
Rules (openspec/README.md § 3.1):
- The file sits under the change's specs/ at the same path the living spec has.
- Keep only the sections the change needs.
- A requirement of the part an optional capability adds sits inside that capability's region,
  here as in the living spec; the archive copies the region with it (openspec/README.md § 2.2).
- A modified or removed ID must exist in the living spec; an added ID must not.
- Archive appends ADDED, replaces MODIFIED and deletes REMOVED; a removed ID is never reused.
- A test named here may not exist until apply; verify:specs checks it from the verify report on.
-->
