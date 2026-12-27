import { LANGUAGE, RESOURCES } from '@app/i18n'
import { describe, expect, test, vi } from 'vitest'

vi.mock('@/lib/i18n/appTranslator.adapter', () => ({
  getAppLocale: async () => LANGUAGE.ES,
  getAppMessages: async () => RESOURCES[LANGUAGE.ES].translation
}))

vi.mock('@/lib/routing', async () =>
  (await import('@/test/routing.helper')).createRoutingDouble()
)

import { LocaleProviders } from '@/app/LocaleProviders'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { render, screen } from '@/test/test.helper'

const SPANISH = RESOURCES[LANGUAGE.ES].translation

describe('LocaleProviders', () => {
  test("hands the request's locale and messages to the client providers", async () => {
    render(await LocaleProviders({ children: <LanguageSwitcher /> }))

    expect(
      screen.getByRole('button', {
        name: SPANISH.auth.languageSwitcher.label
      })
    ).toHaveTextContent(LANGUAGE.ES)
  })
})
