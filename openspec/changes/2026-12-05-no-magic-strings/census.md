# Census: the literals of the apps and packages, and of the root tooling

> **Measured:** 2026-12-21 at `f7195b85`, `main` at `d70f308d` (#114 merged) merged into this
> branch, by the census scripts this folder held then, `census.mjs` and `census-family.mjs`
> (T1, commit `433168c6`). The earlier census, at `e0bcac43`, counted 4,174 literals in 823
> files and 864 refused; "What #114 moved" below compares the two.
>
> T6 moved what the scripts measure into `scripts/report-literals.mjs` (`pnpm report:literals`),
> which runs the family's own rules, and deleted them here; this branch's history keeps them. Its
> first run, below the census tables, is the number every area task now reads.

Scope: every non-test source file under `apps/*/src` and `packages/*/src`, and, in its own
section, the root tooling and `e2e/` that harness/lint-rules LINT-01 reaches. "Top owners" names
the folder whose constant file each literal moves to, resolved from the layer contract,
`.agents/contracts/architecture.json`, as `eslint-local-rules/literal-destination.detect.mjs`
now resolves it.

## By kind

Census: 4327 string literals in 899 non-test source files; 709 the rule would refuse, in 205 files.

| Kind | Literals | Files | Where its constant lives | Top owners (literals) | Top details |
| ---- | -------- | ----- | ------------------------ | --------------------- | ----------- |
| allowed:module-specifier | 2041 | 712 | allowed: an import or export specifier |  |  |
| allowed:constant-file | 855 | 106 | allowed: a *.constant.* file |  |  |
| allowed:style-file | 401 | 70 | allowed: a *.style.* file |  |  |
| jsx-prop | 230 | 76 | the rendered block's exported constant object; a screen's own value in its *.constant.ts | `apps/web/src/components/ui/ErrorState` (18)<br>`apps/web/src/screens/ItemsDashboard/components/ItemsSummary` (18)<br>`apps/mobile/src/components/ui/Logo` (12) | variant 44, accessibilityRole 24, tone 17, type on <button> 13, name 11, padding 8 |
| allowed:type-file-literal-type | 172 | 45 | allowed: a literal type in a *.type.* file |  |  |
| allowed:translation-key | 149 | 42 | allowed: a typed key, the key of the one object an IAppTranslator's t takes |  |  |
| object-value | 94 | 25 | the owner's *.constant.* | `packages/tooling/src` (40)<br>`packages/supabase/src` (11)<br>`apps/web/src/app` (9) | id 10, kind 9, status 6, reason 6, message 6, title 6 |
| empty-or-whitespace | 62 | 32 | no word: open question Q6 | `packages/supabase/src` (10)<br>`packages/cloudflare/src` (6)<br>`packages/tooling/src` (5) | "" 47, " " 14, "\n" 1 |
| conditional-or-concat | 58 | 29 | the owner's *.constant.* | `packages/tooling/src` (10)<br>`apps/web/src/lib/supabase` (5)<br>`apps/mobile/src/providers/AuthProvider` (4) |  |
| directive | 56 | 56 | framework-forced literal: open question Q5 | `apps/web/src/lib/query` (5)<br>`apps/web/src/app` (4)<br>`apps/web/src/lib/i18n` (3) | use client 55, use cache 1 |
| enum-member | 43 | 10 | an enum member's value, in the type file harness/lint-rules LINT-08 puts the enum: open question Q10 | `packages/ui-contracts/src/templates` (14)<br>`packages/ui-contracts/src` (9)<br>`apps/web/src/lib/query` (5) |  |
| default-value | 25 | 13 | the block's own *.constant.* (its default props) | `apps/web/src/components/ui/Button` (5)<br>`apps/web/src/components/ui/IconButton` (5)<br>`apps/mobile/src/components/ui/LoadingSkeleton` (3) |  |
| typeof-comparison | 24 | 19 | TypeScript-forced literal: open question Q5 | `apps/web/src/lib/posthog` (4)<br>`packages/supabase/src` (4)<br>`apps/mobile/src/lib/observability` (2) | string 13, object 7, undefined 3, function 1 |
| type-literal-outside-type-file | 18 | 7 | the sibling *.type.* (code-standards §3.1) | `packages/tooling/src` (8)<br>`apps/mobile/src/lib/query` (4)<br>`apps/web/src/lib/query` (4) |  |
| call-argument | 18 | 11 | the owner's *.constant.* | `packages/tooling/src` (9)<br>`apps/web/src/services/Items` (2)<br>`packages/cloudflare/src` (2) | join 3, startsWith 3, split 1, new URL 1, set 1, fetch 1 |
| class-string | 18 | 10 | the block's *.style.* (LAW: styling lives in the components) | `apps/web/src/components/ui/ListRow` (5)<br>`apps/web/src/app` (4)<br>`apps/web/src/components/ui/SettingRow` (3) | className 18 |
| comparison | 10 | 6 | the enum or const object of the value compared, in its owner | `apps/web/src/services/Items` (3)<br>`apps/mobile/src/components/ui/Icon` (2)<br>`apps/mobile/src/lib/posthog` (2) |  |
| array-element | 7 | 2 | the owner's *.constant.* (a list it names) | `packages/tooling/src` (7) |  |
| error-message | 6 | 5 | the owner's *.constant.* | `packages/supabase/src` (2)<br>`packages/tooling/src` (2)<br>`apps/mobile/src/lib/posthog` (1) | Error 6 |
| log-message | 6 | 2 | the owner's *.constant.* | `packages/core/src/ports/observability` (5)<br>`packages/cloudflare/src` (1) | hostConsole.warn 3, hostConsole.error 2, console.error 1 |
| css-value | 5 | 2 | the block's *.style.* | `apps/mobile/src/components/ui/Avatar` (3)<br>`apps/web/src/app` (2) | display 2, alignItems 1, justifyContent 1, fontWeight 1 |
| jsx-text | 5 | 5 | the catalog through t(), or the block's *.constant.* for a glyph | `apps/mobile/src/components/ui/Modal` (1)<br>`apps/mobile/src/components/ui/Toast` (1)<br>`apps/mobile/src/screens/ItemsDashboard/components/StatsCard` (1) |  |
| return-value | 5 | 4 | the owner's *.constant.* (a builder for a format) | `packages/cloudflare/src` (2)<br>`packages/supabase/src` (2)<br>`packages/tooling/src` (1) |  |
| event-name | 4 | 2 | the owner's *.constant.* | `apps/web/src/components/ui/Modal` (2)<br>`apps/web/src/templates/ScreenTemplate` (2) | addEventListener 2, removeEventListener 2 |
| route-path | 4 | 2 | the home the literals contract names for routes; with none, the owner's *.constant.* | `packages/tooling/src` (4) | value 3, replace 1 |
| local-const | 3 | 2 | the owner's *.constant.* | `packages/supabase/src` (3) |  |
| env-var-or-caps-key | 2 | 1 | the seam that reads it: its owner's *.constant.* | `apps/mobile/src/lib/supabase` (2) | env[...] 2 |
| quoted-key | 2 | 2 | the owner's *.constant.* (a computed key from a constant) | `apps/web/src/app/api/turnstile/verify` (1)<br>`packages/tooling/src` (1) |  |
| http-header-or-method | 2 | 2 | the seam's *.constant.*: its owner's | `apps/web/src/app/api/turnstile/verify` (1)<br>`packages/cloudflare/src` (1) | headers.get 1, method 1 |
| framework-static-export | 1 | 1 | framework-forced literal: open question Q5 | `apps/web/src` (1) |  |
| element-access-key | 1 | 1 | the owner's *.constant.* | `packages/cloudflare/src` (1) |  |

Values outside props and defaults that two or more owners of one app or package repeat (a shared
constant: the contract's layer of constants, or the package's): 15.

- apps/mobile "light": 3 owners
- apps/mobile "dark": 3 owners
- apps/mobile "items": 2 owners
- apps/mobile "loading": 2 owners
- apps/mobile "unauthenticated": 2 owners
- apps/mobile "home": 2 owners
- apps/web "${…} ${…}": 3 owners
- apps/web "${…}=${…};path=/;max-age=${…};samesite=lax": 2 owners
- apps/web "flex-none": 2 owners
- apps/web "flex-1 min-w-0": 2 owners
- apps/web "list": 2 owners
- apps/web "loading": 2 owners
- apps/web "unauthenticated": 2 owners
- apps/web "home": 2 owners
- apps/web "search": 2 owners

## What #114 moved

harness/lint-rules (#114) moved literals with its placement rules, and changed the translator's
shape. Each line compares this census with the one at `e0bcac43`:

| Kind or measure | Before | Now | Why |
| --------------- | ------ | --- | --- |
| Refused strings | 864 | 709 | the moves below |
| `module-const-outside-constant` | 34 | 0 | `local/constant-placement` (LINT-06) moved every module constant into a constant file |
| `object-value` | 188 | 94 | the Items sample data moved into `itemsSource.constant.ts` (mobile) and `items.constant.ts` (web) |
| `type-literal-outside-type-file` | 39 | 18 | `local/type-placement` (LINT-08) moved the types |
| `array-element` | 39 | 7 | the lists of `packages/core/src/utils` moved into constant files |
| `allowed:constant-file` | 754 | 855 | what the two rules moved |
| `enum-member` (new kind) | 0 | 43 | LINT-08 puts every `enum` in a `*.type.ts`, where LIT-05 passes literal types only: open question Q10 |
| `allowed:translation-key` | 149 | 149 | `t` now takes one object, `t({ key })` (LINT-09); the census reads the `key` of that object |
| Numbers the family refuses | 32 | 21 | 11 of the 12 `const` numbers moved (LINT-06); the 17 in JSX and the 3 object values stay |
| The six type-file const objects | 6 | 0 | moved into constant files and renamed `ALL_CAPS` (`CONSENT_STATUS`, LINT-07); CORE-27 and CORE-29 already say so |

## By area

The areas in the order `tasks.md` moves them, by the layers of the contract. "Waiting on an
answer" counts the literals of the kinds open questions Q5, Q6 and Q10 decide (`directive`,
`typeof-comparison`, `framework-static-export`, `empty-or-whitespace`, `enum-member`).

| Area | Refused | Files | Waiting on an answer |
| ---- | ------- | ----- | -------------------- |
| `packages/core/src` | 19 | 7 | 8 |
| `packages/cloudflare/src` | 14 | 5 | 6 |
| `packages/supabase/src` | 34 | 5 | 14 |
| `packages/tooling/src` | 90 | 9 | 7 |
| `packages/ui-contracts/src` | 23 | 5 | 23 |
| the `ui` layer of the web app | 152 | 39 | 27 |
| the `ui` layer of the mobile app | 94 | 33 | 5 |
| the `templates`, `providers` and `containers` layers of both apps | 45 | 19 | 8 |
| the `services`, `stores` and `validation` layers of both apps | 29 | 11 | 15 |
| the `lib` and `hooks` layers of both apps | 84 | 41 | 46 |
| the `screens` and `app` layers and the root files of both apps | 125 | 31 | 27 |

`jsx-prop` is unchanged at 230 literals in 76 files; its groups (block variants 106, SVG data
55, accessibility 50, platform tokens 15, vendor props 4) were measured at `e0bcac43`.

## The family census: numbers, colours, copy and catalog keys

### Numbers the family refuses: 21

| Context | Count | Where |
| ------- | ----- | ----- |
| A number in a JSX expression container | 17 | `ui` icons and modals of the web (`size={28}`, `strokeWidth={1.5}`), a mobile `ui` card, and the Items list card of the web |
| An object value | 3 | `opacity: 0.7` in three mobile `ui` blocks |
| A function's own `const` | 1 | `forbiddenStatus = 403` of `apps/web/src/middleware.ts`, kept there because `verify:security` check 40 reads `403` in that file's text |

The `no-restricted-syntax` selector meant to refuse a number in a JSX expression container still
matches none of them: its `[value=/^[0-9]+$/]` attribute tests string values only.

### Raw colours outside `packages/tokens/src`: 8

The four Google glyph colours, in `GoogleGlyph.constant.ts` of each app's `SocialAuthButton`.

### User-facing copy: 0

Certifipago's `local/no-ui-literal`, ported over its own scope, refuses nothing. Outside that
scope, 24 copy-named values sit in constant files: the four auth-gateway developer messages, and
the 20 titles and descriptions of the Items sample data, which #114 moved into the services'
constant files. Neither is catalog copy: the first are developer messages, the second the data a
mock source serves.

### Catalog keys: 102 leaves under 8 roots, unchanged

96 leaves hang from no owning block and 6 are used nowhere (`common.error`, `common.retry`,
`common.save`, `items.emptyState`, `items.errorState`, `items.title`). The roots a node may take,
read from the layer contract: `screens`, `providers`, `containers`, `templates`, `ui`,
`services`, `lib`, then `helper` and `brand`.

## The report's first run (T6)

`pnpm report:literals` at the commit of T6, the rules of the family run over the same tree. It
counts less than the census: the platform tokens, the closed ARIA vocabulary and the JSX space
now pass, and 43 of its literals are the enum members open question Q10 decides
(`runtime-value-in-type-file`).

Once the owner decided Q10 (2026-12-21, an enum member's value in a type file passes), the report
reads **497 refused literals in 131 of 894 source files**, and no `runtime-value-in-type-file`:
The owner's answer to Q6 (2026-12-05 09:01, relayed on 2026-12-21: `''` is a constant too) then
refuses the empty string again: **544 refused literals in 140 of 894 source files**, 47 of them
`''` in 27 files, as the census counted. That is the number the area tasks T8 to T17 bring to
zero. The table below is the first run.

Literals report: 540 refused literals in 141 of 894 source files.

| Kind | Refused | Files  |
| ---- | ------- | -----  |
| array-element | 10 | 3  |
| call-argument | 10 | 7  |
| class-string | 14 | 7  |
| comparison | 10 | 6  |
| conditional-or-concat | 47 | 19  |
| css-value | 18 | 11  |
| default-value | 14 | 10  |
| element-access-key | 1 | 1  |
| env-var-or-caps-key | 2 | 1  |
| error-message | 6 | 5  |
| event-name | 4 | 2  |
| i18n-key-untyped | 8 | 2  |
| jsx-prop | 152 | 44  |
| jsx-text | 5 | 5  |
| local-const | 3 | 2  |
| log-message | 6 | 2  |
| number | 20 | 8  |
| object-value | 93 | 25  |
| other | 4 | 4  |
| quoted-key | 12 | 4  |
| raw-colour | 8 | 2  |
| return-value | 2 | 1  |
| route-path | 1 | 1  |
| runtime-value-in-type-file | 43 | 10  |
| separator | 37 | 27  |
| type-literal-outside-type-file | 10 | 4  |

## The root tooling and `e2e/`, which LINT-01 reaches

Measured with the strings classifier over every tracked file the hardening rules lint outside
the apps and packages (`scripts/**`, `eslint-local-rules/**` but its fixtures, the `.mjs` of
`.claude/` but the vendored archify, the root `.mjs` and `e2e/**`), tests, `*.cases.mjs` and
config files left out: 322 files, 10,184 literals, **5,478 refused in 169 files**.

| Area | Refused |
| ---- | ------- |
| `scripts/` | 4,546 |
| `eslint-local-rules/` | 800 |
| `e2e/` | 66 |
| `.claude/` | 52 |
| the root `.mjs` | 14 |

The largest kinds: concatenations and conditionals 1,242, object values 929, call arguments 676,
comparisons 623, array elements 592, blank strings 549, return values 234. Its numbers are not
measured yet. No number rule runs there today: the core `no-magic-numbers` is in the base rules
of the apps and packages only, and `pnpm lint:tooling` applies the hardening rules alone.

## The apps and packages outside `src/`

Measured on 2026-12-23 at `7aced60e` with the family's three rules, run through ESLint's Linter
on every tracked code file of an app or package outside its `src/`, which the family's globs do
not reach; tests, declaration files and the lint fixtures left out, as in `src/`: 21 files,
**350 refused strings and no refused number**. They go to the follow-up change of C2.

| File | Refused strings |
| ---- | --------------- |
| `packages/tokens/scripts/generate.mjs` | 137 |
| `packages/tokens/tailwind-preset.cjs` | 97 |
| `apps/mobile/vitest.config.ts` | 40 |
| `apps/web/vitest.config.ts` | 17 |
| `apps/mobile/babel.config.js` | 16 |
| `apps/web/next.config.ts` | 13 |
| `apps/mobile/metro.config.js` | 5 |
| `apps/mobile/tailwind.config.js` | 4 |
| `packages/supabase/vitest.config.ts`, `packages/tokens/vitest.config.ts` | 3 each |
| `apps/web/instrumentation.ts`, and the `vitest.config.ts` of `packages/cloudflare`, `packages/core`, `packages/i18n` and `packages/ui-contracts` | 2 each |
| `apps/web/next-sentry.config.ts`, the three `apps/web/sentry.*.config.ts`, `apps/web/postcss.config.mjs` | 1 each |
| `packages/tokens/scripts/generate.constant.mjs` | 0 |

The 14 TypeScript files among them (the web app's `instrumentation.ts`, `next.config.ts`,
`next-sentry.config.ts` and three `sentry.*.config.ts`, and the eight `vitest.config.ts`) are
those the core `no-magic-numbers` judged before this change; they hold 90 of the strings.

## The rules failing before they are turned on (T18)

Kept here until the verify report is written at the end of the apply, where it moves: a change
with a verify report has every test its deltas name checked, and later tasks write some of them.

On 2026-12-21, before T19 wires the family into the config, one literal per refused kind was
planted at a path of the fixture app (`apps/fixture/`, `apps/fixture-expo/`) or the fixture package
(`packages/fixture-react/`) under `eslint-local-rules/__fixtures__/`, and linted through the
config `eslint.config.mjs` builds for that folder, as `eslint-local-rules/eslint-config.cases.mjs`
lints it, with `local/no-magic-value`, `local/no-ui-literal` and `local/style-token-values` at
`error`. The planted texts are the first refused case of each kind in
`eslint-local-rules/literal.cases.mjs`, and seven written for the kinds no case plants alone. Each
was reported once with its kind, at `error`: 35 of 35.

| Kind | Planted at | Reported |
| ---- | ---------- | -------- |
| `array-element` | `apps/fixture/src/lib/routing/sample.helper.ts` | `local/no-magic-value` `array-element`, 1:35, error |
| `call-argument` | `apps/fixture/src/helpers/sample.helper.ts` | `local/no-magic-value` `call-argument`, 1:58, error |
| `class-string` | `apps/fixture/src/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx` | `local/no-magic-value` `class-string`, 1:43, error |
| `comparison` | `apps/fixture/src/services/Items/Items.adapter.ts` | `local/no-magic-value` `comparison`, 2:18, error |
| `conditional-or-concat` | `apps/fixture/src/screens/ItemsDashboard/hooks/useItems.hook.ts` | `local/no-magic-value` `conditional-or-concat`, 1:47, error |
| `copy` | `apps/fixture/src/components/ui/Sample/Sample.component.tsx` | `local/no-ui-literal` `uiLiteral`, 2:22, error |
| `css-value` | `apps/fixture/src/components/ui/Sample/Sample.component.tsx` | `local/no-magic-value` `css-value`, 1:37, error |
| `default-value` | `apps/fixture/src/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx` | `local/no-magic-value` `default-value`, 1:30, error |
| `element-access-key` | `apps/fixture/src/helpers/codes.helper.ts` | `local/no-magic-value` `element-access-key`, 1:41, error |
| `env-var-or-caps-key` | `apps/fixture/src/lib/auth/session.helper.ts` | `local/no-magic-value` `env-var-or-caps-key`, 6:27, error |
| `error-code` | `apps/fixture/src/lib/auth/session.helper.ts` | `local/no-magic-value` `error-code`, 8:18, error |
| `error-message` | `apps/fixture/src/lib/auth/session.helper.ts` | `local/no-magic-value` `error-message`, 7:29, error |
| `event-name` | `apps/fixture/src/lib/auth/session.helper.ts` | `local/no-magic-value` `event-name`, 4:20, error |
| `http-header-or-method` | `apps/fixture/src/lib/auth/ip.helper.ts` | `local/no-magic-value` `http-header-or-method`, 1:58, error |
| `i18n-key-untyped` | `apps/fixture/src/helpers/sample.helper.ts` | `local/no-magic-value` `i18n-key-untyped`, 2:37, error |
| `jsx-prop` | `apps/fixture/src/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx` | `local/no-magic-value` `jsx-prop`, 1:43, error |
| `jsx-text` | `apps/fixture/src/components/ui/Sample/Sample.component.tsx` | `local/no-magic-value` `jsx-text`, 1:34, error |
| `local-const` | `apps/fixture/src/helpers/sample.helper.ts` | `local/no-magic-value` `local-const`, 2:18, error |
| `log-message` | `apps/fixture/src/lib/auth/session.helper.ts` | `local/no-magic-value` `log-message`, 5:16, error |
| `module-const` | `apps/fixture/src/helpers/limit.helper.ts` | `local/no-magic-value` `module-const`, 1:21, error |
| `number` | `apps/fixture/src/helpers/sample.helper.ts` | `local/no-magic-value` `number`, 1:38, error |
| `object-value` | `apps/fixture/src/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx` | `local/no-magic-value` `object-value`, 2:24, error |
| `other` | `apps/fixture/src/helpers/failure.helper.ts` | `local/no-magic-value` `other`, 4:17, error |
| `quoted-key` | `apps/fixture/src/helpers/headers.helper.ts` | `local/no-magic-value` `quoted-key`, 1:45, error |
| `raw-colour` | `apps/fixture/src/components/ui/Button/Button.constant.ts` | `local/style-token-values` `rawColor`, 1:28, error |
| `return-value` | `apps/fixture/src/helpers/sample.helper.ts` | `local/no-magic-value` `return-value`, 1:40, error |
| `route-path` | `apps/fixture/src/lib/auth/session.helper.ts` | `local/no-magic-value` `route-path`, 2:15, error |
| `runtime-value-in-type-file` | `apps/fixture/src/services/Items/items.type.ts` | `local/no-magic-value` `runtime-value-in-type-file`, 1:42, error |
| `separator` | `apps/fixture/src/helpers/sample.helper.ts` | `local/no-magic-value` `separator`, 1:35, error |
| `storage-key` | `apps/fixture/src/lib/auth/session.helper.ts` | `local/no-magic-value` `storage-key`, 3:26, error |
| `switch-case` | `apps/fixture/src/services/Items/Items.adapter.ts` | `local/no-magic-value` `switch-case`, 4:10, error |
| `tagged-template` | `apps/fixture/src/helpers/query.helper.ts` | `local/no-magic-value` `tagged-template`, 1:40, error |
| `type-literal-outside-type-file` | `apps/fixture/src/screens/ItemsDashboard/hooks/useItems.hook.ts` | `local/no-magic-value` `type-literal-outside-type-file`, 1:43, error |
| `url` | `apps/fixture/src/helpers/client.helper.ts` | `local/no-magic-value` `url`, 2:17, error |
| `comparison (package)` | `packages/fixture-react/src/components/status.helper.ts` | `local/no-magic-value` `comparison`, 1:49, error |

Two classifier defects surfaced while planting, each fixed test first before this run: a tagged
template's text was never judged, and a header name read at the end of a chain
(`request.headers.get(…)`) was reported as a plain call argument.
