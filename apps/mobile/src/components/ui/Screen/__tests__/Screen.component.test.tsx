import { ThemeEnum, themes } from '@app/tokens'
import { afterEach, describe, expect, test } from 'vitest'

import { Screen } from '@/components/ui/Screen/Screen.component'
import { applyTheme } from '@/lib/theme/colorScheme.adapter'
import { host } from '@/test/hostNode.helper'
import { render, screen } from '@/test/test.helper'

const styleOf = ({ node }: { node: unknown }) =>
  JSON.parse(host({ node }).getAttribute('data-style') ?? '{}')

const surfaceOf = ({ text }: { text: string }) =>
  host({ node: screen.getByText(text) }).parentElement

describe('Screen', () => {
  afterEach(() => {
    applyTheme({ theme: ThemeEnum.DARK })
  })

  test("paints the active theme's base background", () => {
    applyTheme({ theme: ThemeEnum.LIGHT })
    render(
      <>
        <Screen>
          <span>plain</span>
        </Screen>
        <Screen style={{ justifyContent: 'center' }}>
          <span>centred</span>
        </Screen>
      </>
    )

    expect(styleOf({ node: surfaceOf({ text: 'plain' }) })).toEqual({
      backgroundColor: themes.light.bg.base,
      flex: 1
    })
    expect(styleOf({ node: surfaceOf({ text: 'centred' }) })).toEqual({
      backgroundColor: themes.light.bg.base,
      flex: 1,
      justifyContent: 'center'
    })
  })

  test('pads the safe area only when asked', () => {
    render(
      <>
        <Screen safeArea>
          <span>inset</span>
        </Screen>
        <Screen>
          <span>flush</span>
        </Screen>
      </>
    )

    expect(styleOf({ node: surfaceOf({ text: 'inset' }) })).toEqual(
      expect.objectContaining({ paddingBottom: 0, paddingTop: 0 })
    )
    expect(
      styleOf({ node: surfaceOf({ text: 'flush' }) })
    ).not.toHaveProperty('paddingTop')
  })
})
