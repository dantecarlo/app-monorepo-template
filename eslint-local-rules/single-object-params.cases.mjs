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
        code: "import { runQuery } from '@app/core'\nexport const rows = runQuery({ query: (params) => params })",
        errors: [positional({ names: 'params' })],
        name: 'a callback handed to a call of a workspace package is refused'
      },
      {
        code: [
          "/** @type {import('./handler').HandlerType} */",
          'export const onEvent = (event) => event',
          "/** @type {import('#src/handler').HandlerType} */",
          'export const onOther = (other) => other',
          "/** @type {import('@app/core').HandlerType} */",
          'export const onCore = (core) => core'
        ].join('\n'),
        errors: [
          positional({ names: 'event' }),
          positional({ names: 'other' }),
          positional({ names: 'core' })
        ],
        name: 'a JSDoc type of our own, relative or of a workspace package, dictates nothing'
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
        code: [
          "import type { SupabaseClient } from '@supabase/supabase-js'",
          "import { fromBackendClient } from '#src/backendClient.adapter'",
          'export const watch = ({ backend, onChange }) => {',
          '  const client: SupabaseClient = fromBackendClient({ client: backend })',
          '  return client.auth.onAuthStateChange((event, session) => onChange({ event, session }))',
          '}'
        ].join('\n'),
        filename: 'packages/supabase/src/supabaseAuth.adapter.ts',
        name: 'a callback handed to a call on a package-typed binding passes'
      },
      {
        code: 'const toRow = (item, index) => ({ index, item })\nexport const rows = ITEMS.map(toRow)',
        name: 'a name used only where its caller dictates passes'
      },
      {
        code: 'export const a = ({ value }) => value\nexport const b = ({ value } = {}) => value\nexport const c = () => 1',
        name: 'one object, with or without a default, passes'
      },
      {
        code: 'export const isLocale = (value: string): value is LocaleType => LOCALES.includes(value)',
        name: 'a type predicate keeps the parameter it names'
      },
      {
        code: "export const POST = async (request: Request) => answer({ request })\nexport const middleware = (request: Request) => guard({ request })",
        filename: 'apps/web/src/app/api/verify/route.ts',
        name: 'a route export its framework reads by name passes'
      },
      {
        code: [
          "import { vi } from 'vitest'",
          "vi.mock('posthog-js', () => ({ default: class { constructor(key, options) { store({ key, options }) } } }))"
        ].join('\n'),
        name: 'a class a mock factory returns keeps its vendor constructor'
      },
      {
        code: 'export const getItem = (key) => STORE.get(key)\nexport const setItem = (key, value) => STORE.set(key, value)',
        filename: 'apps/mobile/src/test/mocks/async-storage.ts',
        name: 'a vendor stand-in keeps its vendor\'s signatures'
      }
    ]
  })
