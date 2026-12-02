# Delta: apps/web

> **Change:** `2026-12-02-web-capture-privacy`

## ADDED Requirements

### Requirement: WEB-87 — A campaign label leaves only as a label, and an ad click id never leaves

The web app SHALL run, before PostHog sends an event and after the URL scrub, a hook that keeps a
`utm_source`, `utm_medium`, `utm_campaign`, `utm_content` or `utm_term` property only while its
value is a string of lowercase letters, digits, `_` and `-` of at most 64 characters, and drops
every other `utm_` key and every ad click id posthog-js saves from the landing URL. The rule SHALL
apply to a key under its own name and under the `$initial_` and `$session_entry_` copies
posthog-js writes, on the event's properties, `$set` and `$set_once`, and it SHALL keep every
other property and an event an earlier hook dropped.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a label-shaped campaign

- **GIVEN** an event whose `utm_source` is `newsletter` and whose `$initial_utm_campaign` is `black_friday-2026`
- **WHEN** the event is scrubbed
- **THEN** both leave as they are
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCampaignParams.helper.test.ts` › "keeps a utm label whose value is a campaign label"

#### Scenario: a label that carries something else

- **GIVEN** a `utm_term` that holds an email, a `utm_content` with an uppercase letter and a `utm_campaign` of 65 characters
- **WHEN** the event is scrubbed
- **THEN** each of them is dropped
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCampaignParams.helper.test.ts` › "drops a utm label whose value is not a campaign label"

#### Scenario: an ad click id and another utm key

- **GIVEN** an event and its person holding `gclid`, `$session_entry_fbclid`, `$initial_msclkid` and `utm_id`
- **WHEN** the event is scrubbed
- **THEN** none of them leaves, and every other property is kept
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCampaignParams.helper.test.ts` › "drops every ad click id and every other utm key, under each prefix"

#### Scenario: a dropped event

- **GIVEN** an event an earlier hook dropped
- **WHEN** it is scrubbed
- **THEN** it stays dropped
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCampaignParams.helper.test.ts` › "passes a dropped event through as dropped"

### Requirement: WEB-88 — An e2e build sends nothing to PostHog

The web app SHALL hold no PostHog client in a build made with `NEXT_PUBLIC_E2E_BUILD` set to `1`,
whatever key it reads, so a local end-to-end run reaches no PostHog project. The root script
`build:e2e` SHALL make that build, and the end-to-end guide SHALL build with it.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an e2e build with a key

- **GIVEN** a build with a PostHog key and `NEXT_PUBLIC_E2E_BUILD=1`
- **WHEN** the client module loads in the browser
- **THEN** PostHog is not available and the client never loads the SDK
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "an e2e build holds no PostHog client, whatever key it reads"

#### Scenario: any other build

- **GIVEN** a build with a PostHog key and no e2e marker
- **WHEN** the client module loads in the browser
- **THEN** PostHog is available
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "a build with a key and no e2e marker holds a PostHog client"

## MODIFIED Requirements

### Requirement: WEB-51 — The PostHog client starts with privacy defaults

The web app SHALL initialise PostHog, under every consent mode, with session recording off, DOM
autocapture off (form inputs included), console errors off, unhandled errors and rejections
captured, and as its `before_send` the URL scrub and then the campaign scrub.

**Evidence:** `apps/web/src/lib/posthog/posthogClient.adapter.ts:49-72`, `apps/web/src/lib/posthog/posthogClient.constant.ts:15-19`, `apps/web/src/lib/posthog/posthogClient.constant.ts:40-47`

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

#### Scenario: every consent mode

- **GIVEN** a key and each consent mode
- **WHEN** the client is initialised
- **THEN** recording, autocapture, dead clicks and console errors are off, unhandled errors and
  rejections are captured, and the URL scrub and then the campaign scrub are its `before_send`
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps the privacy defaults under every consent mode"

### Requirement: WEB-52 — Every URL leaves without its query, its fragment and a secret path segment

The web app SHALL drop, before PostHog sends an event, the query string and the fragment of every
URL, path and referrer property of the event and of the person, at any depth of their objects and
lists, and of every page URL that keys heatmap data, merging the points of two URLs that scrub to
the same key. A URL, path or referrer property SHALL be a key that ends in `url`, `referrer` or
`pathname`, whatever its case and prefix. It SHALL also replace with
`:redacted` every segment of the path that reads as a secret: one that holds an `@` or `%40`, or
one whose percent-decoded text has 16 or more characters, holds a digit and is not a slug, either
a word slug, lowercase words and numbers of at most four digits joined by hyphens, or a slug of
short word parts, two or more parts joined by hyphens or underscores, each of at most 11
characters and each lowercase letters, digits, or one run of letters and one of digits, with one
part at least a word of three or more letters; a part with an uppercase letter, or with letters and
digits interleaved, refuses that slug. It SHALL keep the scheme and the host of a URL, and every
other segment in its encoded form, so a route keeps its shape.

**Evidence:** `apps/web/src/lib/posthog/scrubCaptureUrls.helper.ts:27-147`, `apps/web/src/lib/posthog/scrubCaptureUrls.constant.ts:4-51`

#### Scenario: a page URL with a token

- **GIVEN** a URL with a query and a fragment that carry a token
- **WHEN** it is scrubbed
- **THEN** both are gone and the rest of the URL is kept
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "drops the query and the fragment of a page URL"

#### Scenario: a secret in a path segment

- **GIVEN** URLs and paths whose segments hold a reset token, an invite id, a hex token, a card
  number and an email, plain and percent-encoded
- **WHEN** they are scrubbed
- **THEN** each of those segments reads `:redacted`, and the host and the other segments are kept
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "replaces a path segment that reads as a secret"

#### Scenario: route names, slugs and short ids

- **GIVEN** paths of route names, a long word slug with a year, a numeric id and a short id, and a
  host that holds digits
- **WHEN** they are scrubbed
- **THEN** they are kept as they are
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "keeps route names, word slugs and short ids in the path"

#### Scenario: an encoded segment

- **GIVEN** segments that hold accented or other non-ASCII words, percent-encoded, and an encoded token
- **WHEN** they are scrubbed
- **THEN** the words are kept in their encoded form, and the token reads `:redacted`
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "reads a percent-encoded segment by its decoded text"

#### Scenario: a slug of short parts

- **GIVEN** lowercase slugs whose short parts are words, numbers or a run of each, joined by hyphens or underscores, an encoded accented word, a UUID and a card number joined by hyphens
- **WHEN** they are scrubbed
- **THEN** the slugs are kept, and the UUID and the card number read `:redacted`
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "keeps a slug of short parts that mix letters and digits"

#### Scenario: a token shaped as a slug

- **GIVEN** a nanoid, keys grouped with hyphens in mixed case or in upper case, lowercase hex groups,
  groups of interleaved letters and digits, and a slug in mixed case
- **WHEN** they are scrubbed
- **THEN** each reads `:redacted`
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "redacts a token shaped as a slug of short parts"

#### Scenario: an event and its person

- **GIVEN** an event whose properties, `$set` and `$set_once` hold URLs, paths and referrers
- **WHEN** the event is scrubbed
- **THEN** each of them leaves without its query and its fragment
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "scrubs every URL property of an event and of its person"

#### Scenario: a URL inside an object or a list

- **GIVEN** an event whose web vitals entry holds a `navigationURL` with a query, and whose list of
  objects holds a `redirect_url` with a token
- **WHEN** the event is scrubbed
- **THEN** both leave without their query, and the other values of those objects are kept
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "scrubs a URL key at any depth and whatever its case and prefix"

#### Scenario: heatmap data

- **GIVEN** heatmap points keyed by two URLs that differ only in their query
- **WHEN** the event is scrubbed
- **THEN** the points sit under one scrubbed URL
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "keys heatmap points by the scrubbed URL"

#### Scenario: other properties

- **GIVEN** properties that are not URL properties, one holding a URL string
- **WHEN** the event is scrubbed
- **THEN** they are untouched
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "leaves every other property untouched"

#### Scenario: a dropped event

- **GIVEN** an event an earlier hook dropped
- **WHEN** it is scrubbed
- **THEN** it stays dropped
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "passes a dropped event through as dropped"
