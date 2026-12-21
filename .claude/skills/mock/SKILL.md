---
name: mock
description: >
  Create an MSW v2 handler and corresponding mock data file for an HTTP endpoint.
  Three-step process: typed mock data as DTOs (never ViewModels, no real PII,
  reinforce scrubPII/PII_KEYS posture) → URL constant → handler registration in
  src/test/mocks/. Arrow-only handlers where applicable, alias imports.
  USE WHEN: "create MSW handler", "mock API endpoint", "add mock for [endpoint]",
  "MSW handler for [domain]", "new mock data for [resource]", "add test fixture for [name]".
  DO NOT USE: writing the tests that use the mock (use `test`), or the real service and
  adapter of the endpoint (use `service`).
---

# Create MSW Mock

> MSW v2 (`msw@2`). Handlers intercept fetch/XHR in tests and optionally in the browser.
> Three steps, always in this order: mock data → URL constant → handler. The URL constant is the
> service's own, so only the first and the last write a file here.
>
> Mock data files: typed as DTOs (raw API shape), never ViewModels. No real PII —
> use fake but plausible values. This aligns with the `scrubPII`/`PII_KEYS` posture
> in `@app/core`: sensitive fields should never appear in test fixtures or query keys.

---

## Do You Need a New Mock?

```
Does an MSW handler already exist for this endpoint?
├── YES → add new scenarios to the existing handler file
└── NO  → Does mock data for this domain already exist?
    ├── YES → add to the existing mock data file, then create the handler
    └── NO  → create both mock data file and handler (full 3-step)
```

---

## File Locations

```
src/test/
├── mocks/
│   ├── {domain}.mock.ts      # Step 1: Static mock data objects (DTOs)
│   ├── handlers.ts           # Step 3: All MSW handlers registered here
│   └── server.ts             # MSW server setup — do NOT modify unless adding a new domain
├── setup.ts                  # Global test setup
└── test.helper.ts            # Re-exports from @testing-library/react
```

---

Each code block below is one whole file that passes the lint rules; its first line is the file's
path, and stays out of the file.

## Step 1 — Mock Data (`mocks/{domain}.mock.ts`)

```typescript
// apps/{app}/src/test/mocks/{domain}.mock.ts
import type { I{Domain}Dto } from '@/services/{Domain}/{domain}.type'

// Deterministic DTOs for MSW responses and fixtures. Keep timestamps fixed, so
// an assertion on a relative time stays stable across runs.
export const MOCK_{DOMAIN}_DTOS: I{Domain}Dto[] = [
  {
    created_at: '2024-01-15T10:30:00.000Z',
    id: '{domain}_001'
    // every required field: realistic, and obviously fake
  },
  {
    created_at: '2024-02-20T14:00:00.000Z',
    id: '{domain}_002'
  }
]
```

Rules:
- Typed as the DTO interface (`I{Domain}Dto`) — the raw API shape MSW intercepts
- One list per domain, named `MOCK_{DOMAIN}_DTOS`: it is a fixed value, so ALL_CAPS
  (`docs/code-standards.md` §4). A test that needs one row takes it from the list
- No real personal data — no real emails, full names, phone numbers, or secret tokens
- Fields that appear in `PII_KEYS` (from `@app/core`) must be fake: use
  `'test@example.com'`, `'fake-token-xxx'`, not copied real values

---

## Step 2 — URL Constant

The handler intercepts the URL the domain's own code calls, so it imports that constant,
`{DOMAIN}_API_URL` of `src/services/{Domain}/{domain}.constant.ts`, which the `service` skill
writes. Never restate the path under `src/test/mocks/`: a copy that drifts intercepts nothing.

---

## Step 3 — Handler (`mocks/handlers.ts`)

The app has one `HANDLERS` list. Add the domain's handlers to it:

```typescript
// apps/{app}/src/test/mocks/handlers.ts
import { http, HttpResponse } from 'msw'

import { {DOMAIN}_API_URL } from '@/services/{Domain}/{domain}.constant'
import type { I{Domain}Dto } from '@/services/{Domain}/{domain}.type'
import { MOCK_{DOMAIN}_DTOS } from '@/test/mocks/{domain}.mock'

// Default happy-path handlers. Override per-test with server.use(...) to
// simulate errors or alternate payloads.
export const HANDLERS = [
  http.get({DOMAIN}_API_URL, () => HttpResponse.json(MOCK_{DOMAIN}_DTOS)),

  http.get(`${ {DOMAIN}_API_URL }/:id`, ({ params }) => {
    const found = MOCK_{DOMAIN}_DTOS.find(({ id }) => id === params.id)
    return found === undefined
      ? new HttpResponse(null, { status: 404 })
      : HttpResponse.json(found)
  }),

  http.post({DOMAIN}_API_URL, async ({ request }) => {
    const body = (await request.json()) as Partial<I{Domain}Dto>
    return HttpResponse.json(
      { ...MOCK_{DOMAIN}_DTOS[0], ...body },
      { status: 201 }
    )
  })
]
```

---

## Override Handlers in Individual Tests

For error states or per-test variations:

```typescript
// apps/{app}/src/services/{Domain}/__tests__/{domain}.service.test.ts
import { AppError } from '@app/core'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'

import { {DOMAIN}_API_URL } from '@/services/{Domain}/{domain}.constant'
import { get{Domain}List } from '@/services/{Domain}/{domain}.service'
import { server } from '@/test/mocks/server'

test('given a failed request, rejects with an AppError', async () => {
  server.use(
    http.get({DOMAIN}_API_URL, () => new HttpResponse(null, { status: 500 }))
  )

  await expect(
    get{Domain}List({ contextId: 'ctx-001' })
  ).rejects.toBeInstanceOf(AppError)
})
```

MSW v2 automatically restores default handlers after each test when
`server.resetHandlers()` is in `afterEach` in the global setup.

---

## DO vs DON'T

| DO                                            | DON'T                                          |
| --------------------------------------------- | ---------------------------------------------- |
| Type mock data as DTOs (`I{Domain}Dto`)       | Type mock data as ViewModels                   |
| Name the list `MOCK_{DOMAIN}_DTOS`            | `{Domain}MockA`, `{Domain}MockList`            |
| Import the service's `{DOMAIN}_API_URL`       | A second copy of the path in the mocks folder  |
| Use `HttpResponse.json()` (MSW v2 API)        | Use `res(ctx.json(...))` (MSW v1 — deprecated) |
| Register handlers in a central `handlers.ts`  | Import handlers individually in each test file |
| Use `server.use(...)` for per-test overrides  | Mutate the global handler for edge cases       |
| Realistic-looking but obviously fake data     | Real names, emails, tokens, or PII             |
| Fake values for fields in `PII_KEYS`          | Copy real sensitive values into test fixtures  |
| One mock data file per domain                 | One giant mock file for all domains            |
