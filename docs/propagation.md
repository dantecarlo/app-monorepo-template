# Template propagation playbook

> **Governs:** `.claude/skills/propagate-from-template`, `template.manifest.json`

<!-- region template-maintainer -->
> **Governs:** `.agents/contracts/downstream-projects.json`

<!-- endregion template-maintainer -->
> **Verified against the code:** 2026-12-27 at `c919ce82`

This document describes how to pull improvements from `app-monorepo-template`
into a downstream project that was bootstrapped from it.

---

## Overview

Downstream projects and the template share **no git history**. Changes are
propagated with a selective diff-based workflow, not a rebase or merge. The
template remote is configured locally as `template`; it is never pushed.

---

## One-time setup (per downstream repo)

```bash
# Add the template as a read-only remote (unrelated history)
git remote add template https://github.com/your-org/app-monorepo-template.git
git fetch template
```

Confirm the remote is present with `git remote -v`.

---

## Propagation workflow

Run these steps whenever you want to pull template improvements into a
downstream project.

### Precondition — clean tree and identity check

Before fetching the template, the working tree must be clean and the project
identity must be consistent:

```bash
git status --short          # must return empty — commit or stash WIP first
pnpm check:identity         # must pass — fix any identity drift before syncing
```

A dirty working tree causes unrelated changes to contaminate the sync. An
identity failure means namespace references are inconsistent and must be
resolved on a clean baseline before importing new template content.

---

### Step 1 — Fetch

```bash
git fetch template
```

---

### Step 2 — Inspect and classify

Run one diff per category. For each changed file, assign one of three labels:

| Label | Meaning | Action |
|---|---|---|
| `safe` | Config, scripts, or gates with no breaking changes | Copy or apply directly |
| `major` | Breaking major version bump (Next.js, Tailwind, etc.) | Individual gated migration — do not bulk-copy |
| `locked` | Framework-governed dep (Expo's react, react-native, nativewind) | Update via `expo install` only — never via npm latest |

```bash
# Code standards and linting
git diff template/main -- eslint.config.mjs eslint.rules.mjs docs/code-standards.md docs/literal-recipes.md

# TypeScript baseline
git diff template/main -- tsconfig.base.json

# Build pipeline (typically safe)
git diff template/main -- turbo.json scripts/

# Agent context
git diff template/main -- .claude/skills/ .agents/agents/ AGENTS.md

# Infrastructure docs
git diff template/main -- docs/infrastructure.md docs/propagation.md

# E2E harness
git diff template/main -- playwright.config.ts e2e/ docs/e2e.md
```

---

### Step 3 — Apply: scripts and gates first

Apply `safe` changes to `scripts/` and gate files (`check-identity.mjs`,
`verify-maps.mjs`, `verify-tests.mjs`) before any other category. Then run
the gates:

```bash
pnpm check:identity
pnpm verify:maps
pnpm verify:tests
```

The gates must pass before proceeding to remaining categories. If they fail,
the failures are the next thing to fix (see Step 4).

For other `safe` files:

```bash
git show template/main:<file> > <file>
```

For files with project-specific content, merge manually — preserve all project
sections.

**Never apply wholesale** to `AGENTS.md`,
`docs/maps/global-map.md`, or `pnpm-lock.yaml`.

`major` changes require a standalone migration branch, not inline application.

`locked` deps must go through `expo install <package>@<version>` to respect
the Expo SDK peer-dep matrix.

---

### Step 4 — fix-drift

After copying the gates, run them immediately. The newly-copied gates will
surface existing drift in the downstream project that was previously
undetected. Fix all reported drift before committing the sync:

- Identity mismatches → update namespace references (see Step 5)
- Dead map references → create the missing file or remove the stale reference
- Missing test coverage → add the required unit tests

Do not skip this step or defer the fixes — committing with known drift defeats
the purpose of the gates.

---

### Step 5 — namespace-adapt

When template changes reference `@app/*` paths, package names, or
environment-variable prefixes, adapt them to the downstream project's
namespace before committing.

**Scan for residual `@app/` references:**

```bash
rg "@app/" --type ts -l
rg "@app/" --type json -l
```

**Checklist:**
- `@app/*` import aliases → `@<project-slug>/*` (most handled by
  `pnpm run init <slug>` / `scripts/init-project.mjs`; the scan above catches
  residuals)
- `package.json` `name` fields in each workspace package

<!-- region mobile-expo -->

- `apps/mobile/app.json`: `slug`, `ios.bundleIdentifier`, `android.package`

<!-- endregion mobile-expo -->

- Env-var prefixes: verify `NEXT_PUBLIC_` and `EXPO_PUBLIC_` variables match
  the downstream project's naming conventions

Run `pnpm check:identity` after adapting. A passing result confirms all
namespace references are consistent.

---

### Step 6 — Don't clobber domain code

Template changes to `apps/` and `packages/` are structural guides, not
content to copy. The downstream project owns its domain code:

- Data layer is swappable via the service/adapter seam — adapt the interface,
  not the implementation.
- RLS policies and migrations live in the downstream project's adapter; do not
  overwrite them.
- Apply only structural template changes (file layout, barrel exports, seam
  boundaries) and preserve all project-specific logic.

Verify the seam is intact after any change to `packages/`:

```bash
rg "from 'react'|from 'next'|from '@supabase" packages/core/src \
  --type-add 'ts:*.ts' --type-add 'tsx:*.tsx' -l
```

Zero matches = seam intact. Non-zero = revert the offending hunk.

---

### Step 7 — Final gate and commit

```bash
pnpm install   # regenerate lock if package.json changed
pnpm validate  # full gate — must be green
```

`pnpm validate` green = propagation done. Then commit:

```bash
git add <changed files>
git commit -m "chore(template-sync): pull <topic> from template@$(git rev-parse --short template/main)"
```

One commit per category. Do not batch unrelated categories into a single
commit.

---

## What to propagate eagerly

These categories should be synced proactively:

- **Security hardening** — new middleware checks, header rules, origin-lock
  improvements. `verify:security` checks 40, 41 and 42 read the code of the
  middleware, the next config and every Sentry client, no longer their text, so a
  project that writes one in another shape, leaves out
  `Strict-Transport-Security`, or scrubs events but not breadcrumbs fails on the
  first run: the finding shows what the check reads.
- **ESLint rules** — new or tightened rules keep all projects consistent.
- **Agent skills and agents** — improvements to `.claude/skills/` and the
  agent sources in `.agents/agents/` benefit every project that uses the same
  workflow; `pnpm agent-harness:generate` writes each runtime's copy from them.
- **Build scripts** — `verify-tests.mjs`, `verify-maps.mjs`,
  `check-identity.mjs`.

---

## Adopting the hardening rules

The rules that hold every file to one standard, with no exclusion and no
allowlist (`docs/code-standards.md` §1.1, §3.1, §4, §5, §9, §11 and §20). Take
them in this order:

1. Copy these together, and give each file its owner in `template.manifest.json`,
   the new `*.constant.mjs` beside each script included, or
   `verify:manifest:coverage` fails:
   - `eslint-local-rules/`, `eslint.config.mjs`, `eslint.rules.mjs` and
     `scripts/eslint-config.detect.mjs`, which the config imports;
     `.agents/contracts/literals.json`, edited to the project's paths, which the literal rules
     read or they fail closed; `docs/literal-recipes.md`, where their reports send an agent
     and whose fences the recipe test lints; and the root devDependency `aria-query`, with its
     entry in `.agents/contracts/dependencies.json`;
   - `scripts/verify-no-force.*` and what it imports: the whole folders
     `scripts/agent-harness/no-force/`, `scripts/agent-harness/write-guard/` and
     `scripts/gate/`, `scripts/workflow-yaml.*` and `scripts/git-free-env.*`;
   - `run-sequentially.mjs` and its types of `packages/tooling/src/`, with its
     entry in the `exports` of `packages/tooling/package.json`;
   - the root scripts `lint:tooling`, which lints `e2e/` too, `verify:no-force`
     and `verify:no-force:test`, and their steps in
     `.agents/contracts/gates.json`.
2. In `HARDENING_RULES` of `eslint-local-rules/rule-sets.constant.mjs`, keep only
   the rules the project already passes. Lint one package at a time with the
   others turned on from the command line, and fix the code it names:
   `pnpm exec eslint <package> --rule '{"local/no-let":"error"}'`.
3. Turn a rule on once the whole repository passes it. Each message names the
   fix and the file it goes to, and links its recipe.
4. Copy the scaffolding skills last: their golden test needs every rule on.

What changes the moment these files land, before any rule is turned on:

- The literal family is on at once, outside `HARDENING_RULES`: `local/no-magic-value` and
  `local/style-token-values` over the `src/` of every app and package, and `local/no-ui-literal`
  over every app's. They replace the core `no-magic-numbers`, `local/no-inline-tailwind-classname`
  and the number and colour audits of `verify:maps`.
- `noInlineConfig` in `eslint.config.mjs` stops every disable comment of the
  project at once, whatever rule it names. List them first
  (`git grep -n eslint-disable`): each finding they hid reports in the same run.
- `verify:structure` reads a `helper` key from the `block` of every layer of
  `.agents/contracts/architecture.json` (ARCH-11), and calls a contract without
  it malformed. Name the helper, or write `null` for any number.
- A gate's companion exports `cases`, no longer `CASES`.
- `verify:no-force` fails on every tracked file of a kind it neither reads nor lists as not read,
  so a file type the template does not have, a Python script, a Makefile, a Terraform file,
  fails on the first run. Classify each once: a reader with its test, added to `readers` of
  `scripts/verify-no-force.detect.mjs`, for a language that can hold a command; or an entry of
  `NOT_READ` in `scripts/verify-no-force.constant.mjs`, with its reason, for a kind that can hold
  none.
- `verify:no-force` follows a constant to its value, in the file or in another, and reads both
  sides of a condition, so a force a project keeps out of the call fails at the call that runs it.
  Its reader is `scripts/app-source.mjs`, which `verify:security` shares: copy the two together.
- A hook of the write guard or the no-force folder whose body cannot load
  refuses everyone, the main session included (GUARD-03), so copy each folder
  whole.
- `.agents/contracts/write-guard.json` gained `scripts/manifest.constant.mjs`,
  `scripts/manifest-owners.constant.mjs` and
  `scripts/template-identity.constant.mjs`, the constants of files it already
  held. Add them with the files.

What changes its name or its shape:

| Before                                             | After                                                        |
| -------------------------------------------------- | ------------------------------------------------------------ |
| `local/suffix-contract`                            | `local/constant-placement` and `local/type-placement`, on every file |
| `local/single-object-params` at `warn`, with lists of allowed names | at `error`, tests and tooling included: the callee, the JSX attribute or a package's type decides |
| `react/jsx-props-no-spreading`, off in `components/ui` | `local/no-jsx-spread`, `components/ui` included: the same detection, its message naming the fix |
| `ServiceErrorCodeEnum`, `AnalyticsEventEnum`, `ConsentStatusEnum`, `ObservabilityLevelEnum`, `OriginGuardReasonEnum` of `@app/core` | `SERVICE_ERROR_CODE`, `ANALYTICS_EVENT`, `CONSENT_STATUS`, `OBSERVABILITY_LEVEL`, `ORIGIN_GUARD_REASON`; a real `enum` keeps its name |
| `scrubPII(value)`                                  | `scrubPII({ input: value })`                                 |
| `get: (name) => …` of the `IHeaderReader` an app hands the origin guard of `@app/core` | `get: ({ name }) => …`: one left positional finds no header, so an enforcing guard refuses every request |
| `OBSERVABILITY_PORT_CONTRACT` of `@app/tooling/observability-port-contract` | `observabilityPortContract` |
| `t('auth.title', { count })`                       | `t({ key: 'auth.title', params: { count } })`                |
| `useUiStore(selectX)`, `selectX = (s) => s.x`      | `useUiStore({ select: selectX })`, `selectX = ({ state }) => state.x`; `useShallow` takes the same object |
| `set((state) => …)` and `partialize: (state) => …` of `createAppStore` | `set(patch)`, the state read first with `get()`, and `partialize: ({ state }) => …` |
| A store action on one value: `setTheme(theme)`, `setSession(session)`, `remove(id)` | `setTheme({ theme })`, `setSession({ session })`, `remove({ id })` |
| `onCaptureError(error, ctx)` of `createQueryClient` | one object: `{ ctx, error }` on the web, `{ context, error }` on mobile |
| `hasKey(key)` and `translate(key)` of `resolveErrorMessage`, `t(key)` of a schema factory | `hasKey({ key })`, `translate({ key })`, `t({ key })` |
| `Button`, `Chip`, `IconButton`, `GlassCard` and `AuthField` of the web's `ui/`, which handed any DOM prop on | only the props each `*.type.ts` names, since nothing is spread: add the one you need there. TypeScript refuses an unnamed prop, but not one with a hyphen: an `aria-*` or `data-*` the type does not name compiles and is dropped with no error |
| `ITEMS_QUERY_KEYS`                                 | `itemsQueryKeys`: an object that holds functions is behaviour, imported ones included |
| `plugins: { local: localRules }` in each rule set of `eslint-local-rules/rule-sets.constant.mjs` | `eslint.config.mjs` registers `local` and `vitest` once for every file; a config that takes one rule set alone registers the plugin itself |
| An `await` inside a loop                           | a `reduce` that awaits the step before it (`docs/code-standards.md` §1.1); in a test, a Vitest config or the root tooling, `runSequentially` of `@app/tooling/run-sequentially` |

<!-- region i18n -->

- `LanguageEnum` and `resources` of `@app/i18n` are `LANGUAGE` and `RESOURCES`.

<!-- endregion i18n -->

<!-- region supabase -->

- `setAll` of the cookie store handed to `createSupabaseServerClient` of
  `@app/supabase` takes one object, `({ cookies, headers }) => …`, where
  `headers` are the ones the response must carry so that no cache keeps a
  session. One still written `(toSet) => …` throws when a session refreshes.

<!-- endregion supabase -->

<!-- region mobile-expo -->

- `build` of `createThemedStyles` and `createThemedValues` takes
  `({ palette }) => …`, and the mobile app's `setLanguage` and `setTheme` take
  `{ language }` and `{ theme }`.

<!-- endregion mobile-expo -->

<!-- region cloudflare -->

- `SignedImageUrlRejectionEnum` of `@app/cloudflare` is
  `SIGNED_IMAGE_URL_REJECTION`.

<!-- endregion cloudflare -->

<!-- region design-tokens -->

- The exports of `@app/tokens` are ALL_CAPS: `COLORS`, `THEMES`, `THEME` (was
  `ThemeEnum`), `SPACING`, `FONT_SIZE`, `RN_SHADOWS` and the rest.

<!-- endregion design-tokens -->

A file Node loads by itself, such as a framework config, a git hook or a gate,
imports its new `*.constant.*` sibling by a relative path: no alias resolves
there.

<!-- region template-maintainer -->

In Certifipago the template's rules take the place of its own: `local/no-let`
and `local/no-loop` of #1025 keep their names, `local/module-constant-placement`
becomes `local/constant-placement`, and its `STRICT_ES_AREAS` goes, since the
rules hold every area. `verify:no-force` replaces the `force-option` scripts of
#1026 and its `removeIfPresent`.

<!-- endregion template-maintainer -->

---

## What to propagate carefully

These categories require manual review:

- **`turbo.json`** — downstream projects may add tasks or override cache
  settings; merge with intent.
- **`tsconfig.base.json`** — compiler options affect the whole repo; validate
  typecheck after applying.
- **`pnpm-workspace.yaml`** — only if workspace glob patterns changed.
- **`AGENTS.md`** — downstream projects extend it with project-specific
  sections; do not overwrite project content.

---

## What NOT to propagate

- `apps/` and `packages/` contents — these are project-specific.
- `docs/maps/global-map.md` — downstream projects own their own map.
- `pnpm-lock.yaml` — always regenerated by `pnpm install`.
- Any file listed in `.gitignore` (environment files, build outputs, etc.).

---

## Adapter seam principle

The template enforces a strict **domain / adapter boundary**: domain and
application layers in `packages/core` must never import framework or vendor
SDKs directly. Adapters live in the infrastructure layer (`*.adapter.ts`
files) and are paired with a `*.service.ts` interface.

When propagating, preserve this seam. Do not accept template changes that move
infrastructure concerns into the core package.

---

## Protection: domain via adapter seam

To verify the seam is intact after a sync, run:

```bash
rg "from 'react'|from 'next'|from '@supabase" packages/core/src \
  --type-add 'ts:*.ts' --type-add 'tsx:*.tsx' -l
```

Zero matches = seam intact. Non-zero = revert the offending hunk.
