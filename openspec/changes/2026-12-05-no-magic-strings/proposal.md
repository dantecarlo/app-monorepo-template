# Proposal: no magic strings, and the literal family

> **Status:** open

## Why

`docs/code-standards.md` §7 says "Every literal must live in a constant or enum". Today only part
of that is checked. The census in [`census.md`](census.md), re-taken on `main` at `e0bcac43` after
#108, reads:

- **Strings.** No check reads them, but for colours (`verify:maps` check (C)).
  [`census.mjs`](census.mjs) counts 4,174 string literals in 823 non-test source files of
  `apps/*/src` and `packages/*/src`; 864 would be refused. The largest groups: 230 JSX prop
  values (`variant="primary"`), 188 object values, 56 directives, 39 literal types outside a
  `*.type.ts`.
- **Numbers.** `no-magic-numbers` passes an object value and a `const` initializer, and the
  selector meant to refuse a number in JSX matches nothing (its `[value=/…/]` attribute tests
  strings only). [`census-family.mjs`](census-family.mjs) counts 32 numbers the family refuses: 17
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

## What changes

- **One classifier, four members, one owner per kind** (`design.md` Decision 1, LIT-20):
  - **No magic values.** A new rule, `local/no-magic-value`, refuses a string or a number outside
    its allowed contexts (LIT-01 to LIT-12). Inside the source globs it replaces the core
    `no-magic-numbers` (Q7), which stays on the root scripts and the tooling.
  - **No magic values, visual.** `local/style-token-values` reads every source file but the
    tokens for a raw colour, constant files included (LIT-13).
  - **No literal UI strings.** A new rule, `local/no-ui-literal`, with the semantics of
    Certifipago's rule of that name, refuses copy in views and `ui` defaults (LIT-14).
  - **Translation keys mirror their owner.** A new gate, `pnpm verify:i18n-keys`, refuses a
    catalog node with no owning block, an unused key and a wrongly cased segment (LIT-15 to
    LIT-17).
  - A declaration's placement stays with harness/lint-rules: a module-scope constant with
    `local/constant-placement`, a type with `local/type-placement`. A kind a repository gives
    another rule, such as Certifipago's route paths, stays with that rule.
- **Owners and destinations come from the contracts.** The classifier and the keys gate read
  layers and blocks from `.agents/contracts/architecture.json` (#108) through its one reader, and
  a kind's home or owner from a new `.agents/contracts/literals.json` (LIT-22, LIT-27). No layer,
  folder or home is written in them.
- **The allowed contexts** are syntax, with no list of the project's values: import specifiers,
  constant, type, style and token files, typed translation keys, tests, and the passes the open
  questions recommend. The classifier holds only the vocabularies a platform closes, pinned by a
  test, and no rule takes an option (LIT-18).
- **The agent's path** (`design.md` Decision 4): every report names its fix (LIT-22); a fix is
  offered where it cannot change meaning (LIT-23); `pnpm verify:snippets` holds the eight
  scaffolding skills to the rules (LIT-24) and §7's WRONG and RIGHT recipe of every kind
  (LIT-25); one file can be checked alone (LIT-26). Each is its own task, per rule.
- **The classifier first.** It is built and proven before any value moves, and
  `scripts/report-literals.mjs` (`pnpm report:literals`) on it judges every area of the backlog,
  so one tool decides what moves and what the rules refuse (LIT-21).
- **The values move, area by area**, each to the destination the contracts give: one `as const`
  object per `ui` variant (`design.md` Decision 2); the six type-file const objects into constant
  files, their derived types where code-standards §3.1 places them; the Google glyph colours and
  the pressed opacity into tokens.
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
    `textContentType` and `returnKeyType`, when it is a token of that attribute's vocabulary, on
    an element or a component that forwards it. Refuse any other value under those names.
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
- **Q6 — Strings that carry no word (64 literals: 48 `''`, 14 `' '`, 2 `'\n'`).**
  - *Recommendation:* pass `''`, and `' '` as a whole JSX child (`{' '}`). A separator gets a name
    in its owner's constant file.
  - *Why:* `''` names no value, as `0` names no number; `{' '}` is JSX's own idiom for a space,
    and a constant named `SPACE` would only rename it (LIT-12).
- **Q7 — Numbers in the new rule, in place of the core `no-magic-numbers` inside the source
  globs.**
  - *Recommendation:* yes. `local/no-magic-value` reads numbers with the core rule's passes
    (`-1` to `2`, in JSX too, as Certifipago's §7 has them; an array or type index) and refuses
    object values too. The core rule stays on every file outside `apps/*/src` and
    `packages/*/src`.
  - *Why:* the core rule cannot meet two of the five pieces the owner asked of every rule: its
    message cannot name the file a number moves to, and it cannot suggest an existing constant.
    It also covers Certifipago's `detectObjects: true` (LIT-02, LIT-20).
- **Q8 — No fix for new copy.**
  - *Recommendation:* accept it. `local/no-ui-literal` suggests a constant only when one of
    `packages/i18n` holds the same text, such as `APP_NAME`; for other copy its message names the
    key path under the owner and the translator.
  - *Why:* a new catalog entry needs a text in every locale, which only its author can write. A
    fix that wrote one locale would leave the others untranslated (LIT-23).
- **Q9 — The catalog keys move in a sequel change.**
  - *Recommendation:* this change builds and proves the keys gate, its codemod and its recipe on
    planted catalogs, and the skills write new keys under their owners. A sequel change moves
    the 96 leaves under their owners (`design.md` Decision 3), deletes the 6 unused ones and
    adds the gate to `pnpm validate`.
  - *Why:* about fifty requirements of apps/web, apps/mobile, packages/core and packages/i18n
    name a key path that moves. Their rewrite needs the key map approved first, and a gate joins
    the validation gate only at zero (code-standards §20).

**Also needs the owner's yes**, as changes to existing checks: the core `no-magic-numbers` and its
twin leave the source globs (Q7); the dead JSX number selector, `verify:maps` checks (B) and (C)
and `local/no-inline-tailwind-classname` retire; `local/style-token-values` widens; `pnpm
verify:snippets` joins the validation gate; `.agents/contracts/literals.json` is added.

## Out of scope

- **The lint-hardening members** of the same wave: inline disables, JSX spread, strict ES,
  single-object params, the force-law sweep, check-the-present, const case, type placement and
  the helper menu. They are harness/lint-rules. This change leaves each declaration to its
  placement rule there (LIT-20), and follows their rulings as §3.1 and §4 state them when the
  apply runs: a derived type goes where §3.1 puts it, and every fixed value is ALL_CAPS.
- **The root harness code** (`scripts/`, `eslint-local-rules/`, `.claude/skills/**`). The core
  `no-magic-numbers` keeps judging it; extending the family to it is a later change with its own
  census.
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
- `scripts/verify-snippets.mjs`
- `scripts/verify-snippets.test.mjs`
- `.agents/contracts/gates.json`
- `.agents/contracts/dependencies.json`
- `.agents/contracts/literals.json`
- `.claude/skills/arch/SKILL.md`
- `.claude/skills/component/SKILL.md`
- `.claude/skills/feature/SKILL.md`
- `.claude/skills/lib/SKILL.md`
- `.claude/skills/modify/SKILL.md`
- `.claude/skills/screen/SKILL.md`
- `.claude/skills/service/SKILL.md`
- `.claude/skills/store/SKILL.md`
- `.claude/skills/test/SKILL.md`
- `template.manifest.json`

## Sequencing

Nothing is built before the owner approves this proposal. dantecarlo/app-monorepo-template#108
merged at `e0bcac43`, and this branch carries it. The apply also waits for
dantecarlo/app-monorepo-template#114, lint-hardening, to merge:

- CORE-27 and CORE-29 place each derived type where its type-placement ruling puts it;
- LIT-20 leaves module-scope constants and type declarations to its `local/constant-placement`
  and `local/type-placement`.

T1 re-runs both censuses on the merged tree; the classifier and the report are built next, and
every area moves after them. The sequel change of Q9 follows this one's archive.

## Adoption by Certifipago

This change replaces Certifipago's TASK-quality-no-magic-strings, and gives its other three
members one shape. Certifipago adopts through `docs/propagation.md` (Step 3, scripts and gates
first):

- **Its contracts.** Certifipago's `.agents/contracts/architecture.json` has another schema
  (`apps.<app>.layers.<name>`). It writes the reader for that schema and its own
  `literals.json`, which gives `route-path` to its `local/no-route-literal`, so routes keep their
  home in `apps/*/src/lib/routing/routes.constant.ts`. The classifier asks the reader only for a
  file's layer and block, and is unchanged.
- **TASK-quality-no-magic-strings and TASK-quality-no-magic-values:**
  `eslint-local-rules/literal.detect.mjs`, `local/no-magic-value` with its cases, the widened
  `local/style-token-values`, the retirements inside the source globs, and
  `scripts/report-literals.mjs`. Its `detectObjects: true` and the colour check reading
  `*.constant.ts` are both met here; the core rule keeps judging its Node tooling.
- **TASK-quality-no-literal-ui-strings:** its merged `local/no-ui-literal` re-based on the
  classifier. Its set of untranslated values gives way to constants of its i18n package (its
  brand, its languages' own names), which the rule suggests. Its Kotlin gate and video exception
  stay its own.
- **TASK-i18n-keys-mirror-owner:** `scripts/verify-i18n-keys.mjs`, `scripts/i18n-move-key.mjs`
  and the §15.1 hierarchy, with roots read from its contract. Its ADR 0002 amendment and its own
  key moves stay its own.
- **All four:** `scripts/verify-snippets.mjs`, the §7 recipes and the skills' snippets.
- **Certifipago's own steps:** run `pnpm report:literals` for its backlog, move its values area by
  area, and turn each rule on only when its count is 0. There is no allowlist to freeze a backlog
  in (code-standards §20). Its answers to Q1 to Q9 follow the template's.

The Template → Certifipago parity row in `docs/INIT_AND_HARNESS_PLAN.md` records it.

## Affected specs

- `openspec/specs/harness/literals/spec.md` (new, prefix `LIT`): added LIT-01 to LIT-27
- `openspec/specs/packages/core/spec.md`: modified CORE-27, CORE-29 (their value tests follow the
  constants into `*.constant.test.ts`)
