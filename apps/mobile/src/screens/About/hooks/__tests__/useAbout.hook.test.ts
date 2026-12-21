import { InfoSectionKindEnum } from '@app/ui-contracts'
import { describe, expect, test, vi } from 'vitest'

import { renderHook } from '@/test/test.helper'

vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    t: ({ key }: { key: string }) => key
  })
}))

import { useAbout } from '@/screens/About/hooks/useAbout.hook'

describe('useAbout (mobile)', () => {
  test('fills the info template with rows and bullets, and no way back', () => {
    const { result } = renderHook(() => useAbout())

    expect(result.current.sections.map((section) => section.kind)).toEqual(
      [InfoSectionKindEnum.ROWS, InfoSectionKindEnum.BULLETS]
    )
    expect(result.current.hero?.title).toBe('app.name')
    expect(result.current.footer?.meta).toBe('about.footerMeta')
    expect(result.current.onBack).toBeUndefined()
  })
})
