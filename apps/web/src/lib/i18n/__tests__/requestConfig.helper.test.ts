import { DEFAULT_LANGUAGE, LANGUAGE, RESOURCES } from '@app/i18n'
import { beforeEach, describe, expect, test, vi } from 'vitest'

const store = vi.hoisted(() => ({
  cookie: undefined as string | undefined
}))

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === 'NEXT_LOCALE' && store.cookie !== undefined
        ? { value: store.cookie }
        : undefined
  })
}))

import { I18N_TIME_ZONE } from '@/lib/i18n/i18n.constant'
import { resolveRequestConfig } from '@/lib/i18n/requestConfig.helper'

describe('resolveRequestConfig', () => {
  beforeEach(() => {
    store.cookie = undefined
  })

  test('takes the locale cookie over the routing locale', async () => {
    store.cookie = LANGUAGE.ES

    expect(
      await resolveRequestConfig({
        requestLocale: Promise.resolve(LANGUAGE.EN)
      })
    ).toEqual({
      locale: LANGUAGE.ES,
      messages: RESOURCES[LANGUAGE.ES].translation,
      timeZone: I18N_TIME_ZONE
    })
  })

  test('takes the routing locale when no cookie is set, else the default', async () => {
    expect(
      (
        await resolveRequestConfig({
          requestLocale: Promise.resolve(LANGUAGE.ES)
        })
      ).locale
    ).toBe(LANGUAGE.ES)
    expect(
      await resolveRequestConfig({ requestLocale: Promise.resolve('fr') })
    ).toEqual({
      locale: DEFAULT_LANGUAGE,
      messages: RESOURCES[DEFAULT_LANGUAGE].translation,
      timeZone: I18N_TIME_ZONE
    })
  })
})
