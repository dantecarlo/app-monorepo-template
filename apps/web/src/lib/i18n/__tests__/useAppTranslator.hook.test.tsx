import { LANGUAGE, RESOURCES } from '@app/i18n'
import type { ReactNode } from 'react'
import { describe, expect, test } from 'vitest'

import { AppI18nProvider } from '@/lib/i18n/AppI18nProvider.provider'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { renderHook } from '@/test/test.helper'

const SPANISH = RESOURCES[LANGUAGE.ES].translation

const SpanishProvider = ({ children }: { children: ReactNode }) => (
  <AppI18nProvider locale={LANGUAGE.ES} messages={SPANISH}>
    {children}
  </AppI18nProvider>
)

const renderTranslator = () =>
  renderHook(() => useAppTranslator(), { wrapper: SpanishProvider })

describe('useAppTranslator', () => {
  test('formats a message of the active catalog with its values', () => {
    const { result } = renderTranslator()

    expect(result.current.t({ key: 'items.dashboard.title' })).toBe(
      SPANISH.items.dashboard.title
    )
    expect(
      result.current.t({
        key: 'auth.logo.label',
        params: { name: 'Acme' }
      })
    ).toBe(SPANISH.auth.logo.label.replace('{name}', 'Acme'))
    expect(
      result.current.t({
        key: 'items.dashboard.listResults',
        params: { count: 3 }
      })
    ).toBe(SPANISH.items.dashboard.listResults.replace('{count}', '3'))
  })

  test('tells a key the active catalog holds from one it lacks', () => {
    const { result } = renderTranslator()

    expect(result.current.has('helper.error.network')).toBe(true)
    expect(result.current.has('helper.error.missing')).toBe(false)
    expect(result.current.has('helper.error')).toBe(false)
  })

  test('reports the active locale', () => {
    const { result } = renderTranslator()

    expect(result.current.locale).toBe(LANGUAGE.ES)
  })
})
