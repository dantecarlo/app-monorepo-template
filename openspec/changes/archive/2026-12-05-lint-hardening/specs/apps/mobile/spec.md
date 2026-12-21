# Delta: apps/mobile

> **Change:** `2026-12-05-lint-hardening`

The record of the sampled screens gains the text fields. The test double of `TextInput` rendered
nothing, so no test could read a field; it renders an input now. The placeholders, and the search
field's name, always reached the app. The name of the email and password fields is new: the block
names its input by its visible label, so a screen reader announces it.

## MODIFIED Requirements

### Requirement: MOBILE-59 — The sampled screens keep their messages in both languages

The mobile app SHALL render the sign-in screen, the items dashboard with items and the error,
empty, confirmation and offline blocks with the catalog messages, in the order and with the
values, that the record in `apps/mobile/src/test/__tests__/i18n.helper.test.tsx` holds for each
language, and each of those messages SHALL show the copy its language's catalog holds. The record
was taken at `571d25b`. It holds every visible text, accessible label and placeholder, those of the
text fields included: the email and password fields are named by their visible label, and the
dashboard's search field by its own.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the messages behind the text

- **GIVEN** a catalog whose every message is its own key, in English and in Spanish
- **WHEN** each sample renders with it
- **THEN** its visible text, accessible labels and placeholders equal the record for that language
- **Test:** `apps/mobile/src/test/__tests__/i18n.helper.test.tsx` › "every sample shows the messages it showed at the base, in both languages"

#### Scenario: the copy of each language

- **GIVEN** the real English and Spanish catalogs
- **WHEN** each sample renders with one of them
- **THEN** its visible text, accessible labels and placeholders are the record with every message
  in that catalog's copy
- **Test:** `apps/mobile/src/test/__tests__/i18n.helper.test.tsx` › "every sample shows the copy its catalog holds, in both languages"
