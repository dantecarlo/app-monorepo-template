import { describe, expect, test } from 'vitest'

import { THEME_VARS } from '@/themeVars.constant'
import { SHARED_COLORS, THEME, THEMES } from '@/tokens.constant'

const kebab = (key: string) =>
  key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

type LeafType = [string[], string]

const leaves = (value: unknown, path: string[] = []): LeafType[] =>
  value !== null && typeof value === 'object'
    ? Object.entries(value).flatMap(([key, child]) =>
        leaves(child, [...path, key])
      )
    : [[path, String(value)]]

const isShared = (path: string[]) =>
  path.length === 1 && Object.hasOwn(SHARED_COLORS, path[0])

describe('theme variables', () => {
  test('maps every themed colour of each theme to its --c- variable', () => {
    Object.values(THEME).forEach((theme) => {
      expect(THEME_VARS[theme]).toEqual(
        Object.fromEntries(
          leaves(THEMES[theme])
            .filter(([path]) => !isShared(path))
            .map(([path, value]) => [
              `--c-${path.map(kebab).join('-')}`,
              value
            ])
        )
      )
    })
  })

  test('carries no shared colour', () => {
    Object.values(THEME).forEach((theme) => {
      Object.keys(SHARED_COLORS).forEach((key) => {
        expect(Object.keys(THEME_VARS[theme])).not.toContain(
          `--c-${kebab(key)}`
        )
      })
    })
  })
})
