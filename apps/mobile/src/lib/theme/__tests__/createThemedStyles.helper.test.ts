import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'

import { SHARED_COLORS, THEMES } from '@app/tokens'
import { describe, expect, test } from 'vitest'

import {
  createThemedStyles,
  createThemedValues
} from '@/lib/theme/createThemedStyles.helper'

const src = resolve(__dirname, '../../..')

// The folders whose files paint: the ui blocks, the containers beside them,
// and the screens' own components.
const PAINTING_ROOTS = ['components', 'screens']

const TESTS_FOLDER = '__tests__'

const SOURCE_FILE = /\.(ts|tsx)$/u

// A file that imports the static palette from the tokens.
const IMPORTS_STATIC_PALETTE =
  /import\s*\{[^}]*\bcolors\b[^}]*\}\s*from\s*'@app\/tokens'/u

const themedKeys = Object.keys(THEMES.dark).filter(
  (key) => !Object.hasOwn(SHARED_COLORS, key)
)

// `colors.<a themed key>`, or a direct read of one theme of the tokens.
const staticThemedRead = new RegExp(
  String.raw`\bcolors\.(${themedKeys.join('|')})\b|\bthemes\.(dark|light)\b`,
  'u'
)

const walk = ({ directory }: { directory: string }): string[] =>
  readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry)
    if (statSync(path).isDirectory()) {
      return entry === TESTS_FOLDER ? [] : walk({ directory: path })
    }
    return SOURCE_FILE.test(entry) ? [path] : []
  })

describe('createThemedStyles', () => {
  test('builds one style sheet per theme from its palette', () => {
    const styles = createThemedStyles({
      build: ({ palette }) => ({
        title: { color: palette.text.primary, marginTop: 4 }
      })
    })

    expect(styles.dark.title).toEqual({
      color: THEMES.dark.text.primary,
      marginTop: 4
    })
    expect(styles.light.title).toEqual({
      color: THEMES.light.text.primary,
      marginTop: 4
    })
  })

  test('builds one value per theme from its palette', () => {
    const values = createThemedValues({
      build: ({ palette }) => ({ dot: palette.success })
    })

    expect(values).toEqual({
      dark: { dot: THEMES.dark.success },
      light: { dot: THEMES.light.success }
    })
  })

  test('leaves no block reading a themed colour from the static dark palette', () => {
    const offenders = PAINTING_ROOTS.flatMap((root) =>
      walk({ directory: join(src, root) })
    )
      .filter((path) => {
        const text = readFileSync(path, 'utf8')
        return (
          IMPORTS_STATIC_PALETTE.test(text) && staticThemedRead.test(text)
        )
      })
      .map((path) => relative(src, path).split(sep).join('/'))

    expect(themedKeys.length).toBeGreaterThan(0)
    expect(offenders).toEqual([])
  })
})
