# packages/core — living spec

> **Governs:** `packages/core/src`
> **ID prefix:** `CORE`
> **Derived from:** `AGENTS.md`, `docs/architecture/shared.md`, `docs/code-standards.md`, `docs/maps/global-map.md`, `docs/decisions/0006-data-access-layering.md`
> **Verified against the code:** 2026-12-19 at `314ac37b`

## Purpose

The core package is the framework-agnostic domain layer the apps and the adapter packages build
on. It holds the typed `AppError` and its service-error mapping, and the PII scrubber and
query-key sanitizer that observability sinks rely on. It declares the ports (auth gateway,
backend client, bot protection, consent, image delivery, key-value storage, observability, origin
guard) and ships vendor-free defaults for five of them. The vendor implementations live
elsewhere: the auth gateway, backend client and service-error mapper in packages/supabase; the
origin guard, bot protection and image delivery in packages/cloudflare; the catalogs the message
keys resolve in, in packages/i18n; the observability and consent adapters and the error resolver
in apps/web and apps/mobile; the key-value storage over AsyncStorage in apps/mobile.

## Requirements

### Requirement: CORE-01 — A typed application error

The core package SHALL build an `AppError` as an `Error` named `AppError` whose `message` is its
`code`, carrying the `code` and the optional `messageKey` it is given.

**Evidence:** `packages/core/src/errors/AppError.helper.ts:7-11`

#### Scenario: the message is the code

- **GIVEN** the code `NETWORK_ERROR`
- **WHEN** an `AppError` is built with it
- **THEN** its `message` is `NETWORK_ERROR`
- **Test:** `packages/core/src/errors/__tests__/AppError.helper.test.ts` › "message equals the code string"

#### Scenario: the name is fixed

- **GIVEN** any code
- **WHEN** an `AppError` is built with it
- **THEN** its `name` is `AppError`
- **Test:** `packages/core/src/errors/__tests__/AppError.helper.test.ts` › "name is always "AppError""

#### Scenario: no message key is given

- **GIVEN** a code and no `messageKey`
- **WHEN** an `AppError` is built with them
- **THEN** its `messageKey` is undefined
- **Test:** `packages/core/src/errors/__tests__/AppError.helper.test.ts` › "messageKey is undefined when not provided"

### Requirement: CORE-02 — The cause is kept only when given

The core package SHALL set `cause` on an `AppError` only when the caller passes one.

**Evidence:** `packages/core/src/errors/AppError.helper.ts:13-15`

#### Scenario: a cause is passed

- **GIVEN** an original `Error`
- **WHEN** an `AppError` is built with it as `cause`
- **THEN** the `cause` of the `AppError` is that same `Error`
- **Test:** `packages/core/src/errors/__tests__/AppError.helper.test.ts` › "cause is attached when provided"

#### Scenario: no cause is passed

- **GIVEN** a code alone
- **WHEN** an `AppError` is built with it
- **THEN** its `cause` is undefined
- **Test:** `packages/core/src/errors/__tests__/AppError.helper.test.ts` › "cause is not set when omitted"

### Requirement: CORE-03 — An AppError narrows by instanceof

The core package SHALL keep `AppError` on the prototype chain of every instance, so both
`instanceof AppError` and `instanceof Error` hold for it.

**Evidence:** `packages/core/src/errors/AppError.helper.ts:17`

#### Scenario: an AppError is an Error

- **GIVEN** an `AppError`
- **WHEN** it is tested with `instanceof Error`
- **THEN** the test holds
- **Test:** `packages/core/src/errors/__tests__/AppError.helper.test.ts` › "is instanceof Error (prototype chain fix)"

#### Scenario: a caught AppError is narrowed

- **GIVEN** a thrown `AppError` with a code and a message key
- **WHEN** a `catch` narrows it with `instanceof AppError`
- **THEN** the narrowed value exposes that code and that message key
- **Test:** `packages/core/src/errors/__tests__/AppError.helper.test.ts` › "can be caught and narrowed by instanceof AppError"

### Requirement: CORE-04 — An AppError passes through unchanged

The core package SHALL return an `AppError` given to `buildServiceError` as the same instance,
before any mapper is consulted.

**Evidence:** `packages/core/src/errors/buildServiceError.helper.ts:12`

#### Scenario: an AppError is built again

- **GIVEN** an `AppError` with the code `FORBIDDEN`
- **WHEN** `buildServiceError` receives it
- **THEN** it returns that same instance
- **Test:** `packages/core/src/errors/__tests__/buildServiceError.helper.test.ts` › "passes an existing AppError through unchanged"

#### Scenario: an AppError with a mapper

- **GIVEN** an `AppError` and an injected mapper
- **WHEN** `buildServiceError` receives both
- **THEN** it returns the same instance and never calls the mapper
- **Test:** Not covered — the pass-through test passes no mapper, so nothing observes that the
  mapper is skipped.

### Requirement: CORE-05 — A mapped provider error

The core package SHALL turn an error the injected `IServiceErrorMapper` maps into an `AppError`
with the mapper's code, the message key of that code and the raw error as `cause`.

**Evidence:** `packages/core/src/errors/buildServiceError.helper.ts:14-22`

#### Scenario: the mapper recognizes the error

- **GIVEN** a mapper that returns `FORBIDDEN`
- **WHEN** `buildServiceError` receives an `Error` and that mapper
- **THEN** the mapper is called with the error, and the result has the code `FORBIDDEN` and the
  message key `helper.error.forbidden`
- **Test:** `packages/core/src/errors/__tests__/buildServiceError.helper.test.ts` › "delegates to the injected mapper when provided"

#### Scenario: the raw error is kept

- **GIVEN** a mapper that returns `SERVER_ERROR` for a provider error
- **WHEN** `buildServiceError` receives that error and that mapper
- **THEN** the `cause` of the result is the provider error itself
- **Test:** `packages/core/src/errors/__tests__/buildServiceError.helper.test.ts` › "attaches the raw error as cause when the mapper maps it"

### Requirement: CORE-06 — An unmapped error becomes UNKNOWN

The core package SHALL turn any other thrown value, given no mapper or a mapper that returns
null, into an `AppError` with the code `UNKNOWN`, the message key `helper.error.generic` and the
value as `cause`.

**Evidence:** `packages/core/src/errors/buildServiceError.helper.ts:25-30`

#### Scenario: a thrown string

- **GIVEN** the thrown value `'boom'` and no mapper
- **WHEN** `buildServiceError` receives it
- **THEN** the result has the code `UNKNOWN` and the message key `helper.error.generic`
- **Test:** `packages/core/src/errors/__tests__/buildServiceError.helper.test.ts` › "maps an unknown thrown value to UNKNOWN"

#### Scenario: the mapper does not recognize the error

- **GIVEN** a mapper that returns null
- **WHEN** `buildServiceError` receives an `Error` and that mapper
- **THEN** the result has the code `UNKNOWN`
- **Test:** `packages/core/src/errors/__tests__/buildServiceError.helper.test.ts` › "falls back to UNKNOWN when the mapper returns null"

#### Scenario: the unmapped value is kept

- **GIVEN** a thrown `Error` and no mapper
- **WHEN** `buildServiceError` receives it
- **THEN** the `cause` of the result is that `Error`
- **Test:** Not covered — no test reads the `cause` of an unmapped error.

### Requirement: CORE-07 — Five service error codes, each with a message key

The core package SHALL define the service error codes `FORBIDDEN`, `NETWORK_ERROR`, `NOT_FOUND`,
`SERVER_ERROR` and `UNKNOWN`, each mapped to a message key under `helper.error`.

**Evidence:** `packages/core/src/errors/serviceError.constant.ts:3-9`,
`packages/core/src/errors/serviceError.constant.ts:11-20`

#### Scenario: every code has a key

- **GIVEN** the codes of `SERVICE_ERROR_CODE`
- **WHEN** each is looked up in `SERVICE_ERROR_MESSAGE_KEY_BY_CODE`
- **THEN** every code has a non-empty message key
- **Test:** `packages/core/src/errors/__tests__/buildServiceError.helper.test.ts` › "exposes a message key for every service error code"

#### Scenario: the key follows the mapped code

- **GIVEN** a mapper that returns `NOT_FOUND`
- **WHEN** `buildServiceError` receives a value and that mapper
- **THEN** the result has the message key `helper.error.notFound`
- **Test:** `packages/core/src/errors/__tests__/buildServiceError.helper.test.ts` › "uses the mapper-returned code to look up the message key"

#### Scenario: the keys exist in the catalogs

- **GIVEN** the five message keys
- **WHEN** a screen resolves one through the catalogs of packages/i18n
- **THEN** every catalog holds the key
- **Test:** Not covered — no test reads this table against the catalogs of packages/i18n.

### Requirement: CORE-08 — Only registered query-key segments survive

The core package SHALL keep a query-key segment only when it is a string the caller lists in
`structuralSegments`, and replace every other segment with `[redacted]`.

**Evidence:** `packages/core/src/observability/sanitizeQueryKey.helper.ts:21-31`

#### Scenario: registered segments

- **GIVEN** the key `['items', 'list']`, with `items` and `list` registered
- **WHEN** it is sanitized
- **THEN** both segments are kept
- **Test:** `packages/core/src/observability/__tests__/sanitizeQueryKey.helper.test.ts` › "keeps the segments the caller registers"

#### Scenario: an id segment

- **GIVEN** a key holding a uuid between two registered segments
- **WHEN** it is sanitized
- **THEN** the uuid becomes `[redacted]` and the registered segments stay
- **Test:** `packages/core/src/observability/__tests__/sanitizeQueryKey.helper.test.ts` › "redacts a uuid-like dynamic segment"

#### Scenario: a segment with digits

- **GIVEN** the key `['users', 'abc123']`, with `users` registered
- **WHEN** it is sanitized
- **THEN** `abc123` becomes `[redacted]`
- **Test:** `packages/core/src/observability/__tests__/sanitizeQueryKey.helper.test.ts` › "redacts segments containing digits"

#### Scenario: a filter object

- **GIVEN** a key holding the object `{ role: 'admin' }`
- **WHEN** it is sanitized
- **THEN** the object becomes `[redacted]`
- **Test:** `packages/core/src/observability/__tests__/sanitizeQueryKey.helper.test.ts` › "redacts object filter segments"

#### Scenario: a number segment

- **GIVEN** the key `['page', 0]`, with `page` registered
- **WHEN** it is sanitized
- **THEN** the number becomes `[redacted]`
- **Test:** `packages/core/src/observability/__tests__/sanitizeQueryKey.helper.test.ts` › "redacts numeric segments"

#### Scenario: a letters-only value

- **GIVEN** a lowercase username such as `alice` and a camelCase value such as `itemDetail`,
  neither of them registered
- **WHEN** they are sanitized
- **THEN** both become `[redacted]`, although they have the shape of a segment written by hand
- **Test:** `packages/core/src/observability/__tests__/sanitizeQueryKey.helper.test.ts` › "redacts a letters-only segment the caller did not register"

### Requirement: CORE-09 — The shape of a sanitized key

The core package SHALL return one sanitized segment for each segment of an array query key, and
the single segment `[redacted]` for a key that is not an array.

**Evidence:** `packages/core/src/observability/sanitizeQueryKey.helper.ts:25-30`

#### Scenario: a key that is not an array

- **GIVEN** the key `'items'`
- **WHEN** it is sanitized
- **THEN** the result is `['[redacted]']`
- **Test:** `packages/core/src/observability/__tests__/sanitizeQueryKey.helper.test.ts` › "returns a single redacted segment for a non-array key"

#### Scenario: an empty key

- **GIVEN** the key `[]`
- **WHEN** it is sanitized
- **THEN** the result is `[]`
- **Test:** `packages/core/src/observability/__tests__/sanitizeQueryKey.helper.test.ts` › "handles an empty key"

### Requirement: CORE-10 — The auth gateway port

The core package SHALL declare the `IAuthGateway` port: `getSession` resolves the current session
or null, `signIn` takes an email and a password and resolves a session, `signOut` resolves when
done, and `onAuthStateChange` takes an `onChange` callback that receives a session or null and
returns a subscription with `unsubscribe`.

**Evidence:** `packages/core/src/ports/auth/IAuthGateway.type.ts:1-30`

#### Scenario: an adapter implements the port

- **GIVEN** an auth adapter typed as `IAuthGateway`
- **WHEN** the workspace that holds it is typechecked
- **THEN** it must supply the four members, each session carrying `accessToken`, `expiresAt` (a
  number or null) and `userId`
- **Test:** Not covered — a type-only contract with no runtime code here; `tsc` checks it against
  its implementation in packages/supabase.

### Requirement: CORE-11 — The backend client port

The core package SHALL declare the `IBackendClientProvider` port, whose `createClient` takes a
`url` and an `anonKey` and returns the client type its implementation names.

**Evidence:** `packages/core/src/ports/client/IBackendClientProvider.type.ts:1-8`

#### Scenario: a provider implements the port

- **GIVEN** a client provider typed as `IBackendClientProvider` of its client type
- **WHEN** the workspace that holds it is typechecked
- **THEN** its `createClient` must accept `url` and `anonKey` and return that client type
- **Test:** Not covered — a type-only contract with no runtime code here; `tsc` checks it against
  its implementation in packages/supabase.

### Requirement: CORE-12 — A permissive bot-protection default

The core package SHALL provide `createPermissiveBotProtection`, whose `verifyToken` resolves
`{ success: true }` for any token.

**Evidence:** `packages/core/src/ports/bot-protection/createPermissiveBotProtection.helper.ts:4`

#### Scenario: any token

- **GIVEN** the permissive adapter
- **WHEN** it verifies the token `'anything'`
- **THEN** the result has `success` true
- **Test:** `packages/core/src/ports/bot-protection/__tests__/createPermissiveBotProtection.helper.test.ts` › "verifyToken resolves success regardless of the token"

#### Scenario: an empty token

- **GIVEN** the permissive adapter
- **WHEN** it verifies an empty token
- **THEN** the result has `success` true
- **Test:** `packages/core/src/ports/bot-protection/__tests__/createPermissiveBotProtection.helper.test.ts` › "verifyToken resolves success even with an empty token"

### Requirement: CORE-13 — A public image-delivery default

The core package SHALL provide `createPublicImageDelivery`, which builds every image URL, signed
or not, as its `baseUrl` and the path joined by exactly one slash, or as the path unchanged when
no `baseUrl` is set.

**Evidence:** `packages/core/src/ports/image-delivery/createPublicImageDelivery.helper.ts:15-17`,
`packages/core/src/ports/image-delivery/createPublicImageDelivery.helper.ts:10-19`

#### Scenario: no base URL

- **GIVEN** an adapter built with no `baseUrl`
- **WHEN** it builds the URL of `/img.png`
- **THEN** the URL is `/img.png`
- **Test:** `packages/core/src/ports/image-delivery/__tests__/createPublicImageDelivery.helper.test.ts` › "buildImageUrl returns the raw path when no baseUrl is configured"

#### Scenario: slashes on both sides

- **GIVEN** an adapter built with the base URL `https://cdn.test/`
- **WHEN** it builds the URL of `/img.png`
- **THEN** the URL is `https://cdn.test/img.png`
- **Test:** `packages/core/src/ports/image-delivery/__tests__/createPublicImageDelivery.helper.test.ts` › "buildImageUrl joins baseUrl and path without duplicate slashes"

#### Scenario: a signed URL is asked for

- **GIVEN** an adapter built with the base URL `https://cdn.test`
- **WHEN** it builds a signed URL of `img.png` that expires in 300 seconds
- **THEN** the URL is the unsigned `https://cdn.test/img.png`
- **Test:** `packages/core/src/ports/image-delivery/__tests__/createPublicImageDelivery.helper.test.ts` › "buildSignedImageUrl returns the public url unsigned"

### Requirement: CORE-14 — A passthrough origin-guard default

The core package SHALL provide `createPassthroughOriginGuard`, whose `assertTrustedOrigin` returns
`trusted` true with the reason `not_configured` whatever the headers hold.

**Evidence:** `packages/core/src/ports/origin-guard/createPassthroughOriginGuard.helper.ts:5-8`,
`packages/core/src/ports/origin-guard/originGuardReason.constant.ts:1-5`

#### Scenario: no origin header

- **GIVEN** headers that hold no value
- **WHEN** the passthrough guard asserts the origin
- **THEN** the result has `trusted` true
- **Test:** `packages/core/src/ports/origin-guard/__tests__/createPassthroughOriginGuard.helper.test.ts` › "assertTrustedOrigin always trusts regardless of headers"

#### Scenario: the reason is reported

- **GIVEN** headers that hold any value
- **WHEN** the passthrough guard asserts the origin
- **THEN** the result has the reason `ORIGIN_GUARD_REASON.NOT_CONFIGURED`
- **Test:** `packages/core/src/ports/origin-guard/__tests__/createPassthroughOriginGuard.helper.test.ts` › "assertTrustedOrigin reports the NOT_CONFIGURED reason"

### Requirement: CORE-15 — A no-op observability default

The core package SHALL provide `createNoopObservability`, whose four methods accept any call,
record nothing and return `undefined`.

**Evidence:** `packages/core/src/ports/observability/createNoopObservability.helper.ts:3-8`

#### Scenario: an error is captured

- **GIVEN** the no-op adapter
- **WHEN** it captures an `Error`
- **THEN** the call returns `undefined`
- **Test:** `packages/core/src/ports/observability/__tests__/createNoopObservability.helper.test.ts` › "captureError is callable and returns undefined"

#### Scenario: a message is captured

- **GIVEN** the no-op adapter
- **WHEN** it captures a message
- **THEN** the call returns `undefined`
- **Test:** `packages/core/src/ports/observability/__tests__/createNoopObservability.helper.test.ts` › "captureMessage is callable and returns undefined"

#### Scenario: an error with context

- **GIVEN** the no-op adapter
- **WHEN** it captures an `Error` with a context
- **THEN** the call does not throw
- **Test:** `packages/core/src/ports/observability/__tests__/createNoopObservability.helper.test.ts` › "captureError does not throw with context"

#### Scenario: a user and a breadcrumb

- **GIVEN** the no-op adapter
- **WHEN** it sets a user, clears it and adds a breadcrumb
- **THEN** no call throws and nothing is handed on
- **Test:** `packages/core/src/ports/observability/__tests__/createNoopObservability.helper.test.ts` › "the observability port contract"

### Requirement: CORE-16 — The console adapter scrubs what it logs

The core package SHALL pass every context, user and breadcrumb payload that
`createConsoleObservability` logs through `scrubPII` before it is written.

**Evidence:** `packages/core/src/ports/observability/createConsoleObservability.helper.ts:39`,
`packages/core/src/ports/observability/createConsoleObservability.helper.ts:49`,
`packages/core/src/ports/observability/createConsoleObservability.helper.ts:62`,
`packages/core/src/ports/observability/createConsoleObservability.helper.ts:78`

#### Scenario: an error context

- **GIVEN** an error context holding an `email` and a `source`
- **WHEN** the console adapter captures the error
- **THEN** the logged `email` is `[redacted]` and the `source` is kept
- **Test:** `packages/core/src/ports/observability/__tests__/createConsoleObservability.helper.test.ts` › "captureError scrubs PII fields from context"

#### Scenario: a message context

- **GIVEN** a message context holding a `token` and a `userId`
- **WHEN** the console adapter captures the message
- **THEN** the logged `token` is `[redacted]` and the `userId` is kept
- **Test:** `packages/core/src/ports/observability/__tests__/createConsoleObservability.helper.test.ts` › "captureMessage scrubs PII from context"

#### Scenario: a user

- **GIVEN** a user with an `email` and an `id`
- **WHEN** the console adapter sets it
- **THEN** the logged `email` is `[redacted]` and the `id` is kept
- **Test:** `packages/core/src/ports/observability/__tests__/createConsoleObservability.helper.test.ts` › "setUser scrubs PII from the user payload"

#### Scenario: breadcrumb data

- **GIVEN** breadcrumb data holding an `email` and a `route`
- **WHEN** the console adapter adds the breadcrumb
- **THEN** the logged `email` is `[redacted]` and the `route` is kept
- **Test:** `packages/core/src/ports/observability/__tests__/createConsoleObservability.helper.test.ts` › "addBreadcrumb scrubs PII from breadcrumb data"

### Requirement: CORE-17 — The console adapter logs an error by name and message

The core package SHALL reduce the error that `createConsoleObservability` captures to its `name`
and `message`, or to `String(error)` for a value that is not an `Error`, leaving out its stack
and its cause.

**Evidence:** `packages/core/src/ports/observability/createConsoleObservability.helper.ts:16-25`

#### Scenario: an error with a stack and a cause

- **GIVEN** an `Error` that has a stack and a cause
- **WHEN** the console adapter captures it
- **THEN** the logged error holds only its `name` and its `message`
- **Test:** Not covered — no test reads the logged error field.

#### Scenario: an address inside the message

- **GIVEN** an `Error` whose message holds an email address
- **WHEN** the console adapter captures it
- **THEN** the message is logged unchanged, since `scrubPII` redacts by key and never inside a
  string value
- **Test:** Not covered — no test captures an error whose message holds personal data.

### Requirement: CORE-18 — The console adapter routes by level

The core package SHALL write `captureError`, and `captureMessage` at the level `error` or
`fatal`, to `hostConsole.error`, and every other call of `createConsoleObservability` to
`hostConsole.warn`.

**Evidence:** `packages/core/src/ports/observability/createConsoleObservability.helper.ts:52`,
`packages/core/src/ports/observability/createConsoleObservability.helper.ts:66-73`,
`packages/core/src/ports/observability/createConsoleObservability.helper.ts:43`,
`packages/core/src/ports/observability/createConsoleObservability.helper.ts:79`

#### Scenario: an error is captured

- **GIVEN** the console adapter
- **WHEN** it captures an `Error`
- **THEN** `hostConsole.error` is called once
- **Test:** `packages/core/src/ports/observability/__tests__/createConsoleObservability.helper.test.ts` › "captureError calls console.error"

#### Scenario: a message at the error level

- **GIVEN** the console adapter
- **WHEN** it captures a message at `OBSERVABILITY_LEVEL.ERROR`
- **THEN** `hostConsole.error` is called once and `hostConsole.warn` is not
- **Test:** `packages/core/src/ports/observability/__tests__/createConsoleObservability.helper.test.ts` › "captureMessage with ERROR level calls console.error"

#### Scenario: a message at the info level

- **GIVEN** the console adapter
- **WHEN** it captures a message at `OBSERVABILITY_LEVEL.INFO`
- **THEN** `hostConsole.warn` is called once and `hostConsole.error` is not
- **Test:** `packages/core/src/ports/observability/__tests__/createConsoleObservability.helper.test.ts` › "captureMessage with INFO level calls console.warn"

#### Scenario: a message at the fatal level

- **GIVEN** the console adapter
- **WHEN** it captures a message at `OBSERVABILITY_LEVEL.FATAL`
- **THEN** `hostConsole.error` is called
- **Test:** Not covered — no test captures a message at the fatal level.

### Requirement: CORE-19 — The console adapter can be switched off

The core package SHALL make every method of `createConsoleObservability` built with `isEnabled`
false return without writing to the console.

**Evidence:** `packages/core/src/ports/observability/createConsoleObservability.helper.ts:36`,
`packages/core/src/ports/observability/createConsoleObservability.helper.ts:47`,
`packages/core/src/ports/observability/createConsoleObservability.helper.ts:60`,
`packages/core/src/ports/observability/createConsoleObservability.helper.ts:77`

#### Scenario: an error while disabled

- **GIVEN** a console adapter built with `isEnabled` false
- **WHEN** it captures an `Error`
- **THEN** `hostConsole.error` is not called
- **Test:** `packages/core/src/ports/observability/__tests__/createConsoleObservability.helper.test.ts` › "captureError is suppressed when isEnabled is false"

#### Scenario: a message while disabled

- **GIVEN** a console adapter built with `isEnabled` false
- **WHEN** it captures a message
- **THEN** neither `hostConsole.warn` nor `hostConsole.error` is called
- **Test:** `packages/core/src/ports/observability/__tests__/createConsoleObservability.helper.test.ts` › "captureMessage is suppressed when isEnabled is false"

#### Scenario: a user while disabled

- **GIVEN** a console adapter built with `isEnabled` false
- **WHEN** it sets the user to null
- **THEN** `hostConsole.warn` is not called
- **Test:** `packages/core/src/ports/observability/__tests__/createConsoleObservability.helper.test.ts` › "setUser with null is suppressed when isEnabled is false"

#### Scenario: a breadcrumb while disabled

- **GIVEN** a console adapter built with `isEnabled` false
- **WHEN** it adds a breadcrumb
- **THEN** `hostConsole.warn` is not called
- **Test:** `packages/core/src/ports/observability/__tests__/createConsoleObservability.helper.test.ts` › "addBreadcrumb is suppressed when isEnabled is false"

### Requirement: CORE-20 — The set of sensitive keys

The core package SHALL export `PII_KEYS`, the field names it treats as sensitive: access and
refresh tokens, API keys, authorization, cookie and set-cookie, email, full name, JWT, password,
payer name, phone and phone number, raw text, secret, session and token, without `name`.

**Evidence:** `packages/core/src/utils/scrubPII.constant.ts:7-30`

#### Scenario: personal and credential keys

- **GIVEN** `PII_KEYS`
- **WHEN** it is asked for `email`, `password`, `token`, `phone`, `secret`, `access_token`,
  `refresh_token`, `payer_name`, `full_name` and `raw_text`
- **THEN** it holds each of them
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "contains expected sensitive keys"

#### Scenario: transport keys

- **GIVEN** `PII_KEYS`
- **WHEN** it is asked for `authorization`, `cookie`, `set-cookie`, `apikey`, `jwt` and `session`
- **THEN** it holds each of them
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "contains transport-header and cookie keys"

#### Scenario: a business name

- **GIVEN** `PII_KEYS`
- **WHEN** it is asked for `name`
- **THEN** it does not hold it
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "does NOT contain "name" (business name is not PII by default)"

### Requirement: CORE-21 — Redaction matches the normalized key exactly

The core package SHALL replace with `[redacted]` the whole value of every key that, lowercased
and stripped of every character that is not a letter or a digit, equals a `PII_KEYS` member
normalized the same way.

**Evidence:** `packages/core/src/utils/scrubPII.constant.ts:5`, `packages/core/src/utils/scrubPII.helper.ts:44-52`,
`packages/core/src/utils/scrubPII.helper.ts:69`

#### Scenario: an upper-case key

- **GIVEN** the object `{ EMAIL: 'user@example.com' }`
- **WHEN** it is scrubbed
- **THEN** `EMAIL` holds `[redacted]`
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "redacts "EMAIL" (UPPER_CASE)"

#### Scenario: hyphenated header names

- **GIVEN** the keys `access-token` and `set-cookie`
- **WHEN** they are scrubbed
- **THEN** both hold `[redacted]`
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "redacts hyphenated header variants ("access-token", "set-cookie")"

#### Scenario: a bearer token in request headers

- **GIVEN** an event whose `request.headers.Authorization` holds a bearer token
- **WHEN** it is scrubbed
- **THEN** the header holds `[redacted]`
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "redacts request.headers.Authorization (Bearer token)"

#### Scenario: a key that only contains a sensitive word

- **GIVEN** the keys `tokenCount` and `apikeyLabel`
- **WHEN** they are scrubbed
- **THEN** both keep their values
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "does NOT over-redact substring matches like "tokenCount""

#### Scenario: a sensitive key that holds an object

- **GIVEN** a sensitive key whose value is an object
- **WHEN** it is scrubbed
- **THEN** the whole object is replaced by `[redacted]`, not walked
- **Test:** Not covered — every redaction test puts a primitive under the sensitive key.

### Requirement: CORE-22 — The scrub walks every depth

The core package SHALL apply the redaction at every depth of nested objects and arrays, building
new objects and arrays, and return primitives, null and undefined as they are.

**Evidence:** `packages/core/src/utils/scrubPII.helper.ts:56-80`

#### Scenario: a deep object

- **GIVEN** an `email` two objects deep beside an `id`
- **WHEN** the object is scrubbed
- **THEN** the `email` holds `[redacted]` and the `id` is kept
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "redacts PII at multiple nesting levels"

#### Scenario: an array of records

- **GIVEN** an array of two objects that each hold an `email` and an `id`
- **WHEN** the array is scrubbed
- **THEN** both `email` values hold `[redacted]` and the first `id` is kept
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "recurses into arrays"

#### Scenario: null

- **GIVEN** the value null
- **WHEN** it is scrubbed
- **THEN** the result is null
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "returns null as-is"

#### Scenario: the input is left alone

- **GIVEN** an object holding an `email`
- **WHEN** it is scrubbed
- **THEN** the input object still holds the address, and only the returned copy is redacted
- **Test:** Not covered — no test reads the input after the scrub.

#### Scenario: an Error value

- **GIVEN** an object holding an `Error` under a key that is not sensitive
- **WHEN** it is scrubbed
- **THEN** the `Error` becomes an empty object, since its fields are not enumerable
- **Test:** Not covered — no test scrubs an `Error` instance.

### Requirement: CORE-23 — Only a cycle is marked circular, and each object is walked once

The core package SHALL walk each object or array once, replace it with `[circular]` where the
scrub meets it again while still walking it, and give every other place that reaches it the same
scrubbed copy, which keeps the `[circular]` markers of the place that made it.

**Note:** the result therefore shares each scrubbed copy wherever the input shared the object: a
graph, not a tree. A serializer with no depth limit writes a shared copy once per path that
reaches it, so a sink that serializes the result needs a depth limit of its own.

<!-- region sentry -->

The Sentry configs of both apps leave `normalizeDepth` at Sentry's default of 3, and Sentry
(`prepareEvent` in `@sentry/core` 10.61.0 for apps/web and 10.75.2 for apps/mobile) normalizes
the data of every breadcrumb and the `user`, `contexts` and `extra` of an event to that depth
before `beforeSend` runs, which covers every place the apps put a scrubbed value.

<!-- endregion sentry -->

**Evidence:** `packages/core/src/utils/scrubPII.helper.ts:56-80`,
`packages/core/src/utils/scrubPII.helper.ts:19-26`

#### Scenario: an object that holds itself

- **GIVEN** an object whose `self` key holds the object itself
- **WHEN** it is scrubbed
- **THEN** `self` holds `[circular]` and the other keys are kept
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "replaces circular reference with "[circular]""

#### Scenario: one object under two keys

- **GIVEN** an object whose keys `a` and `b` hold the same inner object, which holds an `email`
  and an `id`, with no cycle
- **WHEN** it is scrubbed
- **THEN** `a` and `b` both hold the scrubbed inner object: the `email` redacted and the `id`
  kept
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "scrubs an object reached under two keys in both places"

#### Scenario: an array that holds itself

- **GIVEN** an array whose only element is the array itself
- **WHEN** it is scrubbed
- **THEN** the result is an array whose element is `[circular]`, and nothing throws
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "replaces an array that holds itself with "[circular]""

#### Scenario: an object shared along many paths

- **GIVEN** an object with a getter, at the bottom of a ladder of 16 levels where each level
  holds the one below under two keys, so 65 536 paths reach it
- **WHEN** the top of the ladder is scrubbed
- **THEN** the getter is read once
- **Test:** `packages/core/src/utils/__tests__/scrubPII.helper.test.ts` › "walks a shared object once however many paths reach it"

### Requirement: CORE-24 — The host console seam

The core package SHALL reach the host console only through `hostConsole`, which types its
`error` and `warn` members and nothing else, under the ES2022 library with no DOM or Node types.

**Evidence:** `packages/core/src/utils/hostConsole.type.ts:1-4`, `packages/core/src/utils/hostConsole.helper.ts:18-21`, `tsconfig.base.json:5`

#### Scenario: the seam resolves in the runtime

- **GIVEN** the runtime the suite runs in
- **WHEN** `hostConsole` is read
- **THEN** its `error` and `warn` members are functions
- **Test:** `packages/core/src/utils/__tests__/hostConsole.helper.test.ts` › "hostConsole exposes the members the package depends on"

#### Scenario: a host API without a seam

- **GIVEN** a core source that calls `process`, `window` or `fetch`
- **WHEN** the package is typechecked
- **THEN** the typecheck fails, since the ES2022 library declares none of them
- **Test:** Not covered — no test plants a host API; the package's typecheck is the check.

### Requirement: CORE-25 — The domain layer imports nothing external

The core package SHALL import, in its production files, nothing from outside itself: no
package, no `@/` alias, no `#` key but `#src/`, and no `node:` builtin.

**Evidence:** `eslint-local-rules/index.mjs:394-421`, `eslint.config.mjs:306-308`,
`packages/core/package.json:12-14`

#### Scenario: a framework import

- **GIVEN** a production file of packages/core that imports `useState` from `react`
- **WHEN** it is linted
- **THEN** lint reports `vendorInCore` for it
- **Test:** `eslint-local-rules/index.test.mjs` › "import { useState } from 'react'"

#### Scenario: a vendor SDK import

- **GIVEN** a production file of packages/core that imports `createClient` from the Supabase SDK
- **WHEN** it is linted
- **THEN** lint reports `vendorInCore` for it
- **Test:** `eslint-local-rules/index.test.mjs` › "a vendor SDK import is refused in core"

#### Scenario: a Node builtin

- **GIVEN** a production file of packages/core that imports `readFileSync` from `node:fs`
- **WHEN** it is linted
- **THEN** lint reports `vendorInCore` for it
- **Test:** `eslint-local-rules/index.test.mjs` › "import { readFileSync } from 'node:fs'"

#### Scenario: another hash key

- **GIVEN** a production file of packages/core that imports from `#vendor/a`
- **WHEN** it is linted
- **THEN** lint reports `vendorInCore` for it
- **Test:** `eslint-local-rules/index.test.mjs` › "import { a } from '#vendor/a'"

#### Scenario: its own module

- **GIVEN** a production file of packages/core that imports `scrubPII` through `#src/`
- **WHEN** it is linted
- **THEN** lint reports nothing
- **Test:** `eslint-local-rules/index.test.mjs` › "import { scrubPII } from '#src/utils/scrubPII.helper'"

### Requirement: CORE-26 — The built-in adapters keep the observability port contract

The core package SHALL ship a no-op and a console adapter that both pass the observability port
contract of packages/tooling: the no-op adapter hands nothing on, and the console adapter logs
every payload scrubbed, logs nothing while switched off, and logs a `null` user on
`setUser(null)`.

**Evidence:** `packages/core/src/ports/observability/createNoopObservability.helper.ts:3-8`, `packages/core/src/ports/observability/createConsoleObservability.helper.ts:27-81`

#### Scenario: the no-op adapter

- **GIVEN** the no-op adapter and a harness with no provider behind it
- **WHEN** the port contract runs against it
- **THEN** every case passes
- **Test:** `packages/core/src/ports/observability/__tests__/createNoopObservability.helper.test.ts` › "the observability port contract"

#### Scenario: the console adapter

- **GIVEN** the console adapter, switched on or off, and a harness reading the host console
- **WHEN** the port contract runs against it
- **THEN** every case passes
- **Test:** `packages/core/src/ports/observability/__tests__/createConsoleObservability.helper.test.ts` › "the observability port contract"

### Requirement: CORE-27 — The consent port

The core package SHALL declare the consent port, `IConsentPort`, whose `grant`, `revoke` and
`getStatus` each return a promise, and `CONSENT_STATUS` with the statuses `granted`,
`denied`, `pending` and `not-required`, both exported from its barrel and free of any vendor.

**Evidence:** `packages/core/src/ports/consent/IConsentPort.type.ts:5-9`, `packages/core/src/ports/consent/consentStatus.constant.ts:3-8`, `packages/core/src/index.ts:54-55`

#### Scenario: the statuses

- **GIVEN** the core barrel
- **WHEN** `CONSENT_STATUS` is read
- **THEN** it holds exactly `granted`, `denied`, `pending` and `not-required`
- **Test:** `packages/core/src/ports/consent/__tests__/consentStatus.type.test.ts` › "names the four consent statuses"

<!-- region web-next -->

#### Scenario: an app implements the port

- **GIVEN** the web app's consent composition root, typed as `IConsentPort`
- **WHEN** consent is granted through it
- **THEN** its provider receives the grant
- **Test:** `apps/web/src/lib/observability/__tests__/consent.adapter.test.ts` › "binds the PostHog consent by default"

<!-- endregion web-next -->

### Requirement: CORE-28 — The key-value storage port

The core package SHALL declare the key-value storage port, `IKeyValueStoragePort`, whose
`getItem`, `setItem` and `removeItem` each take one object and return a promise, and SHALL ship
`createMemoryKeyValueStorage`, a vendor-free implementation that holds its values in memory,
each storage apart from every other, both exported from its barrel.

**Evidence:** `packages/core/src/ports/storage/IKeyValueStoragePort.type.ts:1-16`, `packages/core/src/ports/storage/createMemoryKeyValueStorage.helper.ts:11-26`, `packages/core/src/index.ts:85-90`

#### Scenario: a value and a missing key

- **GIVEN** an in-memory storage
- **WHEN** a value is set and read back, and a key it never held is read
- **THEN** it reads the value back, and `null` for the missing key
- **Test:** `packages/core/src/ports/storage/__tests__/createMemoryKeyValueStorage.helper.test.ts` › "reads back what it was handed, and null for a key it never held"

#### Scenario: a removed key

- **GIVEN** an in-memory storage holding a value
- **WHEN** its key is removed
- **THEN** the key reads `null`
- **Test:** `packages/core/src/ports/storage/__tests__/createMemoryKeyValueStorage.helper.test.ts` › "removes a key"

#### Scenario: two storages

- **GIVEN** two in-memory storages
- **WHEN** a value is set in the first
- **THEN** the second does not hold it
- **Test:** `packages/core/src/ports/storage/__tests__/createMemoryKeyValueStorage.helper.test.ts` › "keeps the values of each storage apart"

### Requirement: CORE-29 — Product analytics accept only a closed vocabulary of events

`packages/core` SHALL expose an analytics port, `IAnalyticsPort<TControlId>`, separate from the
observability port, whose `track` takes an event of one closed union of snake_case names, so a
name outside the union does not compile. The template's union SHALL hold `control_pressed` and
`screen_viewed`. `createNoopAnalytics` SHALL return a port that accepts every event and sends
nothing. With no control id list, `TControlId` is `never` and `control_pressed` does not compile.

**Evidence:** `packages/core/src/ports/analytics/analyticsEvent.constant.ts:10`, `packages/core/src/ports/analytics/IAnalyticsPort.type.ts:10`, `packages/core/src/ports/analytics/createNoopAnalytics.helper.ts:5`

#### Scenario: an event outside the closed list

- **GIVEN** a `track` call whose event is a string the union does not hold
- **WHEN** the core package type-checks
- **THEN** the call is a type error
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsEvent.type.test.ts` › "an event outside the closed list does not compile"

#### Scenario: every name is snake_case

- **GIVEN** the closed union of event names
- **WHEN** its values are read
- **THEN** each one is snake_case `object_action`
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsEvent.type.test.ts` › "every event name is snake_case"

#### Scenario: the noop port

- **GIVEN** the port `createNoopAnalytics` returns
- **WHEN** it tracks an event of the closed list
- **THEN** it returns nothing and calls nothing
- **Test:** `packages/core/src/ports/analytics/__tests__/createNoopAnalytics.helper.test.ts` › "the noop port accepts an event of the closed list and sends nothing"

#### Scenario: a control id outside the port's list

- **GIVEN** a port given a closed list of control ids, and a port given none
- **WHEN** each tracks `control_pressed` with an id the list does not hold
- **THEN** both calls are type errors
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsProperties.type.test.ts` › "control_pressed takes only a control id of the list the port was given"

### Requirement: CORE-30 — Every event has one closed property shape, and a key outside it never leaves

`ANALYTICS_EVENT_PROPERTIES` SHALL be the one statement of the properties each event carries and
the values each may hold: a closed set of strings, an open string, number or boolean, the app's
control id, or a list of objects with their own shape, each required unless marked optional. The
type of `track` SHALL derive from it, so a key the event does not declare, a value outside its
closed set and a missing required key do not compile. `pickTrackedProperties` SHALL read the same
shapes at run time and drop a key the event does not declare, a closed value outside its set and
a value of another type, so a pre-built object or a cast cannot carry one past the adapter.

**Evidence:** `packages/core/src/ports/analytics/analyticsProperties.constant.ts:20`, `packages/core/src/ports/analytics/analyticsProperties.type.ts:78`, `packages/core/src/ports/analytics/pickTrackedProperties.helper.ts:12`, `packages/core/src/ports/analytics/pickPropertiesByShape.helper.ts:31`

#### Scenario: a property the event does not declare

- **GIVEN** a `track` call of `screen_viewed` whose properties hold a key beside `screen`
- **WHEN** the core package type-checks
- **THEN** the call is a type error
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsProperties.type.test.ts` › "a property the event does not declare does not compile"

#### Scenario: a required property left out

- **GIVEN** a `track` call of `control_pressed` with no `screen`
- **WHEN** the core package type-checks
- **THEN** the call is a type error
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsProperties.type.test.ts` › "a required property left out does not compile"

#### Scenario: a pre-built object with an extra key

- **GIVEN** a properties object built before the call, holding a key the event does not declare
- **WHEN** `pickTrackedProperties` reads it
- **THEN** the key is dropped and the declared keys stay
- **Test:** `packages/core/src/ports/analytics/__tests__/pickTrackedProperties.helper.test.ts` › "a key the event does not declare is dropped"

#### Scenario: a value of another type

- **GIVEN** a declared string property holding a number
- **WHEN** `pickTrackedProperties` reads it
- **THEN** the property is dropped
- **Test:** `packages/core/src/ports/analytics/__tests__/pickTrackedProperties.helper.test.ts` › "a value of another type is dropped"

#### Scenario: a list of objects

- **GIVEN** a shape whose property is a list of objects with their own shape
- **WHEN** a list entry holds a key outside that shape, a closed value outside its set, or is not an object
- **THEN** the key and the value are dropped, and an entry that is not an object becomes an empty one
- **Test:** `packages/core/src/ports/analytics/__tests__/pickPropertiesByShape.helper.test.ts` › "filters each entry of a list to its item shape"

### Requirement: CORE-31 — One runner turns an answer into its data or an AppError

The core package SHALL export `runQuery({ query, error })`, which calls `query`, a function that
starts the source's work, awaits its answer `{ data, error }`, and returns its `data` when the
answer's `error` is `null` or `undefined`;
otherwise it SHALL throw an `AppError`: the one `error` describes, built from its `code` and
`messageKey` with the answer's error as its `cause`, or the one `error` returns when it is a
classifier `({ error }) => AppError` called with the answer's error. When the query rejects, or
`query` throws before it answers, it SHALL throw the `AppError` `buildServiceError` makes of it,
so an `AppError` passes through unchanged.

**Evidence:** `packages/core/src/errors/runQuery.helper.ts:9-35`, `packages/core/src/errors/runQuery.type.ts:24-28`, `packages/core/src/errors/runCall.helper.ts:11-19`, `packages/core/src/index.ts:7`

#### Scenario: an answer with no error

- **GIVEN** an answer whose `error` is `null` and whose `data` holds one row
- **WHEN** `runQuery` runs it with a descriptor
- **THEN** it resolves to that data
- **Test:** `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "returns the data of an answer with no error"

#### Scenario: an answer with no error and no rows

- **GIVEN** an answer whose `error` and `data` are both `null`
- **WHEN** `runQuery` runs it
- **THEN** it resolves to `null`
- **Test:** `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "returns null data from an answer with no error and no rows"

#### Scenario: an answer with an error and a descriptor

- **GIVEN** an answer whose `error` is a vendor error, and a descriptor `{ code, messageKey }`
- **WHEN** `runQuery` runs it
- **THEN** it rejects with an `AppError` holding that code and key, the vendor error as its cause
- **Test:** `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "throws the descriptor's AppError with the answer's error as cause"

#### Scenario: an answer with an error and a classifier

- **GIVEN** an answer whose `error` is a unique violation, and a classifier that returns a
  duplicate `AppError` for that code
- **WHEN** `runQuery` runs it
- **THEN** it rejects with the classifier's `AppError`
- **Test:** `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "throws the AppError a classifier picks for the answer's error"

#### Scenario: a query that rejects

- **GIVEN** a query whose promise rejects with a plain error, and another whose promise rejects
  with an `AppError`
- **WHEN** `runQuery` runs each
- **THEN** the first rejects with an `UNKNOWN` `AppError` whose cause is the plain error, and the
  second with the same `AppError`
- **Test:** `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "throws what buildServiceError makes of a query that rejects"

#### Scenario: a query that throws before it answers

- **GIVEN** a query function that throws a plain error before it returns a promise
- **WHEN** `runQuery` runs it
- **THEN** it rejects with an `UNKNOWN` `AppError` whose cause is the plain error
- **Test:** `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "throws what buildServiceError makes of a query that throws before it answers"

### Requirement: CORE-32 — A port call runs through runCall

The core package SHALL export `runCall({ call })`, which calls `call`, a function that starts a
port's call, and resolves to the value its promise resolves to; when that promise rejects, or
`call` throws before it returns one, it SHALL throw the `AppError` `buildServiceError` makes of
it, so an `AppError` the port names passes through unchanged.

**Evidence:** `packages/core/src/errors/runCall.helper.ts:11-19`, `packages/core/src/errors/runQuery.type.ts:30-36`, `packages/core/src/index.ts:6`

#### Scenario: a call that resolves

- **GIVEN** a port call that resolves to a session
- **WHEN** `runCall` runs it
- **THEN** it resolves to that session
- **Test:** `packages/core/src/errors/__tests__/runCall.helper.test.ts` › "resolves to what the call resolves to"

#### Scenario: a call that rejects

- **GIVEN** a port call that rejects with a plain error, and another that rejects with an
  `AppError`
- **WHEN** `runCall` runs each
- **THEN** the first rejects with an `UNKNOWN` `AppError` whose cause is the plain error, and the
  second with the same `AppError`
- **Test:** `packages/core/src/errors/__tests__/runCall.helper.test.ts` › "throws what buildServiceError makes of a call that rejects"

#### Scenario: a call that throws before it returns

- **GIVEN** a port call function that throws a plain error before it returns a promise
- **WHEN** `runCall` runs it
- **THEN** it rejects with an `UNKNOWN` `AppError` whose cause is the plain error
- **Test:** `packages/core/src/errors/__tests__/runCall.helper.test.ts` › "throws what buildServiceError makes of a call that throws before it returns"

## Open questions

- **Q4** — `docs/code-standards.md:1000` has services throw an `AppError` with a `messageKey`, a
  `code` and an optional `cause`, but `packages/core/src/errors/AppError.type.ts:4` makes
  `messageKey` optional too. See CORE-01.
