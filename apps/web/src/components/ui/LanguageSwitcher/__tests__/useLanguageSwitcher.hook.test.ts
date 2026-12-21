import { LANGUAGE } from '@app/i18n'
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }))
const localeState: { current: string } = { current: LANGUAGE.EN }

vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({ locale: localeState.current })
}))

vi.mock('@/lib/routing', async () =>
  (await import('@/test/routing.helper')).createRoutingDouble({
    router: { refresh }
  })
)

import { useLanguageSwitcher } from '@/components/ui/LanguageSwitcher/useLanguageSwitcher.hook'

describe('useLanguageSwitcher', () => {
  beforeEach(() => {
    refresh.mockClear()
    document.cookie = ''
  })

  test('exposes the current locale', () => {
    localeState.current = LANGUAGE.ES
    const { result } = renderHook(() => useLanguageSwitcher())
    expect(result.current.locale).toBe(LANGUAGE.ES)
  })

  test('cycling from en advances to es and writes the cookie', () => {
    localeState.current = LANGUAGE.EN
    const { result } = renderHook(() => useLanguageSwitcher())
    act(() => result.current.cycleLanguage())
    expect(document.cookie).toContain(`NEXT_LOCALE=${LANGUAGE.ES}`)
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  test('cycling wraps from es back to en', () => {
    localeState.current = LANGUAGE.ES
    const { result } = renderHook(() => useLanguageSwitcher())
    act(() => result.current.cycleLanguage())
    expect(document.cookie).toContain(`NEXT_LOCALE=${LANGUAGE.EN}`)
  })
})
