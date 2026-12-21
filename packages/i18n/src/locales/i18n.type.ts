import type defaultTranslation from '#src/locales/en.json'
import type {
  LANGUAGE,
  SUPPORTED_LANGUAGES
} from '#src/locales/i18n.constant'

export type LanguageEnumType = (typeof LANGUAGE)[keyof typeof LANGUAGE]

export type SupportedLanguageType = (typeof SUPPORTED_LANGUAGES)[number]

// The shape of the English catalog, the catalog of DEFAULT_LANGUAGE and of
// FALLBACK_LANGUAGE: English is written first and every lookup falls back to
// it, so its keys are the complete set every other catalog must hold.
export type TranslationKeysType = typeof defaultTranslation

export interface ILocaleResources {
  translation: TranslationKeysType
}
