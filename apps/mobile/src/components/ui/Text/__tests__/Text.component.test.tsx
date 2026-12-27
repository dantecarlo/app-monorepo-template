import { COLORS, FONT_FAMILY, FONT_SIZE, THEME, THEMES } from '@app/tokens'
import { createElement } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'

// Every prop the native text receives, kept as it renders through the
// stand-in, so a test reads what the block handed it. The Text block is the
// one wrapper of react-native's Text, so only its own test stands in for it.
const { nativeTextProps } = vi.hoisted(() => ({
  nativeTextProps: [] as Array<Record<string, unknown>>
}))

vi.mock('react-native', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-native')>()
  return {
    ...actual,
    Text: (props: Record<string, unknown>) => {
      nativeTextProps.push(props)
      return createElement(actual.Text, props)
    }
  }
})

import { Text } from '@/components/ui/Text/Text.component'
import { applyTheme } from '@/lib/theme/colorScheme.adapter'
import { host } from '@/test/hostNode.helper'
import { render, screen } from '@/test/test.helper'

const styleOf = ({ node }: { node: unknown }) =>
  JSON.parse(host({ node }).getAttribute('data-style') ?? '{}')

describe('Text', () => {
  afterEach(() => {
    applyTheme({ theme: THEME.DARK })
  })

  test("renders a variant's typography", () => {
    render(<Text variant="caption">Updated</Text>)

    expect(styleOf({ node: screen.getByText('Updated') })).toEqual({
      color: COLORS.text.tertiary,
      fontFamily: `${FONT_FAMILY.body}_400Regular`,
      fontSize: FONT_SIZE.caption.size,
      lineHeight: FONT_SIZE.caption.lineHeight
    })
  })

  test('lays a style over the variant, and renders no variant by default', () => {
    render(
      <>
        <Text style={{ marginTop: 4 }} variant="title">
          Items
        </Text>
        <Text style={{ color: COLORS.accentInk }}>A</Text>
      </>
    )

    expect(styleOf({ node: screen.getByText('Items') })).toEqual({
      color: COLORS.text.primary,
      fontFamily: `${FONT_FAMILY.display}_600SemiBold`,
      fontSize: FONT_SIZE.title.size,
      lineHeight: FONT_SIZE.title.lineHeight,
      marginTop: 4
    })
    expect(styleOf({ node: screen.getByText('A') })).toEqual({
      color: COLORS.accentInk
    })
  })

  test("paints a variant in the active theme's colour", () => {
    applyTheme({ theme: THEME.LIGHT })
    render(<Text variant="caption">Updated</Text>)

    expect(styleOf({ node: screen.getByText('Updated') })).toEqual({
      color: THEMES.light.text.tertiary,
      fontFamily: `${FONT_FAMILY.body}_400Regular`,
      fontSize: FONT_SIZE.caption.size,
      lineHeight: FONT_SIZE.caption.lineHeight
    })
  })

  test('hands its accessibility role to the native text', () => {
    render(
      <>
        <Text accessibilityRole="header" variant="title">
          Items
        </Text>
        <Text>Updated</Text>
      </>
    )

    expect(screen.getByRole('header')).toBe(screen.getByText('Items'))
    expect(
      host({ node: screen.getByText('Updated') }).getAttribute('role')
    ).toBeNull()
  })

  test('hands the classes a block sets to the native text', () => {
    nativeTextProps.length = 0
    render(
      <>
        <Text className="font-bold text-accent-ink">Go</Text>
        <Text>Stop</Text>
      </>
    )

    const propsOf = ({ children }: { children: string }) =>
      nativeTextProps.find((props) => props['children'] === children)

    expect(propsOf({ children: 'Go' })?.['className']).toBe(
      'font-bold text-accent-ink'
    )
    expect(propsOf({ children: 'Stop' })?.['className']).toBeUndefined()
  })
})
