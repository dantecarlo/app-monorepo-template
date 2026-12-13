// ---------------------------------------------------------------------------
// The cases of local/single-object-params (harness/lint-rules LINT-09), run
// by ./index.test.mjs through `registerSingleObjectParamsCases`.
// ---------------------------------------------------------------------------

import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import localRules from './index.mjs'

const RULE = 'single-object-params'

const positional = ({ names }) => ({ data: { names }, messageId: 'positional' })

export const registerSingleObjectParamsCases = () =>
  new RuleTester({
    languageOptions: {
      ecmaVersion: 'latest',
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
      sourceType: 'module'
    }
  }).run(RULE, localRules.rules[RULE], {
    invalid: [
      {
        code: 'export const total = (a: number, b: number) => a + b\nexport const double = (value: number) => value * 2',
        errors: [positional({ names: 'a, b' }), positional({ names: 'value' })],
        name: 'a positional parameter is refused, one alone included'
      },
      {
        code: 'export const rows = build({ toRow: (item) => item })',
        errors: [positional({ names: 'item' })],
        name: 'a callback handed to a call of ours is refused'
      },
      {
        code: 'const toRow = (item) => item\nexport const first = toRow(ITEMS[0])\nexport const rows = ITEMS.map(toRow)',
        errors: [positional({ names: 'item' })],
        name: 'a name called directly anywhere takes one object'
      }
    ],
    valid: [
      {
        code: [
          'items.map((item, index) => item + index)',
          'text.replace(PATTERN, (match) => match.toUpperCase())',
          'rows.toSorted((left, right) => left - right)',
          "test.each(ROWS)('%s', (name, value) => use({ name, value }))",
          "emitter.on('data', (chunk) => use({ chunk }))",
          'new Promise((resolve, reject) => wire({ reject, resolve }))',
          "test('a test', (context) => use({ context }))"
        ].join('\n'),
        name: 'a callback whose shape its callee dictates passes'
      },
      {
        code: 'export const Search = () => <TextInput onChangeText={(text) => setQuery({ text })} />',
        filename: 'apps/mobile/src/screens/Search/Search.screen.tsx',
        name: 'a function that is a JSX attribute value passes'
      },
      {
        code: [
          "import { createServerClient, type CookieMethodsServer } from '@supabase/ssr'",
          'export const cookies: CookieMethodsServer = { getAll: () => [], setAll: (items) => store({ items }) }',
          'export const client = createServerClient(URL, KEY, { cookies: { setAll: (items) => store({ items }) } })'
        ].join('\n'),
        name: 'a function typed by or handed to a package export passes'
      },
      {
        code: [
          "/** @type {import('eslint').Rule.RuleModule} */",
          'export const rule = {',
          '  create(context) {',
          '    return { Program: (node) => context.report({ messageId: "a", node }) }',
          '  }',
          '}'
        ].join('\n'),
        name: 'a rule module typed by its package type passes'
      },
      {
        code: 'const toRow = (item, index) => ({ index, item })\nexport const rows = ITEMS.map(toRow)',
        name: 'a name used only where its caller dictates passes'
      },
      {
        code: 'export const a = ({ value }) => value\nexport const b = ({ value } = {}) => value\nexport const c = () => 1',
        name: 'one object, with or without a default, passes'
      }
    ]
  })
