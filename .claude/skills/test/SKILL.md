---
name: test
description: >
  Write Vitest test files for React components, hooks, helpers, and stores.
  Aligned to docs/code-standards.md Rule 9 and the apps/*/src/test helper. Enforces:
  import from project test helper (never @testing-library/react directly), semantic
  queries only (getByRole, getByText — never data-testid), test() not it(), Given/
  pattern naming, constants from MSW mocks/domain not inline, MSW-first for HTTP,
  axe as 2nd test in every component describe block, one file per unit.
  USE WHEN: "write tests", "add tests", "create test file", "test this component/hook",
  "improve coverage", "test [name]".
  DO NOT USE: auditing or migrating existing tests (use `fix-test`), a block-structure
  audit (use `fractal-verify`), or the post-generation harness (use `validate-all`).
---

# Create Test

> One test file per domain unit. Import testing utilities from the project test
> helper (`@/test/test.helper`), NOT directly from `@testing-library/react`.

---

## Where the test goes

A unit's test sits in the `__tests__/` of the unit's own folder and carries its stem:
`X/Y.<suffix>.tsx` is tested by `X/__tests__/Y.<suffix>.test.tsx` (`docs/code-standards.md`
§ 9, checked by `pnpm verify:tests`).

<!-- region mobile-expo -->

| Unit                                              | Its test                                                     |
| ------------------------------------------------- | ------------------------------------------------------------ |
| `components/ui/ErrorState/ErrorState.component.tsx` | `components/ui/ErrorState/__tests__/ErrorState.component.test.tsx` |
| `lib/query/useAppQuery.hook.ts`                   | `lib/query/__tests__/useAppQuery.hook.test.ts`               |
| `stores/auth.store.ts`                            | `stores/__tests__/auth.store.test.ts`                        |
| `apps/mobile/src/app/_layout.tsx` (Expo Router)   | `apps/mobile/src/app/__tests__/layout.route.test.tsx`        |

<!-- endregion mobile-expo -->

<!-- region web-next -->

| Unit                                              | Its test                                                     |
| ------------------------------------------------- | ------------------------------------------------------------ |
| `apps/web/next.config.ts` (outside `src/`)        | `apps/web/__tests__/next.config.test.ts`                     |

<!-- endregion web-next -->

- A root provider, `providers/<Name>/<Name>.provider.tsx`, and a vendor provider of `lib/`,
  such as `lib/query/AppQueryProvider.provider.tsx`, are tested by
  `__tests__/<Name>.provider.test.tsx` in their own folder: `pnpm verify:tests` reports a
  provider with no test, as it does a component. The test renders the provider around what it
  hands its children and asserts that handover (Type A).
- An Expo Router route test is named after its route file as `<route>.route.test.tsx`
  (`index.tsx` by `index.route.test.tsx`).
- The test reaches its unit through the alias (`@/stores/auth.store`), never `../`.
- `src/test/` (setup, the test helper, MSW handlers and server, module mocks) and `__mocks__/`
  are shared infrastructure, not unit tests.

---

## Pre-flight Checklist

Before writing ANY test:

1. Read the source file (component, hook, helper, or store).
2. Check if an MSW handler exists for any API the source calls
   (`src/test/mocks/handlers.ts`).
3. Check the global setup file (`src/test/setup.ts`) — never recreate global mocks.
4. Check existing tests in the same domain for established patterns.
5. Determine the test file type (A/B/C/D below).
6. If the block reads the catalogs, render it on the real ones in the language the test
   names: `renderWithIntl({ locale, ui })` from `@/test/intl.helper` on web,
   `renderWithI18n({ language, ui })` from `@/test/i18n.helper` on mobile. Assert the copy
   through `resources[language].translation`, never a literal in another language. A web
   test that asserts its own copy passes `messages: withCopy({ copy })`. A test that only
   checks which message a block asks for mocks `@/lib/i18n/useAppTranslator.hook` with a
   translator that returns the key; no test mocks next-intl or react-i18next.
7. If the block runs a query or a mutation, render it through `createQueryWrapper()` of
   `@/test/query.helper`, over a fresh test client with no retries, or
   `createQueryWrapper({ client })` to read that client's cache afterwards. No test outside
   `lib/query` imports `@tanstack/react-query`, and no test outside `lib/store` imports `zustand`.

---

## 9 Golden Rules (Rule 9 of `docs/code-standards.md`)

| #   | Rule                            | Wrong                                    | Right                                                          |
| --- | ------------------------------- | ---------------------------------------- | -------------------------------------------------------------- |
| 1   | Import from project test helper | `from '@testing-library/react'`          | `from '@/test/test.helper'`                                    |
| 2   | Semantic queries only           | `getByTestId('btn')`                     | `getByRole('button', { name: /submit/i })`                     |
| 3   | `test()` not `it()`             | `it('should work')`                      | `test('given empty list, shows empty state')`                  |
| 4   | Descriptive naming              | `test('renders')`                        | `test('given disabled prop, button is not clickable')`         |
| 5   | Constants in domain files       | `const NAME = 'Item'` at top of test    | Import from MSW mocks → test constant → domain constant        |
| 6   | Destructure inside test()       | `const { getByRole } = component` at describe level | Destructure inside each `test()` block            |
| 7   | Global cleanup is global        | `vi.clearAllMocks()` in `beforeEach`     | Already in `afterEach` globally — do NOT add manually          |
| 8   | One test file per domain        | `Button.render.test.tsx` + `Button.hook.test.tsx` | `__tests__/Button.component.test.tsx`            |
| 9   | axe as 2nd test                 | Component test with no a11y check        | `expect(await axe(container)).toHaveNoViolations()` 2nd test  |

---

## Type A — Component Test

Each code block below is one whole file that passes the lint rules; its first line is the file's
path, and stays out of the file.

```tsx
// apps/web/src/{path}/__tests__/{Name}.component.test.tsx
import { describe, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'

import { {Name} } from '@/{path}/{Name}.component'
import { fireEvent, render, screen } from '@/test/test.helper'

describe('{Name}', () => {
  test('given a label, renders it', () => {
    expect(render(<{Name} label="Test label" />)).toMatchSnapshot()
  })

  test('has no accessibility violations', async () => {
    const { container } = render(<{Name} label="Test label" />)
    expect(await axe(container)).toHaveNoViolations()
  })

  test('given a click on its button, calls onPress once', () => {
    const onPress = vi.fn()
    render(<{Name} label="Test label" onPress={onPress} />)
    fireEvent.click(screen.getByRole('button', { name: /test label/i }))
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  test('given the disabled prop, its button is not clickable', () => {
    render(<{Name} disabled label="Test label" />)
    expect(
      screen.getByRole('button', { name: /test label/i })
    ).toBeDisabled()
  })
})
```

- Each test renders its own component: no `let` shared through `beforeEach`
- Snapshot first, axe second, behavior tests after
- `container` may ONLY be passed to `axe()`. Never `container.querySelector`

---

## Type B — Hook Test

```typescript
// apps/{app}/src/screens/{Name}/hooks/__tests__/use{Name}.hook.test.ts
import { DataStatusEnum } from '@app/ui-contracts'
import { describe, expect, test } from 'vitest'

import { use{Name} } from '@/screens/{Name}/hooks/use{Name}.hook'
import { MOCK_{DOMAIN}_DTOS } from '@/test/mocks/{domain}.mock'
import { createQueryWrapper } from '@/test/query.helper' // only when the hook queries
import { act, renderHook, waitFor } from '@/test/test.helper'

describe('use{Name}', () => {
  test('given a pending fetch, is loading with no items', () => {
    const { result } = renderHook(
      () => use{Name}({ contextId: 'ctx-1' }),
      { wrapper: createQueryWrapper() }
    )
    expect(result.current.state.status).toBe(DataStatusEnum.LOADING)
    expect(result.current.items).toHaveLength(0)
  })

  // MSW answers the request with the mock DTOs
  test('given a successful fetch, returns the adapted items', async () => {
    const { result } = renderHook(
      () => use{Name}({ contextId: 'ctx-1' }),
      { wrapper: createQueryWrapper() }
    )
    await waitFor(() =>
      expect(result.current.state.status).toBe(DataStatusEnum.READY)
    )
    expect(result.current.items).toHaveLength(MOCK_{DOMAIN}_DTOS.length)
  })

  test('given a search, keeps it in its state', () => {
    const { result } = renderHook(
      () => use{Name}({ contextId: 'ctx-1' }),
      { wrapper: createQueryWrapper() }
    )
    act(() => {
      result.current.onSearchChange('new')
    })
    expect(result.current.search).toBe('new')
  })
})
```

MSW rule: if MSW has a handler for the endpoint, do NOT `vi.mock` the service —
let `createQueryWrapper` + MSW handle it. Use `vi.mock` only for mutations,
forced error/loading states, or endpoints without MSW handlers.

---

## Type C — Store Test

```typescript
// apps/{app}/src/stores/__tests__/{name}.store.test.ts
import { beforeEach, describe, expect, test } from 'vitest'

import { use{Name}Store } from '@/stores/{name}.store'
import { act } from '@/test/test.helper'

describe('use{Name}Store', () => {
  beforeEach(() => {
    use{Name}Store.setState(use{Name}Store.getInitialState())
  })

  test('given initial state, items is empty', () => {
    const { items } = use{Name}Store.getState()
    expect(items).toHaveLength(0)
  })

  test('given add(), appends item to list', () => {
    act(() => {
      use{Name}Store.getState().add({ item: { id: '1', label: 'Test' } })
    })
    expect(use{Name}Store.getState().items).toHaveLength(1)
  })

  test('given clear(), empties the list', () => {
    use{Name}Store.setState({ items: [{ id: '1', label: 'Test' }] })
    act(() => {
      use{Name}Store.getState().clear()
    })
    expect(use{Name}Store.getState().items).toHaveLength(0)
  })
})
```

---

## Type D — Adapter / Pure Function Test

```typescript
// apps/{app}/src/services/{Domain}/__tests__/{Domain}.adapter.test.ts
import { describe, expect, test } from 'vitest'

import { adapt{Domain} } from '@/services/{Domain}/{Domain}.adapter'
import { MOCK_{DOMAIN}_DTO } from '@/test/mocks/{domain}.mock'

describe('adapt{Domain}', () => {
  test('given a valid DTO, returns its view model', () => {
    const result = adapt{Domain}({ dto: MOCK_{DOMAIN}_DTO })
    expect(result.id).toBe(MOCK_{DOMAIN}_DTO.id)
    expect(result.createdAt).toEqual(new Date(MOCK_{DOMAIN}_DTO.created_at))
  })

  test('given a null optional field, the field is an empty string', () => {
    const dto = { ...MOCK_{DOMAIN}_DTO, author_name: null }
    expect(adapt{Domain}({ dto }).authorLabel).toBe('')
  })

  // Parameterized edge cases: one object per row, each title naming its
  // values. The adapter keeps a date as data, the same instant in every
  // time zone of the runner; the view words it through the catalog.
  test.each([
    { createdAt: '2024-01-01T00:00:00.000Z' },
    { createdAt: '2024-12-31T23:59:59.000Z' }
  ])(
    'given created_at $createdAt, createdAt holds that instant',
    ({ createdAt }) => {
      const dto = { ...MOCK_{DOMAIN}_DTO, created_at: createdAt }
      expect(adapt{Domain}({ dto }).createdAt.getTime()).toBe(
        Date.parse(createdAt)
      )
    }
  )
})
```

---

## Semantic Query Priority

Use in this order:

1. `getByRole` — buttons, links, headings, checkboxes, textboxes, lists
2. `getByText` — visible text content
3. `getByLabelText` — form inputs with visible labels
4. `getByPlaceholderText` — input placeholder
5. `getByDisplayValue` — input current value

**NEVER**: `getByTestId`, `container.querySelector`, `document.querySelector`

---

## Constants Lookup Priority

When tests need data values:

1. MSW mock data files (`src/test/mocks/*.mock.ts`) — reuse existing mock objects
2. Domain constant file under a `// Test constants` section
3. Inline literal — LAST RESORT only for truly unique, one-off values

**NEVER** declare `const MOCK_*` arrays or objects at the top of a `.test.tsx` file.

---

## Common Mistakes

1. Importing directly from `@testing-library/react`
2. Using `getByTestId` or `data-testid`
3. Declaring module-level `const MOCK_*` constants in test files
4. Using `vi.mock` for a service that MSW already handles
5. Adding `vi.clearAllMocks()` in `beforeEach` (it's already global)
6. Destructuring `getByRole` at the `describe` level instead of inside `test()`
7. Multiple test files for one domain unit
8. Missing axe accessibility assertion as second test in component describe blocks
9. Using `it()` instead of `test()`
10. A test beside its unit, in a higher `__tests__/`, or named after anything but its unit
