import { DEFAULT_LANGUAGE, resources } from '@app/i18n'

import { AppI18nProvider } from '@/lib/i18n/AppI18nProvider.provider'
import type { AppMessagesType } from '@/lib/i18n/AppI18nProvider.type'
import type {
  IMergeCopyParams,
  IRenderWithIntlParams,
  IWithCopyParams
} from '@/test/intl.type'
import { render } from '@/test/test.helper'

const mergeCopy = ({
  base,
  copy
}: IMergeCopyParams): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(base).map(([name, value]) => {
      const override = copy[name]
      if (override === undefined) return [name, value]
      return [
        name,
        typeof value === 'string'
          ? override
          : mergeCopy({
              base: value as Record<string, unknown>,
              copy: override as Record<string, unknown>
            })
      ]
    })
  )

/**
 * The locale's catalog with some of its messages replaced: a test that
 * asserts its own copy keeps every other message of the real catalog.
 */
export const withCopy = ({
  copy,
  locale = DEFAULT_LANGUAGE
}: IWithCopyParams): AppMessagesType =>
  mergeCopy({
    base: resources[locale].translation as unknown as Record<
      string,
      unknown
    >,
    copy: copy as Record<string, unknown>
  }) as unknown as AppMessagesType

/**
 * Renders a block inside the translation context the client providers give
 * it, with the real catalog of the language: a test reads the copy a reader
 * of that language sees.
 */
export const renderWithIntl = ({
  locale = DEFAULT_LANGUAGE,
  messages = resources[locale].translation,
  ui
}: IRenderWithIntlParams) =>
  render(
    <AppI18nProvider locale={locale} messages={messages}>
      {ui}
    </AppI18nProvider>
  )
