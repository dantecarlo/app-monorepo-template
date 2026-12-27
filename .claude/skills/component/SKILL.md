---
name: component
description: >
  Generate a presentational React component block. Mandatory first step:
  decompose the target into PARTS and extract cross-cutting/recurring parts
  as reusable wrappers (checking components/ui first) BEFORE writing any file.
  Then scaffold: I{Name} interface in {Name}.type.ts, Tailwind constants in
  {Name}.style.ts, optional useName.hook.ts, arrow-const named export in
  {Name}.component.tsx, and index.ts barrel. Arrow-only, no-semi, alias imports,
  no inline Tailwind, no default export, aria-label on icon-only elements.
  USE WHEN: "create component", "new component [name]", "generate component",
  "add a [name] component", "build the [name] UI block".
  DO NOT USE: screens or data-fetching containers (use `screen`), or changing a
  component that already exists (use `modify`).
---

# Create Component

> A component is DESIGNED before it is written. First list its PARTS; then
> extract the cross-cutting and recurring parts as reusable wrappers. Only
> after that do you scaffold files.
>
> Read `arch` for naming and import conventions before generating.

For container screens that own data fetching, use `screen` instead.

**Where it goes is the layer contract's**, `.agents/contracts/architecture.json`: a presentational
block is a `ui` block (`src/components/ui/<Name>/`), a block that adds data, domain or the router
to one is a `containers` block (`src/components/<Name>/`), a layout a screen renders at its root
is a `templates` block (`src/templates/<Name>/`), and a block only one screen draws lives in that
screen's `components/`. The contract's row for that layer gives its entry, its barrel, the suffixes
its files may carry and the layers it may import; `verify:architecture` and `local/layer-imports`
fail a block that strays from it.

---

## Step 0 — Decompose into Wrappers (MANDATORY — do this BEFORE writing any file)

### 0a. PARTS LIST

Enumerate every visual or behavioral part of the target component. For example,
designing an `ItemCard`:

```
ItemCard parts:
- Container shell (outer wrapper + border + padding)
- Avatar / thumbnail (image or initials circle)
- Title / primary label
- Meta line (secondary text, timestamp, status)
- Action button (icon-only or labeled CTA)
- Status badge
- Its data state, when it draws data (loading, empty, error)
```

A part that draws data takes one `state: DataStateType` of `@app/ui-contracts` and renders it
with `ui/AsyncBoundary`: the block keeps its frame and title, and the state replaces only its
content, through the project's `LoadingSkeleton`, `EmptyState` and `ErrorState` or the block's
own fallback per state (`fallbacks`). Never declare `isLoading`, `isError` and `isEmpty` side
by side; a lone `isLoading` is an action's busy state, not a data state
(`local/data-state-contract`).

### 0b. Wrapper extraction decision tree

For each part, answer the question:

```
Is this part cross-cutting (reused across multiple components)
OR recurring (appears 2+ times here or will appear elsewhere)?
│
├── YES → Check components/ui/ first:
│         Does a matching wrapper already exist? (Avatar, Button, Chip,
│         EmptyState, ErrorState, LoadingState, Badge, …)
│         ├── YES → Compose it in — do NOT re-create it.
│         └── NO  → Create a new reusable block in
│                   apps/*/src/components/ui/<Wrapper>/
│                   with its own .component.tsx + .style.ts + index.ts
│                   BEFORE working on the target component.
│
└── NO  → Keep it local to this component's file/styles.
```

### 0b'. A template is a component too

A layout a screen renders at its root (decision 0004) is a template:
`apps/*/src/templates/<Name>Template/`. The `screen` skill sends it here when no row
of the decision tree of `docs/architecture/screen-templates.md` fits, or when a second screen repeats a layout built
on `ScreenTemplate`.

- It composes `ui/` blocks only: every file of it, its `hooks/` and `models/` included, imports
  `@/components/ui/*`, its own files, another template by its barrel
  (`@/templates/ScreenTemplate`), `react`, its contract from `@app/ui-contracts`,
  `View`, `StyleSheet` and `Platform`, the layout constants, the tokens and types; nothing else
  (`local/template-imports-ui`). A host primitive it needs (a scroll, a list, the keyboard) is a
  `ui/` block first.
- It renders only its props: no query, store, translator or router. Its copy arrives as props.
- It has no look of its own: a look it needs becomes a `ui/` block or a variant first (Step 0b).
- In the same change, add its contract to `@app/ui-contracts`, which its `{Name}Template.type.ts`
  aliases or extends, and its section to the catalog: a heading, its prose and the
  `<!-- generated:screen-templates/{Name}Template -->` markers, filled by `pnpm docs:generate`.
  `pnpm docs:generate:check` fails a template with no markers, a stale table, or a part whose
  props take nothing from its contract.

### 0c. Composition sketch

Before writing real code, write a comment sketch of the target component
as a composition of extracted wrappers + local parts:

```text
// ItemCard = <Card shell> + <Avatar (ui/Avatar)> + <Title (local)>
//           + <MetaLine (local)> + <ActionButton (ui/Button)> + <StatusBadge (ui/Chip)>
```

Only proceed to Step 1 after this sketch is written. Each code block below is one whole file that
passes the lint rules; its first line is the file's path, and stays out of the file.

---

### Decision tree (ASCII)

```
Part identified
│
├─ Already exists in components/ui/?
│   └─ YES → import and compose — STOP (no new file)
│
├─ Used in 2+ places OR cross-cutting?
│   └─ YES → create ui/<Wrapper>/ block first, then compose
│
└─ Truly local (one-off, not reused)?
    └─ YES → keep inline in this component's styles + template
```

### DO / DON'T

| DO                                                  | DON'T                                                   |
| --------------------------------------------------- | ------------------------------------------------------- |
| Check `components/ui/` before creating any wrapper  | Re-create Avatar, Button, Chip if they already exist    |
| Extract recurring parts into `ui/` wrapper blocks   | Inline a part you will repeat in 2+ components          |
| Sketch the composition BEFORE writing code          | Start writing files without a decomposition step        |

---

## Step 1 — Types (`{Name}.type.ts`)

```typescript
// apps/{app}/src/{path}/{Name}.type.ts
export interface I{Name} {
  disabled?: boolean
  label: string
  onPress?: () => void
}
```

Rules:
- Interface name = `I{Name}` (I-prefix, Rule 4)
- Props in alphabetical order, required and optional together (`perfectionist/sort-interfaces`)
- Callback types are explicit: `(value: string) => void`
- Never `any` — use specific types or `unknown`

---

## Step 2 — Styles Constant (`{Name}.style.ts`)

```typescript
// apps/{app}/src/{path}/{Name}.style.ts
export const {NAME} = {
  CONTAINER: 'flex items-center gap-2',
  DISABLED: 'opacity-50 cursor-not-allowed',
  ICON: 'size-4 shrink-0',
  LABEL: 'font-body text-label font-medium text-text-secondary'
} as const
```

Rules:
- One exported `const` in `SCREAMING_SNAKE_CASE` named after the component
- Keys describe purpose: `CONTAINER`, `LABEL`, `BADGE` — not `FLEX_CENTER`
- Use `as const` for type narrowing
- The styling pillar (`AGENTS.md` § Styling lives in the components,
`docs/code-standards.md` §22): a `ui/` block, or a block in a screen's own `components/`, owns its
look; a screen, a route entry and a container only position. This block is where its look goes:
  colour, type, border, radius, shadow, opacity, states and variants.

<!-- region design-tokens -->

- Every value is a token (`text-text-primary`, `max-w-content`, `px-pill-x`; `COLORS.accent` in a
  React Native StyleSheet) or a step of Tailwind's scale (`px-2.75`). No raw colour, no palette
  colour (`bg-white/…`), no arbitrary value (`[…]`): `local/style-token-values` fails them. A value
  no token carries is added to `packages/tokens/src/tokens.constant.ts` first, then
  `pnpm --filter @app/tokens generate` writes it into the web theme, the NativeWind preset, the
  mobile theme variables and the theme names; never edit those generated files, nor add a value to
  `globals.css`.

<!-- endregion design-tokens -->

- On web, every `ui/` style file imports `tv` from `@/components/ui/variants.helper`, never from
  `tailwind-variants`: its shared tailwind-merge config registers every token name of `@app/tokens`
  (`THEME_NAMES`). Plain tailwind-merge keeps both of two token paddings (`p-sm p-lg`), reads a token
  font size (`text-title`) as a colour and drops it, and drops a token shadow beside a shadow
  colour.
- On web, a block with variants types its props with its own unions, never the kit's
  `VariantProps`: its `{Name}.constant.ts` declares one tuple of option names per variant, its
  `{Name}.type.ts` derives each union from its tuple, and the props take the unions. Its
  `__tests__/{Name}.constant.test.ts` holds them to the `tv` config through `VariantUnionsType` of
  `@/components/ui/variants.type`, so typecheck fails when a union and its config disagree (the
  three files of `ui/Button` below). Only `variants.helper.ts` imports
  `tailwind-variants`, type-only imports included (`local/dependency-seam`).
- Only a `ui/` block imports a UI kit or its helpers (`tailwind-variants`, Radix,
  `class-variance-authority`, `expo-linear-gradient`, …): `local/ui-kit-boundary`. A screen-local
  block that needs one renders the `ui/` wrapper, or a wrapper is added to `ui/`.
- A primitive has one wrapper, and only its component file imports it
  (`.agents/contracts/dependencies.json`): `ui/Image` draws `next/image` on web, `ui/Gradient`
  `expo-linear-gradient` and `ui/StatusBar` `expo-status-bar` on mobile, and `ui/AsyncBoundary`
  wraps `react-error-boundary` in both. Their props are the project's own types, never the
  library's: the wrapper's (`IAsyncBoundaryFallbackProps`), or the one a seam the block may import
  declares (`StatusBarStyleType` of mobile's `lib/theme`, which the root theme hook returns too),
  so a block renders the wrapper, and a test mocks it, never the library.
- Text, a labelled rule and a screen surface already have blocks: `ui/Text`, `ui/Divider`,
  `ui/Screen`.
- A `react-native` primitive a `ui/` block is named after is imported only under that block's
  folder, every other file renders the block, other `ui/` blocks included (`local/wrapped-import`,
  which reads the blocks from disk): on mobile `Text`, `Modal`, `Button` and `StatusBar`. A block
  that shows text renders `Text` of `@/components/ui/Text/Text.component`, which takes the
  block's NativeWind classes (`className`), its `accessibilityRole`, a variant, a style and a line
  limit. `View`, `ScrollView`, `Pressable`, `TextInput` and every primitive no block is named
  after are imported from `react-native` directly.

```text
// WRONG — a mobile block draws react-native's Text itself
import { Pressable, Text } from 'react-native'

// RIGHT — it renders the Text block, with the classes its own style file holds
import { Pressable } from 'react-native'

import { Text } from '@/components/ui/Text/Text.component'

<Text className={BADGE_TEXT_CLASS}>{label}</Text>
```

```typescript
// apps/web/src/components/ui/Button/Button.constant.ts
// One object per variant, its options by name; a call site passes a member,
// `size={BUTTON_SIZE.LG}`
export const BUTTON_SIZE = {
  LG: 'lg',
  MD: 'md',
  SM: 'sm'
} as const
```

```typescript
// apps/web/src/components/ui/Button/Button.type.ts
import type { ReactNode } from 'react'

import type { BUTTON_SIZE } from '@/components/ui/Button/Button.constant'

export type ButtonSizeType = (typeof BUTTON_SIZE)[keyof typeof BUTTON_SIZE]

// The props name the union, and no type of the kit
export interface IButtonProps {
  children?: ReactNode
  size?: ButtonSizeType
}
```

```typescript
// apps/web/src/components/ui/Button/__tests__/Button.constant.test.ts
import { describe, expect, expectTypeOf, test } from 'vitest'

import { BUTTON_SIZE } from '@/components/ui/Button/Button.constant'
import { buttonVariants } from '@/components/ui/Button/Button.style'
import type { ButtonSizeType } from '@/components/ui/Button/Button.type'
import type { VariantUnionsType } from '@/components/ui/variants.type'

describe('Button constants', () => {
  // Typecheck or the run fails when the union and the config drift
  test('its variant union is the variant of its tv config', () => {
    expectTypeOf<
      VariantUnionsType<typeof buttonVariants>
    >().toEqualTypeOf<{ size: ButtonSizeType }>()
    expect(Object.values(BUTTON_SIZE)).toEqual(
      Object.keys(buttonVariants.variants.size)
    )
  })
})
```

---

## Step 3 — Hook (`use{Name}.hook.ts`) — only if logic needed

```typescript
// apps/{app}/src/{path}/use{Name}.type.ts
export interface IUse{Name} {
  onPress?: () => void
}

export interface IUse{Name}Return {
  handlePress: () => void
  isActive: boolean
}
```

```typescript
// apps/{app}/src/{path}/use{Name}.hook.ts
import { useState } from 'react'

import type {
  IUse{Name},
  IUse{Name}Return
} from '@/{path}/use{Name}.type'

export const use{Name} = ({ onPress }: IUse{Name}): IUse{Name}Return => {
  const [isActive, setIsActive] = useState(false)
  const handlePress = () => {
    setIsActive(true)
    onPress?.()
  }

  return { handlePress, isActive }
}
```

Skip both files if the component has no interaction logic.

---

## Step 4 — Component (`{Name}.component.tsx`)

```tsx
// apps/web/src/{path}/{Name}.component.tsx
import { joinClassNames } from '@/helpers/classNames.helper'
import { {NAME} } from '@/{path}/{Name}.style'
import type { I{Name} } from '@/{path}/{Name}.type'

export const {Name} = ({ disabled = false, label, onPress }: I{Name}) => (
  <button
    className={joinClassNames({
      classNames: [{NAME}.CONTAINER, disabled && {NAME}.DISABLED]
    })}
    disabled={disabled}
    onClick={onPress}
    type="button"
  >
    <span className={{NAME}.LABEL}>{label}</span>
  </button>
)
```

A component with a hook calls it first: `const { handlePress } = use{Name}({ onPress })`.

Rules:
- Arrow const, named export — no `export default`, no `function` keyword
- No logic in the component body — delegate to hook
- No inline Tailwind strings — use the styles constant
- JSX props sorted alphabetically (ESLint enforces)
- Icon-only interactive elements **must** have `aria-label`
- No JSX prop spreading (`{...props}` is banned, Rule 11)

---

## Step 5 — Barrel (`index.ts`)

```typescript
// apps/{app}/src/{path}/index.ts
export { {Name} } from './{Name}.component'
export type { I{Name} } from './{Name}.type'
```

---

## After Creation

- [ ] Import from the barrel in consuming files, not from the implementation file
- [ ] Run `pnpm typecheck` — verify no type errors
- [ ] Write tests: use `test` skill for `__tests__/{Name}.component.test.tsx`, in the block's own
      folder
- [ ] Verify `aria-label` on all interactive elements without visible text
- [ ] Run `pnpm lint:fix` — auto-sorts JSX props

---

## Common Mistakes

| Mistake                                                 | Fix                                         |
| ------------------------------------------------------- | ------------------------------------------- |
| Default export (`export default`)                       | Named export only                           |
| `function {Name}(...)` keyword                         | Arrow const: `const {Name} = (...) => ...` |
| Logic in component body (handlers, computed values)     | Move to hook                                |
| Inline Tailwind class strings                           | Extract to `{Name}.style.ts` constant       |
| Magic numbers / hardcoded strings                       | Named constant with purpose name            |
| Relative imports (`'../something'`)                     | `@/` path alias                             |
| Interface `{Name}Props` without I prefix                | `I{Name}`                                   |
| JSX prop spreading `{...props}`                         | List each prop explicitly                   |
| Recreating `Avatar`, `Button`, `Chip` from scratch      | Import from `@/components/ui/`              |
| A hex, a palette colour or `[…]` in a style             | The token (`bg-neutral-tint`, `max-w-narrow`) |
| A UI kit imported outside `components/ui`               | Wrap it in a `ui/` block and render that    |
| `VariantProps<typeof {name}Variants>` in a block's props | The block's own unions in `{Name}.type.ts`, from the tuples of `{Name}.constant.ts` |
| `next/image`, `expo-linear-gradient` or `expo-status-bar` in a block | Render `ui/Image`, `ui/Gradient` or `ui/StatusBar` |
