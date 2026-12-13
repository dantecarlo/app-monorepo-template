# Census: the literals of the apps and packages

> **Measured:** 2026-12-13 on `main` at `e0bcac43` (#108 merged), by
> `node openspec/changes/2026-12-05-no-magic-strings/census.mjs` and `census-family.mjs`. The
> first census, at `8a40a88b` before #108, counted 4,145 literals in 812 files and 869 refused;
> #108 moved files, not literals. The apply re-runs both before it starts (T1).

Scope: every non-test source file under `apps/*/src` and `packages/*/src` (each script's header
says what counts as a literal and what it skips). "Where its constant lives" names the
destination by kind; "Top owners" names the folder whose constant file each literal moves to,
which `census.owner.mjs` resolves from the layer contract, `.agents/contracts/architecture.json`:
a block's folder, a block child's folder, the file's own folder when its layer allows a constant
file, or the layer that holds constants only when it does not; a package's file, its own folder.
`node --test openspec/changes/2026-12-05-no-magic-strings/census.owner.test.mjs` holds it.

## By kind

Census: 4174 string literals in 823 non-test source files; 864 the rule would refuse, in 210 files.

| Kind | Literals | Files | Where its constant lives | Top owners (literals) | Top details |
| ---- | -------- | ----- | ------------------------ | --------------------- | ----------- |
| allowed:module-specifier | 1926 | 672 | allowed: an import or export specifier |  |  |
| allowed:constant-file | 754 | 91 | allowed: a *.constant.* file |  |  |
| allowed:style-file | 404 | 71 | allowed: a *.style.* file |  |  |
| jsx-prop | 230 | 76 | the rendered block's exported constant object; a screen's own value in its *.constant.ts | `apps/web/src/components/ui/ErrorState` (18)<br>`apps/web/src/screens/ItemsDashboard/components/ItemsSummary` (18)<br>`apps/mobile/src/components/ui/Logo` (12) | variant 44, accessibilityRole 24, tone 17, type on <button> 13, name 11, padding 8 |
| object-value | 188 | 33 | the owner's *.constant.* | `packages/tooling/src` (40)<br>`apps/mobile/src/services/Items` (33)<br>`apps/web/src/services/Items` (33) | id 20, title 16, status 14, description 11, category 10, kind 9 |
| allowed:translation-key | 149 | 42 | allowed: a typed key, the first argument of an IAppTranslator's t |  |  |
| allowed:type-file-literal-type | 77 | 26 | allowed: a literal type in a *.type.* file |  |  |
| empty-or-whitespace | 64 | 32 | no word: open question Q6 | `packages/supabase/src` (10)<br>`packages/tooling/src` (7)<br>`packages/cloudflare/src` (6) | "" 48, " " 14, "\n" 2 |
| conditional-or-concat | 56 | 27 | the owner's *.constant.* | `packages/tooling/src` (10)<br>`apps/web/src/lib/supabase` (5)<br>`apps/mobile/src/providers/AuthProvider` (4) |  |
| directive | 56 | 56 | framework-forced literal: open question Q5 | `apps/web/src/lib/query` (5)<br>`apps/web/src/app` (4)<br>`apps/web/src/lib/i18n` (3) | use client 55, use cache 1 |
| type-literal-outside-type-file | 39 | 17 | the sibling *.type.* (code-standards §3.1) | `apps/mobile/src/constants` (8)<br>`packages/tooling/src` (8)<br>`apps/mobile/src/lib/observability` (5) |  |
| array-element | 39 | 4 | the owner's *.constant.* (a list it names) | `packages/core/src/utils` (22)<br>`packages/tooling/src` (17) |  |
| module-const-outside-constant | 34 | 13 | the sibling *.constant.* of the same owner | `packages/tooling/src` (23)<br>`apps/mobile/src/lib/supabase` (2)<br>`packages/cloudflare/src` (2) |  |
| typeof-comparison | 24 | 19 | TypeScript-forced literal: open question Q5 | `apps/web/src/lib/posthog` (4)<br>`packages/supabase/src` (4)<br>`apps/mobile/src/lib/observability` (2) | string 13, object 7, undefined 3, function 1 |
| call-argument | 21 | 14 | the owner's *.constant.* | `packages/tooling/src` (9)<br>`apps/web/src/services/Items` (2)<br>`packages/cloudflare/src` (2) | join 3, startsWith 3, setStatus 2, split 1, new URL 1, new RegExp 1 |
| class-string | 18 | 10 | the block's *.style.* (LAW: styling lives in the components) | `apps/web/src/components/ui/ListRow` (5)<br>`apps/web/src/app` (4)<br>`apps/web/src/components/ui/SettingRow` (3) | className 18 |
| default-value | 14 | 10 | the block's own *.constant.* (its default props) | `apps/mobile/src/components/ui/LoadingSkeleton` (3)<br>`apps/mobile/src/components/ui/Button` (2)<br>`apps/mobile/src/components/ui/GlassCard` (2) |  |
| i18n-key-untyped | 11 | 5 | a typed key: a *.constant.* satisfying Record<string, TranslationKeyType>, or the owner of what it names | `packages/core/src/errors` (5)<br>`packages/tooling/src` (4)<br>`apps/mobile/src/lib/i18n` (1) |  |
| comparison | 10 | 6 | the enum or const object of the value compared, in its owner | `apps/web/src/services/Items` (3)<br>`apps/mobile/src/components/ui/Icon` (2)<br>`apps/mobile/src/lib/posthog` (2) |  |
| route-path | 8 | 3 | the home the literals contract names for routes; with none, the owner's *.constant.* | `packages/tooling/src` (8) | value 7, replace 1 |
| error-message | 6 | 5 | the owner's *.constant.* | `packages/supabase/src` (2)<br>`packages/tooling/src` (2)<br>`apps/mobile/src/lib/posthog` (1) | Error 6 |
| env-var-or-caps-key | 6 | 3 | the seam that reads it: its owner's *.constant.* | `packages/core/src/errors` (3)<br>`apps/mobile/src/lib/supabase` (2)<br>`packages/tooling/src` (1) | value 4, env[...] 2 |
| log-message | 6 | 2 | the owner's *.constant.* | `packages/core/src/ports/observability` (5)<br>`packages/cloudflare/src` (1) | hostConsole.warn 3, hostConsole.error 2, console.error 1 |
| css-value | 5 | 2 | the block's *.style.* | `apps/mobile/src/components/ui/Avatar` (3)<br>`apps/web/src/app` (2) | display 2, alignItems 1, justifyContent 1, fontWeight 1 |
| jsx-text | 5 | 5 | the catalog through t(), or the block's *.constant.* for a glyph | `apps/mobile/src/components/ui/Modal` (1)<br>`apps/mobile/src/components/ui/Toast` (1)<br>`apps/mobile/src/screens/ItemsDashboard/components/StatsCard` (1) |  |
| return-value | 5 | 4 | the owner's *.constant.* (a builder for a format) | `packages/cloudflare/src` (2)<br>`packages/supabase/src` (2)<br>`packages/tooling/src` (1) |  |
| quoted-key | 4 | 3 | the owner's *.constant.* (a computed key from a constant) | `apps/web/src/components/ui/Icon` (2)<br>`apps/web/src/app/api/turnstile/verify` (1)<br>`packages/tooling/src` (1) |  |
| event-name | 4 | 2 | the owner's *.constant.* | `apps/web/src/components/ui/Modal` (2)<br>`apps/web/src/templates/ScreenTemplate` (2) | addEventListener 2, removeEventListener 2 |
| other | 3 | 3 | the owner's *.constant.* | `apps/mobile/src/components/ui/Icon` (1)<br>`apps/web/src/components/ui/Icon` (1)<br>`packages/cloudflare/src` (1) | AsExpression 2, PropertySignature 1 |
| local-const | 3 | 2 | the owner's *.constant.* | `packages/supabase/src` (3) |  |
| http-header-or-method | 2 | 2 | the seam's *.constant.*: its owner's | `apps/web/src/app/api/turnstile/verify` (1)<br>`packages/cloudflare/src` (1) | headers.get 1, method 1 |
| url | 1 | 1 | the seam's *.constant.* or the env | `apps/mobile/src/lib/supabase` (1) |  |
| framework-static-export | 1 | 1 | framework-forced literal: open question Q5 | `apps/web/src` (1) |  |
| element-access-key | 1 | 1 | the owner's *.constant.* | `packages/cloudflare/src` (1) |  |

Two kinds belong to harness/lint-rules once #114 merges (LIT-20): `module-const-outside-constant`
is a module-scope constant `local/constant-placement` reports, and a literal type inside a type
declaration is `local/type-placement`'s. The census counts them here because it counts every
literal; the report built on the classifier (T6) gives each its owner.

Values outside props and defaults refused in two or more owners of one app or package (a shared
constant: the contract's layer of constants, or the package's): 20. The first fifteen:

- apps/mobile "light": 3 owners
- apps/mobile "dark": 3 owners
- apps/mobile "error": 2 owners
- apps/mobile "loading": 2 owners
- apps/mobile "authenticated": 2 owners
- apps/mobile "unauthenticated": 2 owners
- apps/mobile "home": 2 owners
- apps/mobile "items": 2 owners
- apps/mobile "search": 2 owners
- apps/web "${…} ${…}": 3 owners
- apps/web "${…}=${…};path=/;max-age=${…};samesite=lax": 2 owners
- apps/web "flex-none": 2 owners
- apps/web "flex-1 min-w-0": 2 owners
- apps/web "error": 2 owners
- apps/web "loading": 2 owners

## By area

The areas in the order `tasks.md` moves them, by the layers of the contract. "Waiting on an
answer" counts the literals of the kinds open questions Q5 and Q6 decide (`directive`,
`typeof-comparison`, `framework-static-export`, `empty-or-whitespace`); they move or stay once
the owner answers.

| Area | Refused | Files | Waiting on an answer |
| ---- | ------- | ----- | -------------------- |
| `packages/core/src` | 70 | 12 | 8 |
| `packages/cloudflare/src` | 21 | 6 | 6 |
| `packages/supabase/src` | 35 | 5 | 14 |
| `packages/tooling/src` | 134 | 10 | 9 |
| the `ui` layer of the web app | 143 | 38 | 27 |
| the `ui` layer of the mobile app | 94 | 33 | 5 |
| the `templates`, `providers` and `containers` layers of both apps | 45 | 19 | 8 |
| the `services`, `stores` and `validation` layers of both apps | 101 | 14 | 7 |
| the `lib` and `hooks` layers of both apps | 95 | 42 | 34 |
| the `screens` and `app` layers and the root files of both apps | 126 | 31 | 27 |

## The JSX props, by the question that decides them

| Group | Literals | Treatment |
| ----- | -------- | --------- |
| A block's variant, tone, size, name and the like | 106 | the rendered block's exported constant object (`design.md`) |
| SVG drawing data (`d`, `viewBox`, `fill`, `stroke`, `x1`…) | 55 | the block's `*.constant.ts` (paths) or `*.style.ts` (paint) |
| `role`, `accessibilityRole`, `aria-*` | 50 | open question Q1 |
| A token of a closed platform vocabulary: `type` on 13 buttons, 1 input and 1 component | 15 | open question Q2 |
| A vendor component's own prop value (`animationType`, `keyboardShouldPersistTaps`, `pointerEvents`) | 4 | open question Q4 |

No `autoComplete`, `inputMode`, `enterKeyHint`, `target`, `rel`, `keyboardType`,
`autoCapitalize`, `textContentType` or `returnKeyType` literal is in the source today.

## Inside `*.type.ts`, values the rule refuses

Six type files declare a runtime `const` object beside its type, which code-standards §3.1 already
homes in `*.constant.ts`:
`packages/core/src/errors/serviceError.type.ts`,
`packages/core/src/ports/analytics/analyticsEvent.type.ts`,
`packages/core/src/ports/consent/consentStatus.type.ts`,
`packages/core/src/ports/observability/observabilityLevel.type.ts`,
`packages/core/src/ports/origin-guard/originGuardReason.type.ts` and
`packages/cloudflare/src/signedImageUrl.type.ts`. Their 28 literals are counted under
`object-value`, `i18n-key-untyped` and `env-var-or-caps-key` above. Each const object is a
module-scope constant outside a constant file, so `local/constant-placement` reports it (LIT-20).

## The family census: numbers, colours, copy and catalog keys

> **Measured:** with the strings above, by
> `node openspec/changes/2026-12-05-no-magic-strings/census-family.mjs`, over the same 823 files.

### Numbers the family refuses: 32

`no-magic-numbers` passes each of these today. `-1` to `2` pass everywhere, JSX included, as
Certifipago's §7 passes them. By context:

| Context | Count | Where |
| ------- | ----- | ----- |
| A number in a JSX expression container | 17 | `ui` icons and modals of the web (`size={28}`, `strokeWidth={1.5}`), a mobile `ui` card (`{60}`), and the Items list card of the web |
| A module-scope `const` outside a constant file | 12 | query stale time (2), toast duration (2), HTTP statuses of the web middleware, the turnstile route and `mapSupabaseError.adapter.ts` (5), `packages/tooling` timeouts and shard sizes (3); `local/constant-placement`'s once #114 merges |
| An object value | 3 | `opacity: 0.7` in three mobile `ui` blocks |

The `no-restricted-syntax` selector meant to refuse a number in a JSX expression container
matches none of them: its `[value=/^[0-9]+$/]` attribute tests string values only. A lint of
`<X size={28} n={1}>{3}</X>` with that selector alone reports nothing.

### Raw colours outside `packages/tokens/src`: 8

The four Google glyph colours, in `GoogleGlyph.constant.ts` of each app's `SocialAuthButton`.
Check (C) of `verify:maps` exempts constant files, and `local/style-token-values` reads only views
and style files.

### User-facing copy: 0

Certifipago's `local/no-ui-literal` (`f45e7fe78`), ported to the TypeScript AST over its own scope,
without its set of untranslated values, refuses nothing in the template. Outside that scope, two
copy-named constants hold developer messages, not copy (`AUTH_NOT_CONFIGURED_MESSAGE` and
`SUPABASE_NOT_CONFIGURED_MESSAGE` of the web auth gateways), which is why the rule keeps
Certifipago's scope.

### Catalog keys: 102 leaves under 8 roots

The roots a node may take are read from the layer contract: the id of each layer that holds
blocks, then `helper` and `brand`. For the template: `screens` (11 blocks, screen-local components
included), `providers` (3), `containers` (1), `templates` (4), `ui` (41), `services` (2), `lib`
(16), `helper` and `brand`.

| Root | Leaves | Owner hierarchy |
| ---- | ------ | --------------- |
| `about` | 13 | outside |
| `app` | 1 | outside |
| `auth` | 22 | outside |
| `common` | 7 | outside |
| `components` | 14 | outside |
| `helper` | 6 | inside |
| `items` | 36 | outside |
| `update` | 3 | outside |

- 96 leaves hang from no owning block; their targets are in `design.md` Decision 3.
- 6 leaves are used nowhere: `common.error`, `common.retry`, `common.save`, `items.emptyState`,
  `items.errorState`, `items.title`. A template literal's leading text counts as a use of every
  key it prefixes, so `items.age.*`, `items.status.*` and `components.errorState.byCode.*` are used.
- 0 segments break the casing of LIT-17 as the catalog stands; the current §15.1 asks PascalCase
  namespaces, which no namespace follows (open question Q1 of packages/i18n).
