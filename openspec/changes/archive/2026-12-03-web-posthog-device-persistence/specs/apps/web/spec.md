# Delta: apps/web

> **Change:** `2026-12-03-web-posthog-device-persistence`

## ADDED Requirements

### Requirement: WEB-99 — PostHog on web keeps nothing in a cookie

The web app SHALL initialise PostHog with `persistence: 'localStorage'`, or `'memory'` when a
write to local storage throws, since posthog-js otherwise falls back to its cookie store; `memory`
mode keeps its `'memory'` (WEB-56). At every load of its client module in the browser with a key
that does not remove the key's values (WEB-85), it SHALL expire every `ph_<key>_` cookie an
earlier version of `posthog-js` persisted to for that key, on the host and on every parent domain
of it, and keep the SDK's stored consent, every other cookie and the key's local and session
storage.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a capture on a landing URL

- **GIVEN** the real SDK initialised with the client's options on a landing URL
- **WHEN** it captures an event
- **THEN** no cookie of PostHog is on the page
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps nothing PostHog persists in a cookie"

#### Scenario: blocked local storage

- **GIVEN** a key and a browser that throws on a local storage write
- **WHEN** the client is initialised
- **THEN** its persistence is `memory`
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "persists in memory when the browser blocks local storage"

#### Scenario: a cookie an earlier version left

- **GIVEN** a key, a page on a subdomain, the `ph_<key>_posthog` cookie on its parent domain and a
  cookie of the app
- **WHEN** the client module loads in the browser in `granted` mode
- **THEN** the PostHog cookie is gone and the app's cookie stays
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "expires the PostHog cookies an earlier version left, and keeps the app's own cookies"

## MODIFIED Requirements

### Requirement: WEB-51 — The PostHog client starts with privacy defaults

The web app SHALL initialise PostHog, under every consent mode, with session recording off, DOM
autocapture off (form inputs included), console errors off, unhandled errors and rejections
captured, and as its `before_send` the URL scrub and then the campaign scrub. It SHALL set
`mask_personal_data_properties`, with `custom_personal_data_properties` read from
`POSTHOG_PERSONAL_DATA_PARAMS`, the query parameters the app reads, and
`disable_capture_url_hashes`, so the SDK stores and sends every ad click id it knows and every
listed parameter as `<masked>`, and no fragment.

**Evidence:** written at apply time, when the code exists.

#### Scenario: recording and autocapture

- **GIVEN** a key
- **WHEN** the client is initialised
- **THEN** session recording is disabled and autocapture is off
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "turns session recording and autocapture off"

#### Scenario: automatic exception capture

- **GIVEN** a key
- **WHEN** the client is initialised
- **THEN** unhandled errors and rejections are captured and console errors are not
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "captures unhandled errors but not console errors"

#### Scenario: every event is scrubbed

- **GIVEN** a key
- **WHEN** the client is initialised
- **THEN** its `before_send` runs the URL scrub and then the campaign scrub
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "runs the URL scrub and then the campaign scrub before every event"

#### Scenario: what the SDK stores is masked

- **GIVEN** a key
- **WHEN** the client is initialised
- **THEN** personal data properties are masked, with the app's query parameters, and URL fragments
  are not captured
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "masks personal data and drops URL fragments in what PostHog stores"

#### Scenario: a landing URL with a click id and a fragment

- **GIVEN** the real SDK initialised with the client's options on a landing URL carrying an ad
  click id and a fragment
- **WHEN** it captures an event
- **THEN** neither the click id nor the fragment is in a cookie or in web storage
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "stores no ad click id and no fragment of the landing URL"

#### Scenario: every consent mode

- **GIVEN** a key and each consent mode
- **WHEN** the client is initialised
- **THEN** recording, autocapture, dead clicks and console errors are off, unhandled errors and
  rejections are captured, and the URL scrub and then the campaign scrub are its `before_send`
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps the privacy defaults under every consent mode"

### Requirement: WEB-85 — An opt-in start with no recorded grant removes what PostHog stored

The web app SHALL, when its client module loads in the browser with a key in `opt-in` mode and no
grant recorded by the consent API, remove every value `posthog-js` keeps for that key: each local
and session storage key that starts with `ph_<key>_`, the consent key `__ph_opt_in_out_<key>`, and
the cookies of those names on the host and on every parent domain of it, so what a project stored
under `granted` before it switched to `opt-in` does not outlive the switch. It SHALL keep the key's
local and session storage when a grant is recorded and in every other mode, where WEB-99 expires
its cookies, keep every value of another key or of the app, and throw nothing when the browser
blocks site data.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a switch from `granted`

- **GIVEN** a key, the consent mode `opt-in`, no recorded grant, the values `posthog-js` keeps for
  that key in a cookie and in local and session storage, and values of another key and of the app
- **WHEN** the client module loads in the browser
- **THEN** the values of that key are gone and the others stay
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "removes what PostHog stored before at an opt-in start with no grant"

#### Scenario: a recorded grant

- **GIVEN** a key, the consent mode `opt-in`, a recorded grant and the values `posthog-js` keeps
- **WHEN** the client module loads in the browser
- **THEN** its local and session storage stay, and its cookie is gone (WEB-99)
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps what PostHog stored in web storage at an opt-in start after a grant"

#### Scenario: a mode that asks no consent

- **GIVEN** a key, the consent mode `granted` and the values `posthog-js` keeps
- **WHEN** the client module loads in the browser
- **THEN** its local and session storage stay, and its cookie is gone (WEB-99)
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps what PostHog stored in web storage outside opt-in mode"

#### Scenario: a cookie on a parent domain

- **GIVEN** a page on a subdomain and the `posthog-js` cookie set on its parent domain
- **WHEN** the values of the key are removed
- **THEN** the cookie is gone
- **Test:** `apps/web/src/lib/posthog/__tests__/sdkStorage.adapter.test.ts` › "expires the cookie PostHog set on a parent domain"

#### Scenario: blocked site data

- **GIVEN** a browser that throws on reading its local and session storage
- **WHEN** the values of the key are removed
- **THEN** nothing throws
- **Test:** `apps/web/src/lib/posthog/__tests__/sdkStorage.adapter.test.ts` › "throws nothing when the browser blocks site data"
