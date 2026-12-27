# Literal recipes — the fix for each kind the literal family reports

> **Governs:** `eslint-local-rules/no-magic-value.rule.mjs`, `eslint-local-rules/no-magic-value.constant.mjs`, `eslint-local-rules/literal.detect.mjs`, `eslint-local-rules/literal.constant.mjs`, `eslint-local-rules/hardening.cases.mjs`, `eslint-local-rules/hardening.constant.mjs`, `eslint-local-rules/style-positioning.detect.mjs`, `eslint-local-rules/colour-tokens.detect.mjs`, `eslint-local-rules/no-ui-literal.rule.mjs`, `eslint-local-rules/no-ui-literal.constant.mjs`, `eslint-local-rules/key-recipes.cases.mjs`, `scripts/verify-i18n-keys.mjs`, `scripts/verify-i18n-keys.constant.mjs`, `scripts/i18n-move-key.mjs`
> **Verified against the code:** 2026-12-27 at `c8027c19`

Read this when a report of the literal family sends you here: its message names the kind, and
the kind's section below shows it wrong and right. It is not a doc to read before writing code;
the rule itself is [§7 of the code standards](code-standards.md#7-no-magic-numbers-or-strings).

A fence's first line names the file it is linted as, and its second the recipe and the kind. The
recipe test (harness/literals LIT-25, `eslint-local-rules/hardening.cases.mjs`) reports each
wrong fence with that kind alone, and lints each correct fence with the repository's whole config,
which reports nothing in it. The constants a correct fence imports live in the constant file the
message names, and the tokens in the token source.

## no-magic-value

`local/no-magic-value`: a string or a number lives where its kind belongs, never written in place.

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

export const stateOf = ({ isOpen }) =>
  isOpen ? SAMPLE_STATE.OPEN : SAMPLE_STATE.CLOSED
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

export const Bar = () => <div className={BAR.ROOT} />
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
export const listen = ({ onResize, target }) =>
  target.addEventListener('resize', onResize)
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: event-name
import { RESIZE_EVENT } from '@/helpers/sample.constant'

export const listen = ({ onResize, target }) =>
  target.addEventListener(RESIZE_EVENT, onResize)
```

#### `http-header-or-method`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: http-header-or-method
export const ipOf = ({ request }) =>
  request.headers.get('x-forwarded-for')
```

```ts
// apps/web/src/helpers/sample.helper.ts
// ✅ correct: http-header-or-method
import { FORWARDED_FOR_HEADER } from '@/helpers/sample.constant'

export const ipOf = ({ request }) =>
  request.headers.get(FORWARDED_FOR_HEADER)
```

#### `i18n-key-untyped`

```ts
// apps/web/src/helpers/sample.helper.ts
// ❌ wrong: i18n-key-untyped
export const titleKeyOf = () => ({ key: 'items.title' })
```

The key is typed by `TranslationKeyType` in the constant file the message names, and the helper
reads it from there; a view passes it to the translator, `t({ key })`, instead.

```ts
// apps/web/src/helpers/sample.constant.ts
// ✅ correct: i18n-key-untyped
import type { TranslationKeyType } from '@app/i18n'

export const ITEMS_TITLE_KEY: TranslationKeyType = 'items.title'
```

#### `jsx-prop`

```tsx
// apps/web/src/screens/Inbox/components/InboxActions/InboxActions.component.tsx
// ❌ wrong: jsx-prop
import { Button } from '@/components/ui/Button'

export const InboxActions = () => <Button variant="primary" />
```

```tsx
// apps/web/src/screens/Inbox/components/InboxActions/InboxActions.component.tsx
// ✅ correct: jsx-prop
import { Button } from '@/components/ui/Button'
import { BUTTON_VARIANT } from '@/components/ui/Button/Button.constant'

export const InboxActions = () => (
  <Button variant={BUTTON_VARIANT.PRIMARY} />
)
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

export const headersOf = ({ policy }) => ({
  [CACHE_CONTROL_HEADER]: policy
})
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

export const itemsPath = ({ base }) =>
  joinUrlPath({ base, path: ITEMS_SEGMENT })
```

#### `route-path`

```ts
// apps/web/src/screens/Inbox/hooks/useInbox.hook.ts
// ❌ wrong: route-path
export const useInbox = ({ router }) => ({
  toItems: () => router.push('/items')
})
```

```ts
// apps/web/src/screens/Inbox/hooks/useInbox.hook.ts
// ✅ correct: route-path
import { ROUTE } from '@/lib/routing/routes.constant'

export const useInbox = ({ router }) => ({
  toItems: () => router.push(ROUTE.ITEMS)
})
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

export type SampleStatusType =
  (typeof SAMPLE_STATUS)[keyof typeof SAMPLE_STATUS]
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

export const readTheme = ({ storage }) =>
  storage.getItem(THEME_STORAGE_KEY)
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

## style-token-values

`local/style-token-values`: every style value comes from the tokens; a raw colour's message names
the token that holds it, and suggests the one exported token that does (§22 of the code
standards).

#### `rawColor`

```ts
// apps/mobile/src/components/ui/Card/Card.style.ts
// ❌ wrong: rawColor
export const CARD = { root: { borderColor: '#FF6A1A' } } as const
```

```ts
// apps/mobile/src/components/ui/Card/Card.style.ts
// ✅ correct: rawColor
import { SHARED_COLORS } from '@app/tokens'

export const CARD = {
  root: { borderColor: SHARED_COLORS.accent }
} as const
```

#### `paletteColor`

```ts
// apps/web/src/components/ui/Badge/Badge.style.ts
// ❌ wrong: paletteColor
export const BADGE = { ROOT: 'bg-red-500' } as const
```

```ts
// apps/web/src/components/ui/Badge/Badge.style.ts
// ✅ correct: paletteColor
export const BADGE = { ROOT: 'bg-danger' } as const
```

#### `arbitraryValue`

```ts
// apps/web/src/components/ui/Badge/Badge.style.ts
// ❌ wrong: arbitraryValue
export const BADGE = { ROOT: 'w-[37px]' } as const
```

```ts
// apps/web/src/components/ui/Badge/Badge.style.ts
// ✅ correct: arbitraryValue
export const BADGE = { ROOT: 'w-9' } as const
```

## no-ui-literal

`local/no-ui-literal`: user-facing copy comes from the catalogs, in every locale, read through the
translator; its message names the key path under the block that owns the text. It has no fix: new
copy needs a text in every locale (§15 of the code standards). One kind, `uiLiteral`, at each place
copy shows.

#### `uiLiteral`, a JSX text

```tsx
// apps/web/src/components/ui/EmptyNote/EmptyNote.component.tsx
// ❌ wrong: uiLiteral
export const EmptyNote = () => <p>Nothing here yet</p>
```

```tsx
// apps/web/src/components/ui/EmptyNote/EmptyNote.component.tsx
// ✅ correct: uiLiteral
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const EmptyNote = () => {
  const { t } = useAppTranslator()

  return <p>{t({ key: 'ui.EmptyNote.empty' })}</p>
}
```

#### `uiLiteral`, an attribute that names an element

```tsx
// apps/web/src/components/ui/CloseButton/CloseButton.component.tsx
// ❌ wrong: uiLiteral
export const CloseButton = () => <button aria-label="Close" type="button" />
```

```tsx
// apps/web/src/components/ui/CloseButton/CloseButton.component.tsx
// ✅ correct: uiLiteral
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const CloseButton = () => {
  const { t } = useAppTranslator()

  return (
    <button
      aria-label={t({ key: 'ui.CloseButton.close' })}
      type="button"
    />
  )
}
```

#### `uiLiteral`, a default of the copy layer

```tsx
// apps/web/src/components/ui/EmptyNote/EmptyNote.component.tsx
// ❌ wrong: uiLiteral
export const EmptyNote = ({ emptyLabel = 'Nothing here' }) => (
  <p>{emptyLabel}</p>
)
```

```tsx
// apps/web/src/components/ui/EmptyNote/EmptyNote.component.tsx
// ✅ correct: uiLiteral
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const EmptyNote = ({ emptyLabel }) => {
  const { t } = useAppTranslator()

  return <p>{emptyLabel ?? t({ key: 'ui.EmptyNote.empty' })}</p>
}
```

## verify-i18n-keys

`pnpm verify:i18n-keys`: a catalog key hangs from the block that owns its text, is named by a
source file, and is cased as its place takes; the gate reads the owners from the layer contract
and the literals contract ([§15.1 of the code standards](code-standards.md#151-i18n-catalog-conventions)).
Its message names the path a key moves to, the deletion of an unused one or the key recased, and
`pnpm i18n:move-key <from> <to>` moves a key in every catalog and at every reader. Three kinds:
`owner`, `unused` and `casing`.

> Status: **enforced by the sequel change.** The gate runs outside `pnpm validate` until the
> sequel change of no-magic-strings moves the catalog's keys under their owners (its open
> question Q9); `pnpm validate` runs its suite, and these recipes, today.

A recipe is the fences of one kind and one mark, judged by the gate together: a `.json` fence is a
catalog, and any other names keys. The recipe test
(`eslint-local-rules/key-recipes.cases.mjs`) holds them as it holds the rules' recipes.

#### `owner`

```tsx
// apps/web/src/components/ui/EmptyNote/EmptyNote.component.tsx
// ❌ wrong: owner
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const EmptyNote = () => {
  const { t } = useAppTranslator()

  return <p>{t({ key: 'emptyNote.empty' })}</p>
}
```

```tsx
// apps/web/src/components/ui/EmptyNote/EmptyNote.component.tsx
// ✅ correct: owner
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const EmptyNote = () => {
  const { t } = useAppTranslator()

  return <p>{t({ key: 'ui.EmptyNote.empty' })}</p>
}
```

#### `unused`

```json
// packages/i18n/src/locales/en.json
// ❌ wrong: unused
{ "ui": { "EmptyNote": { "empty": "Nothing here yet", "hint": "Add one" } } }
```

```tsx
// apps/web/src/components/ui/EmptyNote/EmptyNote.component.tsx
// ❌ wrong: unused
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const EmptyNote = () => {
  const { t } = useAppTranslator()

  return <p>{t({ key: 'ui.EmptyNote.empty' })}</p>
}
```

```json
// packages/i18n/src/locales/en.json
// ✅ correct: unused
{ "ui": { "EmptyNote": { "empty": "Nothing here yet" } } }
```

```tsx
// apps/web/src/components/ui/EmptyNote/EmptyNote.component.tsx
// ✅ correct: unused
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const EmptyNote = () => {
  const { t } = useAppTranslator()

  return <p>{t({ key: 'ui.EmptyNote.empty' })}</p>
}
```

#### `casing`

```tsx
// apps/web/src/components/ui/EmptyNote/EmptyNote.component.tsx
// ❌ wrong: casing
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const EmptyNote = () => {
  const { t } = useAppTranslator()

  return <p>{t({ key: 'ui.EmptyNote.Empty-Text' })}</p>
}
```

```tsx
// apps/web/src/components/ui/EmptyNote/EmptyNote.component.tsx
// ✅ correct: casing
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'

export const EmptyNote = () => {
  const { t } = useAppTranslator()

  return <p>{t({ key: 'ui.EmptyNote.emptyText' })}</p>
}
```
