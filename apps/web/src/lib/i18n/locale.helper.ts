import { EMPTY_TEXT } from '@app/core'
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  type SupportedLanguageType
} from '@app/i18n'

import { LOCALE_COOKIE_PATTERN } from '@/lib/i18n/i18n.constant'
import type {
  IReadLocaleCookieParams,
  IToSupportedLanguageParams
} from '@/lib/i18n/locale.type'

/** A supported language stays as it is; anything else is the default. */
export const toSupportedLanguage = ({
  value
}: IToSupportedLanguageParams): SupportedLanguageType =>
  (SUPPORTED_LANGUAGES as ReadonlyArray<string>).includes(
    value ?? EMPTY_TEXT
  )
    ? (value as SupportedLanguageType)
    : DEFAULT_LANGUAGE

/** The supported language the locale cookie names, else the default. */
export const readLocaleCookie = ({
  cookie
}: IReadLocaleCookieParams): SupportedLanguageType =>
  toSupportedLanguage({ value: LOCALE_COOKIE_PATTERN.exec(cookie)?.[1] })
