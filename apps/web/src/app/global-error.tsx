'use client'

import '@/app/globals.css'

import { RESOURCES } from '@app/i18n'
import { DEFAULT_THEME } from '@app/tokens'

import RouteError from '@/app/error'
import type { GlobalErrorPropsType } from '@/app/global-error.type'
import { LAYOUT } from '@/helpers/layout.style'
import { AppI18nProvider } from '@/lib/i18n/AppI18nProvider.provider'
import { useCookieLanguage } from '@/lib/i18n/useCookieLanguage.hook'

// Replaces the root layout when it crashes, so it renders its own document
// and translation provider, in the language the NEXT_LOCALE cookie names:
// no request config runs above it.
const GlobalError = ({
  error,
  reset,
  unstable_retry: retry
}: GlobalErrorPropsType) => {
  const locale = useCookieLanguage()

  return (
    <html data-theme={DEFAULT_THEME} lang={locale}>
      <body className={LAYOUT.FULL_HEIGHT}>
        <AppI18nProvider
          locale={locale}
          messages={RESOURCES[locale].translation}
        >
          <RouteError error={error} reset={reset} unstable_retry={retry} />
        </AppI18nProvider>
      </body>
    </html>
  )
}

export default GlobalError
