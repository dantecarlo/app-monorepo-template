# Delta: packages/i18n

> **Change:** `2026-12-05-lint-hardening`

The translator's `t` takes one object, as every function of the template does under LINT-09:
`t({ key, params })`. The owner decided it on 2026-12-13 at 11:29 (Q7 of the proposal). Only the
call shape changes: the keys, the values and `has` keep their meaning, and a new scenario holds
the shape. The entry point exports that object's type, ITranslateParams, with the others, so an
app's adapter can name it (I18N-10).

## MODIFIED Requirements

### Requirement: I18N-10 — The entry point exposes the language contract

The i18n package SHALL expose from its entry point LANGUAGE, SUPPORTED_LANGUAGES,
DEFAULT_LANGUAGE, FALLBACK_LANGUAGE, FORMATTING_LOCALE, RESOURCES and APP_NAME, and the types
ILocaleResources, LanguageEnumType, SupportedLanguageType, IAppTranslator, ITranslateParams,
TranslationKeyType and TranslationValuesType.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an app imports the package

- **GIVEN** an app that depends on the i18n package
- **WHEN** it imports from the package entry point
- **THEN** those constants and types are available
- **Test:** `packages/i18n/src/__tests__/index.test.ts` › "the entry point exposes the language contract and the translator types"

#### Scenario: the catalog shape stays inside the package

- **GIVEN** the entry point, read through the TypeScript checker
- **WHEN** its exported names are listed, types included
- **THEN** they are exactly those constants and types, and TranslationKeysType is not among them
- **Test:** `packages/i18n/src/__tests__/index.test.ts` › "the entry point exports no catalog shape, only the types above"

### Requirement: I18N-12 — One translator type for both apps

The i18n package SHALL define IAppTranslator, the translator both apps give their blocks, with no
translation runtime in it: `t({ key, params })` takes one object, ITranslateParams, and returns
the message of `key` in the active language with its ICU arguments filled from `params`;
`has(key)` tells whether the active catalog holds a string and narrows it to a key; and `locale`
is the active supported language. A key is TranslationKeyType, a dot-separated path to a leaf of
the English catalog, the catalog of the default language, so a path the catalog lacks and a
namespace are not keys; `params` is TranslationValuesType, the arguments by name, each a string
or a number, and may be left out.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a leaf of the English catalog

- **GIVEN** a dot-separated path to a leaf of the English catalog, a numeric segment included
- **WHEN** it is passed to `t` as its `key` or typed as TranslationKeyType
- **THEN** the type check accepts it
- **Test:** `packages/i18n/src/translator/__tests__/appTranslator.type.test.ts` › "a key is a dot-separated path to a leaf of the English catalog"

#### Scenario: one object

- **GIVEN** IAppTranslator's `t`
- **WHEN** its parameters are read
- **THEN** it takes one ITranslateParams, `{ key, params? }`, and no positional argument
- **Test:** `packages/i18n/src/translator/__tests__/appTranslator.type.test.ts` › "t takes one object, its key and its params"

#### Scenario: a namespace or an unknown path

- **GIVEN** the path of a namespace, which holds messages, and a path the catalog lacks
- **WHEN** either is passed to `t` as its `key`
- **THEN** the type check refuses it
- **Test:** `packages/i18n/src/translator/__tests__/appTranslator.type.test.ts` › "a namespace or a path the catalog lacks is not a key"

#### Scenario: a key that arrives as a string

- **GIVEN** a string, such as the message key of an AppError
- **WHEN** `has` returns true for it
- **THEN** the string is a TranslationKeyType inside that branch, and `t({ key })` accepts it
- **Test:** `packages/i18n/src/translator/__tests__/appTranslator.type.test.ts` › "has narrows a string to a key"
