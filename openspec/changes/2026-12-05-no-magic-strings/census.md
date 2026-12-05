# Census: string literals of the apps and packages

> **Measured:** 2026-12-05 at `8a40a88b`, by `node openspec/changes/2026-12-05-no-magic-strings/census.mjs`. The apply phase re-runs it before each area it moves and once the rule is on.

Scope: every non-test source file under `apps/*/src` and `packages/*/src` (the script header says what counts as a literal and what it skips). "Where its constant lives" applies the fractal rule of `docs/architecture/shared.md` § 2: a block's own `*.constant.ts`, its domain's under `src/services/<Domain>/`, `src/constants/` for two or more screens, a seam's under `src/lib/<seam>/`, a package's own. "Top owners" names the folder whose constant file each literal moves to.

## By kind

Census: 4145 string literals in 812 non-test source files; 869 the rule would refuse.

| Kind | Literals | Files | Where its constant lives | Top owners (literals) | Top details |
| ---- | -------- | ----- | ------------------------ | --------------------- | ----------- |
| allowed:module-specifier | 1902 | 662 | allowed: an import or export specifier |  |  |
| allowed:constant-file | 754 | 91 | allowed: a *.constant.* file |  |  |
| allowed:style-file | 404 | 71 | allowed: a *.style.* file |  |  |
| jsx-prop | 230 | 76 | the rendered block's exported constant object; a screen's own value in its *.constant.ts | `apps/web/src/components/ui/ErrorState` (18)<br>`apps/web/src/screens/ItemsDashboard/components/ItemsSummary` (18)<br>`apps/mobile/src/components/ui/Logo` (12) | variant 44, accessibilityRole 24, tone 17, type on <button> 13, name 11, padding 8 |
| object-value | 188 | 33 | the owner's *.constant.* | `packages/tooling/src` (40)<br>`apps/mobile/src/services/Items` (33)<br>`apps/web/src/services/Items` (33) | id 20, title 16, status 14, description 11, category 10, kind 9 |
| allowed:translation-key | 149 | 42 | allowed: a typed key, the first argument of an IAppTranslator's t |  |  |
| allowed:type-file-literal-type | 67 | 22 | allowed: a literal type in a *.type.* file |  |  |
| empty-or-whitespace | 64 | 32 | no word: open question Q6 | `packages/supabase/src` (10)<br>`packages/tooling/src` (7)<br>`packages/cloudflare/src` (6) | "" 48, " " 14, "\n" 2 |
| conditional-or-concat | 56 | 27 | the owner's *.constant.* | `packages/tooling/src` (10)<br>`apps/web/src/lib/supabase` (5)<br>`apps/mobile/src/components/AuthProvider` (4) |  |
| directive | 53 | 53 | framework-forced literal: open question Q5 | `apps/web/src/app` (4)<br>`apps/web/src/lib/query` (4)<br>`apps/web/src/components/ThemeProvider` (3) | use client 52, use cache 1 |
| type-literal-outside-type-file | 47 | 17 | the sibling *.type.* (code-standards §3.1) | `apps/mobile/src/stores` (12)<br>`apps/web/src/stores` (8)<br>`packages/tooling/src` (8) |  |
| array-element | 39 | 4 | the owner's *.constant.* (a list it names) | `packages/core/src/utils` (22)<br>`packages/tooling/src` (17) |  |
| module-const-outside-constant | 34 | 13 | the sibling *.constant.* of the same owner | `packages/tooling/src` (23)<br>`apps/mobile/src/lib/supabase` (2)<br>`packages/cloudflare/src` (2) |  |
| typeof-comparison | 24 | 19 | TypeScript-forced literal: open question Q5 | `apps/web/src/lib/posthog` (4)<br>`packages/supabase/src` (4)<br>`apps/mobile/src/lib/observability` (2) | string 13, object 7, undefined 3, function 1 |
| call-argument | 21 | 14 | the owner's *.constant.* | `packages/tooling/src` (9)<br>`apps/web/src/services/Items` (2)<br>`packages/cloudflare/src` (2) | join 3, startsWith 3, setStatus 2, split 1, new URL 1, new RegExp 1 |
| class-string | 18 | 10 | the block's *.style.* (LAW: styling lives in the components) | `apps/web/src/components/ui/ListRow` (5)<br>`apps/web/src/app` (4)<br>`apps/web/src/components/ui/SettingRow` (3) | className 18 |
| default-value | 14 | 10 | the block's own *.constant.* (its default props) | `apps/mobile/src/components/ui/LoadingSkeleton` (3)<br>`apps/mobile/src/components/ui/Button` (2)<br>`apps/mobile/src/components/ui/GlassCard` (2) |  |
| i18n-key-untyped | 11 | 5 | a typed key: a *.constant.* satisfying Record<string, TranslationKeyType>, or the owner of what it names | `packages/core/src/errors` (5)<br>`packages/tooling/src` (4)<br>`apps/mobile/src/lib/i18n` (1) |  |
| comparison | 10 | 6 | the enum or const object of the value compared, in its owner | `apps/web/src/services/Items` (3)<br>`apps/mobile/src/components/ui/Icon` (2)<br>`apps/mobile/src/lib/posthog` (2) |  |
| route-path | 8 | 3 | src/constants/ of the app (two or more screens) or the screen that owns it | `packages/tooling/src` (8) | value 7, replace 1 |
| error-message | 6 | 5 | the owner's *.constant.* | `packages/supabase/src` (2)<br>`packages/tooling/src` (2)<br>`apps/mobile/src/lib/posthog` (1) | Error 6 |
| env-var-or-caps-key | 6 | 3 | the seam that reads it: its *.constant.* under src/lib/<seam>/ or the package's | `packages/core/src/errors` (3)<br>`apps/mobile/src/lib/supabase` (2)<br>`packages/tooling/src` (1) | value 4, env[...] 2 |
| log-message | 6 | 2 | the owner's *.constant.* | `packages/core/src/ports/observability` (5)<br>`packages/cloudflare/src` (1) | hostConsole.warn 3, hostConsole.error 2, console.error 1 |
| css-value | 5 | 2 | the block's *.style.* | `apps/mobile/src/components/ui/Avatar` (3)<br>`apps/web/src/app` (2) | display 2, alignItems 1, justifyContent 1, fontWeight 1 |
| jsx-text | 5 | 5 | the catalog through t(), or the block's *.constant.* for a glyph | `apps/mobile/src/components/ui/Modal` (1)<br>`apps/mobile/src/components/ui/Toast` (1)<br>`apps/mobile/src/screens/ItemsDashboard/components/StatsCard` (1) |  |
| return-value | 5 | 4 | the owner's *.constant.* (a builder for a format) | `packages/cloudflare/src` (2)<br>`packages/supabase/src` (2)<br>`packages/tooling/src` (1) |  |
| quoted-key | 4 | 3 | the owner's *.constant.* (a computed key from a constant) | `apps/web/src/components/ui/Icon` (2)<br>`apps/web/src/app` (1)<br>`packages/tooling/src` (1) |  |
| event-name | 4 | 2 | the owner's *.constant.* | `apps/web/src/components/templates/ScreenTemplate` (2)<br>`apps/web/src/components/ui/Modal` (2) | addEventListener 2, removeEventListener 2 |
| other | 3 | 3 | the owner's *.constant.* | `apps/mobile/src/components/ui/Icon` (1)<br>`apps/web/src/components/ui/Icon` (1)<br>`packages/cloudflare/src` (1) | AsExpression 2, PropertySignature 1 |
| local-const | 3 | 2 | the owner's *.constant.* | `packages/supabase/src` (3) |  |
| http-header-or-method | 2 | 2 | the seam's *.constant.* (src/lib/<seam>/ or the package) | `apps/web/src/app` (1)<br>`packages/cloudflare/src` (1) | headers.get 1, method 1 |
| url | 1 | 1 | the seam's *.constant.* or the env | `apps/mobile/src/lib/supabase` (1) |  |
| framework-static-export | 1 | 1 | framework-forced literal: open question Q5 | `apps/web/src` (1) |  |
| element-access-key | 1 | 1 | the owner's *.constant.* | `packages/cloudflare/src` (1) |  |

Values outside props and defaults refused in two or more owners of one app or package (a shared constant: src/constants/ or the package's): 26.
- apps/mobile "loading": 2 owners
- apps/mobile "authenticated": 2 owners
- apps/mobile "unauthenticated": 2 owners
- apps/mobile "light": 3 owners
- apps/mobile "dark": 3 owners
- apps/mobile "error": 3 owners
- apps/mobile "info": 2 owners
- apps/mobile "warning": 2 owners
- apps/mobile "success": 2 owners
- apps/mobile "home": 2 owners
- apps/mobile "items": 2 owners
- apps/mobile "search": 2 owners
- apps/web "${…} ${…}": 3 owners
- apps/web "loading": 2 owners
- apps/web "authenticated": 2 owners

## By area

The order `tasks.md` moves them in. "Waiting on an answer" counts the literals of the kinds open
questions Q5 and Q6 decide (`directive`, `typeof-comparison`, `framework-static-export`,
`empty-or-whitespace`); they move or stay once the owner answers.

| Area | Refused | Files | Waiting on an answer |
| ---- | ------- | ----- | -------------------- |
| `packages/core/src` | 70 | 12 | 8 |
| `packages/cloudflare/src` | 21 | 6 | 6 |
| `packages/supabase/src` | 35 | 5 | 14 |
| `packages/tooling/src` | 134 | 10 | 9 |
| `apps/web/src/components/ui` | 143 | 38 | 27 |
| `apps/mobile/src/components/ui` | 94 | 33 | 5 |
| `apps/web/src/components/templates`, the other `components/` | 28 | 12 | 7 |
| `apps/mobile/src/components/templates`, the other `components/` | 16 | 6 | 0 |
| `apps/web/src/services`, `stores`, `validation` | 56 | 8 | 4 |
| `apps/mobile/src/services`, `stores`, `validation` | 53 | 6 | 3 |
| `apps/web/src/lib`, `i18n` | 51 | 25 | 28 |
| `apps/mobile/src/lib` | 42 | 15 | 4 |
| `apps/web/src/screens`, `app`, `middleware.ts` | 90 | 23 | 26 |
| `apps/mobile/src/screens`, `app` | 36 | 8 | 1 |

## The JSX props, by the question that decides them

| Group | Literals | Treatment |
| ----- | -------- | --------- |
| A block's variant, tone, size, name and the like | 107 | the rendered block's exported constant object (`design.md`) |
| SVG drawing data (`d`, `viewBox`, `fill`, `stroke`, `x1`…) | 55 | the block's `*.constant.ts` (paths) or `*.style.ts` (paint) |
| `role`, `accessibilityRole`, `aria-*` | 50 | open question Q1 |
| `type` on an intrinsic `<button>` or `<input>` | 14 | open question Q2 |
| A vendor component's own prop value (`animationType`, `keyboardShouldPersistTaps`, `pointerEvents`) | 4 | open question Q4 |

## Inside `*.type.ts`, values the rule refuses

Six type files declare a runtime `const` object beside its type, which code-standards §3.1 already
homes in `*.constant.ts` ("aliases derived from a const stay in the declaring `*.constant.ts`"):
`packages/core/src/errors/serviceError.type.ts`,
`packages/core/src/ports/analytics/analyticsEvent.type.ts`,
`packages/core/src/ports/consent/consentStatus.type.ts`,
`packages/core/src/ports/observability/observabilityLevel.type.ts`,
`packages/core/src/ports/origin-guard/originGuardReason.type.ts` and
`packages/cloudflare/src/signedImageUrl.type.ts`. Their 28 literals are counted under
`object-value`, `i18n-key-untyped` and `env-var-or-caps-key` above.

## The family census: numbers, colours, copy and catalog keys

> **Measured:** 2026-12-05 at `294fd620` (the source of `8a40a88b`, unchanged), by
> `node openspec/changes/2026-12-05-no-magic-strings/census-family.mjs`, over the same 812 files.

### Numbers the unified policy refuses: 40

`no-magic-numbers` passes each of these today. By context:

| Context | Count | Where |
| ------- | ----- | ----- |
| A number in a JSX expression container | 25 | `ui/` icons and modals of the web (`size={28}`, `strokeWidth={1.5}`), mobile `ui/` rows (`numberOfLines={1}`), and the Items list card of the web |
| A `const` initializer outside a constant file | 12 | query stale time (2), toast duration (2), HTTP statuses of the web middleware, the turnstile route and `mapSupabaseError.adapter.ts` (5), `packages/tooling` timeouts and shard sizes (3) |
| An object value | 3 | `opacity: 0.7` in three mobile `ui/` blocks |

The `no-restricted-syntax` selector meant to refuse a number in a JSX expression container
matches none of the 25: its `[value=/^[0-9]+$/]` attribute tests string values only. A lint of
`<X size={28} n={1}>{3}</X>` with that selector alone reports nothing.

### Raw colours outside `packages/tokens/src`: 8

The four Google glyph colours, in `GoogleGlyph.constant.ts` of each app's `SocialAuthButton`.
Check (C) of `verify:maps` exempts constant files, and `local/style-token-values` reads only views
and style files.

### User-facing copy: 0

Certifipago's `local/no-ui-literal` (`f45e7fe78`), ported to the TypeScript AST over its own scope,
refuses nothing in the template. Outside that scope, two copy-named constants hold developer
messages, not copy (`AUTH_NOT_CONFIGURED_MESSAGE` and `SUPABASE_NOT_CONFIGURED_MESSAGE` of the web auth gateways), which is why the
rule keeps Certifipago's scope.

### Catalog keys: 102 leaves under 8 roots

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
- The blocks a node may name: 4 screens (About, ItemsDashboard, Login, UpdateWall), 54
  components, 2 domains (Auth, Items).
