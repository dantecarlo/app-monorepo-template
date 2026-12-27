import '@/lib/i18n/intlPolyfill.config'

import {
  DEFAULT_LANGUAGE,
  FALLBACK_LANGUAGE,
  RESOURCES,
  SUPPORTED_LANGUAGES,
  type SupportedLanguageType
} from '@app/i18n'
import { getLocales } from 'expo-localization'
import i18n from 'i18next'
import ICU from 'i18next-icu'
import { initReactI18next } from 'react-i18next'

import {
  I18N_COMPATIBILITY_JSON,
  LANGUAGE_STORAGE_KEY,
  LANGUAGE_TAG_SEPARATOR
} from '@/lib/i18n/i18n.constant'
import type {
  IGetSafeLanguageParams,
  ISetLanguageParams
} from '@/lib/i18n/i18n.type'
import { keyValueStorage } from '@/lib/storage'

export const getSafeLanguage = ({
  tag
}: IGetSafeLanguageParams): SupportedLanguageType => {
  if (!tag) return DEFAULT_LANGUAGE
  const code = tag
    .split(LANGUAGE_TAG_SEPARATOR)[0]
    .toLowerCase() as SupportedLanguageType
  return (SUPPORTED_LANGUAGES as ReadonlyArray<string>).includes(code)
    ? (code as SupportedLanguageType)
    : DEFAULT_LANGUAGE
}

export const setLanguage = async ({
  language
}: ISetLanguageParams): Promise<void> => {
  await keyValueStorage.setItem({
    key: LANGUAGE_STORAGE_KEY,
    value: language
  })
  await i18n.changeLanguage(language)
}

const resolveInitialLanguage =
  async (): Promise<SupportedLanguageType> => {
    try {
      const stored = await keyValueStorage.getItem({
        key: LANGUAGE_STORAGE_KEY
      })
      if (
        stored &&
        (SUPPORTED_LANGUAGES as ReadonlyArray<string>).includes(stored)
      ) {
        return stored as SupportedLanguageType
      }
    } catch {
      // The device storage is unavailable — fall through to device locale
    }
    const locales = getLocales()
    const deviceTag = locales[0]?.languageCode ?? null
    return getSafeLanguage({ tag: deviceTag })
  }

resolveInitialLanguage().then((lng) => {
  i18n
    .use(ICU)
    .use(initReactI18next)
    .init({
      compatibilityJSON: I18N_COMPATIBILITY_JSON,
      fallbackLng: FALLBACK_LANGUAGE,
      interpolation: { escapeValue: false },
      lng,
      resources: RESOURCES
    })
})

export default i18n
