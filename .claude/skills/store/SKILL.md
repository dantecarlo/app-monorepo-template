---
name: store
description: >
  Generate a typed store slice in src/stores/{name}.store.ts through createAppStore of
  src/lib/store, with state interface I{Name}State, named selector functions
  select{Name}{Field}, actions, and an optional persist. Arrow-only selectors,
  single-object params. Replaces Context + useReducer for cross-feature
  state; TanStack Query, behind lib/query, for server/async state.
  USE WHEN: "create store", "new Zustand store", "add global state for [name]",
  "replace context with store", "add [name] slice", "cross-feature state for [name]".
  DO NOT USE: server or async data, which belongs in the query cache through
  `useAppQuery` (use `service`).
---

# Create Store

> A store replaces Context + useReducer for all application state.
> Context is reserved for framework-required providers (theme, i18n, auth session).
> The query cache, through `@/lib/query`, owns all async / server state — do not put it in a store.

Every store is created through `createAppStore` of `src/lib/store/createAppStore.helper.ts`, the
only file of the app that imports zustand (`docs/code-standards.md` §23). A store never imports
`zustand`, `zustand/middleware` or `zustand/react/shallow`: `local/dependency-seam` refuses it.

---

## Do You Need a New Store?

```
Is this state shared across 2+ unrelated screens or features?
├── YES → a store through createAppStore (you are here)
└── NO  → Is it server/async data?
    ├── YES → the query cache, through useAppQuery (use `service` skill)
    └── NO  → useState in the component or screen hook
```

---

## Store Complexity Levels

| Level    | When                       | Includes                              |
| -------- | -------------------------- | ------------------------------------- |
| Simple   | UI toggles, sidebar, theme | state + setters                       |
| Stateful | List with add/remove/clear | state + array actions                 |
| Full     | Complex domain state       | state + actions + selectors + persist |

---

## What createAppStore takes and returns

```text
createAppStore<I{Name}State>({
  initializer: ({ get, set }) => ({ /* state + actions */ }),
  persist: { name: '{project}-{name}', partialize: ({ state }) => ({ /* kept fields */ }) } // optional
})
```

- `set` takes the fields to change; an action that needs the current state reads it with `get`.
- The store is a hook: `use{Name}Store({ select: select{Name}{Field} })` returns that value and
  re-renders when it changes. `use{Name}Store.getState()`, `.setState({ … })` and
  `.getInitialState()` read and change it outside React (tests, other stores).
- `use{Name}Store.useShallow({ select: ({ state }) => ({ a: state.a, b: state.b }) })` reads an
  object of several fields as one reference while each field is unchanged; a plain selector that
  builds a new object never settles.
- `persist` keeps the fields `partialize` names under `name`: in local storage on the web, on the
  device through `keyValueStorage` of `src/lib/storage/` on mobile.

---

## Generated Files: `src/constants/{name}.type.ts` and `src/stores/{name}.store.ts`

The state interface lives in `src/constants/`, beside the other global types; the store holds its
selectors and the store itself. Each code block below is one whole file that passes the lint
rules; its first line is the file's path, and stays out of the file.

### Simple store

```typescript
// apps/{app}/src/constants/{name}.type.ts
export interface I{Name}State {
  activeItemId: string | null
  isOpen: boolean
  reset: () => void
  setActiveItemId: ({ id }: { id: string | null }) => void
  setIsOpen: ({ open }: { open: boolean }) => void
}
```

```typescript
// apps/{app}/src/stores/{name}.store.ts
import type { I{Name}State } from '@/constants/{name}.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'

// Named selectors — one per subscribable value
// Consumers: use{Name}Store({ select }) — subscribe to exactly one value
export const select{Name}IsOpen = ({
  state
}: {
  state: I{Name}State
}): boolean => state.isOpen
export const select{Name}ActiveItemId = ({
  state
}: {
  state: I{Name}State
}): string | null => state.activeItemId
export const select{Name}SetIsOpen = ({ state }: { state: I{Name}State }) =>
  state.setIsOpen
export const select{Name}SetActiveItemId = ({
  state
}: {
  state: I{Name}State
}) => state.setActiveItemId

export const use{Name}Store = createAppStore<I{Name}State>({
  initializer: ({ set }) => ({
    activeItemId: null,
    isOpen: false,
    reset() {
      set({ activeItemId: null, isOpen: false })
    },
    setActiveItemId({ id }) {
      set({ activeItemId: id })
    },
    setIsOpen({ open }) {
      set({ isOpen: open })
    }
  })
})
```

### Stateful store (array items)

```typescript
// apps/{app}/src/constants/{name}.type.ts
export interface I{Item} {
  id: string
  label: string
}

export interface I{Name}State {
  add: ({ item }: { item: I{Item} }) => void
  clear: () => void
  items: I{Item}[]
  remove: ({ id }: { id: string }) => void
}
```

```typescript
// apps/{app}/src/stores/{name}.store.ts
import type { I{Item}, I{Name}State } from '@/constants/{name}.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'

export const select{Name}Items = ({
  state
}: {
  state: I{Name}State
}): I{Item}[] => state.items
export const select{Name}Add = ({ state }: { state: I{Name}State }) =>
  state.add
export const select{Name}Remove = ({ state }: { state: I{Name}State }) =>
  state.remove
export const select{Name}Clear = ({ state }: { state: I{Name}State }) =>
  state.clear

export const use{Name}Store = createAppStore<I{Name}State>({
  initializer: ({ get, set }) => ({
    add({ item }) {
      set({ items: [...get().items, item] })
    },
    clear() {
      set({ items: [] })
    },
    items: [],
    remove({ id }) {
      set({ items: get().items.filter((item) => item.id !== id) })
    }
  })
})
```

### With `persist`

The storage key is a constant beside the state's type, in `src/constants/{name}.constant.ts`:
`export const {NAME}_STORE_STORAGE_KEY = '{project}-{name}'`.

```typescript
// apps/{app}/src/stores/{name}.store.ts
import { {NAME}_STORE_STORAGE_KEY } from '@/constants/{name}.constant'
import type { I{Name}State } from '@/constants/{name}.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'

export const use{Name}Store = createAppStore<I{Name}State>({
  initializer: ({ set }) => ({
    activeItemId: null,
    isOpen: false,
    reset() {
      set({ activeItemId: null, isOpen: false })
    },
    setActiveItemId({ id }) {
      set({ activeItemId: id })
    },
    setIsOpen({ open }) {
      set({ isOpen: open })
    }
  }),
  persist: {
    // the storage key, on the web and on the device
    name: {NAME}_STORE_STORAGE_KEY,
    // only persist what must survive a reload
    partialize: ({ state }) => ({ isOpen: state.isOpen })
  }
})
```

---

## Consuming the Store

Subscribe to one value, so the component re-renders only when that value changes:

```typescript
// apps/{app}/src/screens/{Screen}/hooks/use{Name}Panel.hook.ts
import {
  select{Name}IsOpen,
  select{Name}SetIsOpen,
  use{Name}Store
} from '@/stores/{name}.store'

export const use{Name}Panel = () => {
  const isOpen = use{Name}Store({ select: select{Name}IsOpen })
  const setIsOpen = use{Name}Store({ select: select{Name}SetIsOpen })
  const onToggle = () => {
    setIsOpen({ open: !isOpen })
  }

  return { isOpen, onToggle }
}
```

Several fields as one object go through `useShallow`:

```text
// ✅ the same object while its fields are unchanged
useAuthStore.useShallow({ select: ({ state }) => ({ session: state.session, status: state.status }) })

// ❌ a new object on every read — the component never settles
useAuthStore({ select: ({ state }) => ({ session: state.session, status: state.status }) })
```

---

## Naming Conventions

| Concern          | Convention                                                        |
| ---------------- | ----------------------------------------------------------------- |
| File             | `{name}.store.ts` (camelCase)                                     |
| Test             | `src/stores/__tests__/{name}.store.test.ts`                       |
| Hook             | `use{Name}Store`                                                  |
| State interface  | `I{Name}State`, in `src/constants/{name}.type.ts`                 |
| Selector         | `select{Name}{Field}` (arrow const)                               |
| Actions          | verbs: `add`, `remove`, `set{Field}`, `reset`, `toggle{Field}`    |
| Storage key      | `'{project}-{name}'`                                              |

---

## DO vs DON'T

| DO                                                  | DON'T                                                       |
| --------------------------------------------------- | ----------------------------------------------------------- |
| Create the store through `createAppStore`          | Import `zustand` (or its middleware) in a store or a hook   |
| Export one named selector per subscribable value    | Inline lambda selectors inside components                   |
| Read an object of several fields through `useShallow` | Build a new object in a plain selector                    |
| Use `partialize` to persist only necessary fields   | Persist the entire store (includes ephemeral UI state)      |
| Keep actions in the store — no external mutators    | Mutate state from outside the store                         |
| Use a store for cross-feature UI + domain state     | Use a store for server/async data (use `useAppQuery`)       |
| One object for an action's and a selector's params  | Positional arguments: `add(item)`, `(s) => s.items`         |
| Arrow const for selectors                           | `function` keyword anywhere in the store file               |
| Reset on logout / route change where appropriate    | Leave stale state across sessions or users                  |
