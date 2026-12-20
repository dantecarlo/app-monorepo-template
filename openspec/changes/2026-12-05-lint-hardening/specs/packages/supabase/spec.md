# Delta: packages/supabase

> **Change:** `2026-12-05-lint-hardening`

The cookie store handed to the server client is the project's own shape, and its `setAll` takes one
object, `{ cookies, headers }`, as every function of the template does under LINT-09. Before, the
caller passed the SSR SDK's own `CookieMethodsServer`, whose `setAll` takes a list. The session
still reaches RLS the same way.

## MODIFIED Requirements

### Requirement: SUPABASE-02 — Clients are built over the anon key

The supabase package SHALL build its clients from a URL and an anon key the caller passes, typed by the Database schema inside the package and returned as the opaque BackendClientType (SUPABASE-30): a browser client that satisfies the backend client provider port of packages/core, and a server client that also takes the caller's cookie store so the user's session reaches RLS. The store is the project's own shape, with no type of the SSR SDK in it: `getAll` returns the request's cookies, and `setAll` takes one object, `{ cookies, headers }`, the cookies to write and the headers the response must carry with them.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a browser client

- **GIVEN** a URL and an anon key read by an app from its public environment
- **WHEN** the app calls createSupabaseClient
- **THEN** the SDK creates a client for that project with that key, and the backend client returned is that SDK client
- **Test:** `packages/supabase/src/__tests__/client.adapter.test.ts` › "creates the client for the URL and anon key it is handed"

#### Scenario: a server client

- **GIVEN** a URL, an anon key and the request's cookie store
- **WHEN** server code calls createSupabaseServerClient
- **THEN** the SSR SDK creates a client for that project with that key and cookie methods that read that store, and the backend client returned is that SDK client
- **Test:** `packages/supabase/src/__tests__/server.adapter.test.ts` › "creates the SSR client over the cookie store it is handed"

#### Scenario: the session's cookies are written

- **GIVEN** a server client over a cookie store
- **WHEN** the SSR SDK sets cookies, with the headers that keep the answer out of a shared cache
- **THEN** the store's `setAll` is called once, with one object that holds both
- **Test:** `packages/supabase/src/__tests__/server.adapter.test.ts` › "hands the store the cookies and headers the SDK sets, as one object"
