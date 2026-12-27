// ---------------------------------------------------------------------------
// The cases of the token a raw colour's message names (harness/literals
// LIT-22, ./colour-tokens.detect.mjs), run by ./index.test.mjs through
// `registerColourTokenCases`. Each case lints a style file against a planted
// token source, so the groups it reads are the case's own.
// ---------------------------------------------------------------------------

import { join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

import { RuleTester } from 'eslint'

import { USE_TOKEN_MESSAGE_ID } from './index.constant.mjs'
import localRules from './index.mjs'
import { LANGUAGE_OPTIONS } from './literal.cases.mjs'
import { CONSTANT_FILE } from './literal.constant.mjs'

const RULE = 'style-token-values'
const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))
const STYLE_FILE = 'apps/mobile/src/components/ui/Card/Card.style.ts'

// A token source: shared and brand groups exported, two themes unexported
// spreading the shared one, a shadow that repeats a colour, and a generated
// file that repeats a theme's value.
const TOKEN_SOURCE = {
  'packages/tokens/package.json': '{ "name": "@app/tokens" }',
  'packages/tokens/src/themeVars.constant.ts': [
    "export const THEME_VARS = { dark: { '--c-mist': '#654321' } } as const"
  ].join('\n'),
  'packages/tokens/src/tokens.constant.ts': [
    "export const SHARED_COLORS = { accent: '#FF6A1A', accentLight: '#FF8A3D' } as const",
    "export const BRAND_COLORS = { google: { blue: '#4285F4' } } as const",
    'const DARK_COLORS = {',
    '  ...SHARED_COLORS,',
    "  accentText: '#FF8A3D',",
    "  danger: '#EF4444',",
    "  knob: { on: '#FFFFFF' },",
    "  scrim: 'rgba(0,0,0,0.60)'",
    '} as const',
    'const LIGHT_COLORS = {',
    '  ...SHARED_COLORS,',
    "  accentText: '#C2410C',",
    "  danger: '#DC2626',",
    "  knob: { on: '#FFFFFF' }",
    '} as const',
    'export const THEMES = { dark: DARK_COLORS, light: LIGHT_COLORS } as const',
    "export const RN_SHADOWS = { glow: { shadowColor: '#123456' } } as const"
  ].join('\n'),
  'packages/tokens/src/tokens.type.ts': 'export type ThemeType = string'
}

const plantedSettings = {
  literals: {
    constantFilesIn: ({ folder, pattern = CONSTANT_FILE }) =>
      Object.keys(TOKEN_SOURCE)
        .filter((path) => posix.dirname(path) === folder)
        .map((path) => posix.basename(path))
        .filter((name) => pattern.test(name)),
    sources: TOKEN_SOURCE
  }
}

const NONE = 'no colour token holds it: add one to `packages/tokens/src`, then read it'

const TOKEN_PACKAGE = '@app/tokens'

const themed = ({ themes, utility }) =>
  `the \`${utility}\` colour (\`bg-${utility}\`, \`text-${utility}\`), which holds it in the ${themes}`

// harness/literals LIT-23: the suggestion of the one exported token, with
// its import from the token source's package.
const tokenSuggestion = ({ code, token, value }) => ({
  data: { name: token, specifier: TOKEN_PACKAGE },
  messageId: USE_TOKEN_MESSAGE_ID,
  output: code.replace(`'${value}'`, token)
})

const refused = ({ fix, name, token, value }) => {
  const code = `export const CARD = { color: '${value}' }`
  return {
    code,
    errors: [
      {
        message: `'${value}' is a raw colour: ${fix} (code-standards §22).`,
        suggestions: token
          ? [
              tokenSuggestion({
                code: `import { ${token.split('.')[0]} } from '${TOKEN_PACKAGE}'\n\n${code}`,
                token,
                value
              })
            ]
          : []
      }
    ],
    filename: join(REPO_ROOT, STYLE_FILE),
    name,
    settings: plantedSettings
  }
}

const colourTokenCases = {
  invalid: [
    refused({
      fix: 'read the token that holds it instead: `SHARED_COLORS.accent`',
      name: 'names a shared colour by its exported path',
      token: 'SHARED_COLORS.accent',
      value: '#FF6A1A'
    }),
    refused({
      fix: 'read the token that holds it instead: `BRAND_COLORS.google.blue`',
      name: 'names a brand colour by its exported path',
      token: 'BRAND_COLORS.google.blue',
      value: '#4285F4'
    }),
    refused({
      fix: `read the token that holds it instead: ${themed({ themes: 'dark theme', utility: 'danger' })}`,
      name: 'names a themed colour by its utility and the one theme that holds it',
      value: '#EF4444'
    }),
    refused({
      fix: `read the token that holds it instead: ${themed({ themes: 'dark and light themes', utility: 'knob-on' })}`,
      name: 'names a themed colour equal in both themes once, with both themes',
      value: '#FFFFFF'
    }),
    refused({
      fix: `read one of the tokens that hold it instead: \`SHARED_COLORS.accentLight\` or ${themed({ themes: 'dark theme', utility: 'accent-text' })}`,
      name: 'names both tokens when two hold the colour',
      value: '#FF8A3D'
    }),
    refused({
      fix: NONE,
      name: 'asks for a token when none holds the colour',
      value: '#ABCDEF'
    }),
    refused({
      fix: 'read the token that holds it instead: `SHARED_COLORS.accent`',
      name: 'compares colours without letter case',
      token: 'SHARED_COLORS.accent',
      value: '#ff6a1a'
    }),
    {
      code: [
        `import { COLORS } from '${TOKEN_PACKAGE}'`,
        "export const CARD = { color: '#FF6A1A', fill: COLORS.bg }"
      ].join('\n'),
      errors: [
        {
          message:
            "'#FF6A1A' is a raw colour: read the token that holds it instead: `SHARED_COLORS.accent` (code-standards §22).",
          suggestions: [
            tokenSuggestion({
              code: [
                `import { COLORS, SHARED_COLORS } from '${TOKEN_PACKAGE}'`,
                "export const CARD = { color: '#FF6A1A', fill: COLORS.bg }"
              ].join('\n'),
              token: 'SHARED_COLORS.accent',
              value: '#FF6A1A'
            })
          ]
        }
      ],
      filename: join(REPO_ROOT, STYLE_FILE),
      name: 'suggests the one token that holds the colour, into the import of its package',
      settings: plantedSettings
    },
    refused({
      fix: `read the token that holds it instead: ${themed({ themes: 'dark theme', utility: 'scrim' })}`,
      name: 'compares colours without spaces',
      value: 'rgba(0, 0, 0, 0.60)'
    }),
    {
      // A key that is no style property reads its string as classes; a
      // string that is one colour whole is judged whole, spaces and all.
      code: "export const S = { a: 'rgba(0, 0, 0, 0.60)' }",
      errors: [
        {
          message: `'rgba(0, 0, 0, 0.60)' is a raw colour: read the token that holds it instead: ${themed({ themes: 'dark theme', utility: 'scrim' })} (code-standards §22).`,
          suggestions: []
        }
      ],
      filename: join(REPO_ROOT, 'apps/mobile/src/components/ui/Button/Button.style.ts'),
      name: 'judges a colour with spaces whole where a style file reads classes',
      settings: plantedSettings
    },
    refused({
      fix: NONE,
      name: 'counts no value only a shadow repeats',
      value: '#123456'
    }),
    refused({
      fix: NONE,
      name: 'counts no value a generated file repeats',
      value: '#654321'
    })
  ],
  valid: []
}

export const registerColourTokenCases = () => {
  new RuleTester({ languageOptions: LANGUAGE_OPTIONS }).run(
    RULE,
    localRules.rules[RULE],
    colourTokenCases
  )
}
