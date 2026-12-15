import { createRequire } from 'node:module'

import { describe, expect, test } from 'vitest'

import { THEME_VARS } from '@/themeVars.constant'
import {
  FONT_FALLBACK,
  FONT_FAMILY,
  FONT_SIZE,
  GLYPH_SIZE,
  INSET,
  LAYOUT_WIDTH,
  RADIUS,
  SHADOWS,
  SHARED_COLORS,
  SPACING,
  THEMES
} from '@/tokens.constant'

// The preset is CommonJS, which a TypeScript module cannot import; both apps
// load it with require(), as this test does.
const { theme } = createRequire(import.meta.url)('../tailwind-preset.cjs')
const { extend } = theme

const px = ({ value }: { value: number }) => `${value}px`
const rem = ({ value }: { value: number }) => `${value}rem`
const kebab = ({ key }: { key: string }) =>
  key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

// Tailwind's own flattening of a colour palette: a nested key joins its
// parent with a dash, and DEFAULT names the parent itself.
const flattenColors = ({
  palette,
  prefix = ''
}: {
  palette: Record<string, unknown>
  prefix?: string
}): [string, string][] =>
  Object.entries(palette).flatMap(([key, value]) => {
    const name =
      key === 'DEFAULT' ? prefix : prefix ? `${prefix}-${key}` : key
    return typeof value === 'object' && value !== null
      ? flattenColors({
          palette: value as Record<string, unknown>,
          prefix: name
        })
      : [[name, String(value)]]
  })

const leaves = ({
  path = [],
  value
}: {
  path?: string[]
  value: unknown
}): [string[], string][] =>
  value !== null && typeof value === 'object'
    ? Object.entries(value).flatMap(([key, child]) =>
        leaves({ path: [...path, key], value: child })
      )
    : [[path, String(value)]]

const mapValues = ({
  format,
  scale
}: {
  format: ({ value }: { value: number }) => string
  scale: Record<string, number>
}) =>
  Object.fromEntries(
    Object.entries(scale).map(([key, value]) => [
      kebab({ key }),
      format({ value })
    ])
  )

const VARIABLE_READ = /^var\((--c-[\w-]+)\)$/u

// A preset colour as a theme paints it: a var() read resolves through that
// theme's variables, a literal stays itself.
const resolveVariable = ({
  value,
  variables
}: {
  value: string
  variables: Record<string, string>
}) => {
  const read = VARIABLE_READ.exec(value)
  return read ? variables[read[1]] : value
}

const isShared = ({ path }: { path: string[] }) =>
  path.length === 1 && Object.hasOwn(SHARED_COLORS, path[0])

// Every colour of the dark theme that the themes do not share, by name.
const themedColours = () =>
  leaves({ value: THEMES.dark })
    .filter(([path]) => !isShared({ path }))
    .map(([path, value]) => [
      path.map((key) => kebab({ key })).join('-'),
      value
    ])

describe('tailwind preset', () => {
  test('the preset carries every scale token as a CSS length', () => {
    expect(extend.spacing).toEqual({
      ...mapValues({ format: px, scale: SPACING }),
      ...mapValues({ format: px, scale: INSET })
    })
    expect(extend.borderRadius).toEqual(
      mapValues({ format: px, scale: RADIUS })
    )
    expect(extend.maxWidth).toEqual(
      mapValues({ format: rem, scale: LAYOUT_WIDTH })
    )
    expect(extend.fontSize).toEqual({
      ...Object.fromEntries(
        Object.entries(FONT_SIZE).map(([key, { lineHeight, size }]) => [
          kebab({ key }),
          [px({ value: size }), { lineHeight: px({ value: lineHeight }) }]
        ])
      ),
      ...mapValues({ format: px, scale: GLYPH_SIZE })
    })
  })

  test('the preset reads every themed colour from its --c- variable, declared in both themes', () => {
    const presetColours = Object.fromEntries(
      flattenColors({ palette: extend.colors })
    )

    themedColours().forEach(([name]) => {
      const variable = `--c-${name}`
      expect(presetColours[name]).toBe(`var(${variable})`)
      expect(THEME_VARS.dark).toHaveProperty(variable)
      expect(THEME_VARS.light).toHaveProperty(variable)
    })
  })

  test("the preset resolves to the dark theme's colours under the dark variables", () => {
    const resolved = Object.fromEntries(
      flattenColors({ palette: extend.colors }).map(([name, value]) => [
        name,
        resolveVariable({ value, variables: THEME_VARS.dark })
      ])
    )

    expect(resolved).toEqual(
      Object.fromEntries(
        leaves({ value: THEMES.dark }).map(([path, value]) => [
          path.map((key) => kebab({ key })).join('-'),
          value
        ])
      )
    )
  })

  test('the preset writes every shared colour as a literal', () => {
    const presetColours = Object.fromEntries(
      flattenColors({ palette: extend.colors })
    )

    Object.entries(SHARED_COLORS).forEach(([key, value]) => {
      expect(presetColours[kebab({ key })]).toBe(value)
    })
  })

  test('the preset writes each font family before its fallback', () => {
    expect(extend.fontFamily).toEqual(
      Object.fromEntries(
        Object.entries(FONT_FAMILY).map(([key, family]) => [
          kebab({ key }),
          [family, FONT_FALLBACK]
        ])
      )
    )
  })

  test('the preset carries every shadow of the source', () => {
    expect(extend.boxShadow).toEqual(
      Object.fromEntries(
        Object.entries(SHADOWS).map(([key, value]) => [
          kebab({ key }),
          value
        ])
      )
    )
  })
})
