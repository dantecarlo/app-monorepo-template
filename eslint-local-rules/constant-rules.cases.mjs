// ---------------------------------------------------------------------------
// The cases of local/constant-placement and local/constant-case
// (harness/lint-rules LINT-06, LINT-07), run by ./index.test.mjs through
// `registerConstantRulesCases`. Both read the one constant classifier of
// ./constant-classifier.detect.mjs.
// ---------------------------------------------------------------------------

import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import localRules from './index.mjs'

const HELPER = 'apps/web/src/helpers/retry.helper.ts'
const SCRIPT = 'scripts/report.mjs'
const ROUTE = 'apps/web/src/app/layout.tsx'
const ROUTE_HANDLER = 'apps/web/src/app/api/orders/route.ts'
const MIDDLEWARE = 'apps/web/src/middleware.ts'
const EXPO_LAYOUT = 'apps/mobile/src/app/(tabs)/_layout.tsx'

const moved = ({ name, target = 'retry.constant.ts' }) => ({
  data: { name, target },
  messageId: 'moveConstant'
})

const tester = () =>
  new RuleTester({
    languageOptions: {
      ecmaVersion: 'latest',
      parser: tseslint.parser,
      sourceType: 'module'
    }
  })

const registerPlacementCases = () =>
  tester().run(
    'constant-placement',
    localRules.rules['constant-placement'],
    {
      invalid: [
        {
          code: 'export const RETRY_LIMIT = 3',
          errors: [moved({ name: 'RETRY_LIMIT' })],
          filename: HELPER,
          name: 'a module constant outside a constant file is refused'
        },
        {
          // harness/literals LIT-20 rows 1 and 2: a colour's fix is a token and
          // copy's a catalog key, so their constants are their content rules'.
          code: [
            "const BRAND = '#fff'",
            "const SUBMIT_LABEL = 'Save'",
            'const RETRY = 3',
            'export const values = () => [BRAND, SUBMIT_LABEL, RETRY]'
          ].join('\n'),
          errors: [moved({ name: 'RETRY', target: 'Form.constant.ts' })],
          filename: 'apps/web/src/components/ui/Form/Form.component.tsx',
          name: 'a colour or copy constant is left to its content rule'
        },
        {
          // harness/literals LIT-20: the value a wrapper holds is the value
          // the classifier reads, so a cast changes no owner.
          code: [
            "const BRAND = '#fff' as const",
            "const SUBMIT_LABEL = ('Save' satisfies string)",
            "const CANCEL_LABEL = <const>'Cancel'",
            'const RETRY = 3 as const',
            'export const values = () => [BRAND, SUBMIT_LABEL, CANCEL_LABEL, RETRY]'
          ].join('\n'),
          errors: [moved({ name: 'RETRY', target: 'Form.constant.ts' })],
          filename: 'apps/web/src/components/ui/Form/Form.component.ts',
          name: 'a colour or copy constant is left to its content rule through as, satisfies and parentheses'
        },
        {
          code: 'const DEFAULT_LIMIT = 50, _PRIVATE_KEY = "k"\nexport const read = () => [DEFAULT_LIMIT, _PRIVATE_KEY]',
          errors: [
            moved({ name: 'DEFAULT_LIMIT' }),
            moved({ name: '_PRIVATE_KEY' })
          ],
          filename: HELPER,
          name: 'each constant of one declaration is refused, a leading underscore included'
        },
        {
          code: [
            'const client = createClient()',
            'const POLICY = { retry: backoff() }',
            'const name = getConfig().name',
            'const handlers = { onA: () => a(), onB: () => b() }',
            "const KEYS = new Set(['a', 'b'])",
            'const loaded = new Set(readNames())',
            'export const use = () => [client, POLICY, name, handlers, KEYS, loaded]'
          ].join('\n'),
          errors: [moved({ name: 'POLICY' }), moved({ name: 'KEYS' })],
          filename: HELPER,
          name: 'the constant classifier follows option C'
        },
        {
          code: [
            "import { fileURLToPath } from 'node:url'",
            "const ROOT = fileURLToPath(new URL('..', import.meta.url))",
            'export const root = () => ROOT'
          ].join('\n'),
          errors: [moved({ name: 'ROOT', target: 'report.constant.mjs' })],
          filename: SCRIPT,
          name: 'a path constant of a script moves to its constant file'
        },
        {
          code: "export const revalidate = 60\nexport const metadata = { title: 'a' }",
          errors: [
            moved({ name: 'revalidate' }),
            moved({ name: 'metadata' })
          ],
          filename: HELPER,
          name: 'framework names outside a route file are refused'
        },
        {
          // Next 16 removed the route-level `experimental_ppr` for
          // `cacheComponents`: a name the framework no longer reads is no
          // framework name, even in a route file.
          code: 'export const experimental_ppr = true',
          errors: [moved({ name: 'experimental_ppr', target: 'layout.constant.ts' })],
          filename: ROUTE,
          name: 'a segment config name Next no longer reads is refused in a route file'
        },
        ...[
          {
            code: "const runtime = 'edge'\nexport const read = () => runtime",
            filename: ROUTE,
            names: ['runtime'],
            target: 'layout.constant.ts',
            why: 'a route file that does not export it'
          },
          {
            code: "export const runtime = 'edge'\nexport const config = { a: 1 }",
            filename: 'apps/web/src/app/settings.ts',
            names: ['runtime', 'config'],
            target: 'settings.constant.ts',
            why: 'a file under src/app/ that is no route file'
          },
          {
            code: "export const config = { matcher: '/a' }\nexport const unstable_settings = { a: 1 }",
            filename: ROUTE,
            names: ['config', 'unstable_settings'],
            target: 'layout.constant.ts',
            why: 'a route file no framework reads that name from'
          }
        ].map(({ code, filename, names, target, why }) => ({
          code,
          errors: names.map((name) => moved({ name, target })),
          filename,
          name: `a framework name passes nowhere else: ${why}`
        })),
        {
          code: [
            "import { LIMIT } from './limit.helper'",
            "import { isSlow } from './clock.helper'",
            'const POLICY = { limit: LIMIT, wait: isSlow ? 2 : 1 }',
            'export const read = () => POLICY'
          ].join('\n'),
          errors: [moved({ name: 'POLICY' })],
          filename: HELPER,
          name: 'an object of imported constants is a constant'
        }
      ],
      valid: [
        {
          code: "export const revalidate = 60\nexport const metadata = { title: 'a' }",
          filename: ROUTE,
          name: 'framework constants pass by name in their route files'
        },
        ...[
          {
            code: "const dynamic = 'force-dynamic'\nexport { dynamic }",
            filename: ROUTE_HANDLER,
            why: 'exported below its declaration'
          },
          {
            code: "export const config = { matcher: '/a' }",
            filename: MIDDLEWARE,
            why: 'the config of a middleware'
          },
          {
            code: "export const unstable_settings = { initialRouteName: 'index' }",
            filename: EXPO_LAYOUT,
            why: 'the settings of an Expo Router layout'
          }
        ].map(({ code, filename, why }) => ({
          code,
          filename,
          name: `a framework name passes in the file its framework reads: ${why}`
        })),
        {
          code: [
            "import { collectA } from './collect.detect.mjs'",
            "import { Home } from './Home.component.mjs'",
            "import { shell } from './shell.mjs'",
            'export const rules = { a: { collect: collectA } }',
            'export const screens = [Home]',
            "export const host = { ...shell, home: '/' }"
          ].join('\n'),
          filename: SCRIPT,
          name: 'an object of imported functions is behaviour, read from their names'
        },
        {
          code: 'const FIXTURE = { id: 1 }\nexport const read = () => FIXTURE',
          filename: 'apps/web/src/helpers/__tests__/retry.helper.test.ts',
          name: 'a test keeps its fixtures'
        },
        {
          code: 'export const RETRY_LIMIT = 3',
          filename: 'apps/web/src/helpers/retry.constant.ts',
          name: 'a constant file holds constants'
        },
        {
          code: "export const rule = { create() { return {} }, meta: { type: 'problem' } }",
          filename: SCRIPT,
          name: 'an object that holds a function is behaviour, not a constant'
        },
        {
          code: [
            'const offenders = []',
            'const state = { current: null }',
            'export const note = ({ item }) => {',
            '  offenders.push(item)',
            '  state.current = item',
            '}'
          ].join('\n'),
          filename: SCRIPT,
          name: 'a literal the module writes into is state, not a constant'
        },
        {
          code: 'export const useLocal = () => { const LIMIT = 2; return LIMIT }',
          filename: HELPER,
          name: 'a constant inside a function is local to it'
        }
      ]
    }
  )

// ./hardening.cases.mjs reads them too, to prove each fix.
export const CONSTANT_CASE_CASES = {
  invalid: [
    {
      code: [
        "const defaultTheme = { mode: 'light' }",
        "const keys = new Set(['a'])",
        'const QUERY_CLIENT = createQueryClient()'
      ].join('\n'),
      errors: [
        {
          data: { expected: 'DEFAULT_THEME', name: 'defaultTheme' },
          messageId: 'fixedValue'
        },
        {
          data: { expected: 'KEYS', name: 'keys' },
          messageId: 'fixedValue'
        },
        {
          data: { expected: 'queryClient', name: 'QUERY_CLIENT' },
          messageId: 'runtimeValue'
        }
      ],
      name: 'a fixed value is ALL_CAPS and a value made at run time camelCase',
      output: [
        "const DEFAULT_THEME = { mode: 'light' }",
        "const KEYS = new Set(['a'])",
        'const queryClient = createQueryClient()'
      ].join('\n')
    },
    {
      code: "export const defaultTheme = { mode: 'light' }",
      errors: [
        {
          messageId: 'fixedValue',
          suggestions: [
            {
              data: { expected: 'DEFAULT_THEME' },
              messageId: 'rename',
              output: "export const DEFAULT_THEME = { mode: 'light' }"
            }
          ]
        }
      ],
      name: 'an exported binding gets a suggestion, not a fix',
      output: null
    },
    {
      code: 'const OFFENDERS = []\nexport const note = ({ item }) => OFFENDERS.push(item)',
      errors: [
        {
          data: { expected: 'offenders', name: 'OFFENDERS' },
          messageId: 'runtimeValue'
        }
      ],
      name: 'state a module writes into is named in camelCase',
      output:
        'const offenders = []\nexport const note = ({ item }) => offenders.push(item)'
    },
    {
      code: "import { collectA } from './collect.detect.mjs'\nconst RULES = { a: { collect: collectA } }\nexport const read = () => RULES",
      errors: [
        {
          data: { expected: 'rules', name: 'RULES' },
          messageId: 'runtimeValue'
        }
      ],
      name: 'an object of imported functions is named in camelCase',
      output:
        "import { collectA } from './collect.detect.mjs'\nconst rules = { a: { collect: collectA } }\nexport const read = () => rules"
    },
    {
      code: 'const ROOT = resolve(ARGS.root)\nexport const each = ({ roots }) => roots.map((root) => resolve(ROOT, root))',
      errors: [
        {
          data: { expected: 'root', name: 'ROOT' },
          messageId: 'runtimeValue'
        }
      ],
      name: 'a rename that a nested binding would capture is left to a hand fix',
      output: null
    },
    {
      code: 'const retries = 3\nexport const read = () => ({ retries })',
      errors: [{ messageId: 'fixedValue' }],
      name: 'a shorthand property keeps its key when renamed',
      output:
        'const RETRIES = 3\nexport const read = () => ({ retries: RETRIES })'
    }
  ],
  valid: [
    {
      code: "export const metadata = { title: 'a' }\nexport const viewport = { width: 'device-width' }",
      filename: ROUTE,
      name: 'a framework constant keeps the name its framework dictates'
    },
    {
      code: 'const Stack = createStack()\nconst Card = () => null\nexport const parts = () => [Stack, Card]',
      name: 'a value made at run time and a component keep their case'
    },
    {
      code: "export const SCRIPT = 'window.locales = ' + JSON.stringify(['en', 'es'])",
      filename: 'apps/web/src/lib/i18n/noFlashLocale.constant.ts',
      name: 'a serialization of constants is a constant'
    },
    {
      code: "export const PostHogPersistedProperty = { AnonymousId: 'anonymous_id' }",
      filename: 'apps/mobile/src/test/mocks/posthog-react-native.ts',
      name: "a vendor stand-in keeps its vendor's export names"
    },
    {
      code: [
        "import en from '#src/locales/en.json'",
        'export const APP_NAME = en.app.name',
        'export const MESSAGES = en.app'
      ].join('\n'),
      filename: 'packages/i18n/src/locales/resources.constant.ts',
      name: 'a value read from a JSON import is fixed'
    },
    {
      code: "import { Inter_400Regular } from '@expo-google-fonts/inter'\nexport const APP_FONTS = { Inter_400Regular }",
      filename: 'apps/mobile/src/lib/bootstrap/useAppBootstrap.constant.ts',
      name: 'an import whose name is neither case says nothing, and its object stays a constant'
    },
    {
      code: [
        'declare const BACKEND_CLIENT_BRAND: unique symbol',
        'export declare const TREE_SPAWN_OPTIONS: Readonly<{ detached: boolean }>',
        'export type BrandType = { readonly [BACKEND_CLIENT_BRAND]: true }'
      ].join('\n'),
      filename: 'packages/tooling/src/process-tree.d.mts',
      name: 'a declare const holds no value and is skipped'
    }
  ]
}

const registerCaseCases = () =>
  tester().run(
    'constant-case',
    localRules.rules['constant-case'],
    CONSTANT_CASE_CASES
  )

export const registerConstantRulesCases = () => {
  registerPlacementCases()
  registerCaseCases()
}
