# harness/analytics — living spec

> **Governs:** `docs/analytics.md`, `.claude/skills/product-analytics/SKILL.md`, `eslint-local-rules/analytics-property.detect.mjs`, `eslint-local-rules/analytics-property.constant.mjs`, `scripts/analytics-standard.test.mjs`
> **ID prefix:** `ANLY`
> **Derived from:** `docs/analytics.md`, `docs/decisions/0003-product-analytics-port.md`
> **Verified against the code:** 2026-12-19 at `f0409370`

## Purpose

The analytics unit of the harness holds the standard every product event follows: one document
that states it and lists every event of the closed list, the skill that applies it, and the two
lint rules that refuse a personal or misshapen property key at the call site. The port, its
closed vocabulary and its property shapes belong to packages/core; the seam and adapter of each
app belong to apps/web and apps/mobile.

## Requirements

### Requirement: ANLY-01 — One document holds the standard, and every event of the closed list is in it

`docs/analytics.md` SHALL state the analytics standard in these sections: the two tiers, naming,
origin, the enforcement ladder, privacy, volume, adding an event and querying. It SHALL name no
product, and it SHALL list every event of the closed union of `packages/core` with when it fires
and what it carries, so an event added to the union without its line fails a test.

**Evidence:** `docs/analytics.md:157`, `scripts/analytics-standard.test.mjs:22`

#### Scenario: the template's events

- **GIVEN** the closed union and `docs/analytics.md` of the repository
- **WHEN** the standard's test runs
- **THEN** every event of the union has its line in the document, and every section is present
- **Test:** `scripts/analytics-standard.test.mjs` › "every event of the closed list is listed in docs/analytics.md"

#### Scenario: an event added without its line

- **GIVEN** a union that holds an event the document does not list
- **WHEN** the standard's test runs
- **THEN** it fails and names the event
- **Test:** `scripts/analytics-standard.test.mjs` › "an event of the closed list missing from the document is named"

### Requirement: ANLY-02 — One skill applies the standard, and the Router routes it

The `product-analytics` skill SHALL be the procedure for adding or changing a product event: the
tier, the name in the closed list, its property shape, the call through the port, its line in
`docs/analytics.md` and the volume projection when the standard asks for one. `AGENTS.md` SHALL
route to it in a Router row whose "Validated by" cell names `lint`.

**Evidence:** `.claude/skills/product-analytics/SKILL.md:2`, `AGENTS.md:509`

#### Scenario: the Router row

- **GIVEN** the skills of the repository and the Router of `AGENTS.md`
- **WHEN** `pnpm verify:router-coverage` runs
- **THEN** it finds `product-analytics` routed and exits 0
- **Test:** Not covered — the gate `verify:router-coverage` checks it on every run of
  `pnpm validate`; it has no case of its own for this skill

### Requirement: ANLY-03 — A track property that is personal data fails lint, read from the one PII list

The rule `local/no-analytics-pii-property` SHALL refuse a `track` call whose literal property key
is in `PII_KEYS` of `packages/core`, normalised as `scrubPII` normalises it, or ends in `amount`.
It SHALL read the list from its source file when it loads, never from a copy, and a list it
cannot read SHALL fail the rule's load rather than pass every key.

**Evidence:** `eslint-local-rules/analytics-property.detect.mjs:61`, `eslint-local-rules/analytics-property.detect.mjs:72`, `eslint-local-rules/rule-sets.constant.mjs:667`

#### Scenario: a personal-data key

- **GIVEN** `analytics.track({ event, properties: { email: value } })`
- **WHEN** ESLint runs
- **THEN** `local/no-analytics-pii-property` reports `email`
- **Test:** `eslint-local-rules/analytics-property.cases.mjs` › "no-analytics-pii-property refuses a key of the PII list"

#### Scenario: a raw amount

- **GIVEN** a `track` call whose properties hold `total_amount`
- **WHEN** ESLint runs
- **THEN** the rule reports it
- **Test:** `eslint-local-rules/analytics-property.cases.mjs` › "no-analytics-pii-property refuses a raw amount"

#### Scenario: the list changes

- **GIVEN** a key added to `PII_KEYS`
- **WHEN** the rule loads
- **THEN** it refuses that key with no edit of its own
- **Test:** `eslint-local-rules/analytics-property.cases.mjs` › "no-analytics-pii-property reads the keys from the PII list source"

### Requirement: ANLY-04 — A property key is snake_case and never an origin key

The rule `local/analytics-property-shape` SHALL refuse a `track` call whose literal property key
is not snake_case, or is one of the origin keys `surface`, `environment`, `distribution` and
`is_internal`, which each client registers once. A spread, a computed key and a properties object
passed as a value are not read; the core shapes and `pickTrackedProperties` hold those.

**Evidence:** `eslint-local-rules/analytics-property.detect.mjs:81`, `eslint-local-rules/analytics-property.detect.mjs:83`, `eslint-local-rules/rule-sets.constant.mjs:666`

#### Scenario: a key that is not snake_case

- **GIVEN** a `track` call whose properties hold `screenName`
- **WHEN** ESLint runs
- **THEN** `local/analytics-property-shape` reports it
- **Test:** `eslint-local-rules/analytics-property.cases.mjs` › "analytics-property-shape refuses a key that is not snake_case"

#### Scenario: a call that sets an origin key

- **GIVEN** a `track` call whose properties hold `environment`
- **WHEN** ESLint runs
- **THEN** the rule reports it
- **Test:** `eslint-local-rules/analytics-property.cases.mjs` › "analytics-property-shape refuses an origin key"
