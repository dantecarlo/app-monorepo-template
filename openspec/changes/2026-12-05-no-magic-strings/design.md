# Design: no-magic-strings, and the literal family

Four decisions: how one classifier serves four rules with one owner per kind; the shape of the
constant a call site passes; where a catalog key lives; and how an agent learns the fix without
bouncing off the linter. None outlives the change as a decision of its own: the behaviour is the
living spec harness/literals, the constant and key shapes become code-standards §7 and §15.1,
so no ADR is written.

## Decision 1 — one classifier, one owner per kind

`eslint-local-rules/literal.detect.mjs` exports one pure classifier. It takes a literal node of
the ESTree that typescript-eslint produces, its ancestors, the file's path and the file's import
bindings, and returns one result: an allowed context, or a refused kind with its destination.
Each refused kind belongs to exactly one consumer (LIT-20):

| Order | Kinds | Consumer | Destination it names |
| ----- | ----- | -------- | -------------------- |
| 1 | A raw colour, a module-scope constant's value included | `local/style-token-values`, its scope widened to every source file but the token source | A colour token |
| 2 | Copy, a module-scope constant's value included | `local/no-ui-literal` (new, Certifipago's semantics) | The catalog key path under the owner |
| 3 | A module-scope constant outside a constant file, where its placement rule is on | `local/constant-placement` (harness/lint-rules, LINT-06) | Its own: the constant file beside its owner |
| 4 | A type, interface or enum declared outside a type file, where its placement rule is on | `local/type-placement` (LINT-08) | Its own: the type file of the block |
| 5 | A kind handed over for the file | That rule, such as Certifipago's `local/no-route-literal` | Its own |
| 6 | Every other string and number | `local/no-magic-value` (new) | LIT-22: the kind's home, else the owner the layer contract gives |
| — | Every kind, allowed ones included | `scripts/report-literals.mjs` | All of the above, counted |

The first row that holds a literal decides (LIT-20). Colour and copy come first because their fix
is final: a constant moved into a constant file would be refused there again for its colour or
its copy, which is the bounce the owner asked to end. A declaration is reported once, by the rule
that judges where it lives; once it is in its constant or type file, its literals sit in an
allowed context. For `local/constant-placement` to leave a colour or copy constant to rows 1 and
2, it asks this classifier: a change to LINT-06, written as a delta of harness/lint-rules once
#114 archives it (T20). `local/style-token-values` keeps its own visitors for class tokens and
style values; it asks the classifier only whether a string is a raw colour. The census of T1
walked the TypeScript AST; T6 moved what it measured into `scripts/report-literals.mjs`, which
runs the family's rules and so counts with this one classifier.

**A hand-over follows the rule's wiring and the rule's own detector.** A rule takes a declaration
or a literal over only in the files where it is on, and only what it reports there (LIT-29):

- **Where:** the config block that turns the rule on also declares the hand-over, in
  `settings.literals.handOver`, over the same `files`. ESLint merges a block's settings into
  exactly the files the block covers, so a hand-over never reaches a file where its rule is off,
  and a config case fails a block that turns an owner rule on without its entry. Certifipago's
  `local/module-constant-placement`, on today in none of its `STRICT_ES_AREAS`, hands over
  nothing, so its module constants stay `local/no-magic-value`'s until it is on.
- **What:** the entry names the detector the rule itself calls, and the classifier calls the same
  function. So a hand-over can be neither looser nor stricter than its rule. What the rule
  exempts falls through to the family: Certifipago's placement rule passes `metadata`, `config`,
  `viewport` and `unstable_settings` by name and does not call a call's result a constant, so
  `{ title: 'Items' }` in `metadata` and `'a'` in `fn({ value: 'a' })` stay the family's; its route rule
  matches with one function over both route sources, the mobile regex and the web set, reads only
  a template literal's first quasi and exempts `*_ROUTE_PREFIX` declarations, and the detector
  its adoption exports wraps those three, so each choice carries over unchanged. A pattern copied into the entry, the option this replaced, would drift from the rule
  and drop or double-report exactly those cases.

**Where owners and destinations come from.** No layer, folder, home, seam, token source,
catalog or key root is written in the classifier or the gate:

- The layout comes from `.agents/contracts/architecture.json`, through the questions of LIT-28
  that its one reader, `eslint-local-rules/architecture.detect.mjs` (#108), answers. Certifipago's
  contract has another schema (`apps.<app>.layers.<name>`), so its adoption writes a reader that
  answers the same eight questions, and the classifier is unchanged.
- Every other repository path comes from the literals contract (LIT-27): each kind's home, the
  token source, the translator seam, the catalog folder, the key roots no block owns, and the
  copy layer. The template gives `route-path` the home `lib/routing/routes.constant.ts`, the file
  Certifipago already keeps its routes in.

What the classifier holds is syntax: the file suffixes and test-file patterns of code-standards
§3, and the two kinds of set of LIT-18.

What retires, because a kind gets one owner:

| Retired | Why it can go |
| ------- | ------------- |
| Core `no-magic-numbers` and its `@typescript-eslint` twin | They ran in the base rules of the apps and packages alone, where `local/no-magic-value` now reads the same numbers, object values included (Certifipago's `detectObjects: true`), and names the file a number moves to, which a core rule cannot (Q7). No number rule ever ran on the root tooling and `e2e/`; the follow-up change brings the family there (proposal § Decided questions, C2 and C3). |
| The `no-restricted-syntax` selector of numbers in JSX containers | It matches nothing: its `[value=/^[0-9]+$/]` attribute tests strings only, so `size={28}` passes today. Measured in `census.md`. |
| `verify:maps` checks (B) and (C) | They scan the same `src` globs and mirrored the core rule because ESLint once ran per workspace. Since code-standards §24 wires every rule by pattern, the lint run covers them. |
| `local/no-inline-tailwind-classname` | `warn` on views only; `local/no-magic-value` refuses a class string outside a style file everywhere, at `error`. |

How each allowed context is read, with no type information:

| Context | Read from |
| ------- | --------- |
| Module specifier (LIT-03) | The parent node: an import or export source, `ImportExpression`, `TSImportType`, `TSModuleDeclaration`; or the first argument of `require`, `vi.mock`, `vi.doMock` or `vi.importActual`. |
| Constant, type, style and token file (LIT-04 to LIT-06) | The file name's suffix, or the literals contract's token source. A type file passes only a literal under a `TS*Type` node. |
| Translation key (LIT-07) | The value of the `key` property of the one object a call to `t` takes (`ITranslateParams`); ESLint's scope manager resolves `t` to a destructuring or member of the value a call returns, where the callee is imported from a specifier that starts with the literals contract's translator seam. `local/dependency-seam` keeps the i18n runtimes inside that seam. |
| Statically read literal (LIT-09) | `ExpressionStatement.directive`; a `BinaryExpression` with a `typeof` operand; an exported `const` of the seven segment config names in a file of the contract's free route layer, or `config` in a root file the contract's `rootFiles` lists. `metadata`, `viewport` and `unstable_settings` are not on the list: Next.js and Expo Router evaluate them, so their values can be constants and copy can come from the catalog. |
| Accessibility vocabulary (LIT-10) | The `JSXAttribute` name, and for `aria-*` the value type `aria-query` declares. `aria-query` becomes a root devDependency at the version `eslint-plugin-jsx-a11y` resolves, registered in `.agents/contracts/dependencies.json`. |
| Platform vocabulary (LIT-11) | The attribute name and its value against the token list of that attribute: the HTML spec's for `type`, `autoComplete`, `inputMode`, `enterKeyHint`, `target` and `rel`, React Native's for `keyboardType`, `autoCapitalize`, `textContentType` and `returnKeyType`. A value outside the list is refused under any name, so `<Chip type="warning" />` is not passed by the name alone. Certifipago's user-flow analyzer reads `type="submit"` as a literal, which this pass keeps. |
| Numbers (LIT-02) | The value `-1`, `0`, `1` or `2`, in JSX as anywhere, as Certifipago's §7 passes them; a `MemberExpression` computed property; a `TSIndexedAccessType` index. |
| Empty string and the JSX space (LIT-12) | The value `''`; `' '` as the whole expression of a JSX child container, the JSX idiom for a space, which a constant named `SPACE` would only rename. |

No rule takes an option, and no set passes a project value (LIT-18). The classifier holds two
kinds of set: the vocabularies a platform closes, which pass a literal and which a test pins to
the platform (the WAI-ARIA value types, the HTML and React Native tokens of LIT-11, the statically
read export names of LIT-09); and the kind-detection sets, which only choose a refused literal's
kind, so a literal none names is still refused, as `other`. The copy rule drops Certifipago's set
of untranslated values: the product's name and a language's own name are catalog entries under
`brand`, which a view reads through the translator; `APP_NAME` is derived from that entry for a
context no translator reaches, and a literal that writes the text is plain copy, reported with no
suggestion, since no syntactic read learns a derived constant's text (LIT-14, LIT-23). A disable
comment is the lint-hardening change's member (harness/lint-rules, LINT-02).

### Options considered

| Option | For | Against |
| ------ | --- | ------- |
| Typed linting: a literal passes when its contextual type is `TranslationKeyType` or a closed union | Exact for keys and union-typed props | A TypeScript program per lint run across every app and package; this config wires none (`eslint.rules.mjs:111`) on a machine whose gates are budgeted. It would also pass `variant="primary"`, which the owner asked to refuse. |
| One rule for the whole family | One message table | Copy and colours already have rules in this template or in Certifipago; a second spelling of either is what the LAW "Every change is architectural" forbids. |
| **One classifier, one rule per family** | Each kind reported once, by the rule whose message knows its fix; the report shares the classifier | Three rules to keep in step, which the classifier and LIT-20's case hold. |
| `no-restricted-syntax` selectors | No new rule | A selector cannot resolve a binding or name an owner, and the option is replace-not-merge across override blocks (`eslint.rules.mjs:465`). |

## Decision 2 — the constant a call site passes

A literal leaves the call site for a named member of a constant owned by the unit that defines
the value:

- **A `ui/` or template block's variant, tone, size or name.** The block's `*.constant.ts`
  declares one `as const` object per variant, its keys ALL_CAPS:
  `export const BUTTON_VARIANT = { GHOST: 'ghost', PRIMARY: 'primary', SECONDARY: 'secondary' } as const`.
  The object is the one source: the union derives from it in the type file
  (`(typeof BUTTON_VARIANT)[keyof typeof BUTTON_VARIANT]`), and the block's constant test, like any
  loop over the options, reads `Object.values(BUTTON_VARIANT)` where it needs them. The `_VARIANTS`
  tuples are dropped rather than derived: a list beside the object is a second spelling of the
  same data, and `local/constant-case` (harness/lint-rules LINT-07) reads a call such as
  `Object.values(…)` as a run-time value, so a derived list could not keep its ALL_CAPS name
  without a change to that rule (decided 2026-12-21, as the template's main session relayed it).
  A numeric list that is no name's values, such as `AVATAR_SIZES`, stays a list. The barrel exports the object, and a
  call site passes `variant={BUTTON_VARIANT.PRIMARY}`. A template re-exports a `ui/` constant it
  passes through, so a screen reads it from the template's barrel (decision 0004).
- **A value of one screen or one block:** its own `*.constant.ts`.
- **A value two or more blocks use, or a value of a layer that allows no constant file (a
  store):** the contract's layer that holds constants only (`constants` in the template).
- **A kind the literals contract gives a home:** that file (route paths:
  `lib/routing/routes.constant.ts`).
- **A domain's codes, keys and sample data:** its service block's `*.constant.ts`, where #114
  already moved the Items sample data.
- **A vendor's own string:** the seam that wraps the vendor, typed by the vendor's type
  (`satisfies`).
- **A visual value (a colour, an opacity):** a token of `packages/tokens`, read in the block's
  `*.style.ts`. The Google glyph colours become named tokens.
- **A package's value:** a `*.constant.ts` beside the file, or `*.constant.mjs` for the plain
  modules of `packages/tooling`.

| Option | For | Against |
| ------ | --- | ------- |
| A TypeScript `enum` per variant | Matches §4's `{Name}Enum` | A string enum member is not assignable to its literal type; the `tv` configs and `VariantUnionsType` read literal unions. |
| **An `as const` object, the union derived from it** | Literal types survive; one source of truth, as packages/core does; no list to keep beside it | A test or a loop reads `Object.values(…)` itself. |
| The object and a list derived from it (`Object.values`) | The tuples' readers stay as they are | A second spelling of the same data, and LINT-07 refuses the derived list its ALL_CAPS name. |
| Index the arrays (`BUTTON_VARIANT_VARIANTS[1]`) | No new export | An index says nothing, and LIT-02 refuses it. |

## Decision 3 — a catalog key lives under the block that owns its text

The catalog mirrors the code, as Certifipago's approved amendment of its ADR 0002 states, and
the code's shape is the layer contract's. So the roots are read from the contract, not written
in the gate: a key's root is the id of a layer that holds blocks, and the next segment names a
block of that layer in some app, in the casing the contract gives it; a block's child that holds
blocks continues the path. Two roots name no block: `helper`, for text two or more owners share,
and `brand`, for the product's marks. For the template's contract:

| Root | Owner | Example |
| ---- | ----- | ------- |
| `screens` | a screen, and its local components under `components` | `screens.ItemsDashboard.listEmpty`, `screens.ItemsDashboard.components.ItemCard.title` |
| `templates` | a template | `templates.AuthTemplate.title` |
| `providers` | a provider | `providers.AuthProvider.signedOut` |
| `containers` | a container | `containers.<Name>.label` |
| `ui` | a ui block | `ui.ErrorState.title` |
| `services` | a service domain | `services.Auth.error.invalidCredentials` |
| `lib` | a lib seam, kebab-case | `lib.bot-protection.challenge` |
| `helper` | text two or more owners share | `helper.error.network` |
| `brand` | the product's name and marks | `brand.appName` |

Certifipago's roots come from its own contract: its `screen` and `domain` words of ADR 0002
become the ids its contract gives those layers.

The gate (`scripts/verify-i18n-keys.mjs`) reads the blocks from the folders of every app, through
the contract's reader, the keys from the English catalog (the type source, I18N-09), and the
uses from the same literals the classifier walks, a template literal's leading text counting as
a prefix.

The current catalog's 102 leaves sit under eight roots; 96 are outside the hierarchy. Their
target, which the sequel change confirms against the blocks that use each key:

| Today | Moves to |
| ----- | -------- |
| `about.*` | `screens.About.*` |
| `app.name` | `brand.appName` |
| `auth.error.*` | `services.Auth.error.*` |
| `auth.login.*` | `screens.Login.*` |
| `auth.languageSwitcher.*`, `auth.logo.*`, `auth.themeToggle.*` | `ui.LanguageSwitcher.*`, `ui.Logo.*`, `ui.ThemeToggle.*` |
| `common.*` | `helper.*` |
| `components.emptyState.*`, `components.errorState.*`, `components.modal.*` | `ui.EmptyState.*`, `ui.ErrorState.*`, `ui.Modal.*` |
| `items.dashboard.*`, `items.age.*`, `items.status.*`, `items.summary.*` | `screens.ItemsDashboard.*` |
| `items.error.*` | `services.Items.error.*` |
| `update.*` | `screens.UpdateWall.*` |

Six leaves are used nowhere (`common.error`, `common.retry`, `common.save`, `items.emptyState`,
`items.errorState`, `items.title`) and are deleted, not moved.

Moving the keys rewrites the text of about fifty requirements of apps/web, apps/mobile,
packages/core and packages/i18n that name a key path. Q9 recommends a sequel change for that
move, so this change builds and proves the gate on planted catalogs and the sequel moves the keys
and adds the gate to `pnpm validate` when it reads zero.

## Decision 4 — the agent's path: the report says the fix

An agent should write the right literal the first time, and when it does not, the report alone
should say what to do. Five pieces, each with a test (LIT-22 to LIT-26):

1. **The message names the destination,** resolved from the contracts (LIT-22): the home the
   literals contract gives the kind, else the owner the layer contract gives the file, the same
   resolution `eslint-local-rules/literal-destination.detect.mjs` makes. So a report reads "a route path: add it to
   `lib/routing/routes.constant.ts` of `apps/web`", not "no magic string".
2. **A fix where it cannot change meaning.** A suggestion, never an autofix, for a value exactly
   one constant of the destination already holds, or a colour exactly one token holds: the rule
   parses those constant files once per run with the parser ESLint already loaded, so it learns
   only a constant whose value is a literal there. A new constant needs a name, which only the
   author can give, and copy needs a text in every locale, its derived constants such as
   `APP_NAME` included, so neither gets a fix. Keys get a codemod,
   `scripts/i18n-move-key.mjs`, because a move is mechanical and typecheck proves every call site
   after it.
3. **The scaffolds write compliant code.** harness/lint-rules already lints every TypeScript fence
   of the nine scaffolding skills, each placed by the path comment on its first line and its
   placeholders filled, as that file of the fixture app (LINT-13,
   `eslint-local-rules/scaffolds.cases.mjs`). The family's rules join that golden test, so a skill
   that drifts into a literal fails it, and no second snippet gate exists.
4. **A recipe per kind.** Each rule's `meta.docs.url` names its section, which holds a `❌ wrong`
   and a `✅ correct` fence per kind, and harness/lint-rules' recipe test already holds every rule
   to that (LINT-12, `eslint-local-rules/hardening.cases.mjs`). The family's rules join it, with
   one check more: the wrong fence is reported with its kind and the correct one is clean. The
   `arch` skill points to each section.
5. **One file at a time.** `pnpm exec eslint <path>` is the one-file check LINT-12 already
   documents; LIT-26 holds it to the whole run, the family included. The keys gate takes `--file`.

| Option | For | Against |
| ------ | --- | ------- |
| Autofix every literal into a generated constant | No manual step | The name would be generated (`STRING_1`), which is the magic value again under another spelling. |
| **Suggest only an existing constant; codemod only key moves** | Every fix means what the source meant | An agent still names a new constant itself, guided by the message and the recipe. |
| Golden files beside each skill | Simple to lint | A second copy of the snippet, which drifts from the skill text; linting the skill's own blocks cannot drift. |
| A snippet gate of the family's own (`verify:snippets`, the option this change first proposed) | Owns its kind check | A second spelling of LINT-13's golden test and LINT-12's recipe test, which #114 built first. |

## Why these

The rules must hold on the shared machine at lint speed and refuse what the owner named: a prop
value, a comparison, a default, a number in an object, a colour in a constant, a text in a view.
A syntactic classifier does it once for every consumer. The owner's second word was that rules
alone are not enough: each report, suggestion, scaffold and recipe tells the agent the same
destination, so the work converges instead of bouncing off the linter.
