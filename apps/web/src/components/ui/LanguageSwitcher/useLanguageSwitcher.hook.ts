'use client'

import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  type SupportedLanguageType
} from '@app/i18n'
import { useCallback } from 'react'

import type { IUseLanguageSwitcherResult } from '@/components/ui/LanguageSwitcher/LanguageSwitcher.type'
import { preferenceCookie } from '@/helpers/preferenceCookie.constant'
import {
  LOCALE_COOKIE_MAX_AGE_SECONDS,
  LOCALE_COOKIE_NAME
} from '@/lib/i18n/i18n.constant'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useAppRouter } from '@/lib/routing'

const toNextLanguage = ({
  current
}: {
  current: SupportedLanguageType
}): SupportedLanguageType => {
  const index = SUPPORTED_LANGUAGES.indexOf(current)
  if (index === -1) return DEFAULT_LANGUAGE
  const nextIndex = (index + 1) % SUPPORTED_LANGUAGES.length
  return SUPPORTED_LANGUAGES[nextIndex] ?? DEFAULT_LANGUAGE
}

// Cycles through SUPPORTED_LANGUAGES from the active locale, persists the
// choice in the NEXT_LOCALE cookie, and triggers a server refresh so the
// request config re-resolves the locale and messages, which
// LocaleProviders hands to the client providers.
export const useLanguageSwitcher = (): IUseLanguageSwitcherResult => {
  const router = useAppRouter()
  const { locale } = useAppTranslator()

  const cycleLanguage = useCallback(() => {
    const next = toNextLanguage({ current: locale })
    document.cookie = preferenceCookie({
      maxAgeSeconds: LOCALE_COOKIE_MAX_AGE_SECONDS,
      name: LOCALE_COOKIE_NAME,
      value: next
    })
    router.refresh()
  }, [locale, router])

  return { cycleLanguage, locale }
}
