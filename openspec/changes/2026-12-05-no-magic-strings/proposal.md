# Proposal: no magic strings, and the literal family

> **Status:** open

## Why

`docs/code-standards.md` §7 says "Every literal must live in a constant or enum". Today only part
of that is checked. The census in [`census.md`](census.md), re-taken on `main` at `e0bcac43` after
#108, reads:

- **Strings.** No check reads them, but for colours (`verify:maps` check (C)).
  The T1 census counts 4,174 string literals in 823 non-test source files of
  `apps/*/src` and `packages/*/src`; 864 would be refused. The largest groups: 230 JSX prop
  values (`variant="primary"`), 188 object values, 56 directives, 39 literal types outside a
  `*.type.ts`.
- **Numbers.** `no-magic-numbers` passes an object value and a `const` initializer, and the
  selector meant to refuse a number in JSX matches nothing (its `[value=/…/]` attribute tests
  strings only). It counts 32 numbers the family refuses: 17
  in JSX, 12 module-scope constants and 3 object values (`opacity: 0.7`).
- **Colours.** 8 raw colours sit in constant files, which check (C) exempts: the Google glyph of
  both apps.
- **Copy.** No gate reads it. Certifipago's rule would refuse nothing in the template today.
- **Catalog keys.** 96 of the 102 leaves of the catalogs hang from no owning block, and 6 are
  used nowhere. Nothing checks either.

The owner's words, verbatim, every one translated from Spanish:

- 2026-12-05, relayed word for word by the Certifipago Arquitecto session: "the same in the
  template, there must be no magic strings. Everything should be centralized in its respective
  constants files, so it has to be classified, and strict rules and linters created for it. But I
  also mean when props are written, or everything related"
- 2026-12-05, relayed the same way: "that is for the next version"
- 2026-12-05, to this template's main session: "better you go ahead with it and declare all the
  specs to do it; let the Certifipago project adopt it"
- 2026-12-05 07:55, relayed by the main session, on widening this change to the whole literal
  family: "Yes, all of it; you create everything needed so the rule comes out solid"
- 2026-12-05 07:57, relayed the same way: "everything we do should not stay only as rules, but
  also how the agents can apply it, and not keep bouncing off the linter"

The three members this change takes from Certifipago's wave carry the owner's approvals there:

- 2026-12-03 11:40, TASK-quality-no-magic-values: "Yes, fix it, especially those; nothing must be
  left with magic numbers"
- 2026-12-03 11:42, TASK-quality-no-literal-ui-strings: "Yes, correct it"
- 2026-12-03 12:16, TASK-i18n-keys-mirror-owner: "Yes, I approve it", after "every solution you
  give me must be architecturally correct, not just a patch"

The owner approved this proposal:

- 2026-12-13 08:56 (translated from Spanish), relayed by the Certifipago Arquitecto session:
  "Approve it when it is ready and validated". The proposal was validated by then: four review
  rounds by the Arquitecto ended in PASS, and CI was green at `482ba504`.

## What changes

- **One classifier, four members, one owner per kind** (`design.md` Decision 1, LIT-20):
  - **No magic values.** A new rule, `local/no-magic-value`, refuses a string or a number outside
    its allowed contexts (LIT-01 to LIT-12). In the apps and packages it replaces the core
    `no-magic-numbers` (Q7), which ran nowhere else: no number rule runs on the root tooling,
    and the follow-up change of § Decided questions brings the family there.
  - **No magic values, visual.** `local/style-token-values` reads every source file but the
    tokens for a raw colour, constant files included (LIT-13).
  - **No literal UI strings.** A new rule, `local/no-ui-literal`, with the semantics of
    Certifipago's rule of that name, refuses copy in views and `ui` defaults (LIT-14).
  - **Translation keys mirror their owner.** A new gate, `pnpm verify:i18n-keys`, refuses a
    catalog node with no owning block, an unused key and a wrongly cased segment (LIT-15 to
    LIT-17).
  - One order decides each literal (LIT-20): a raw colour and copy first, wherever written,
    because their fix is final; then a declaration's placement, with harness/lint-rules'
    `local/constant-placement` and `local/type-placement`; then a kind handed to another rule,
    such as Certifipago's route paths; then `local/no-magic-value`. A rule takes a declaration or
    a kind over only in the files where it is on, as the config block that turns it on declares
    (LIT-29).
- **Owners and destinations come from the contracts.** No layer, folder, home, seam, token source,
  catalog or key root is written in the classifier or the gate. The layout comes from
  `.agents/contracts/architecture.json` (#108), through the eight questions of LIT-28 its reader
  answers, and every other repository path from a new literals contract (LIT-22, LIT-27).
- **The allowed contexts** are syntax, with no list of the project's values: import specifiers,
  constant, type, style and token files, typed translation keys, tests, and the passes the open
  questions recommend. The classifier holds the vocabularies a platform closes, which pass a
  literal and are pinned by a test, and kind-detection sets, which only choose a refused
  literal's kind; no rule takes an option (LIT-18).
- **The agent's path** (`design.md` Decision 4): every report names its fix (LIT-22); a fix is
  offered where it cannot change meaning (LIT-23); the golden test of the scaffolding skills
  (LIT-24) and the recipe test (LIT-25) that harness/lint-rules built hold the family's rules too;
  one file is checked alone with the command LINT-12 documents (LIT-26). Each is its own task,
  per rule, and none adds a second gate for what #114 already checks.
- **The classifier first.** It is built and proven before any value moves, and
  `scripts/report-literals.mjs` (`pnpm report:literals`) on it judges every area of the backlog,
  so one tool decides what moves and what the rules refuse (LIT-21). The census scripts of this
  folder move into it, and their copies here go.
- **The values move, area by area**, each to the destination the contracts give: one `as const`
  object per `ui` variant (`design.md` Decision 2), and the Google glyph colours and the pressed
  opacity into tokens. #114 already moved the six type-file const objects, the module constants
  and the Items sample data (`census.md` § What #114 moved).
- **The docs.** `docs/code-standards.md` §7 and §15.1 are rewritten, with their §20 and §21 rows,
  the lint and `verify:maps` lines of `docs/harness.md`, and `docs/maps/global-map.md`.

## Open questions

The deltas follow each recommendation. If the owner answers otherwise, the named requirement
changes before apply.

- **Q1 — `role`, `accessibilityRole` and `aria-*` values (50 literals).**
  - *Recommendation:* pass a literal `role` or `accessibilityRole`, and a literal `aria-*`
    attribute whose WAI-ARIA value type is a token, a boolean or a tristate. The free-text ones
    (`aria-label`) are copy, refused by `local/no-ui-literal`.
  - *Why:* the vocabulary is closed by WAI-ARIA and typed by React and React Native. jsx-a11y
    reads `role` and `aria-*` only as literals, so a constant would switch its checks off
    (LIT-10).
- **Q2 — A token of a closed platform vocabulary (15 literals today: `type` on 13 buttons, 1
  input and 1 component).**
  - *Recommendation:* pass the value of `type`, `autoComplete`, `inputMode`, `enterKeyHint`,
    `target` and `rel`, and of React Native's `keyboardType`, `autoCapitalize`,
    `textContentType` and `returnKeyType`, when it is a token of that attribute's vocabulary,
    whatever element carries it. Refuse any other value under those names.
  - *Why:* the HTML and React Native platforms close these vocabularies and React types them, so
    a constant would only repeat the platform's name. Certifipago's user-flow analyzer reads
    `type="submit"` as a literal. Checking the value keeps `<Chip type="warning" />` refused
    (LIT-11).
- **Q3 — A CSS value a token cannot carry (`'100%'`, `'none'`, `'currentColor'`).**
  - *Recommendation:* no pass. It moves to the block's `*.style.*`.
  - *Why:* a style value outside a style file is what the styling LAW already sends there.
- **Q4 — A third-party API's own string (`animationType="fade"`, `Platform.OS === 'ios'`).**
  - *Recommendation:* no pass. The seam that wraps the vendor names it in its constant file,
    typed by the vendor's own type.
  - *Why:* a vendor swap then rewrites one constant file, the point of the seam.
- **Q5 — Literals the language or the framework reads statically (81 literals).**
  - These are 55 `'use client'`, one `'use cache'`, 24 `typeof` operands and the middleware
    `config`.
  - *Recommendation:* pass, by syntax: a directive, a `typeof` operand, a Next.js segment config
    in a route file, and `config` in a root file the layer contract lists (`middleware.ts` here,
    `proxy.ts` where a contract lists it). Judge `metadata`, `viewport` and `unstable_settings`
    as any value: harness/lint-rules lets a route file declare them (LINT-06), and neither
    framework reads them statically.
  - *Why:* a directive is a directive only as a literal; TypeScript narrows `typeof` only against
    a literal; Next.js reads segment config and `matcher` statically (LIT-09).
  - *Cost in Certifipago:* its §3.1 lets route files declare `metadata`, `viewport`,
    `unstable_settings` and the `proxy.ts` export. Under this answer their values, but for the
    `config` of a `proxy.ts` its layer contract lists, join its backlog: titles move to the
    catalog and the other values to constants.
- **Q6 — Strings that carry no word (64 literals: 48 `''`, 14 `' '`, 2 `'\n'`).** Decided by the
  owner against part of the recommendation (§ Decided questions): `''` is a constant too.
  - *Recommendation, as it stood:* pass `''`, and `' '` as a whole JSX child (`{' '}`). A
    separator gets a name in its owner's constant file.
  - *Why it stood:* `''` names no value, as `0` names no number; `{' '}` is JSX's own idiom for a
    space, and a constant named `SPACE` would only rename it (LIT-12).
- **Q7 — Numbers in the new rule, in place of the core `no-magic-numbers` inside the source
  globs.**
  - *Recommendation:* yes. `local/no-magic-value` reads numbers with the core rule's passes
    (`-1` to `2`, in JSX too, as Certifipago's §7 has them; an array or type index) and refuses
    object values too. The core rule then runs nowhere: it was in the base rules of the apps and
    packages alone (§ Decided questions, C3).
  - *Why:* the core rule cannot meet two of the five pieces the owner asked of every rule: its
    message cannot name the file a number moves to, and it cannot suggest an existing constant.
    It also covers Certifipago's `detectObjects: true` (LIT-02, LIT-20).
- **Q8 — No fix for copy.**
  - *Recommendation:* accept it. `local/no-ui-literal` offers no suggestion; its message names the
    key path under the owner and the translator. The product's name and a language's own name are
    catalog entries under `brand`, read through the translator, and `APP_NAME` stays the
    constant `packages/i18n` derives from that entry for a context no translator reaches.
  - *Why:* a new catalog entry needs a text in every locale, which only its author can write. A
    fix that wrote one locale would leave the others untranslated. And `APP_NAME` is derived from
    the catalog, so no syntactic read of a constant file learns its text to suggest it (LIT-23).
- **Q9 — The catalog keys move in a sequel change.**
  - *Recommendation:* this change builds and proves the keys gate, its codemod and its recipe on
    planted catalogs, and the skills write new keys under their owners. A sequel change moves
    the 96 leaves under their owners (`design.md` Decision 3), deletes the 6 unused ones and
    adds the gate to `pnpm validate`.
  - *Why:* about fifty requirements of apps/web, apps/mobile, packages/core and packages/i18n
    name a key path that moves. Their rewrite needs the key map approved first, and a gate joins
    the validation gate only at zero (code-standards §20).

**Also needs the owner's yes**, as changes to existing checks: the core `no-magic-numbers` and its
twin retire (Q7); the dead JSX number selector, `verify:maps` checks (B) and (C)
and `local/no-inline-tailwind-classname` retire; `local/style-token-values` widens;
`.agents/contracts/literals.json` is added; and LINT-06
of harness/lint-rules changes so `local/constant-placement` leaves a colour or copy constant to
its content rule (LIT-20).

## Decided questions

- **Q6 — The empty string.** The owner answered on 2026-12-05 at 09:01 (translated from
  Spanish), relayed by the template's main session on 2026-12-21: "The '' is also a constant, of
  empty string". *Decided:* `''` gets no pass; it reads from one shared constant, `EMPTY_TEXT` in
  `packages/core/src/utils/text.constant.ts`, exported by `@app/core` to the apps and the
  packages that import the core, and a package that cannot import the core names its own. The
  rest of Q6 stands as recommended: `{' '}` as a whole JSX child passes, and a separator gets a
  name. This answer reached the proposal late; the classifier passed `''` until it did.

The owner decided the next three on 2026-12-21 at 20:13 (translated from Spanish), relayed by the
template's main session: "I approve them", for each recommendation below.

- **Q10 — An enum member's value in a type file.** harness/lint-rules LINT-08 puts every `enum`
  in a `*.type.ts`, where LIT-05 held only literal types, so 43 enum values had no place the
  family allowed. *Decided:* an enum member's initializer in a type file passes LIT-05, because
  the enum is what names it; any other value in a type file stays refused.
- **C2 — The scope.** *Decided:* this change judges the apps and the packages, as approved; the
  root tooling and `e2e/` get the same rules in a change of their own, proposed right after this
  one's archive (T43). Its census: 5,478 refused strings in 169 files (scripts 4,546,
  eslint-local-rules 800, e2e 66, .claude 52, root .mjs 14), and numbers not yet measured. It is
  not an exemption: the follow-up is named here with its count. Its scope also takes every code
  file of an app or package outside `src/`, which this change's globs do not reach: 21 files,
  350 refused strings and no refused number at `7aced60e`, tests and declaration files left out
  as in `src/` (census.md § The apps and packages outside `src/`). Among them are the 14 the core
  `no-magic-numbers` judged before this change, with 90 of those strings.
- **C3 — No number rule on the root tooling.** This proposal said the core `no-magic-numbers`
  stays on the root scripts and the tooling. It never ran there: it is in the base rules of the
  apps and packages alone, and `pnpm lint:tooling` applies the hardening rules only. *Decided:*
  the statement and its scenario are corrected (LIT-20, Q7), and the root tooling's numbers go to
  the follow-up change of C2.

The owner decided the next two, raised at apply, on 2026-12-21 at 23:39 (translated from
Spanish), relayed by the template's main session: "I approve them".

- **C4 — ARIA attribute names as quoted keys.** A block that forwards ARIA attributes must
  destructure them as quoted keys (`'aria-controls'`), since `local/no-jsx-spread` refuses
  `{...aria}`. *Decided:* LIT-10 passes a quoted key that `aria-query` lists as an ARIA attribute;
  no other quoted key passes.
- **C5 — The options of a `next/font` loader.** Next's compiler refuses a font loader's options
  as anything but written literals ("Font loader values must be explicitly written literals.", in
  Next 16.2.9's compiler). *Decided:* LIT-09 passes the options of a call of a loader, judged by
  its import from `next/font/*`, not by the callee's name.

A third literal raised at apply, the Turnstile route's `'Cache-Control': 'no-store'`, got no pass:
check 46 of `verify:security` follows a constant since dantecarlo/app-monorepo-template#123, and
the header moved to the route's constant file.

The owner decided the next one on 2026-12-26 at 23:03 (translated from Spanish), relayed by the
template's main session: "Yes to everything pending".

- **C6 — Where the recipes live.** T24 put a wrong and a correct fence for each of 32 kinds into
  `docs/code-standards.md` §7, 546 lines that every agent reads before writing code, and T29, T34
  and T39 would add more. *Decided:* the family's recipes move to `docs/literal-recipes.md`, one
  section per rule, read when a report sends an agent there; §7 and §15.1 keep the rule, its first
  wrong and right pair and one link; each rule's `meta.docs.url` and the `arch` skill point to the
  rule's section (LIT-25). LINT-12 and the hardening rules' recipes stay where they are.

## Reconciled contradictions

- **LIT-23 — Where a JSX prop's constant is searched.** Reconciled on 2026-12-22 by the
  template's main session, which decided it because the scenario is the approved behaviour and the
  change only adds a suggestion, and said it would tell the owner; it is not an owner decision. LIT-23's
  text searched only the destination LIT-22 resolves and the owner path above it, while its first
  scenario expects `<Button variant="primary" />` in a screen to find `BUTTON_VARIANT.PRIMARY`,
  which the Button block exports. The text now matches the scenario, within three limits:
  - only the constants the block's barrel re-exports are searched, since a block keeps its
    internals out of it (the web `AuthField`'s `TEXT_TYPE`, `PASSWORD_TYPE` and
    `AUTH_FIELD_ICON_SIZE` are no options of a prop);
  - the import names the constant file, not the barrel, as every import of a `ui/` constant in
    both apps does: the barrel says what is public, and the import follows the tree;
  - the block is searched first, its tag resolved through its import, a renamed one included:
    one match is suggested, two or more stop the search, and none goes on to the destination and
    the owner path; a host element, a member tag or a tag from a package keeps that search.

## Out of scope

- **The lint-hardening members** of the same wave: inline disables, JSX spread, strict ES,
  single-object params, the force-law sweep, check-the-present, const case, type placement and
  the helper menu. They are harness/lint-rules. This change leaves each declaration to its
  placement rule there (LIT-20), and follows their rulings as §3.1 and §4 state them when the
  apply runs: a derived type goes where §3.1 puts it, and every fixed value is ALL_CAPS.
- **The root tooling and `e2e/`** (`scripts/`, `eslint-local-rules/`, the `.mjs` of `.claude/`,
  the root `.mjs`), which harness/lint-rules LINT-01 judges. They get the same rules, with no
  exemption, in a change of their own right after this one (§ Decided questions, C2): 5,478
  refused strings in 169 files (`census.md`), and numbers not measured yet, which no rule judges
  there today.
- **Native strings and a video app.** The template has neither; Certifipago keeps its
  `verify:native-strings` for its Kotlin modules and its video exception.
- **Typed linting.** The rules stay syntactic (`eslint.rules.mjs:111`); the reason is in
  `design.md`.
- **Tests, `*.d.ts`, and the generated `packages/supabase/src/types.ts`.**

## Rule files

The apply writes these rule files. The owner's yes to this proposal is written to `approval.json`
with this list, and never before.

- `eslint.config.mjs`
- `eslint.rules.mjs`
- `eslint-local-rules/**`
- `scripts/verify-maps.mjs`
- `scripts/verify-maps.test.mjs`
- `scripts/verify-i18n-keys.mjs`
- `scripts/verify-i18n-keys.test.mjs`
- `.agents/contracts/gates.json`
- `.agents/contracts/dependencies.json`
- `.agents/contracts/literals.json`
- `.claude/skills/arch/SKILL.md`
- `.claude/skills/component/SKILL.md`
- `.claude/skills/feature/SKILL.md`
- `.claude/skills/lib/SKILL.md`
- `.claude/skills/mock/SKILL.md`
- `.claude/skills/modify/SKILL.md`
- `.claude/skills/screen/SKILL.md`
- `.claude/skills/service/SKILL.md`
- `.claude/skills/store/SKILL.md`
- `.claude/skills/test/SKILL.md`
- `template.manifest.json`

## Sequencing

The owner approved this proposal on 2026-12-13. dantecarlo/app-monorepo-template#108 and
dantecarlo/app-monorepo-template#114, lint-hardening, have merged into this branch (`main` at
`d70f308d`):

- #114 already moved the type files' const objects, which CORE-27 and CORE-29 now state, so this
  change no longer modifies packages/core;
- LIT-20 leaves module-scope constants and type declarations to its `local/constant-placement`
  and `local/type-placement`, where they are on;
- this change adds the delta of LINT-06, now a living requirement, that has
  `local/constant-placement` leave a colour or copy constant to its content rule (T20).

dantecarlo/app-monorepo-template#120 moves the middleware's status into its constant file and
teaches `verify:security` check 40 to follow it; this branch merges it before T17. T1 re-ran both
censuses on the merged tree; the classifier and the report are built next, and every area moves
after them. The sequel change of Q9 follows this one's archive.

## Amendments

The pull request's history is the record of the review, and it is not rewritten, since the
repository forbids a force push:

- `294fd620`, the first commit: the original proposal, then named for strings only, with the deltas
  `specs/harness/magic-strings` and `specs/packages/tooling` and its parity row.
- `bed4b3bc`: widened to the literal family (no magic values, no literal UI strings, keys that
  mirror their owner) and the five pieces of the agent's path; the spec became harness/literals,
  and the tooling delta was dropped.
- `2af37d5d`, `2bb81633`: the first review by the Certifipago Arquitecto: owners read from the
  layer contract, the core rule kept outside the source globs, declarations left to their
  placement rules, LIT-09 and LIT-11 reconciled, the classifier built first, #114 named; then a
  doc path the gate could not resolve.
- `65da887b`: the re-review. Colour and copy take precedence (LIT-20); LIT-01 leaves everything
  LIT-14 reports; a hand-over follows its rule's wiring (LIT-29); the reader's questions are fixed
  (LIT-28); every repository path moves into the literals contract (LIT-27); the copy suggestion
  is dropped (LIT-23); LIT-18 names its two kinds of set.
- `a4e36435`, `482ba504`: the third check. A hand-over takes only what its rule's own
  detector reports, so its exemptions fall through (LIT-20, LIT-29), with a config case for the
  entries; Certifipago's type placement scope is stated; the messages read the token source and
  the translator hook from the literals contract; a package file gets its destination (LIT-22).
- `433168c6` and the commits after it: the apply's start. T1 re-took the census after #114, and
  the proposal drops what #114 already did (the packages/core delta, the type files' const
  objects, the Items sample data) and reuses what it built (the golden test, the recipe test, the
  one-file check, `constantFileFor` and `typeFileFor`) instead of a second spelling; LIT-07 reads
  the key of the one object `t` takes.

The merge commits bring `main` in and change nothing of the proposal.

- 2026-12-13 08:35, the owner accepted this documented history over a rewrite, answering "A" to
  the Arquitecto's question; #112 keeps its history and merges with a merge commit.

## Adoption by Certifipago

This change replaces Certifipago's TASK-quality-no-magic-strings, and gives its other three
members one shape. Certifipago adopts through `docs/propagation.md` (Step 3, scripts and gates
first):

- **First, its hand-overs.** Before any rule of the family is on, the config block that turns on
  each of its rules that takes literals over declares the hand-over for the same files, naming the
  detector that rule itself calls (LIT-29):
  - `local/module-constant-placement`, its counterpart of the template's
    `local/constant-placement`, for its `STRICT_ES_AREAS`, which today are none, so its module
    constants stay `local/no-magic-value`'s; its detector exempts `metadata`, `config`, `viewport`,
    `unstable_settings` and non-constant initialisers, which fall through to the family;
  - its `local/type-placement`, on today for `apps/**` and `packages/**`, whose detector judges
    an interface and a type alias only, since an enum is a value there, so an enum's literals
    stay the family's;
  - its `local/no-route-literal`. Its matcher, `isRouteLiteral(value)`, is one function over both
    route sources, the mobile route-group regex and the web route set, and takes no file; only the
    owner a message names, `routeOwnerFor(filename)`, depends on the app. The rule's walk is inline
    in its rule today, so no single detector is exported. This adoption step exports one that
    wraps `isRouteLiteral`, the first-quasi read of a template literal and
    `isDynamicRouteBaseDeclaration` (the `*_ROUTE_PREFIX` exemption), the rule then calls it, and
    the hand-over entry of its one `ROUTE_LITERAL_OVERRIDE` block names it.
- **Its contracts.** Certifipago's `.agents/contracts/architecture.json` has another schema
  (`apps.<app>.layers.<name>`). It writes a reader that answers the eight questions of LIT-28 for
  that schema, and its own literals contract (LIT-27), whose `route-path` home is
  `apps/*/src/lib/routing/routes.constant.ts`. The classifier is unchanged.
- **TASK-quality-no-magic-strings and TASK-quality-no-magic-values:**
  `eslint-local-rules/literal.detect.mjs`, `local/no-magic-value` with its cases, the widened
  `local/style-token-values`, the retirements inside the source globs, and
  `scripts/report-literals.mjs`. Its `detectObjects: true` and the colour check reading
  `*.constant.ts` are both met here; the core rule keeps judging its Node tooling.
- **Its framework exports (Q5).** The values of `metadata`, `viewport`, `unstable_settings` and the
  `proxy.ts` export that its §3.1 lets route files declare join its backlog under LIT-09, but for
  the `config` of a `proxy.ts` its layer contract lists as a root file.
- **TASK-quality-no-literal-ui-strings:** its merged `local/no-ui-literal` re-based on the
  classifier. Its set of untranslated values gives way to catalog entries under `brand` (its
  brand, its languages' own names), read through the translator; a literal of one is plain copy.
  Its Kotlin gate and video exception stay its own.
- **TASK-i18n-keys-mirror-owner:** `scripts/verify-i18n-keys.mjs`, `scripts/i18n-move-key.mjs`
  and the §15.1 hierarchy, with roots read from its contract. Its ADR 0002 amendment and its own
  key moves stay its own.
- **All four:** the family's checks in the golden test and the recipe test of harness/lint-rules,
  the §7 recipes and the skills' fences.
- **Certifipago's own steps:** run `pnpm report:literals` for its backlog, move its values area by
  area, and turn each rule on only when its count is 0. There is no allowlist to freeze a backlog
  in (code-standards §20). Its answers to Q1 to Q9 follow the template's.

The Template → Certifipago parity row in `docs/INIT_AND_HARNESS_PLAN.md` records it.

## Affected specs

- `openspec/specs/harness/literals/spec.md` (new, prefix `LIT`): added LIT-01 to LIT-29
- `openspec/specs/harness/lint-rules/spec.md`: modified LINT-06, its delta added by T20
- `openspec/specs/packages/tokens/spec.md`: added TOKENS-21, the brand colours and the pressed
  opacity the moves of T8 to T17 made tokens, its delta added when the living specs were
  re-verified before T22
