import type { InitOptions } from 'i18next'

export const LANGUAGE_STORAGE_KEY = 'app.language'

// The separator between a language tag's subtags: en-US.
export const LANGUAGE_TAG_SEPARATOR = '-'

// The JSON format of the catalogs, as i18next names it.
export const I18N_COMPATIBILITY_JSON =
  'v4' satisfies InitOptions['compatibilityJSON']
