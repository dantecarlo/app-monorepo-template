import type { InfoTemplateSectionType } from '@app/ui-contracts'
import { InfoSectionKindEnum } from '@app/ui-contracts'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { renderHook } from '@/test/test.helper'

const { mockPush } = vi.hoisted(() => ({ mockPush: vi.fn() }))

vi.mock('@/lib/i18n/useAppTranslator.hook', () => ({
  useAppTranslator: () => ({ locale: 'en', t: (key: string) => key })
}))

vi.mock('@/lib/routing', async () =>
  (await import('@/test/routing.helper')).createRoutingDouble({
    router: { push: mockPush }
  })
)

import { useAbout } from '@/screens/About/hooks/useAbout.hook'

type LinksSectionType = Extract<
  InfoTemplateSectionType,
  { kind: InfoSectionKindEnum.LINKS }
>

const isLinks = (
  section: InfoTemplateSectionType
): section is LinksSectionType =>
  section.kind === InfoSectionKindEnum.LINKS

describe('useAbout', () => {
  beforeEach(() => {
    mockPush.mockClear()
  })

  test('fills the info template with rows, bullets and links', () => {
    const { result } = renderHook(() => useAbout())

    expect(result.current.sections.map((section) => section.kind)).toEqual(
      [
        InfoSectionKindEnum.ROWS,
        InfoSectionKindEnum.BULLETS,
        InfoSectionKindEnum.LINKS
      ]
    )
    expect(result.current.hero?.title).toBe('app.name')
    expect(result.current.footer?.meta).toBe('about.footerMeta')
  })

  test('leads home from its back control and its home link', () => {
    const { result } = renderHook(() => useAbout())
    const [home] = result.current.sections
      .filter(isLinks)
      .flatMap((section) => section.links)

    result.current.onBack?.()
    home?.onPress()
    expect(mockPush.mock.calls).toEqual([['/'], ['/']])
  })
})
