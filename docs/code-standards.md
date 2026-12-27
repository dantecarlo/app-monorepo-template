# Code Standards

> **Governs:** `eslint.rules.mjs`, `eslint.config.mjs`, `eslint-local-rules`, `.agents/contracts`, `scripts/verify-structure.mjs`, `scripts/verify-structure.constant.mjs`, `scripts/verify-pairing.mjs`, `scripts/verify-pairing.constant.mjs`, `scripts/verify-tests.mjs`, `scripts/verify-tests.constant.mjs`
> **Verified against the code:** 2026-12-26 at `2e518245`

> **BINDING.** These rules apply to every change across the monorepo and must be
> forwarded to every subagent prompt. "Preferred" does not exist here — violations
> fail the pre-commit hook or the CI lint step.

---

## Source-of-truth map

One home per topic. If a topic appears in another doc, that copy must be a
one-line pointer here — never a restatement. Drift-proof by construction.

| Domain                                               | Owner                                                    | What lives there                            |
| ---------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------- |
| **RULES** — the binding laws                         | this file (`docs/code-standards.md`)                     | every coding rule + the §21 coverage ledger |
| **STRUCTURE** — fractal tree, layers, block shape    | `.claude/skills/arch/SKILL.md`, `docs/architecture/*.md` | how code is organized and built             |
| **FLOW** — data wiring and error surfacing           | §14 and §19 of this file                                 | how data and errors move end-to-end         |
| **OWNERSHIP** — who owns each file, what init prunes | `template.manifest.json`, `docs/manifest.md`             | the deterministic init contract             |

Reading order for any agent: **this file → `arch` skill → the task skill →
`pnpm validate`**.

---

## 0. Reuse Before Scaffolding

**Before creating a service, adapter, hook, component, screen, store, or
constant, verify an equivalent does not already exist.** If one does, the task
is `modify` — never scaffold a duplicate.

- **Indexed repo:** query CodeGraph (`codegraph_explore`, or
  `codegraph explore "<question>"`) before any broad grep sweep.
- **No index:** fall back to a structural sweep — search by artifact suffix
  under the target roots and READ the candidates.
- The index may be missing; **the reuse check never is.**
- **Where it goes** is the layer contract's, `.agents/contracts/architecture.json`
  (ADR 0007): the layer whose row holds what you are making, its folder under the app's
  `src/`, its block shape and the layers it may import. Look in that layer first.

Enforcement is **review**. No linter can verify "did you look first". The
mechanical backstops (`knip` for dead and duplicate exports, `verify:maps` for
coverage) only catch leftovers _after_ the duplicate exists, and
`local/wrapped-import` only a `react-native` primitive drawn outside the `ui/`
block named after it — this rule is what prevents it. The wrapper of a library
is found the same way: its entry in `.agents/contracts/dependencies.json` names
the seam that holds it (`docs/decisions/0002-every-library-behind-an-adapter.md`).

> Duplication born of not knowing what already exists is the most expensive
> kind: it survives review and rots the architecture from the inside.

---

## 1. Functions — Arrow Only

No `function` keyword. Arrow expressions everywhere.

```ts
// ❌ wrong
function formatDate(isoString: string): string { ... }

// ✅ correct
const formatDate = ({ isoString }: IFormatDate): string => { ... }
```

React components follow the same rule — arrow expression assigned to a `const`.

---

### 1.1 ES6+ over ES5

Every binding is a `const`, and no loop statement is written: an expression
states the intent. This holds in every file, tests and the root tooling
included (harness/lint-rules LINT-04, LINT-05).

The owner ruled on 2026-12-15 (translated from Spanish): declarative code with
`map`, `filter`, `reduce`, `flatMap` and `forEach`, never a `for`, a `while` or
an index loop, and "no helper functions to wrap iteration". So a loop does not
move into a helper that hides it. Two named helpers stay: the write guard's
`repeat`, on the owner's word of 2026-12-17, and the tooling package's
`runSequentially` below, approved with TOOLING-23. Review holds this part.

**No `let`, no `var`** (`local/no-let`, `no-var`). A value is bound once, with
an expression; state that changes lives in a const holder or a closure.
`local/no-let` fixes a `let` that is never written again to `const` by itself.

```ts
// ❌ wrong — a binding written in a branch
let label = 'idle'
if (isLoading) label = 'loading'

// ✅ correct — one expression
const label = isLoading ? 'loading' : 'idle'
```

```ts
// ❌ wrong — state in a reassigned binding
let cached = null
export const read = () => (cached ??= load())

// ✅ correct — state in a const holder
const cache = { current: null }
export const read = () => (cache.current ??= load())
```

**No loop statement** (`local/no-loop`): no `for`, `for...in`, `for...of`,
`for await...of`, `while` or `do...while`.

```ts
// ❌ wrong — a counter, a mutation, and the intent buried in the body
const gaps = []
for (let id = 1; id <= max; id += 1) {
  if (!declared.has(id)) gaps.push(id)
}

// ✅ correct — the intent IS the expression
const gaps = Array.from({ length: max }, (_, at) => at + 1).filter(
  (id) => !declared.has(id)
)
```

```ts
// ❌ wrong — an early exit
for (const item of items) {
  if (item.isDefault) return item
}

// ✅ correct — find, some or every stop at the first match
const fallback = items.find((item) => item.isDefault)
```

```ts
// ❌ wrong — a for...in over an object's keys
for (const key in totals) sum += totals[key]

// ✅ correct — Object.values, Object.entries or Object.keys with an array method
const sum = Object.values(totals).reduce((total, value) => total + value, 0)
```

```ts
// ❌ wrong — awaits in sequence
for (const url of urls) await download({ url })

// ✅ correct in app and package code — each step awaits the one before it
await urls.reduce(async (previous, url) => {
  await previous
  await download({ url })
}, Promise.resolve())
```

```ts
// ✅ correct in a test, a Vitest config or the root tooling, the only places
// whose seam lets `@app/tooling` in — the one sequential runner
import { runSequentially } from '@app/tooling/run-sequentially'

await runSequentially({ items: urls, run: ({ item }) => download({ url: item }) })
```

```ts
// ❌ wrong — a poll with no fixed count
while (!isReady()) await wait({ ms: POLL_MS })

// ✅ correct — recursion over its own next step
const poll = async () => (isReady() ? undefined : wait({ ms: POLL_MS }).then(poll))
```

**A comparison that must visit every element uses `reduce`, never `every` or
`some`.** Those two stop at the first difference, so the time taken leaks where
it was — see `hmacHexSignature.helper.ts` and the origin-guard adapter.

**Check one file** before the full gate: `pnpm exec eslint <path>` from the
repository root runs every lint rule that reaches it: the whole set in an app
or a package, and the hardening rules alone in the root tooling and `e2e/`.

---

### 1.2 Comments Say What the Code Does

**The default is no comment** (the owner, 2026-12-02, translated from Spanish: "from now on try
not to leave comments, or clean them up. And also tell me, and adjust or delete a comment when it
does not do the same as the code, so do not read the comments but also always the code"). Names
and types carry the meaning; a comment is written only for what the code cannot say.

- **Read the code, never only the comment.** A comment is a claim about the code, checked
  against the lines it describes before anyone relies on it.
- **A comment that disagrees with its code is fixed or deleted** in the same change, and the
  change's report names each one (file:line, what it said, what the code does).
- **A change cleans what it touches**: in the code it edits, a comment that only restates the
  code is deleted.

When one is needed, a comment states **what the code does**, plus only the mechanical fact a reader
needs in order not to break it. It is not a defense of the choice, and never a
log of how the change was made.

```ts
// ❌ wrong — defends the placement against alternatives nobody proposed,
//    and records the session rather than the code
// Imported HERE, once, rather than inside each test. It stays a dynamic
// import because vi.mock hoists above static ones. Measured 2026-07-27.

// ✅ correct
// Loads the module under test. Dynamic so vi.mock applies first.
```

**The tell.** Any comment containing _"rather than"_, _"instead of"_, _"not
because"_, _"exists to"_, _"deliberately"_, _"on purpose"_ or _"would have"_ is
arguing with an alternative. Grep your diff before pushing:

```bash
rg -n '^\s*//.*(rather than|instead of|not because|exists to|deliberately|on purpose|would have)'
```

Two related smells: a comment that restates the PR description, and a comment
that outlives the code it defended.

**Where the reasoning goes instead:** the commit message, the ADR under
`docs/decisions/`, or the doc that owns the topic. Evidence belongs
where it is dated and attributable, not inline where it silently rots.

### The two halves of this rule

The grep above is a **review aid**, not the gate. Those broad phrasings were
measured across 2421 files upstream and produce hundreds of false positives:
plenty of legitimate behavior descriptions and constraint statements contain
"rather than" or "instead of".

What **fails the build** is a narrow set of seven phrases, listed in
`eslint-local-rules/justifying-comment.detect.mjs` and enforced at `error` by
`local/no-justifying-comment`. The idea is broader than the gate, and the gate
says so out loud instead of pretending otherwise.

> Status: **lint-enforced** (narrow set). Measured at 0 violations in this repo
> when the rule landed.

---

## 2. Imports — Alias Only, Never Relative

`../` paths are banned. Every import must use a workspace or path alias, or
the `#src/` key of the package that holds the file.

```ts
// ❌ wrong
import { ItemEntity } from '../../domain/Item.type'

// ✅ correct
import { ItemEntity } from '@app/core'
import { Button } from '@/*' // apps/web
import { Button } from '@/*' // apps/mobile
import { AppError } from '#src/errors/AppError.helper' // packages/core
```

Available aliases:

- `@/*` → `src/*` inside each app, and inside each package for its tests
- `@app/*` → workspace packages (`@app/core`, `@app/tokens`, etc.)
- `#src/*` → `src/*` of the package that holds the file, for its own sources

<!-- region template-maintainer -->

**A package imports its own files through `#src/`.** Each package another
workspace consumes by source (`core`, `cloudflare`, `i18n`, `supabase`,
`tokens`) declares `"imports": { "#src/*": "./src/*.ts" }` in its
`package.json`, plus `"#src/*.json": "./src/*.json"` in `i18n` for its
catalogs, and its sources, the `index.ts` barrel and its re-exports included,
reach their siblings through that key. `@/` cannot serve there: it resolves
against the `src` of the workspace that compiles the file, which is the
consuming app. A `#` key resolves against the `package.json` that holds the
file, whoever compiles it: Turbopack (Next 16), Metro, TypeScript with
`moduleResolution: bundler` and Vitest all read it (decision 45 of
`docs/INIT_AND_HARNESS_PLAN.md`, measured 2026-11-12). The key is private to its
package: a file reaches another workspace by its `@app/*` name, never through a
`#` key, and Node refuses a relative target that leaves the package. In
`packages/core`, `core-import-boundary` reports every `#` key but `#src/`, and a
test pins each package's mapping into its own `src`. A package test reaches the unit it
tests through `#src/` or `@/`: it runs inside its own package, where both
resolve.

<!-- endregion template-maintainer -->

**One exception remains: an app barrel.** An `index.ts` under `apps/*/src` may
re-export its block's files by `./` (`export { X } from './X.component'`). A
package barrel has no exception: it re-exports through `#src/`.

> Status: **lint**. In the apps, `no-relative-import-paths` (`allowSameFolder:
> false`) reads every `import` declaration; an `export … from` re-export is
> outside what it sees and holds by review. In a package's production files,
> `package-src-alias` (`eslint-local-rules/index.mjs`) reads imports, re-exports
> and `import()`, and its fix writes the `#src/` form from the file's own path,
> whichever folder ESLint runs from, and only when that alias resolves back to
> the same file through the package's `imports` map. Test files sit outside both
> (`TEST_FILE_OVERRIDE` in `eslint-local-rules/rule-sets.constant.mjs`).

---

## 3. File Suffixes — Required

| Kind           | Pattern              | Example                  |
| -------------- | -------------------- | ------------------------ |
| Component      | `Name.component.tsx` | `ItemCard.component.tsx` |
| Screen         | `Name.screen.tsx`    | `Dashboard.screen.tsx`   |
| Provider       | `Name.provider.tsx`  | `AuthProvider.provider.tsx` |
| Store          | `name.store.ts`      | `auth.store.ts`          |
| Hook           | `useName.hook.ts`    | `useItems.hook.ts`       |
| Service        | `name.service.ts`    | `items.service.ts`       |
| Adapter        | `Name.adapter.ts`    | `Items.adapter.ts`       |
| Helper         | `name.helper.ts`     | `itemsSource.helper.ts`  |
| Type/Interface | `Name.type.ts`       | `Item.type.ts`           |
| Constant       | `Name.constant.ts`   | `queryKeys.constant.ts`  |
| Style          | `Name.style.ts`      | `ItemCard.style.ts`      |
| Test           | `__tests__/<unit>.test.tsx` | `__tests__/ItemCard.component.test.tsx` (§ 9) |

Which of these a file may carry is its layer's: the `suffixes` of its row in
`.agents/contracts/architecture.json`, so a `.service.ts` lives only in `services/` and a
`.provider.tsx` only in `providers/` or a vendor wrapper of `lib/`. `verify:architecture` fails a
file whose suffix its layer does not allow; `app/` and `test/` take their frameworks' names.

---

### 3.1 Type Placement

Where a type or a constant is **declared** follows two rules, in every file
(harness/lint-rules LINT-06, LINT-08).

**Every type lives in a type file** (`local/type-placement`): every
`interface`, `type` and `enum`, in views, hooks, constants, schemas, helpers,
stores, adapters and tests alike, lives in a `*.type.ts`, or a declaration
file (`.d.ts`). **There is no "single-use" exception**: a props type that
starts single-use is exactly how a block's contract ends up buried in a `.tsx`
with a dozen importers and nobody aware it became public API. A type derived
from a constant or a schema moves too: its type file reaches the value with
`import type`, which leaves no import at run time.

```ts
// ❌ wrong — Card.component.tsx
interface ICardProps { title: string }

// ✅ correct — Card.type.ts, imported by the view with `import type`
export interface ICardProps { title: string }
```

```ts
// ❌ wrong — status.constant.ts declares the type it derives
export const STATUS = { ACTIVE: 'active' } as const
export type StatusType = (typeof STATUS)[keyof typeof STATUS]

// ✅ correct — status.type.ts
import type { STATUS } from '@/constants/status.constant'

export type StatusType = (typeof STATUS)[keyof typeof STATUS]
```

**Every module constant lives in a constant file** (`local/constant-placement`):
a module-scope `const` that holds a fixed value lives in a `*.constant.ts`, a
`*.constant.mjs` beside a script, or a `*.style.ts`. One classifier reads every
`const` for this rule and for `local/constant-case` (§4):

- **A fixed value**: a data literal, one that holds a call or a value made at
  run time included; an alias of a constant; an expression or a template of
  constants only; `Object.freeze`, `JSON.stringify` or `String.raw` of
  constants; a path built from constants and `import.meta.url`; a `Set`, `Map`,
  `URL` or `RegExp` whose every argument is a constant; and a value read from a
  JSON import.
- **Behaviour**: a function, and an object or an array that holds one anywhere.
- **State**: a binding the module writes into after binding it (`list.push(…)`,
  `map.x = …`), a `{ current }` holder among them.
- **Made at run time**: any other call result, and a property of one.
- **An import** is read by its name, since its module is not: an ALL_CAPS one,
  an enum, and anything from a constant file or a JSON module is a constant; a
  camelCase or PascalCase one is behaviour, so an object of imported functions
  is too; a name in neither case, such as the font asset `Inter_400Regular`,
  says nothing, and leaves its object a constant.

Only a fixed value moves. The rule does not judge a test, its fixtures or the
test infrastructure under `src/test/`, which keep their own; a constant inside a
function; a constant a framework reads by name from the exports of its route
file (`metadata`, `viewport`, `revalidate` or `dynamic` of a `page` or a
`layout`, `config` of the middleware, `unstable_settings` of an Expo `_layout`);
or a constant whose string is a raw colour or copy, which is the literal family's:
its fix is a token or a catalog key (harness/literals).

```ts
// ❌ wrong — retry.helper.ts
const RETRY_LIMIT = 3

// ✅ correct — retry.constant.ts beside it, imported by the helper
export const RETRY_LIMIT = 3
```

```js
// ❌ wrong — scripts/report.mjs
const ROOT = fileURLToPath(new URL('..', import.meta.url))

// ✅ correct — scripts/report.constant.mjs beside it
export const ROOT = fileURLToPath(new URL('..', import.meta.url))
```

**Check one file**: `pnpm exec eslint <path>` from the repository root.

---

## 4. TypeScript Naming Conventions

| Kind                     | Convention                                 | Example                               |
| ------------------------ | ------------------------------------------ | ------------------------------------- |
| Interface                | `I{Name}`                                  | `IItemCard`, `IUseItems`              |
| Type alias               | `{Name}Type`                               | `ItemRowType`, `StatusType`           |
| Enum                     | `{Name}Enum`                               | `ItemStatusEnum`, `CategoryEnum`      |
| Enum member              | `UPPER_SNAKE_CASE`                         | `ItemStatusEnum.PAST_DUE`             |
| Const (object/primitive) | `ALL_CAPS_SNAKE_CASE` named by **purpose** | `MAX_RETRY_ATTEMPTS`, `DEFAULT_LIMIT` |

An enum member is written like any `ALL_CAPS` constant, whatever its value:
`ErrorStateCodeEnum.NOT_FOUND = '404'`, `QueryKeySegmentEnum.ITEMS = 'items'`. The
`enumMember` selector of `@typescript-eslint/naming-convention` holds it.

**Name constants by functionality, not value.**

```ts
// ❌ wrong — names the value
const NUMBER_THREE = 3

// ✅ correct — names the purpose
const MAX_RETRY_ATTEMPTS = 3
```

**A fixed value is ALL_CAPS; a value made at run time is not**
(`local/constant-case`, harness/lint-rules LINT-07). A module-scope `const`
that holds a fixed value, as §3.1 defines it, is named in `ALL_CAPS`, a `Set` or
`Map` of constants included; a value made at run time (a client, a call result,
a `{ current }` holder, a function) is named in camelCase, or PascalCase for a
component. The rule renames a binding no other module imports, with its
references; an exported one gets a suggestion, since its importers change too.
It reads tests as well. It does not judge a `declare const`, which holds only a
type; a framework name in its route file (§3.1); an export of a vendor stand-in
(`src/test/mocks/`, `__mocks__/`), whose names are the vendor's; a destructured
binding; or a name inside a function.

```ts
// ❌ wrong
const defaultTheme = { mode: 'light' }
const QUERY_CLIENT = createQueryClient()

// ✅ correct
const DEFAULT_THEME = { mode: 'light' }
const queryClient = createQueryClient()
```

---

## 5. Single-Object Parameters

Every function of ours, hook, service, component, helper and script alike,
takes one object argument and destructures it, even with one parameter
(`local/single-object-params`, harness/lint-rules LINT-09). No positional
arguments, in tests and `.mjs` scripts too.

```ts
// ❌ wrong
const useItems = (limit: number, search: string) => { ... }
const double = (value: number) => value * 2

// ✅ correct
const useItems = ({ limit, search }: IUseItems) => { ... }
const double = ({ value }: IDouble) => value * 2
```

A positional parameter stays only where its caller dictates the signature:

- **by callee**: a callback handed to an array, iterator or promise method, to
  `Array.from`, to `replace` or `replaceAll`, to `sort` or `toSorted`, to a test
  function, the body of a `test.each` row included, to an event emitter's `on`,
  `once`, `off` or `addEventListener`, to a stream's `write`, to a timer, or to
  `new Promise`, `new Proxy` or an observer;
- **by JSX attribute**: a function that is the value of a JSX attribute, such
  as `onChangeText={(text) => …}`;
- **by a package's type or call**: a function typed by a package's type (a
  TypeScript annotation, or a JSDoc `@type {import('<package>')…}`), handed to a
  call of something a package exports or of a binding annotated with a
  package's type, or returned by such a function, such as a cookie adapter of
  `@supabase/ssr` or an ESLint rule's `create(context)`. A package of ours,
  `@app/*`, dictates nothing. Which file may import a package is
  `local/dependency-seam`'s to say (§23), not this rule's;
- **by use**: a function bound to a name whose every use is one of those places;
- **by the language**: a type predicate (`value is T`), and a setter;
- **by the framework**: a function a framework reads by name from the exports of
  its route file, such as `GET` of a `route.ts` or `middleware`;
- **by a class**: a method of a class that extends a package's class, or that
  stands where its caller dictates it, such as one a `vi.mock` factory returns;
- **by stand-in**: every function of a vendor stand-in, under `src/test/mocks/`
  or a `__mocks__/`, whose signatures are the vendor's.

A callback of our own wrapper is ours, so it takes one object:
`onSuccess: ({ params, result }) => …`.

```ts
// ✅ correct — the callee dictates both
const total = items.reduce((sum, item) => sum + item.price, 0)
const slug = title.replace(SPACES, (match) => '-'.repeat(match.length))
```

A call site passes the object: `useItems({ limit, search })`.

**Check one file**: `pnpm exec eslint <path>` from the repository root.

---

## 6. Service + Adapter — Paired, One Line, One Service Layer

Every `*.service.ts` must have a corresponding `*.adapter.ts`. Never call
`fetch` directly in components or hooks — always through a service function.

A service is **one runner call** (`docs/decisions/0006-data-access-layering.md`):
`runQuery` from `@app/core` for a source that answers `{ data, error }`, `runCall` for a port
that resolves or rejects. It names its source and its error descriptor; the runner returns the
data or throws the `AppError` they make. A service throws, catches, builds an error and branches
on one nowhere. It hands the runner a function that starts the work, never its promise: the
runner calls it inside its own `try`, so a throw before the first answer becomes the `AppError`
too.

```ts
export const getItems = ({
  ...params
}: IGetItemsParams): Promise<IItemDto[]> =>
  runQuery({ error: ITEMS_FETCH_ERROR, query: () => answerItems(params) })
```

The adapter maps one DTO to one view model, `({ dto }) => view`, and is pure: no async, no
I/O. A hook never calls it: it hands it to the query wrapper as the `adapter` option (§14).

---

#### Services are folder-grouped per domain, in one service layer

Every domain's service files live in a dedicated subfolder under **`src/services/`**, the one
service layer, whoever its consumers are. A screen holds no `services/` folder at any depth:
`verify:pairing` fails one, with no allowlist. The domain owns its shapes, the DTO its source
returns and the view model its adapter makes, in its `<domain>.type.ts`, so no service imports a
screen's `models/`. A read derived from a domain, such as a summary of its items, is a second
service of that domain with its own adapter, not a domain of its own.

```
src/services/
└── <Domain>/                       # PascalCase domain folder
    ├── <domain>.service.ts         # one runner call per operation
    ├── <Domain>.adapter.ts         # ({ dto }) => view, pure
    ├── <domain>.type.ts            # its DTO, its view model, its service params
    ├── <domain>.constant.ts        # its error descriptors and query keys
    ├── <domain>Source.helper.ts    # optional: the source a service names
    ├── index.ts                    # barrel: re-exports public API only
    └── __tests__/                  # each unit's test, named after it (§ 9)
        ├── <domain>.service.test.ts
        └── <Domain>.adapter.test.ts
```

- Folder name: PascalCase matching the domain (e.g. `Items/`, `Payments/`).
- Barrel (`index.ts`): exports service functions + adapter functions.
  Never exports constants or test utilities.
- External consumers import from the barrel:
  `import { ... } from '@/services/Items'`.
- Internal files (service, adapter, tests) import siblings via the full
  alias path: `@/services/Items/<file>` (no `../`).
- A domain's query keys live in its `<domain>.constant.ts`, built with `toQueryKey` from
  `@/lib/query/queryKey.helper`: segments of the app's `QueryKeySegmentEnum`, then one trailing
  params object, which `sanitizeQueryKey` always redacts.
- Mirrors the same per-domain grouping used by screens and components.

---

## 7. No Magic Numbers or Strings

A literal lives in a constant or enum, unless its context passes it; a raw colour is a token and
user-facing copy is a catalog message (`local/no-magic-value`, harness/literals).

```ts
// ❌ wrong
if (results.length > 50) { ... }

// ✅ correct
if (results.length > QueryLimitsEnum.DEFAULT_PAGE_SIZE) { ... }
```

**Recipes, by kind.** Each kind `local/no-magic-value` reports has a wrong and a correct fence below. A fence's first
line names the file it is linted as, and its second the recipe and the kind; the recipe test
(harness/literals LIT-25, `eslint-local-rules/hardening.cases.mjs`) reports each wrong fence
with that kind alone and the correct one with nothing. The constants a correct fence imports
live in the constant file the message names.

#### `array-element`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: array-element
export const sizesOf = () => ['sm', 'md']
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: array-element
import { SAMPLE_SIZES } from '@/helpers/sample.constant'

export const sizesOf = () => SAMPLE_SIZES
```

#### `call-argument`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: call-argument
export const stop = ({ child }) => child.kill('SIGTERM')
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: call-argument
import { STOP_SIGNAL } from '@/helpers/sample.constant'

export const stop = ({ child }) => child.kill(STOP_SIGNAL)
```

#### `class-string`

```tsx
// apps/web/src/components/ui/Badge/Badge.component.tsx
// ❌ wrong: class-string
export const Badge = () => <span className="rounded-full" />
```

```tsx
// apps/web/src/components/ui/Badge/Badge.component.tsx
// ✅ correct: class-string
import { BADGE } from '@/components/ui/Badge/Badge.style'

export const Badge = () => <span className={BADGE.ROOT} />
```

#### `comparison`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: comparison
export const isActive = ({ status }) => status === 'active'
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: comparison
import { SAMPLE_STATUS } from '@/helpers/sample.constant'

export const isActive = ({ status }) => status === SAMPLE_STATUS.ACTIVE
```

#### `conditional-or-concat`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: conditional-or-concat
export const stateOf = ({ isOpen }) => (isOpen ? 'open' : 'closed')
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: conditional-or-concat
import { SAMPLE_STATE } from '@/helpers/sample.constant'

export const stateOf = ({ isOpen }) => (isOpen ? SAMPLE_STATE.OPEN : SAMPLE_STATE.CLOSED)
```

#### `css-value`

```tsx
// apps/web/src/components/ui/Bar/Bar.component.tsx
// ❌ wrong: css-value
export const Bar = () => <div style={{ width: '100%' }} />
```

```tsx
// apps/web/src/components/ui/Bar/Bar.component.tsx
// ✅ correct: css-value
import { BAR } from '@/components/ui/Bar/Bar.style'

export const Bar = () => <div style={BAR.ROOT} />
```

#### `default-value`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: default-value
export const greet = ({ name = 'guest' }) => name
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: default-value
import { GUEST_NAME } from '@/helpers/sample.constant'

export const greet = ({ name = GUEST_NAME }) => name
```

#### `element-access-key`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: element-access-key
export const titleOf = ({ row }) => row['title']
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: element-access-key
export const titleOf = ({ row }) => row.title
```

#### `env-var-or-caps-key`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: env-var-or-caps-key
export const apiUrl = () => process.env['NEXT_PUBLIC_API_URL']
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: env-var-or-caps-key
export const apiUrl = () => process.env.NEXT_PUBLIC_API_URL
```

#### `error-code`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: error-code
export const failure = () => ({ code: 'FETCH_FAILED' })
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: error-code
import { SAMPLE_ERROR_CODE } from '@/helpers/sample.constant'

export const failure = () => ({ code: SAMPLE_ERROR_CODE.FETCH_FAILED })
```

#### `error-message`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: error-message
export const fail = () => {
  throw new Error('sample not found')
}
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: error-message
import { SAMPLE_NOT_FOUND } from '@/helpers/sample.constant'

export const fail = () => {
  throw new Error(SAMPLE_NOT_FOUND)
}
```

#### `event-name`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: event-name
export const listen = ({ onResize, target }) => target.addEventListener('resize', onResize)
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: event-name
import { RESIZE_EVENT } from '@/helpers/sample.constant'

export const listen = ({ onResize, target }) => target.addEventListener(RESIZE_EVENT, onResize)
```

#### `http-header-or-method`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: http-header-or-method
export const ipOf = ({ request }) => request.headers.get('x-forwarded-for')
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: http-header-or-method
import { FORWARDED_FOR_HEADER } from '@/helpers/sample.constant'

export const ipOf = ({ request }) => request.headers.get(FORWARDED_FOR_HEADER)
```

#### `i18n-key-untyped`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: i18n-key-untyped
export const titleKeyOf = () => ({ key: 'items.title' })
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: i18n-key-untyped
import { ITEMS_TITLE_KEY } from '@/helpers/sample.constant'

export const titleKeyOf = () => ({ key: ITEMS_TITLE_KEY })
```

#### `jsx-prop`

```tsx
// apps/web/src/screens/Inbox/Inbox.screen.tsx
// ❌ wrong: jsx-prop
import { Button } from '@/components/ui/Button'

export const Inbox = () => <Button variant="primary" />
```

```tsx
// apps/web/src/screens/Inbox/Inbox.screen.tsx
// ✅ correct: jsx-prop
import { Button } from '@/components/ui/Button'
import { BUTTON_VARIANT } from '@/components/ui/Button/Button.constant'

export const Inbox = () => <Button variant={BUTTON_VARIANT.PRIMARY} />
```

#### `jsx-text`

```tsx
// apps/web/src/components/ui/Close/Close.component.tsx
// ❌ wrong: jsx-text
export const Close = () => <span>×</span>
```

```tsx
// apps/web/src/components/ui/Close/Close.component.tsx
// ✅ correct: jsx-text
import { CLOSE_GLYPH } from '@/components/ui/Close/Close.constant'

export const Close = () => <span>{CLOSE_GLYPH}</span>
```

#### `local-const`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: local-const
export const tag = ({ id }) => {
  const prefix = 'ph_'
  return { id, prefix }
}
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: local-const
import { TAG_PREFIX } from '@/helpers/sample.constant'

export const tag = ({ id }) => ({ id, prefix: TAG_PREFIX })
```

#### `log-message`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: log-message
export const warnStale = () => console.warn('stale cache')
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: log-message
import { STALE_CACHE_MESSAGE } from '@/helpers/sample.constant'

export const warnStale = () => console.warn(STALE_CACHE_MESSAGE)
```

#### `module-const`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: module-const
export const STORAGE_PREFIX = 'sample'
```

```ts
// apps/web/src/helpers/sample.constant.ts
// ✅ correct: module-const
export const STORAGE_PREFIX = 'sample'
```

#### `number`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: number
export const pageEnd = ({ page }) => page * 20
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: number
import { PAGE_SIZE } from '@/helpers/sample.constant'

export const pageEnd = ({ page }) => page * PAGE_SIZE
```

#### `object-value`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: object-value
export const idle = () => ({ status: 'idle' })
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: object-value
import { SAMPLE_STATUS } from '@/helpers/sample.constant'

export const idle = () => ({ status: SAMPLE_STATUS.IDLE })
```

#### `other`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: other
export const rename = ({ record }) => {
  record.name = 'untitled'
}
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: other
import { UNTITLED_NAME } from '@/helpers/sample.constant'

export const rename = ({ record }) => {
  record.name = UNTITLED_NAME
}
```

#### `quoted-key`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: quoted-key
export const headersOf = ({ policy }) => ({ 'Cache-Control': policy })
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: quoted-key
import { CACHE_CONTROL_HEADER } from '@/helpers/sample.constant'

export const headersOf = ({ policy }) => ({ [CACHE_CONTROL_HEADER]: policy })
```

#### `return-value`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: return-value
export const itemsPath = ({ base }) => `${base}/items`
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: return-value
import { joinUrlPath } from '@app/core'

import { ITEMS_SEGMENT } from '@/helpers/sample.constant'

export const itemsPath = ({ base }) => joinUrlPath({ base, path: ITEMS_SEGMENT })
```

#### `route-path`

```tsx
// apps/web/src/screens/Inbox/Inbox.screen.tsx
// ❌ wrong: route-path
export const toItems = ({ router }) => router.push('/items')
```

```tsx
// apps/web/src/screens/Inbox/Inbox.screen.tsx
// ✅ correct: route-path
import { ROUTE } from '@/lib/routing/routes.constant'

export const toItems = ({ router }) => router.push(ROUTE.ITEMS)
```

#### `runtime-value-in-type-file`

```ts
// apps/web/src/helpers/sample.type.ts
// ❌ wrong: runtime-value-in-type-file
export const SAMPLE_STATUS = { ACTIVE: 'active' } as const
```

```ts
// apps/web/src/helpers/sample.type.ts
// ✅ correct: runtime-value-in-type-file
import type { SAMPLE_STATUS } from '@/helpers/sample.constant'

export type SampleStatusType = (typeof SAMPLE_STATUS)[keyof typeof SAMPLE_STATUS]
```

#### `separator`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: separator
export const pairOf = ({ a, b }) => `${a} / ${b}`
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: separator
import { PAIR_SEPARATOR } from '@/helpers/sample.constant'

export const pairOf = ({ a, b }) => [a, b].join(PAIR_SEPARATOR)
```

#### `storage-key`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: storage-key
export const readTheme = ({ storage }) => storage.getItem('theme')
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: storage-key
import { THEME_STORAGE_KEY } from '@/helpers/sample.constant'

export const readTheme = ({ storage }) => storage.getItem(THEME_STORAGE_KEY)
```

#### `switch-case`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: switch-case
export const isLive = ({ status }) => {
  switch (status) {
    case 'active':
      return true
    default:
      return false
  }
}
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: switch-case
import { SAMPLE_STATUS } from '@/helpers/sample.constant'

export const isLive = ({ status }) => {
  switch (status) {
    case SAMPLE_STATUS.ACTIVE:
      return true
    default:
      return false
  }
}
```

#### `tagged-template`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: tagged-template
export const countOf = ({ sql }) => sql`select count(*) from items`
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: tagged-template
import { COUNT_ITEMS_QUERY } from '@/helpers/sample.constant'

export const countOf = ({ db }) => db.query({ text: COUNT_ITEMS_QUERY })
```

#### `type-literal-outside-type-file`

```ts
// apps/web/src/screens/Inbox/hooks/useMode.hook.ts
// ❌ wrong: type-literal-outside-type-file
export const useMode = ({ mode }: { mode: 'light' | 'dark' }) => mode
```

```ts
// apps/web/src/screens/Inbox/hooks/useMode.hook.ts
// ✅ correct: type-literal-outside-type-file
import type { ModeType } from '@/screens/Inbox/hooks/useMode.type'

export const useMode = ({ mode }: { mode: ModeType }) => mode
```

#### `url`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: url
export const pointAt = ({ client }) => {
  client.base = 'https://api.example.com'
}
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: url
import { SAMPLE_API_URL } from '@/helpers/sample.constant'

export const pointAt = ({ client }) => {
  client.base = SAMPLE_API_URL
}
```

---

## 8. Max File Length — 500 Lines

Files exceeding 500 non-blank, non-comment lines are an ESLint error.
Split the file into smaller units before committing.

---

## 9. Tests — `test()` + Semantic Queries

```ts
// ❌ wrong
it('renders', () => { ... })
screen.getByTestId('title')

// ✅ correct
test('renders the item title', () => { ... })
screen.getByRole('heading', { name: /item title/i })
```

- Use `test()`, never `it()`
- Semantic queries only: `getByRole`, `getByText`, `getByLabelText`
- No `data-testid`, no `container`, no `getByTestId`
- One test file per component/hook
- **A `test.each` title names its row** (`local/test-each-title`,
  harness/lint-rules LINT-10): `'%s'` with the row's name as its first
  element, or a descriptive title with a printf placeholder (`%s`, `%d`, `%i`,
  `%f`, `%j`, `%o`, `%#`, `%$`) or a `$name`. `test.for`, a longer chain and a
  table written as a tagged template are read the same way, and so is a title
  held in a constant of the file.

```ts
// ❌ wrong — every row prints the same title
test.each(ROWS)('parses the row', (name, value) => { ... })

// ✅ correct
test.each(ROWS)('%s', (name, value) => { ... })
test.each(ROWS)('parses %s as %d', (name, value) => { ... })
```

<!-- region web-next -->

- **A unit's test lives in the `__tests__/` of the unit's own folder and carries the unit's
  stem**: `X/Y.<suffix>.tsx` is tested by `X/__tests__/Y.<suffix>.test.tsx`. That holds in a
  block folder (`components/ui/ErrorState/__tests__/ErrorState.component.test.tsx`), a hook's
  own folder, a folder of plain units (`lib/query/__tests__/useAppQuery.hook.test.ts`), a
  package's `src/` folders, and for a unit outside `src/`: `apps/web/next.config.ts` is tested by
  `apps/web/__tests__/next.config.test.ts`. An index file is a unit like any other. Owner
  decision 57 (2026-11-15) chose this over a test beside its unit.

<!-- endregion web-next -->

- An Expo Router route test is named after its route file as `<route>.route.test.tsx`, in the
  `__tests__/` of the route's folder: `src/app/_layout.tsx` is tested by
  `src/app/__tests__/layout.route.test.tsx`, `src/app/index.tsx` by
  `src/app/__tests__/index.route.test.tsx`. Metro's default `resolver.blockList` keeps every
  `__tests__/` out of the bundle, so Expo Router never reads a route test as a route.
- A test imports a unit under `src/` through the alias (`@/lib/query/useAppQuery.hook`), never
  `../`; `@app/tooling`, plain `.mjs` with no alias, is the one workspace that uses `../`.
- `src/test/` (setup, the test helper, MSW handlers and server, module mocks) and `__mocks__/`
  are shared test infrastructure, not unit tests, and no rule judges where they sit.

<!-- region sdd -->

- `pnpm verify:tests` fails a test beside its unit, one in a higher `__tests__/`, one whose stem
  names neither a unit of the folder that holds its `__tests__/` nor that folder (a folder is a
  unit, tested by a test named after it in its own `__tests__/`), and a `__tests__/` inside
  another; no test is exempt. `pnpm tests:into-blocks` moves every test it can place with `git mv`, rewriting the
  test's relative imports and every citation of its old path in `openspec/specs/` and `docs/`;
  a project that adopts the rule runs it once. The Vitest configs read `src/**/__tests__/` and
  the workspace's root `__tests__/`.

<!-- endregion sdd -->

- Every Vitest suite runs shuffled. `@app/tooling/vitest-sequence` seeds the order of the tests
  inside each file from the commit, so a test that passes only after another one can fail on the
  next commit. A checkout with no commit fails to load the config unless `VITEST_SEQUENCE_SEED`
  is set. Each run prints its seed, and
  `VITEST_SEQUENCE_SEED=<seed> pnpm --filter <workspace> test` replays that order. A package's
  `vitest.config.ts` builds on `packageTestBase` (`@app/tooling/vitest-package-base`) and states
  only its `include`; an app config takes `sequence: testSequence({ packageDir: __dirname })`.

---

## 10. Auto-Sort — Imports, Keys, Props

Enforced by ESLint (`simple-import-sort`, `sort-keys-fix`,
`perfectionist/sort-interfaces`, `perfectionist/sort-enums`,
`sort-destructure-keys`, `react/jsx-sort-props`).
Run `pnpm lint:fix` to auto-correct before committing.

---

## 11. No JSX Prop Spreading

Every file, a `ui/` block included (`local/no-jsx-spread`, the detection of
`react/jsx-props-no-spreading` under a message that names the fix,
harness/lint-rules LINT-03; the owner, 2026-12-03, translated from Spanish:
"never ...props… if something is needed it is connected and that's it"). A
block names each prop it hands on, and its props type declares only those.

```tsx
// ❌ wrong — Button.component.tsx forwards whatever it is given
export const Button = ({ variant, ...props }: IButtonProps) => (
  <button className={buttonVariants({ variant })} {...props} />
)

// ✅ correct — it connects what its callers pass
export const Button = ({ disabled, onClick, type, variant }: IButtonProps) => (
  <button
    className={buttonVariants({ variant })}
    disabled={disabled}
    onClick={onClick}
    type={type}
  />
)
```

**Check one file**: `pnpm exec eslint <path>` from the repository root.

---

## 12. Component Folder Casing

A block folder takes the casing its layer's row of `.agents/contracts/architecture.json`
names: **PascalCase** under `screens/`, `providers/`, `components/` (the containers),
`templates/`, `components/ui/` and `services/`, and **kebab-case** under `lib/`. A child folder
keeps its row's name (`components/`, `hooks/`, `models/`), and `app/` takes its router's names.

**A block holds at most one helper, named after it**: `<Name>.helper.ts`, or
`<domain>Source.helper.ts` in a service domain. A hook in a `hooks/` folder is a block of one
file, whose one helper is `<useName>.helper.ts`. A second helper is a sign of a second block, or
belongs in `src/helpers/`. Only a `lib/` folder holds as many as its library needs.

---

## 13. Prettier — Format Contract

```json
{
  "semi": false,
  "trailingComma": "none",
  "singleQuote": true,
  "printWidth": 75,
  "tabWidth": 2,
  "endOfLine": "auto"
}
```

No semicolons, single quotes, 75-character print width.

Prettier formats code and JSON, never Markdown: `.prettierignore` lists
`*.md`. Markdown is prose, and Prettier broke two docs and realigns a whole
table when one cell changes. `verify:maps` checks the links of `docs/maps/global-map.md`
and `verify:specs` the shape of `openspec/`; the links of every other doc are
checked in review. Align a table by hand when you edit it.

---

## 14. Data Flow

```
View → Hook → useAppQuery / useAppMutation → Service → runQuery | runCall → Source
                    └── adapter ({ dto }) => view, the wrapper's `adapter` option
```

- Views render and dispatch — no data fetching
- Hooks call `useAppQuery({ key, query, adapter })` and
  `useAppMutation({ key, mutation, adapter, invalidates })` from `src/lib/query/`, never
  TanStack Query, whose types stay behind the seam's own (`AppQueryClientType`)
- A query that cannot run yet, an id not known, is `query: undefined`, which the wrapper holds
  with `skipToken`; never an id faked as `''`
- Services are one runner call (§6); the source owns the request
- Adapters are pure functions — no side effects, no I/O — and only the wrapper calls them
- A mutation names the keys it `invalidates`; the wrapper refreshes them before its success
  toast

---

## 14a. Logic in Hooks — Views Stay Render-Only

Separate logic from rendering. A `*.component.tsx` / `*.screen.tsx` is
**render and composition ONLY**. The moment a view holds logic, that logic
moves into a colocated `use{Name}.hook.ts`.

A `use{Name}.hook.ts` is **REQUIRED** when a view contains LOGIC. LOGIC means
any of:

1. **State** — 2+ `useState`, OR a single `useState` holding derived / business
   / multi-value data (NOT a single trivial boolean open/closed toggle).
2. **Behavioural hooks** — any `useEffect` / `useMemo` / `useCallback` /
   `useRef` that carries behaviour.
3. **Branching handlers** — an event-handler body with branching or 2+
   statements (validation, state+callback combos, conditional navigation, cache
   invalidation).
4. **Derivation** — a data transform / `.map` / `.filter` / `.sort` / `.reduce`
   in the render body that is **captured into a variable** and produces a NEW
   shape (i18n view-model mapping counts).
5. **Async** — client-side `async` / `await` / `.then` / `fetch`.

**ALLOWED INLINE** (no hook required):

- Pure presentational render.
- ONE `useState` boolean toggle (`isOpen` / `isExpanded`) with a single trivial
  setter.
- Direct prop pass-through handlers — `onPress={onPress}` or
  `onPress={() => onPress?.()}`.
- `.map` over a prop/hook array **inline in JSX** that ONLY renders JSX (no
  captured new-shape derivation).
- RSC async **server** components that call a data / use-case layer (a Next.js
  App Router framework pattern). A NAKED service call still belongs behind a
  loader / use-case — keep the screen body an await-and-render, not a raw
  service call wired straight into JSX.

### Enforcement

The deterministic subset is enforced by ESLint and is a **hard gate** (ERROR):

| Check                                                                   | Where                                           | Tier  |
| ----------------------------------------------------------------------- | ----------------------------------------------- | ----- |
| 2+ `useState` in a view                                                 | `local/logic-in-view`                           | ERROR |
| Exactly 1 `useState` (trivial toggle vs business state — not decidable) | `local/single-use-state`                        | WARN  |
| `useEffect` / `useMemo` / `useCallback` / `useRef` in a view            | `no-restricted-syntax` (FORBIDDEN_HOOK_CALLEES) | ERROR |
| Event handler with 2+ statements / `if` / `switch` / `await`            | `local/logic-in-view`                           | ERROR |
| Captured `.map` / `.filter` / `.sort` / `.reduce` (not inline in JSX)   | `local/logic-in-view`                           | ERROR |
| Client `async` view body / `.then` chain                                | `no-restricted-syntax` (NO_ASYNC_VIEW)          | ERROR |

<!-- region web-next -->

`apps/web` RSC async screens are an explicit allowlist
(`RSC_ASYNC_SCREEN_OVERRIDE`) — they may be `async`, since RSC vs client is not
distinguishable by file suffix. Every other rule above still applies to them.

<!-- endregion web-next -->

Whether a single `useState` is a trivial toggle, whether a one-statement handler
hides business meaning, and whether a derivation is "trivial" are **not
statically decidable** — they stay WARN-tier guidance, caught in review / by the
`fractal-verify` skill.

---

## 15. English Everywhere

All identifiers, comments, file names, and commit messages are in English.
UI strings go through the i18n layer (`@app/i18n`): every user-facing string of
a component or an adapter is a catalog message, in every catalog, accessibility
labels included. An adapter returns data, never a sentence (an item's age is a
unit and a count), and the component words it through the catalog in the
active language.

**A block reads its copy through the app's translator**, never a translation runtime. Both
apps give the same `IAppTranslator` of `@app/i18n`: `useAppTranslator()` of
`@/lib/i18n/useAppTranslator.hook`, and on the web `getAppTranslator()` of
`@/lib/i18n/appTranslator.adapter` in a server component. It holds `t({ key, params })`,
which takes one object like every function of the template, whose key is a full path of the
English catalog (`TranslationKeyType`, so a path the catalog lacks
and a namespace fail typecheck); `has(key)`, which turns a string that arrives at run time,
such as an `AppError`'s message key, into a key; and `locale`, the active language.

```ts
// WRONG — a block reaches the runtime, and reads differently in each app
const t = useTranslations('items.dashboard') // web
const { t } = useTranslation('translation', { keyPrefix: 'items.dashboard' }) // mobile

// WRONG — positional arguments
t('items.dashboard.listResults', { count })

// RIGHT — the same line in both apps, one object, the key in full
const { t } = useAppTranslator()
t({ key: 'items.dashboard.listResults', params: { count } })
```

next-intl, react-i18next and the i18next family are imported only by each app's
`src/lib/i18n/` and the framework files that must name them (§ 23). A test mocks
`@/lib/i18n/…` or renders through the app's test helper (`renderWithIntl`, `renderWithI18n`).

---

### 15.1 i18n Catalog Conventions

Catalog keys use **PascalCase namespace segments, camelCase leaf segments**,
plus two verbatim exceptions that mirror external shapes:

- numeric-index maps (`weekday.0`…`weekday.6`, `byCode.404`),
- snake_case enum-value keys copied from database enums (`status.past_due`).

Anything else — kebab-case, spaces, SCREAMING, non-ASCII, a leading digit — is
drift.

Every catalog value must be non-empty and keep its ICU MessageFormat braces
**balanced**. ICU uses single braces (`{count}`) nested for plural and select,
so the structural check is brace balance, not a `{{` scan.

The catalog key type is the shape of the English catalog, the catalog of the
default and fallback language, and `RESOURCES` is typed by it: a catalog that
lacks a key of the English one fails typecheck.

<!-- region i18n -->
> Status: **cross-locale key parity is enforced** by
> `packages/i18n/src/locales/__tests__/resources.constant.test.ts` inside `pnpm validate`:
> it compares every catalog of `RESOURCES` with every other and needs one per supported
> language. Key **casing** and brace balance are not yet enforced. Tracked in §21.

<!-- endregion i18n -->

---

## 16. Conventional Commits

Enforced by commitlint on the `commit-msg` hook, and on the commits of a pull request by CI's `commitlint` job, which also catches a `--no-verify` commit; in both, commitlint's default ignores pass, unlinted, a message with any line that starts `Merge pull request`, `Merge branch …`, `Merge … into …` or `Merge tag …`, one whose first line starts with `Merged`, `Merge remote-tracking branch`, `Automatic merge`, `Auto-merged`, `Revert`, `Reapply`, `fixup!`, `squash!` or `amend!`, or one that is only a version number.

```
feat(items): add search filter
fix(mobile): recover background service after OS kill
chore: update eslint config
```

No `Co-Authored-By` or AI attribution.

---

## 17. Per-Feature Definition of Done

Before marking a task complete:

- [ ] Loading, empty, and error states implemented: the block that draws the
      data takes one `state: DataStateType` of `@app/ui-contracts`, built by
      `toDataState` in the screen's hook, and renders it with `ui/AsyncBoundary`,
      through the project's `LoadingSkeleton`, `EmptyState` and `ErrorState` or
      its own fallback per state (`local/data-state-contract`)
- [ ] Unit tests pass (`pnpm exec turbo run test`)
- [ ] TypeScript clean (`pnpm typecheck`)
- [ ] No lint errors (`pnpm lint`)
- [ ] Build succeeds (`pnpm build`)

---

## 18. Validation Gate (definition of done)

Nothing is **DONE** until the validation harness is green.

After generating any feature, change, or fix:

1. **Run `pnpm validate`** — the deterministic gate. It runs
   the manifest gates and the lint-rule tests first (instant, so structural
   drift fails before anything expensive), then
   `turbo run lint typecheck test build format:check`, then the `verify:*`
   scripts, the diagram drift check and `knip`. Any failure is a BLOCKER.

   > Check the **exit code**, not the tail of a pipe. `pnpm validate | tail`
   > reports the exit status of `tail`, which is always 0. Use
   > `pnpm validate > log 2>&1; echo $?`.

2. **Run the grouped validator subagents** via `/validate-all` — four
   adversarial subagents run in parallel (G-tests, G-security,
   G-a11y-design-dod, G-architecture). Each returns a PASS/FAIL verdict with findings tagged
   BLOCKER / WARNING / INFO.

3. **Overall DONE** only when:
   - `pnpm validate` passes (exit 0)
   - Zero BLOCKERs across all validator groups

See `.claude/skills/validate-all/SKILL.md` for the full harness recipe and
`.claude/agents/validator.md` for the validator subagent definition.

Every subagent that writes code must be told to comply with this document
(`docs/code-standards.md`) as part of its prompt.

### 18.1 Security invariants (verify:security)

Static, binding, checked on every `pnpm validate` run by
`scripts/verify-security-static.mjs`:

- **No secret in a public namespace** — no `.env.example` declares a
  `NEXT_PUBLIC_` or `EXPO_PUBLIC_` key whose name holds `_SECRET`,
  `SECRET_KEY` or `_PASSWORD` _(#39)_.

<!-- region web-next -->

- **Origin lock** — `apps/web/src/middleware.ts` answers 403 to a request
  `originGuard.assertTrustedOrigin` does not trust, before anything else
  returns, in the shape `scripts/origin-lock.detect.mjs` reads; the status is
  a number or a constant that holds one, in the file or imported from the app
  _(#40)_.
- **Security headers versioned in code** — `apps/web/next.config.ts` sets
  `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy` and `Strict-Transport-Security` on every path, each to
  a value that reaches the minimum `scripts/security-headers.constant.mjs`
  gives it _(#41)_.

<!-- endregion web-next -->

- **Sentry scrubs PII** — every Sentry client of an app or a package, found by
  its `init` call, returns from `beforeSend` and `beforeBreadcrumb` only what
  `scrubPII` returns, or null _(#42)_.

<!-- region web-next -->

- **Every route handler declares its cache** — every `route.ts` under
  `apps/web/src/app` exports `dynamic = 'force-dynamic'`, answers with a
  `Cache-Control: no-store` header, its parts written there or in constants,
  or exports `dynamic = 'force-static'`, only for a handler that reads nothing
  of the request: no method that takes a parameter, no `next/headers` reached
  through its imports inside the app. A server route outside `src/app` (a root
  `app/`, a `pages/api`) fails, and so does an app with no route handler; the
  gate prints how many it judged of how many it found _(#46)_.

<!-- endregion web-next -->

---

## 19. Error Surfacing — One Global Path

Errors flow through **one** path. Screens and hooks must not bypass it.

- **Typed errors only.** Services throw an `AppError` (`@app/core`) carrying
  `messageKey` (i18n) + `code` + optional `cause`, and only through a runner (§6):
  `runQuery` throws the one its descriptor names, `runCall` the one `buildServiceError`
  classifies. User-facing copy lives in the `messageKey` — **never hardcoded** in a hook or a
  screen.
- **Centralized resolution.** One resolver owns the precedence:
  explicit override → `AppError.messageKey` via i18n → `error.message` →
  generic fallback.
- **An explicit override is a rare exception.** Default to letting
  `messageKey` resolve. Pass an override only when a screen genuinely needs
  different copy than the domain error, and say why on the line above.
- **Where each error type shows:**

  | Error type                   | Channel                                   |
  | ---------------------------- | ----------------------------------------- |
  | Field **validation**         | inline, on the field                      |
  | **Mutation** (server/domain) | global toast, from `messageKey`           |
  | **Query** (data load)        | per-screen `ErrorState` / `AsyncBoundary` |
  | **Render** crash             | global `ErrorBoundary` + `ErrorState`     |

- **Never couple a server or domain error to a form field's error state.** A
  failed login is not a "wrong password" on the password field.
- **Single-sourced observability.** Every failed query and mutation is captured
  **once**, in the `QueryCache` / `MutationCache` `onError` sink, PII-scrubbed
  via `scrubPII` and `sanitizeQueryKey`. No ad-hoc `captureError` in hooks or
  screens — only code under `src/lib/**` may capture directly.
- **`messageKey` parity.** Every `messageKey` must exist in **all** i18n
  catalogs, or the toast silently degrades to the raw technical message.

> Status: the ports and helpers exist (`AppError`, `buildServiceError`,
> `scrubPII`, `sanitizeQueryKey`), and both apps follow the table: `useAppQuery`
> queues no toast and the dashboards show their `ErrorState`, `useAppMutation`
> queues the toast, and the error boundaries report a crash once through
> `reportBoundaryError` in `src/lib/observability/`. A query key holds its
> dynamic values in a trailing params object, which `sanitizeQueryKey` always
> redacts. A service throws only through a runner (`local/service-calls-runner`); the
> **mechanical** check of the rest of the contract is not yet here. Tracked in §21.

---

## 20. Lint Severity Ratchet

Warnings are **scaffolding, not a resting place.** A rule shipped at `warn` is a
rule mid-migration; the target for every rule is `error` under a
`--max-warnings 0` gate, so neither an error nor a warning can pass.

**The ratchet:** clear a rule's backlog → flip it to `error` → it can never
regress. Never flip a rule to `error` over code that still violates it. Never
leave a rule at `warn` forever.

**Flexibility without weakening the gate** — two tiers, in order of preference:

1. **Tune the rule** (options, selectors) so it never fires on the legitimate
   pattern. Zero noise. Best.
2. **Scoped path override** — `off` for one glob, when the false positive is
   _systematic_ in one area, declared in `eslint.config.mjs`.

**No inline disable**: an `eslint-disable` comment, `@ts-expect-error`,
`@ts-ignore` or `@ts-nocheck` skips a check, which the LAW "A check is never
forced or skipped" (`AGENTS.md`) forbids. A vendor's signature the rules
reject is met in one adapter that hands the code a shape they accept. The
config sets `noInlineConfig`, so no comment changes a rule, and
`local/no-inline-directive` (harness/lint-rules LINT-02) reports every ESLint,
TypeScript, `prettier-ignore` and coverage (`c8`, `v8`, `istanbul`,
`node:coverage`) directive at `error`, one on the last line of a block comment
included, where TypeScript obeys it; `pnpm verify:no-force` reads the same
directives in the files ESLint does not lint.

```ts
// ❌ wrong — the comment hides a positional signature from the rule
// (an ESLint disable comment naming local/single-object-params)
export const onMessage = (event: MessageEvent) => handle({ event })

// ✅ correct — the vendor's shape is met in one adapter; the code takes one object
export const onMessage = ({ event }: IOnMessage) => handle({ event })
```

**Check one file** before the full gate: `pnpm exec eslint <path>` from the
repository root, and `pnpm verify:no-force --path <path>` for a script, a
config, a workflow or a doc.

> **No allowlist files.** A `*-allowlist.json` freezes a backlog into a file
> nobody reads and the ratchet stops moving. A rule either passes clean here, or
> the code is fixed, or the rule does not land.

<!-- region template-maintainer -->
> See `docs/GENERALIZATION_PLAN.md` decision 1.

<!-- endregion template-maintainer -->
>
> **The exceptions.**

<!-- region english-artifacts -->
> `scripts/verify-english.allow.json`, the allowlist of
> `verify:english` (§15), cannot hold a backlog: it holds one entry, the vendored
> archify's `locales/es.json`, which archify reads at run time and which waits on
> the owner (under the LAW "A check is never forced or skipped"), each entry
> names its file, its line (the text or a pattern) and the reason the line keeps
> that text, and the gate fails an entry that excuses no line, so a stale one
> cannot stay.

<!-- endregion english-artifacts -->
> `eslint-style-positioning-allowlist.json`, read by the styling
> rules (§22), is held the same way: it ships empty, an entry names its file,
> its rule and why the value cannot move, and `verify:allowlist-freshness` fails
> an entry whose file no longer breaks its rule. The owner asked for it with
> the styling pillar (2026-11-14). `eslint-dependency-seam-allowlist.json`, read
> by `local/dependency-seam` (§23), is the one that can hold a backlog: the
> imports a migration has yet to move, frozen per file and package, each naming
> a migration the registry declares open, and counting only while it is open.
> `verify:dependency-seams` fails an entry whose import is gone, an entry whose
> migration is not open, an open migration no entry names and every import it
> does not list, so it only shrinks. F.8 drove it to empty, and the template
> declares no open migration, so it refuses any entry (decision 51, F59). See
> `docs/harness.md`.

> Status: **partial.** Every app and package lints with `eslint .`, with no
> `--max-warnings 0`, so a rule at `warn` does not fail it. No comment can
> switch a rule off (`noInlineConfig`, below), so there is no disable comment to
> report as unused. Tracked in §21.

---

## 21. Rule → Validation Coverage

Every rule needs a concrete validation method. **A rule that nothing validates
is not a rule — it is a wish.**

Methods: **lint** (ESLint, fails the gate) · **tsc** (a compiler flag) ·
**script** (a `verify:*` node script in `pnpm validate`) · **test** (a unit
test) · **hook** (a git hook) · **agent hook** (a runtime hook every tool call
of an agent passes through) · **CI** (a workflow job) · **review** (a human or
routed skill — it runs when someone routes to it, and not otherwise).

An instruction is not a gate. Two rules written in the same voice, in the same
file, hold very differently when one is backed by a hook and the other by prose.
This table exists so that difference is visible.

<!-- region template-maintainer -->

| Rule                        | Method        | Mechanism                                                           |
| --------------------------- | ------------- | ------------------------------------------------------------------- |
| §0 Reuse before scaffolding | review        | backstops: `knip`, `verify:maps`; `local/wrapped-import` refuses a primitive its `ui/` block wraps |
| §0 A screen renders a template | lint       | `local/screen-imports-templates`, in an app with `src/templates/`: a `*.screen.tsx` under `src/screens/` that exports no component it can find (a function, `memo` or `forwardRef` of one, `export { X }`, `export default X`), imports from `@/components/` anything but a template, returns anything but a template element or `null`, or renders an element that is not a template's, its own `components/`, `Suspense` or a fragment; not a screen-local block, a route entry or a test, nor whether the template picked is the right one, which review reads |
| §0 A template composes `ui/` | lint         | `local/template-imports-ui`: a file anywhere under `src/templates/`, its `hooks/` and `models/` included, importing anything but `ui/`, its own files, another template's barrel, `react`, `@app/ui-contracts`, `View`, `StyleSheet` or `Platform` of `react-native`, the layout constants, the tokens or a type; not a test |
| §0 The template catalog     | script + test | `docs:generate:check`: every template of the apps has its table in `docs/architecture/screen-templates.md`, generated from `@app/ui-contracts` and its type files by the TypeScript compiler, and every part's props take a contract; its cases in `docs:generate:test`; not the prose around the tables |
| §0 Docs name what they govern | script + test | `report:doc-drift`: every doc under `docs/` (audits, ADRs and the screen map template apart) holds `Governs` and `Verified against the code` lines, and fails when a governed file changed after that commit; the ticket flow runs it with `--touched-by` before Ready for QA and Ready to merge; not whether the doc says what the code does |
| §0 Docs cite real paths     | script + test | `verify:doc-paths`: every backticked repository path of the docs, `AGENTS.md`, `README.md`, the skills and the living specs exists and every cited line is in range; its cases in `verify:doc-paths:test`; not whether the line holds what the sentence says |
| §0 Every folder under `src/` is a layer, a block or a child its block allows | script + test | `verify:architecture` against `.agents/contracts/architecture.json`, every app; its cases in `verify:architecture:test`; not covered: a loose file at a layer's root, whose suffix is still checked |
| §0 A file imports only its layer's row of the matrix | lint | `local/layer-imports` at `error` on `apps/*/src/**`, type-only imports included; not covered: a specifier built at run time, and tests, which mock what their unit reaches |
| §0 A block reaches its own layer only as far as its row allows | lint | `local/layer-imports`: a screen, a service domain and a provider their own block only, a store no other store |
| §0 The layer contract is sound | script + test | `verify:architecture`: no layer named twice, no import of an unknown layer, no cycle |
| §0 The architecture docs show the contract | script + test | `verify:architecture` and `docs:generate:check`: the layer tree and the import matrix between their markers equal what the `layers` generator writes; not covered: the prose around them |
| §0 The placing skills cite the contract | test | `verify:architecture:test`: `arch`, `fractal-verify`, `component`, `screen` and `modify` name it; not covered: a layer list restated by hand, which review reads |
| §0 Shared at the root only with two or more consumers | review | G-architecture of `validate-all`, by each layer's review note; no check knows the next consumer, so a shared unit with one consumer may be waiting for its second |
| §0 A ui block holds no domain; a provider holds only root wiring | lint + review | the matrix in part (`local/layer-imports`: a ui block reaches no store, service or hook); the rest G-architecture, since it needs the code's intent |
| §0 Listings come from their source | script + test | `docs:generate:check`: the skills, agents and gate steps lists are generated between `generated` markers from their folders and registry; its cases in `docs:generate:test` |
| §1 Arrow only               | lint          | `func-style` + `no-restricted-syntax`                               |
| §1.1 ES6+ over ES5          | lint          | `local/no-let` + `no-var` + `local/no-loop` + `local/constant-placement`, by pattern, the root tooling and `e2e/` included |
| §1.2 Comment discipline     | lint          | `local/no-justifying-comment` — narrow set; broad tell stays review |
| §1.2 No comment by default; one that disagrees with its code is fixed or deleted | review | no check compares what a comment claims with what its code does; `qa-ticket` reads each comment of a pull request against its code before the merge; the [code quality loop](code-quality-loop.md) scores it as Q8 and turns a repeat into a proposed check |
| §2 Alias imports            | lint          | `no-relative-import-paths`                                          |
| §3 File suffixes            | lint          | `check-file/filename-naming-convention`                             |
| §3.1 Type placement         | lint          | `local/type-placement` on every TypeScript file; a `.d.ts` is a type file; not an inline object type (`({ a }: { a: string }) =>`), a JSDoc `@typedef` or a class, which review reads |
| §3.1 Constant placement     | lint          | `local/constant-placement`: a module constant the classifier calls one (LINT-06) outside a `*.constant.*` or `*.style.ts` file; not a test or its fixtures, a framework name in its route file, or a raw colour or copy, which the literal family owns |
| §3 A file's suffix is one its layer allows | script | `verify:architecture`; not covered: `app/` and `test/`, named by their frameworks |
| §3 A provider is a view with its test | lint + script | `check-file` and the view overrides on `*.provider.tsx`; `verify:tests` reports a provider with no test |
| §4 Naming conventions       | lint          | `@typescript-eslint/naming-convention` + `local/constant-case`      |
| §5 Single-object params     | lint          | `local/single-object-params` at `error`, tests, the root tooling and `e2e/` included; a shape another API dictates is read from the callee, the JSX attribute, or a package's type; not a method of ours that shares a language method's name, matched by name on any receiver (`api.map(…)`), a function of a stand-in folder, exempt by its path, or `({ ...rest })`, which names no field |
| §6 Service + adapter paired | script + test | `verify:pairing` (and `:test`): every domain folder of `src/services/` PascalCase, with its barrel, a service and each service's adapter |
| §6 One service layer        | script + test | `verify:pairing` (and `:test`): a folder named `services` anywhere under `src/screens/` fails, with no allowlist; not a `*.service.ts` outside any `services` folder, or a service that imports a screen's files, which review reads |
| §6 A service is one runner call | lint      | `local/service-calls-runner` on `apps/*/src/**/*.service.ts`: a `throw`, a `try`, an `AppError` or `Error` it builds, an `if` or `?:` whose test reads an `error`; not whether the descriptor it names is the right one, or a service outside the apps, which review reads |
| §6 Adapter purity           | lint          | `local/pure-domain-adapter` on `src/services/**/*.adapter.ts` |
| §7 No magic values          | lint          | `local/no-magic-value`, with `local/style-token-values` and `local/no-ui-literal` (harness/literals) |
| §8 Max 500 lines            | lint          | `max-lines`                                                         |
| §9 Tests per unit, in place | script        | `verify:tests` (and `verify:tests:test`) — presence and location    |
| §9 `test.each` titles       | lint          | `local/test-each-title`                                             |
| §10 Auto-sort               | lint          | `simple-import-sort/*`, `perfectionist/sort-*`, `sort-keys`         |
| §11 No JSX prop spreading   | lint          | `local/no-jsx-spread`, which is `react/jsx-props-no-spreading` with a message that names the fix; `ui/` included |
| §12 Component folder casing | script+lint   | `verify:structure`, reading the block layers, entries and casing from the layer contract; `check-file/folder-naming-convention` on every app's `src/components/ui/`, `src/templates/` and `src/providers/` |
| §12 One helper per block    | script        | `verify:structure`, reading the `helper` key of the layer contract: the one helper of a block, or of a hook of a `hooks/` folder, carries its name; a `lib` folder holds as many as its library needs |
| §13 Prettier                | **partial**   | `prettier/prettier` on workspace TS/TSX; `format:check` has no task |
| §14 Data flow               | review        | —                                                                   |
| §14 An adapter only through the wrapper | lint | `local/adapter-only-in-wrapper` on hooks, components and screens: an `adapt*` a module of a `services` folder exports, referenced anywhere but as the value of an `adapter` option; not an adapter reached another way, nor a server read, which adapts by hand because no wrapper runs on the server |
| §14 No id faked as empty    | lint          | `local/no-empty-id-fallback` on `apps/*/src/**`: `?? ''`, `\|\| ''` or an empty template after a name ending in `id`, `Id` or `_id`; not an id under another name, or another stand-in such as `'none'` |
| §14a Logic in hooks         | lint          | `local/logic-in-view` + `local/single-use-state`                    |
| Core import boundary        | lint          | `local/core-import-boundary` on `packages/core/src/**`              |
| Product events: a closed vocabulary | types + test | `IAnalyticsPort` takes an event of `ANALYTICS_EVENT` with the properties `ANALYTICS_EVENT_PROPERTIES` declares, proven by type tests through `@app/tooling/type-errors`; `pickTrackedProperties` drops the rest at run time; `analytics-standard:test` holds `docs/analytics.md` to the list |
| Product events: no personal data, snake_case, no origin key | lint | `local/no-analytics-pii-property` (keys read from `PII_KEYS`) + `local/analytics-property-shape` on `apps/*/src`, tests aside; a spread, a computed key or an object passed as a value is not read |
| Product events: the tier, a boolean or date named for what it holds, a personal value under a neutral key | review | the `product-analytics` skill; no rung reads what an event means or what a value holds at run time |
| §15 English everywhere      | script        | `verify:english` (allowlist: §20 exception); identifier lint `warn` |
| §15 Copy via the translator | lint + types  | `local/dependency-seam` keeps the runtimes in `src/lib/i18n/`; `TranslationKeyType` refuses a key the catalog lacks |
| §15.1 i18n catalogs         | test + types  | `resources.constant.test.ts` + typed `RESOURCES` — casing not yet   |
| §16 Conventional commits    | hook + CI     | `commitlint` on `commit-msg`, and the CI job `commitlint` over the commits of a pull request; not a message its default ignores pass (`Merge`, `Revert`, `fixup!` and the like) |
| §17 Loading, empty and error states | lint | `local/data-state-contract`, under `apps/*/src/components/` and `apps/*/src/screens/`: an interface or object type with two or more of `isLoading`, `isError` and `isEmpty`, and a component whose props declare a `DataStateType` it hands to no element; not a props type declared outside the app and `@app/ui-contracts`, nor a state handed to a hook or a call, nor whether the fallback a block passes fits it, which review reads |
| §17 The rest of the per-feature DoD | review | — |
| §18 Validation gate         | script        | the gate registry `.agents/contracts/gates.json`, run in order by `pnpm validate` (`scripts/validate.mjs`), and `pnpm validate:test` |

<!-- endregion template-maintainer -->

<!-- region web-next -->

| Rule                        | Method        | Mechanism                                                           |
| --------------------------- | ------------- | ------------------------------------------------------------------- |
| §18.1 The middleware holds the origin lock | script + test | `verify:security` #40 (`scripts/origin-lock.detect.mjs`): the exported entry of `apps/web/src/middleware.ts` keeps the guard's answer in a `const`, refuses `!trusted` with a 403 it follows to its number, and returns nothing before; a shape it cannot follow fails; not the matcher, which says which paths reach the middleware, nor what the guard decides, which their unit tests hold |
| §18.1 The next config sets the security headers | script + test | `verify:security` #41 (`scripts/security-headers.detect.mjs`): a rule of `apps/web/next.config.ts` that matches every path, with no `has` or `missing`, sets each of the five headers, and no rule sets one below its minimum; a list or a value it cannot follow counts for nothing; not a header set in the middleware, a route or at the edge, nor what the browser receives, which no test reads |
| §18.1 Every Sentry client scrubs what it sends | script + test | `verify:security` #42 (`scripts/sentry-scrub.detect.mjs`): every return of `beforeSend` and `beforeBreadcrumb` of every `init` is a call of the core's `scrubPII` or null, in every runtime; not what `scrubPII` removes, which its unit test holds, nor `beforeSendTransaction`, which a client that traces needs |
| §18.1 Every route handler declares its cache | script + test | `verify:security` #46 (`scripts/route-cache.detect.mjs`): every route handler under `apps/web/src/app` declares `dynamic = 'force-dynamic'`, a `Cache-Control` / `no-store` header on the `headers` it answers with, each part followed to its constant in the file or in another, or `dynamic = 'force-static'`; `force-static` is refused where a method takes a parameter, is exported in a shape the check cannot read, or `next/headers` is reached through the value imports inside the app; a server route outside `src/app`, and an app with no route handler, fail; its cases in `verify:security:test`; not request state reached through a workspace package, whether every response of a route carries its `no-store` or the header is of a request the route makes, a response an intermediary caches despite the headers, or a next app other than `apps/web` |

<!-- endregion web-next -->

<!-- region template-maintainer -->

| Rule                        | Method        | Mechanism                                                           |
| --------------------------- | ------------- | ------------------------------------------------------------------- |
| §19 Error surfacing         | **none yet**  | needs an `error-contract` verify script                             |
| §19 A service throws only through a runner | lint | `local/service-calls-runner` (§6 row above)              |
| §20 No inline disable       | lint + script | `noInlineConfig` + `local/no-inline-directive`; `verify:no-force` in the files ESLint ignores |
| §20 Severity ratchet        | **partial**   | no inline directive is possible; `--max-warnings 0` is still missing |
| §21 This table              | review        | —                                                                   |
| File ownership / init prune | script        | `verify:manifest` + `verify:manifest:coverage`                      |
| One instruction entry       | script        | `verify:instruction-entry` — `AGENTS.md` present, no `CLAUDE.md`    |
| No invisible Unicode        | script        | `verify:unicode-safety` — no zero-width, direction, tag or filler character in a tracked text file; the emoji joiner only in the i18n catalogs |
| CI actions pinned           | script        | `verify:workflow-pins` — every `uses:` a full commit SHA; local and `docker://` exempt; not whether the SHA is the tag its comment names |
| CI workflows hardened       | script + test | `verify:workflow-hardening` (and `:test`): every workflow under `.github/workflows/` pins every `uses:` (the check of `verify:workflow-pins`), declares a top-level `permissions:` with no write scope and a `permissions:` on every job, each a block of scopes at `read`, `write` or `none`, or `{}`, never `read-all` or `write-all`; a `pull_request_target` workflow checks out no pull request head (an `actions/checkout` `ref` or `repository` naming the head, its fork or a `refs/pull/` ref, `gh pr checkout` or a fetched pull ref in a script); no `run:` script holds `${{ github.event.* }}` or `${{ github.head_ref }}`; a line the gate cannot read is refused; not whether a scope is one the job needs, an untrusted value reaching a script through a step output, `inputs.*`, an `eval` of an `env:` value or `actions/github-script`, a `workflow_run` or `issue_comment` workflow that checks out a pull request, a head fetched by another action, YAML anchors and aliases, a composite action's `action.yml`, or a workflow shown in a doc |
| No markup from data         | lint          | `local/no-dynamic-inner-html`, over `apps/*/**` and `packages/*/**` by pattern, tests included: the value of a `dangerouslySetInnerHTML`, a JSX attribute or an object key (the props of `createElement`), is built only from literals, template literals, operators and choices over constants, arrays and objects written in place, `.join` and `JSON.stringify` of constants, a `const` of those (an array or object behind a name only `as const`), an imported ALL_CAPS name (§4), an enum member or a member read by a constant key; a prop, state, a parameter, a `let`, a global, any other call (a sanitizer included) and any other import are refused, with no exception list; not what an imported ALL_CAPS constant's module computes, which the naming rule (§4) and review hold, a prop spread onto an element, which `local/no-jsx-spread` refuses in every file, `ui/` included, nor `innerHTML`, `outerHTML`, `insertAdjacentHTML` or `document.write` |
| Every skill findable        | script        | `verify:skill-frontmatter` — frontmatter parses, `name` is the folder, description within 1,024 characters with `USE WHEN:` and `DO NOT USE:` (vendored skills: parse, name and length only); not whether the triggers are the right ones |
| No skill names a downstream project | script | `verify:skill-neutrality` — no file under `.claude/skills/` names a name `.agents/contracts/downstream-projects.json` declares, as a whole word in any case; not a name spelled another way, a project's domain vocabulary, or a project described without its name, which review reads |
| `AGENTS.md` fits Codex      | test          | `codex-budget:test` — CRLF bytes within `project_doc_max_bytes`     |
| Merged worktrees removed    | hook + test   | `.husky/post-merge` runs `worktrees:prune`, held by `worktrees:prune:test`: a merged worktree goes only when nothing in it would be lost, hidden edits and a moved branch included, and the main checkout fast-forwards only when it holds no tracked local change and git allows it; each removal is announced first, a worktree git unregistered while its removal failed counts as removed and its folder is tried four times, one real prune runs at a time, and a folder a removal left under `<repo>-worktrees` goes only in a run given `--finish-orphans`, then in every run once its marker exists, never with the default branch, while anything inside it was written in the last 10 minutes, or while it holds a file that is no install or build output and not the branch tip's blob at that path; a folder a removal could not delete is recorded in `prune-leftovers.json` so a later finishing run finishes it by its branch and tip, whatever its name; not a pull request merged on the forge with no local merge or pull after it, a merge run with `HUSKY=0`, which skips every hook, or what the pruner's `NOT_COVERED` names |
| Orphan processes ended      | agent hook + test | the process reaper (`reap:test`, `docs/harness.md` §3g): at every Claude Code `SessionStart`, and at most every 10 minutes per machine before the MCP launcher starts a server (`mcp:launch:test`), one reaper at a time (a lock is taken over only once its holder has ended, or after an hour), an orphan whose executable and script match a one-shot family of `.agents/contracts/process-reaper.json` is ended with its whole tree, its pid read again right before, never its own ancestry, a spared process (the MCP proxy, Git for Windows, tmux), persistent or watch work, a process younger than the grace or anything outside the families; not a runaway that still has its parent, an orphan outside the families, an orphan whose parent pid a process that does not read as newer reused, or Codex, OpenCode and Copilot, which run no adapter and sweep only through a server the launcher starts |
| MCP servers by area         | script + test | `verify:mcp-docs` (and `:test`): every catalog server has the area `web` or `mobile` and runs `node scripts/mcp/launch.mjs <its name>`, and every `.mcp.json` catalog server and launcher entry runs it with one catalog name; every shared pin of the catalog holds only its name, package, exact version and entry, with no address, takes no catalog server's name or package and no other pin's name, and no `.mcp.json` server is named like one; `mcp:launch:test`: the launcher starts a server only when `ATL_MCP_AREA` is unset, empty or names its area, importing the pinned entry in its own process after a bounded orphan sweep it runs at most every 10 minutes per machine, and `pnpm mcp:shared` prints, writing nothing, the Claude Code, Codex and OpenCode entries of each shared pin at `<ATL_MCP_SHARED_ORIGIN>/servers/<name>/mcp`, and none while that origin is unset or not an http or https origin; not whether a machine sets `ATL_MCP_SHARED_ORIGIN` or runs the proxy that serves the shared pins, whether a session was opened from its area's Desktop environment, a server whose entry starts only as the main module, nor Codex and OpenCode, which have no area yet |
| Updaters declared in full  | script + test | `verify:updaters` (and `:test`): every entry of `.agents/contracts/updaters.json` holds exactly its eight keys, a unique kebab-case id, `pnpm <script>` commands of root scripts and a `runsIn` of `ci` and `local`; not whether an updater writes only what it declares |
| An updater proposes a rule change | script + test | `verify:updaters` refuses a `writes` path the write guard's `ruleFor` calls a rule file, or a wildcard, unless `proposal` is true; `updaters:run:test`: a diff that touches a rule path opens a draft labelled `rule-proposal` quoting the LAW, and no run merges, approves, enables auto-merge or pushes the default branch (`docs/harness.md` §3i) |
| Suites safe in a git hook   | test          | `hook-git-dir:test` + `git-free-env:test`; each suite that spawns git runs one end-to-end case under `withHookGitDir` and asserts the decoy `GIT_DIR` is left alone; not a suite that never adds the case, or a git a child starts with the hook's variables a suite passed it, which review reads |
| Agent projections in sync   | script        | `agent-harness:projection-check` — each projection equals its source |
| Every agent names its grader | script       | `verify:agent-context` (and `:test`) — every agent has a `gradedBy` in `.agents/agent-context.json` naming skills that exist, a `writes` that is true or false, a well-formed `surface` if any, and no other key, and no entry outlives its agent; not whether the skill is the right grader, whether `writes` is the right one, or that its evals ever ran |
| Harness settings in one file | script     | `verify:harness-config` (and `:test`) — `.agents/harness.config.json` holds only the sections and settings `.agents/contracts/harness-config.schema.json` declares, each a value it allows, every list item one its `items` allows, no text shorter than its `minLength`, and every required one there, the project's `identity` among them, and neither file gives a key twice in one object; the schema uses only keywords the gate reads, `additionalProperties` only as `true` or `false`, and every object outside an `if`, `then` or `else` sets it to `false`, so every key the config holds is one the schema declares; not whether a setting is the right one for the project, whether `identity` names this project rather than the template, or whether the tree agrees with it |
| Heavy gates within the machine's budget | script + test + review | `gate:budget` (`gate:budget:test`, `docs/harness.md` §3h): one more heavy gate may start only while fewer of the command lines `gateBudget.commands` matches run on the machine than `gateBudget.maxGates`, a push and the validation it spawns counted as one, and the available memory reaches `gateBudget.freeMemoryGB`; a budget out of range, a config or a process list it cannot read each refuse; the architect runs it before each gate turn (`ticket-flow` rule 9), which review holds; not a turn granted whose gate has not started, a heavy command no pattern matches, a gate on another machine, or a session that starts a gate with no turn |
| `AGENTS.md` LAWs            | review        | one test reads a LAW: `verify:no-force:test` holds the sweep's exceptions to the ones `AGENTS.md` registers; the first two below have an agent hook too |
| LAW: a rule is not edited to fit the work | agent hook + review | the write guard (`write-guard:test`, `docs/harness.md` §3f): in Claude Code, an Edit, Write, NotebookEdit, Bash or PowerShell write of a rule file of `.agents/contracts/write-guard.json` asks the human, the main session included, and a read-only agent is refused; while an approved SDD change is open, a rule file its `approval.json` lists is judged as any other path, never one the policy marks `"approvable": false`, and a Bash or PowerShell write of an SDD change folder itself asks, so a change copied in or moved back from the archive cannot plant a record; `write-guard:approval` checks one record; Bash globs, braces, folders written by name, git subcommands that rewrite the tree and programs the guard does not know are read too, a command the guard cannot read asks only when it names a rule path, and a call past its 5 s deadline is refused or asked, never let through; not the inside of a script, a rule path a command builds, a command that rewrites rule files without naming one (`git reset --hard`, `rm -rf .`), an `approval.json` a git merge, pull, rebase, cherry-pick, apply or stash pop brings from a commit, a patch or the stash, perl, ruby and git writes the guard does not list, PowerShell writes other than its write cmdlets, Codex, OpenCode or Copilot, which run no adapter yet, a mistake inside a file an open approval lists, or why a rule changed, which review reads |
| LAW: a check is never forced or skipped | agent hook + script + test + review | `verify:no-force`, over every tracked script, git hook, CI workflow, JSON config, shell fence of a doc, and JavaScript and TypeScript file, skipped tests included, each value read in the call or in the constant it comes from, and failing on a file of a kind it neither reads nor lists as not read, with its reason; the no-force hook (`no-force:test`, `docs/harness.md` §3j): in Claude Code, a Bash or PowerShell command that passes `--force`, `--force-with-lease`, any `--force-*` or `-Force` on any tool, `--no-verify`, `taskkill /F`, `rm` with an `f` among its short options, `HUSKY=0`, or a git short option that forces or skips (`-f` of add, clean, fetch, mv, push, rm, tag and worktree, `commit -n`, `branch -D`, `-M` and `-C`, `checkout -B`, `switch -C`, `--discard-changes`) is refused with a reason that names the LAW, through a wrapper, a group, a pipeline and a substitution too; it fails closed, refusing every call while it is broken; `updaters:run:test` proves no git, gh or shell call of the updaters' runner forces or skips, or passes a `+` refspec; not a short `-f` outside git, `rm` and taskkill, or a git letter outside its table (`rebase -f`, `submodule -f`, `worktree add -B`); a `+refspec` push; `bash -c`, `cmd /c`, xargs, an alias, a variable or a PowerShell splat or abbreviated `-Fo`; Codex, OpenCode or Copilot, which run no adapter yet |
| LAW: check the present before acting on a note | review | no gate reads what a session checked before a step, what a note claimed, or whether it has aged; § What backs each LAW says what a reviewer looks for |
| LAW: say it when it is wrong | review | no gate reads a reply; not whether a mistake the agent saw was said before the work, or whether a recommendation changed with no new fact |
| A development server starts from the agent's own shell (`AGENTS.md` § Conventions) | review | which tool started a process leaves nothing in the tree; not a server left running after its run, or one started on another run's port |
| `AGENTS.md` Router          | script        | `verify:router-coverage` — every "Load skill" cell a shipped skill, every skill a row, every "Validated by" script one `package.json` defines; not whether a row routes the right requests, which review reads |
| §22 Screens only position   | lint+script   | `local/style-positions-only` + `verify:allowlist-freshness`         |
| §22 Values are tokens       | lint+script   | `local/style-token-values` on the source of every app and package, the tokens aside, + `verify:allowlist-freshness`, which reads the views and `*.style.ts` files of the apps |
| §22 The kit behind `ui/`    | lint          | `local/ui-kit-boundary` on every app                                |
| §22 A primitive through its block | lint    | `local/wrapped-import`: a `react-native` primitive a `ui/` block is named after, only under that block; not `Pressable`, `TextInput` or a block that stands in under another name (`ui/Toggle` for `Switch`) |
| §22 One `tv` on web         | lint+test     | `local/dependency-seam`: the helper is `tailwind-variants`' seam    |
| Token outputs generated     | script        | `verify:theme-sync` (and `:test`): each equals its regeneration     |
| §23 Packages in their seams | lint+script   | `local/dependency-seam`: every import, re-export, `import()`, `require()`, `import()` type and `vi.mock` of a package, type-only ones included, only inside its seam, and an unregistered package nowhere; `verify:dependency-seams` the same for the configs ESLint ignores; not a specifier that is not a literal, a triple-slash reference, `declare module`, CSS or JSON, or a vendor type a wrapper re-exports |
| §23 Every package registered | script       | `verify:dependency-seams`: every `package.json` dependency registered, no stale or malformed entry, every seam glob matching a file, the allowlist holding only the imports that still break the rule, each under a migration the registry declares open, and no open migration that no entry names; not a subpath entry no file imports any longer, a new allowlist entry for a new import under a migration still open, or whether a seam is the right one, which review reads |
| §23 A seam's public type is vendor-free | lint | `local/seam-type-vendor-free` on `apps/*/src/lib/**/*.type.ts`: an import or `import()` type of a package outside the `core` category of `.agents/contracts/dependencies.json`; not a vendor type a seam's hook or helper hands out through an inferred return, which review reads |
| §23 The names a wrapper owns | lint         | `local/wrapped-import`: the `expo-router` hooks and `router`, only under `src/lib/routing/`; not a subpath of `react-native` or `expo-router`, a `vi.importActual` or an `import()` type, whose names it does not read, or a `ui/` block added while an editor's ESLint server runs |
| §24 One rule set, every app | test          | the fixture apps of `eslint-local-rules/__fixtures__/apps/` (`verify:lint-rules:test`) |

**Rows that read "none yet", "warn only" or "partial"** are not aspirations
hidden in prose — they are named gaps with a named mechanism, tracked as
harvest work in
`docs/GENERALIZATION_PLAN.md` phases 2 and 3. A row moves to a real method only
when the mechanism lands **and passes clean with no exemption file**; the
`verify:english`, styling and dependency-seam allowlists are the three
exceptions, and §20 says how they stay honest.

<!-- endregion template-maintainer -->

### What backs each LAW of `AGENTS.md`

The first three were moved from `AGENTS.md`, word for word; each LAW there keeps one line that
points here.

**Styling lives in the components.** Backed by five ESLint rules at `error`,
`local/style-positions-only`, `local/style-token-values`, `local/ui-kit-boundary`,
`local/dependency-seam`, which keeps each kit package, its types included, inside its registered
seam, and `local/wrapped-import`, which keeps a `react-native` primitive inside the `ui/` block
named after it; by `verify:dependency-seams`, which fails a dependency the registry does not
list; and by `verify:allowlist-freshness`, which keeps `eslint-style-positioning-allowlist.json`
shrinking: it ships empty, an entry names its file, its rule and why the value cannot move, and
the gate fails an entry whose file no longer breaks its rule. §22 says what they do not see.

**A rule is not edited to fit the work.** Enforced by the write guard (`docs/harness.md` §3f,
`pnpm write-guard:test`): in Claude Code, an Edit, Write, NotebookEdit, Bash or PowerShell write
of a rule file asks the human first, the main session included, and a read-only agent is
refused. A rule file the `approval.json` of an open SDD change lists, written on the owner's yes,
no longer asks; a file of the guard itself, an approval record and a Bash or PowerShell write of
an SDD change folder itself always do. It does not read a script's inside, nor
run in Codex, OpenCode or Copilot. Beyond that, review: no gate can tell why a rule changed, nor
whether a file an approval lists was edited well.

**A check is never forced or skipped.** Enforced by the no-force hook (`docs/harness.md` §3j,
`pnpm no-force:test`): in Claude Code, a Bash or PowerShell command that forces or skips is
refused, with a reason that names this LAW, and so is one it cannot read: the hook fails closed.
It reads through `eval`, `sh -c`, `pwsh -Command`, `find -exec`, `xargs`, `trap` and a here-doc
fed to a shell, and refuses `|| true`, `|| exit 0` and a moved `core.hooksPath`.
`verify:no-force` refuses the same force or skip written down in a tracked file, a skipped or
`todo` test included. Neither reads a short `-f` outside git, `rm` and taskkill, `cmd /c`, an
alias or a variable's value, and the hook does not run in Codex, OpenCode or Copilot. Beyond
that, review.

**Check the present before acting on a note.** Enforced by review alone; the owner approved that
on 2026-12-21 (translated from Spanish): "I approve it". No gate can hold it. What it forbids is
a step taken with no look at the present, and a gate reads files, not the steps of a session;
nor can one tell what a note claimed, or that it has aged. A reviewer looks for three things:
a report that names the command which showed the state it states; a request for approval that
says what was checked, and when; and a stale note corrected in the change that found it.

---

## 22. Styling Lives in the Components

The rule of the LAW of the same name in `AGENTS.md`, which quotes the owner's decisions of
2026-11-14 and 2026-11-15. Why a kit and each primitive have one wrapper, and what stays
direct: `docs/decisions/0002-every-library-behind-an-adapter.md`.

<!-- region design-tokens -->

| Who                                                                   | Holds                                                                                                            |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| A block under `src/components/ui/`, or a screen's own `components/`  | Its look: colour, background, border, radius, typography, shadow, opacity, states and variants, in `*.style.ts` |
| A screen, a route entry, a container under `src/components/<Name>/`  | Positioning only: flex and grid, gap, order, alignment, position and inset, z-index, placing size, spacing      |
| `src/helpers/layout.style.ts`                                         | The positioning classes the screens share                                                                        |
| `packages/tokens/src/tokens.constant.ts`                              | Every value: colours, scales, widths, glyph sizes, insets, fonts, shadows, motion; the generated outputs follow |

<!-- endregion design-tokens -->

- **A value is a token** (`bg-accent`, `max-w-content`, `px-pill-x`, `COLORS.accent`) **or a step of
  Tailwind's scale** (`px-2.75`, `duration-120`). Never a raw colour, a palette colour
  (`bg-white/…`) or an arbitrary value (`max-w-[28rem]`).

<!-- region design-tokens -->

- **A new value goes in the token source**, `packages/tokens/src/tokens.constant.ts`; then
  `pnpm --filter @app/tokens generate` writes the web theme, the NativeWind preset, the mobile
  theme variables and the theme names the shared `tv` registers. A generated file is never edited by hand (`verify:theme-sync`).

<!-- endregion design-tokens -->

<!-- region design-tokens+web-next -->

- `apps/web/src/app/globals.css` declares no value of its own.

<!-- endregion design-tokens+web-next -->

- **The kit sits behind `ui/`.** A UI kit, its primitives and its class helpers are imported by a
  `ui/` block only, so the look and the kit are one replaceable layer. Each primitive has one
  wrapper, and only its component file imports it (§23): `ui/Image` draws `next/image` on web,
  `ui/Gradient` `expo-linear-gradient` and `ui/StatusBar` `expo-status-bar` on mobile, and
  `ui/AsyncBoundary` wraps `react-error-boundary` in both. Every other block renders the wrapper.
- **A `react-native` primitive a `ui/` block is named after** is imported only under that block's
  folder, and every other file renders the block, another `ui/` block included: on mobile
  `ui/Text` for `Text`, `ui/Modal` for `Modal`, and `ui/Button` and `ui/StatusBar`, which stand in
  for theirs. `local/wrapped-import` reads the blocks from each app's `src/components/ui/` on disk,
  so a block added later covers its primitive with no list to edit. `ui/Text` takes the classes
  (`className`) and the `accessibilityRole` a block sets, beside its variant, style and line limit.
  `View`, `ScrollView`, `Pressable`, `TextInput` and every primitive no block is named after stay
  direct.
- **A block's public type names no kit type.** Its props are its own: a web block types its
  variants with unions its `*.constant.ts` declares, one `as const` object of option names per
  variant and the union it derives (`BUTTON_SIZE`, `ButtonSizeType`), as the mobile constants do, never
  with the kit's `VariantProps`; the async boundary's fallback takes `IAsyncBoundaryFallbackProps`
  and the status bar `StatusBarStyleType`, which mobile's theme seam `lib/theme` declares beside
  the root theme hook. `VariantUnionsType` of the shared variants helper reads
  the variants a `tv` config takes, and each block's `__tests__/<Block>.constant.test.ts` compares
  its unions and its objects' values with it, so typecheck fails when they disagree.
- **A different look** is a variant or a prop of a `ui/` block, never a class in the screen.

<!-- region web-next -->

- **A web `ui/` style file builds its variants with the shared `tv`**
  (`apps/web/src/components/ui/variants.helper.ts`), never the kit's own: the helper is the one
  seam of `tailwind-variants` and `tailwind-merge`, so `local/dependency-seam` refuses `tv` in any
  other file (§23). tailwind-merge,
  which `tailwind-variants` runs on every call, knows only Tailwind's own scales: it keeps both of
  two token paddings (`p-sm p-lg`), reads a token font size (`text-title`) as a colour and drops it
  next to a text colour, and drops a token shadow next to a shadow colour. The shared `tv`
  registers every name of `THEME_NAMES`, which the token generator writes from the web theme, under
  the tailwind-merge theme key of its namespace, so a new token needs no code change. `ui/Text`
  alone keeps `{ twMerge: false }`, so a tone or a weight set beside a variant keeps both
  classes.

<!-- endregion web-next -->

```ts
// WRONG — a screen style holds a look
export const LOGIN = { SUBMIT: 'h-12 rounded-full bg-accent-gradient text-accent-ink' }

// RIGHT — the screen positions the block that owns the look
export const LOGIN = { DIVIDER: 'my-6', FORM: 'flex flex-col gap-4' }
// <Button fullWidth type="submit">…</Button> · <Divider className={LOGIN.DIVIDER} label={…} />
```

> Status: **lint + script.** `local/style-positions-only` and `local/ui-kit-boundary`
> (`eslint-local-rules/`, `error` over both apps), `local/style-token-values` (`error` over the
> source of every app and package), and
> `verify:allowlist-freshness`; `local/dependency-seam` keeps a kit type out of every file but its
> seam, `local/wrapped-import` a `react-native` primitive out of every file but the folder of the
> block named after it, and each web block's constant test holds its unions to its `tv` config.
> **Not covered:** a block that stands in for a primitive under another name (`ui/Toggle` for
> `Switch`), and a primitive no block wraps alone (`Pressable`, `TextInput`); a raw HTML element a
> web block wraps (`<button>`), which is no import; a
> number in a React Native style written in a `*.style.ts` (`borderRadius: 18`); a class string in a `*.constant.ts`; a class
> a variable hides (`cn(STYLE.X, tone)`), judged where it is defined only if that file is a style
> file; a web block with variants whose constant test is missing, which review reads; and whether
> a `ui/` block's look is right, which is review.

---

## 23. Every Library Behind Its Seam

<!-- region template-maintainer -->

Decisions 51, 52 and 58 of `docs/INIT_AND_HARNESS_PLAN.md`, recorded with the registry, the two
rules, the gate and what stays out in `docs/decisions/0002-every-library-behind-an-adapter.md`.
The owner, 2026-11-15 (translated
from Spanish): "every package that is not core must be decoupled and have an adapter, in ui as a
wrapper for example", and "Not only the UI libraries, but all the libraries themselves."

<!-- endregion template-maintainer -->

**Every package is registered** in `.agents/contracts/dependencies.json`, the one answer to "where
may this be imported": one entry per package, or package subpath, that a `package.json` declares
or source imports.

| Category         | What it is                                                      | Imported from                         |
| ---------------- | --------------------------------------------------------------- | ------------------------------------- |
| `core`           | The language, the framework runtime, the workspace's own core packages | anywhere                       |
| `infra`          | An infrastructure library (i18n, query, state, validation, theme) | its `src/lib/<name>/` wrapper        |
| `ui`             | A UI kit, its primitives and class helpers                      | its `components/ui` block             |
| `vendor`         | A vendor SDK behind a port                                      | its `*.adapter.ts`, and the framework config files it needs |
| `vendor-package` | An `@app/*` package that wraps a vendor                         | the app's `src/lib/<name>/` adapter   |
| `build`          | Dev tooling, Node builtins (`node:*`) included                  | tests, configs and tooling scripts only |
| `peer`           | Installed for a framework, never imported                       | nowhere                               |

- **A seam is a list of repository globs**, written by pattern where a rule holds for every app
  (`apps/*/src/lib/query/**`). An empty seam means no file may import it yet: the import is frozen
  until its F.8 unit builds the wrapper.
- **Type-only imports are governed too** (decision 58). An entry may set `"types": "anywhere"` only
  where the plan allows a type outside the seam; none does today.
- **The most specific entry wins.** `next/navigation`, `next/cache` and `next/image` narrow the core
  `next`, each to one file of the web app (`lib/routing/useAppRouter.hook.ts`,
  `lib/cache/cachePolicy.adapter.ts` and `components/ui/Image/Image.component.tsx`); `next/server`
  takes `next`'s.
- **A name a wrapper owns stays in that wrapper**, though its package is core
  (`local/wrapped-import`, decision 58). A `react-native` primitive a `ui/` block is named after
  passes only under that block's folder (§22). An `expo-router` hook, every `use…` name, and its
  `router` object pass only under the app's `src/lib/routing/`; its layout components (`Stack`,
  `Tabs`, `Slot`, `Redirect`, `Link`) and its types pass anywhere. The rule reads the names a file
  imports or re-exports, type-only ones included and judged by the name the module exports, the
  keys a `vi.mock` factory returns and the names a dynamic `import()` or `require()` is read by; a
  reach of the whole module (a namespace import, `export *`, a factory-less `vi.mock`) is refused
  where one of those names would be.
- **A test inherits the seam of the unit it tests** (the unit its `__tests__/` stands beside, § 9),
  and `src/test/**` is the test-infrastructure seam: it may import any registered package. A test
  of anything else mocks the project module (`@/lib/*`, `@/components/ui/*`), not the vendor.
- **A new dependency is registered in the same change** that adds it, with its category and seam;
  an unregistered package fails at once, closed.
- **The `lib` skill wraps a library**, in one change: it registers the package and its seam,
  builds the wrapper under the project's own types, moves every caller and test onto it, and
  adds no allowlist entry.

```ts
// WRONG — a screen hook reaches the vendor (and so would its test, through vi.mock)
import { useQuery } from '@tanstack/react-query'

// RIGHT — it imports the project module that owns the seam, apps/*/src/lib/query/**
import { useAppQuery } from '@/lib/query/useAppQuery.hook'

// WRONG — a store reaches the state library
import { create } from 'zustand'

// RIGHT — every store is created through the app's factory, the one zustand import
import { createAppStore } from '@/lib/store/createAppStore.helper'

// WRONG — a web hook reaches Next's router, a cached service Next's cache
import { useRouter } from 'next/navigation'
import { cacheLife, cacheTag } from 'next/cache'

// RIGHT — the app's router and cache policy, each the one import of its subpath
import { useAppRouter } from '@/lib/routing'
import { applyCachePolicy, CACHE_LIFE } from '@/lib/cache'
```

**A wrapper owns its types.** `useAppQuery` and `useAppMutation` take and return the app's own
`IAppQueryParams`, `IAppQueryResult`, `IAppMutationParams` and `IAppMutationResult`, never the
library's, so a caller that reads them survives a swap of the library; an option a caller leaves
out keeps the client's default, and each hook returns the same result while no field changed.
`local/seam-type-vendor-free` keeps every public type of a seam free of the library: the client is
the opaque `AppQueryClientType`, which only `appQueryClient.adapter.ts` unwraps.
`AppQueryProvider` gives a tree its client, a mutation refreshes the keys it `invalidates`,
and `useIsAppMutating` tells whether a keyed mutation runs; a test of a hook or
a screen that queries renders through `createQueryWrapper` of `src/test/query.helper.tsx`. A store
is `createAppStore({ initializer: ({ get, set }) => …, persist? })`, read through a named selector
or, for an object of several fields, through the store's `useShallow`. On mobile, every value kept
on the device, a persisted store's included, goes through `keyValueStorage` of `src/lib/storage/`.
On web, `useAppRouter` of `src/lib/routing/` returns `IAppRouter`, only `push(href)`,
`replace(href)` and `refresh()`, with an `href` the typed routes check, and a test mocks
`@/lib/routing` through `createRoutingDouble` of `src/test/routing.helper.ts`; a function under
`'use cache'` sets its life profile, one of the app's `CACHE_LIFE`, and its tags through
`applyCachePolicy({ life, tags })` of `src/lib/cache/`. On mobile, `src/lib/routing/` is where a
hook over `expo-router` goes, under the app's own types; the app calls none yet, so it holds no
module, and its first caller adds one with its test.

**A root imports project modules only.** The mobile root layout boots through
`src/lib/bootstrap/`: `holdSplashScreen` and `hideSplashScreen` of `splashScreen.adapter.ts` are
the one `expo-splash-screen` import, `useAppBootstrap` loads the faces `APP_FONTS` names and tells
the root when it may render, and `AppSafeAreaProvider` gives it the safe area. A theme is applied
through `applyTheme` of `src/lib/theme/colorScheme.adapter.ts`, by the theme config and by every
test outside `lib/theme` that switches it.

<!-- region supabase -->

**A vendor client crosses no package boundary.** `@app/supabase` hands out its browser and server
clients as `BackendClientType`, a branded type that names no Supabase type, and the auth gateway
takes one; only `packages/supabase/src/backendClient.adapter.ts` turns it back into the SDK
client, so an adapter that reads data over the client is a `packages/supabase/src/*.adapter.ts`.
Each app's `src/lib/supabase/*.adapter.ts` is the one importer of `@app/supabase`: the client,
typed `BackendClientType`, and the auth gateway its auth provider receives.

<!-- endregion supabase -->

**A migration freezes, then shrinks.** An import a migration has yet to move is listed, one entry
per file and package, in `eslint-dependency-seam-allowlist.json`, as
`{ path, package, migration, reason }`. `migration` is the id of a migration the registry declares
open in its `openMigrations`, each `{ id, note }`, and the entry counts, for `local/dependency-seam`
and the gate alike, only while that migration is open. The gate fails an entry whose import is
gone, an entry whose migration is not open, and an open migration no entry names, which is closed
by removing it, so the list cannot grow back by accident. F.8 units 2 to 7 drove it to empty, and
the template declares no open migration, so it refuses any entry: a new import is wrapped, never
listed. A project with a migration in flight declares it and lists its imports under it; only
review refuses a new import listed under a migration still open.

> Status: **lint + script.** `local/dependency-seam` (`eslint-local-rules/dependency-seam.detect.mjs`,
> `error` over `apps/*/**` and `packages/*/**` by pattern, so an app added later inherits it) reads
> imports, re-exports, `import()`, `require()`, `import()` types and the `vi.mock` family.
> `verify:dependency-seams` holds the registry to every `package.json` (no unregistered
> dependency, no stale entry), every seam glob to a file, the configs ESLint ignores to their
> seams, and the allowlist to the imports that still break the rule under an open migration.
> `local/wrapped-import`
> (`eslint-local-rules/wrapped-import.detect.mjs`, `error` over the same pattern, with the ui
> blocks of the workspace the config is built for) holds the names a wrapper owns. **Not
> covered:** a name no wrapper owns by the rule's detection (`Pressable`, `TextInput`, a block
> that stands in for a primitive under another name); a subpath of `react-native` or
> `expo-router`, a `vi.importActual` and an `import()` type, whose names are not read; a ui block
> added while an editor session runs, which its ESLint server reads only on restart; a
> specifier that is not a literal; triple-slash references and `declare module`; CSS and JSON
> (an Expo plugin); a vendor type a wrapper re-exports; and whether a seam is the right one,
> which is review.

---

## 24. One Rule Set for Every App and Package

<!-- region template-maintainer -->

Decision 52 of `docs/INIT_AND_HARNESS_PLAN.md`. The owner, 2026-11-15 (translated from Spanish):
"web and app have to be standardized, and any other project, that is, they have to always follow
the same rules and centralize it if possible, because if later plain React is added for example it
should follow the same rules".

<!-- endregion template-maintainer -->

**The rule sets live in `eslint-local-rules/rule-sets.constant.mjs`, and `eslint.rules.mjs`
re-exports them beside the ones that read a workspace root; `eslint.config.mjs` only says where
each applies.** A
rule set more than one workspace shares applies by pattern, never by naming a workspace. What a
framework forces applies to every app whose `package.json` declares that framework, in any
dependency field, and the React set to every app and package that declares `react`;
`scripts/eslint-config.detect.mjs` reads the `package.json` of every workspace under `apps/` and
`packages/` once, when the config loads, and a manifest it cannot parse fails the load, naming
the file. The gates that walk the apps (`verify:allowlist-freshness`, `verify:maps`,
`verify:tests`) read the same workspace list.

| Rule set                                                        | Applies to                                                      |
| --------------------------------------------------------------- | --------------------------------------------------------------- |
| `BASE_RULES`, `FILENAME_RULES`                                  | every TypeScript file of `apps/*/**` and `packages/*/**`        |
| The Node globals of a package                                   | `packages/*/**`                                                 |
| `UI_FOLDER_CASING_RULES` (§12)                                  | every app: the block folders of its `src/components/ui/`        |
| The styling pillar (§22): `local/style-positions-only`, `local/ui-kit-boundary` | every app: `apps/*/src/**`                      |
| The literal family (§7): `local/no-magic-value`, `local/style-token-values`; `local/no-ui-literal` | the source of every app and package (`apps/*/src/**`, `packages/*/src/**`); `local/no-ui-literal` the apps only |
| `HARDENING_RULES` (§21)                                         | every JavaScript and TypeScript file of `apps/*/**`, `packages/*/**`, `scripts/**`, `eslint-local-rules/**`, `.claude/**` and the repository root |
| Logic-in-hook, adapter purity, test overrides                   | every file of their suffix or folder (`**/*.component.tsx`, …)  |
| `local/dependency-seam` (§23)                                   | every JavaScript and TypeScript file of `apps/*/**` and `packages/*/**` |
| `REACT_RULES`, the JSX parser, the browser globals              | every app and package that declares `react`                     |
| The Next.js block: `@next/next` rules, Node globals, the App Router and middleware file names, async server screens, `next-env.d.ts` ignored | every app that declares `next` |
| The Expo block: `expo` rules, React Native globals, the jsx-a11y relaxations, the Expo Router file names | every app that declares `expo` |

**What stays scoped to one workspace**, because it is that workspace's own:

- `packages/core/src`: `local/core-import-boundary`, the domain layer importing nothing external.

<!-- region design-tokens -->

- `packages/tokens/src`: literal values are allowed, since the tokens are their source.

<!-- endregion design-tokens -->

<!-- region supabase -->

- `packages/supabase/src/types.ts`: ignored, since its generator owns its key order.

<!-- endregion supabase -->

- `packages/tooling`: the Node globals of its `.mjs` modules, shared with the root scripts.

**A new app inherits every rule with no config change.** Add its folder under `apps/` with a
`package.json`: the shared rule sets reach it by pattern, and declaring `react`, `next` or `expo`
brings that framework's block. Nothing in `eslint.config.mjs`, `eslint.rules.mjs` or the rules
under `eslint-local-rules/` names an app.

> Status: **test.** The fixture apps under `eslint-local-rules/__fixtures__/apps/` are linted
> through the config `eslint.config.mjs` builds for that folder (`createConfig`), as files of
> `apps/<fixture>/`: a plain React app is refused for a violation of each shared family (base,
> React, filename and folder, styling pillar, logic-in-hook, dependency seam, hardening),
> and one app declaring `next` and one declaring `expo` get their framework's block
> (`pnpm verify:lint-rules:test`). A case also fails when the config or a rule names a folder
> under `apps/`. **Not covered:** a package that declares `next` or `expo` gets no framework
> block, by design; and a React Native package gets the React set without the Expo block's
> jsx-a11y relaxations.

---

## Tooling Reference

| Command             | Purpose                                    |
| ------------------- | ------------------------------------------ |
| `pnpm lint`         | Run ESLint across all packages             |
| `pnpm lint:fix`     | Auto-fix ESLint (sort imports, keys, etc.) |
| `pnpm format`       | Prettier write                             |
| `pnpm format:check` | Prettier check (CI)                        |
| `pnpm typecheck`    | TypeScript across all packages             |
| `pnpm validate`     | Full gate: lint + typecheck + test + build |
| `pnpm prepare`      | Initialize Husky hooks                     |

<!-- region template-maintainer -->

**Shared tooling lives in `@app/tooling`** (decision 46 of `docs/INIT_AND_HARNESS_PLAN.md`). A
script more than one workspace imports, such as the Vitest base and sequence or the process-tree
kill, is a module of `packages/tooling`, declared as a `workspace:*` devDependency and imported by
name. A root `scripts/` file is a repository gate, and no workspace imports it. Turborepo hashes
`@app/tooling` into the tasks of every workspace that declares it, and the root configs the tasks
read are `globalDependencies` in `turbo.json`, so editing them invalidates the cached results.

<!-- endregion template-maintainer -->

Pre-commit hook runs `lint-staged` (ESLint + Prettier on staged `.ts/.tsx`).
Commit-msg hook enforces conventional commits via commitlint.
