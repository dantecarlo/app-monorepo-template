// ---------------------------------------------------------------------------
// The cases of local/no-magic-value and the classifier it reports with
// (./literal.detect.mjs; harness/literals LIT-01 to LIT-12 and LIT-18), run by
// ./index.test.mjs through `registerLiteralCases`.
//
// Each case lints a source under the path it stands for, judged by the
// repository's own contracts; the file does not exist, only its path is
// read. A refused literal is reported under the message id of its kind, so a
// case proves the kind as well as the report.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { Linter, RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import { withScratchTree } from '../scripts/gate/scratch.mjs'
import localRules from './index.mjs'
import { LITERAL_KIND } from './literal.constant.mjs'
import { SUGGESTION_MESSAGE_ID } from './no-magic-value.constant.mjs'

const RULE = 'no-magic-value'
const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))
const WEB = 'apps/web/src'
const MOBILE = 'apps/mobile/src'

const PATH = {
  ADAPTER: `${WEB}/services/Items/Items.adapter.ts`,
  CONSTANT: `${WEB}/components/ui/Button/Button.constant.ts`,
  HELPER: `${WEB}/helpers/sample.helper.ts`,
  HOOK: `${WEB}/screens/ItemsDashboard/hooks/useItems.hook.ts`,
  MIDDLEWARE: `${WEB}/middleware.ts`,
  MOBILE_UI: `${MOBILE}/components/ui/Sheet/Sheet.component.tsx`,
  ROUTE: `${WEB}/app/items/page.tsx`,
  ROUTING_HELPER: `${WEB}/lib/routing/sample.helper.ts`,
  SCREEN_COMPONENT: `${WEB}/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx`,
  SEAM_HELPER: `${WEB}/lib/auth/session.helper.ts`,
  STYLE: `${WEB}/components/ui/Button/Button.style.ts`,
  TEST: `${WEB}/components/ui/Inbox/__tests__/Inbox.component.test.tsx`,
  TOKENS: 'packages/tokens/src/sample.ts',
  TYPE: `${WEB}/services/Items/items.type.ts`,
  UI_COMPONENT: `${WEB}/components/ui/Sample/Sample.component.tsx`
}

const K = LITERAL_KIND
const CONTRACT_MESSAGE_ID = 'contract'
const UNKNOWN_KIND_ROOT = join(REPO_ROOT, 'eslint-local-rules', '__fixtures__', 'literals-unknown-kind')
const ROUTE_PREFIX_NAME = /_ROUTE_PREFIX$/u
const ITEMS_ROUTE = '/items'

// `data`, when given, is the data of every report: the destination and the
// value its message names (LIT-22).
// `suggestions`, when given, holds each report's suggestions, in the order of
// `kinds` (LIT-23).
const refused = ({ code, data, kinds, name, path, settings, suggestions }) => ({
  code,
  errors: kinds.map((messageId, index) => ({
    messageId,
    ...(data && { data }),
    ...(suggestions && { suggestions: suggestions[index] })
  })),
  filename: join(REPO_ROOT, path),
  name,
  ...(settings && { settings })
})

const passed = ({ code, name, path, settings }) => ({
  code,
  filename: join(REPO_ROOT, path),
  name,
  ...(settings && { settings })
})

// Every node of an ESTree below `node`, `node` included.
const childrenOf = ({ node }) =>
  Object.entries(node)
    .filter(([key]) => key !== 'parent')
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter((value) => typeof value?.type === 'string')

const nodesOf = ({ node }) => [
  node,
  ...childrenOf({ node }).flatMap((child) => nodesOf({ node: child }))
]

const declaredName = ({ node }) =>
  node.parent?.type === 'VariableDeclarator' ? node.parent.id.name : ''

// A planted route rule's detector (harness/literals LIT-29): it matches a
// route of the planted app by its value, reads only a template literal's first
// quasi, and exempts a `*_ROUTE_PREFIX` declaration, as Certifipago's does.
const plantedRouteDetector = ({ program }) =>
  nodesOf({ node: program }).filter(
    (node) =>
      !ROUTE_PREFIX_NAME.test(declaredName({ node })) &&
      ((node.type === 'Literal' && node.value === ITEMS_ROUTE) ||
        (node.type === 'TemplateLiteral' &&
          node.quasis[0].value.cooked.startsWith(`${ITEMS_ROUTE}/`)))
  )

// A planted layer reader (LIT-28) that answers the one question the rule asks
// of the layout, and throws on any other.
const plantedLayout = new Proxy(
  {
    allowsConstantFile: () => true,
    constantsLayerOf: () => null,
    folderOf: ({ id }) => (id === 'ui' ? 'design/ui' : null),
    placeOf: () => null
  },
  {
    get: (reader, question) => {
      const isQuestion = typeof question === 'string' && !(question in Object.prototype)
      if (isQuestion && !Object.hasOwn(reader, question)) {
        throw new Error(`the family asked the layer reader ${String(question)}`)
      }
      return reader[question]
    }
  }
)

const compared = [
  'export const read = ({ status }) => {',
  "  if (status === 'active') return 1",
  '  switch (status) {',
  "    case 'archived':",
  '      return 2',
  '    default:',
  '      return 0',
  '  }',
  '}'
].join('\n')

// The suggestion of a member of the Items domain's statuses for `literal` in
// `code`, imported from the domain's constant file (LIT-23).
const itemStatus = ({ code, literal, member }) => ({
  data: { file: 'apps/web/src/services/Items/items.constant.ts', name: `ITEM_STATUS.${member}` },
  messageId: SUGGESTION_MESSAGE_ID,
  output: `import { ITEM_STATUS } from '@/services/Items/items.constant'\n\n${code.replace(literal, `ITEM_STATUS.${member}`)}`
})

export const LITERAL_CASES = {
  invalid: [
    // LIT-01 — a string outside the allowed contexts.
    refused({
      code: 'export const Card = () => <Button variant="primary" />',
      kinds: [K.JSX_PROP],
      name: 'refuses a literal JSX prop value',
      path: PATH.SCREEN_COMPONENT
    }),
    refused({
      code: 'export const Card = () => <View className="flex-none" />',
      kinds: [K.CLASS_STRING],
      name: 'refuses a class string outside a style file',
      path: PATH.SCREEN_COMPONENT
    }),
    refused({
      code: "export const pick = ({ isOpen }) => (isOpen ? 'flex-1' : 'flex-none')",
      kinds: [K.CONDITIONAL_OR_CONCAT, K.CONDITIONAL_OR_CONCAT],
      name: 'refuses a class string in a hook',
      path: PATH.HOOK
    }),
    refused({
      code: 'export const Close = () => <Text>×</Text>',
      kinds: [K.JSX_TEXT],
      name: 'refuses a glyph written as a JSX text child',
      path: PATH.UI_COMPONENT
    }),
    refused({
      code: compared,
      kinds: [K.COMPARISON, K.SWITCH_CASE],
      name: 'refuses a literal compared or switched on',
      path: PATH.ADAPTER,
      // The Items domain's constant file holds both values (LIT-23).
      suggestions: [
        [itemStatus({ code: compared, literal: "'active'", member: 'ACTIVE' })],
        [itemStatus({ code: compared, literal: "'archived'", member: 'ARCHIVED' })]
      ]
    }),
    refused({
      code: [
        'export const Box = ({ tone = "neutral", value }) => (',
        "  <List items={{ kind: 'inbox' }} label={value ?? 'none'} tone={tone} />",
        ')'
      ].join('\n'),
      kinds: [K.DEFAULT_VALUE, K.OBJECT_VALUE, K.DEFAULT_VALUE],
      name: 'refuses a literal object value, default or fallback',
      path: PATH.SCREEN_COMPONENT
    }),
    refused({
      code: [
        'export const run = ({ code, h, router, storage }) => {',
        "  router.push('/items')",
        "  storage.getItem({ key: 'app.theme' })",
        "  addEventListener('keydown', h)",
        "  console.warn('no consent')",
        "  read({ url: process.env['SUPABASE_URL'] })",
        "  if (code) throw new Error('not configured')",
        "  return { code: 'NOT_FOUND' }",
        '}'
      ].join('\n'),
      kinds: [
        K.ROUTE_PATH,
        K.STORAGE_KEY,
        K.EVENT_NAME,
        K.LOG_MESSAGE,
        K.ENV_VAR_OR_CAPS_KEY,
        K.ERROR_MESSAGE,
        K.ERROR_CODE
      ],
      name: 'refuses a route path, a storage key, an event name, an error, a log message and an env var name',
      path: PATH.SEAM_HELPER
    }),
    refused({
      code: 'export const itemsPath = ({ base }) => `${base}/items`',
      kinds: [K.RETURN_VALUE],
      name: 'refuses a template literal with text',
      path: PATH.HELPER
    }),
    refused({
      code: "export const tag = ({ id }) => {\n  const prefix = 'ph_'\n  return { id, prefix }\n}",
      kinds: [K.LOCAL_CONST],
      name: "refuses a string in a function's own const",
      path: PATH.HELPER
    }),
    refused({
      code: [
        "export const useMode = ({ mode }: { mode: 'light' | 'dark' }) =>",
        "  useState<'idle' | 'busy'>(mode)"
      ].join('\n'),
      kinds: [
        K.TYPE_LITERAL_OUTSIDE_TYPE_FILE,
        K.TYPE_LITERAL_OUTSIDE_TYPE_FILE,
        K.TYPE_LITERAL_OUTSIDE_TYPE_FILE,
        K.TYPE_LITERAL_OUTSIDE_TYPE_FILE
      ],
      name: 'refuses a literal type written inline outside a type file',
      path: PATH.HOOK
    }),
    // LIT-01, LIT-05: a template literal type with text is a literal type.
    refused({
      code: 'export const isItemKey = ({ key }: { key: `item-${string}` }) => Boolean(key)',
      kinds: [K.TYPE_LITERAL_OUTSIDE_TYPE_FILE],
      name: 'refuses a template literal type with text outside a type file',
      path: PATH.HELPER
    }),
    refused({
      code: "export const CONSENT_STATUS = { GRANTED: 'granted' } as const",
      kinds: [K.RUNTIME_VALUE_IN_TYPE_FILE],
      name: 'refuses a runtime value in a type file',
      path: PATH.TYPE
    }),
    refused({
      code: [
        "export enum ItemAgeUnitEnum { DAYS = 'days', HOURS = 'hours' }",
        "export const AGE_UNIT = { DAYS: 'days' } as const"
      ].join('\n'),
      kinds: [K.RUNTIME_VALUE_IN_TYPE_FILE],
      name: "passes an enum member's value inside a type file, and no other value",
      path: PATH.TYPE
    }),
    refused({
      code: "export const Mark = () => <svg fill=\"none\" style={{ width: '100%' }} />",
      kinds: [K.CSS_VALUE, K.CSS_VALUE],
      name: 'refuses a CSS value outside a style file',
      path: PATH.UI_COMPONENT
    }),
    refused({
      code: [
        'export const Sheet = () => (',
        "  <Modal animationType=\"fade\" visible={Platform.OS === 'ios'} />",
        ')'
      ].join('\n'),
      kinds: [K.JSX_PROP, K.COMPARISON],
      name: "refuses a vendor's own string outside its seam's constant file",
      path: PATH.MOBILE_UI
    }),

    // LIT-02 — a number outside the allowed contexts.
    refused({
      code: [
        'export const dim = () => ({ opacity: 0.7 })',
        'export const later = () => {',
        '  const staleTimeMs = 30_000',
        '  return staleTimeMs',
        '}'
      ].join('\n'),
      kinds: [K.NUMBER, K.NUMBER],
      name: "refuses a number as an object value or in a function's own const",
      path: PATH.HELPER
    }),
    refused({
      code: 'export const Mark = () => <Icon numberOfLines={1} size={28} />',
      kinds: [K.NUMBER],
      name: 'refuses a number in JSX past the -1 to 2 that pass everywhere',
      path: PATH.UI_COMPONENT
    }),

    // LIT-07 — a key given to a t that is not the seam's translator.
    refused({
      code: [
        'const t = ({ key }) => key',
        "export const label = () => t({ key: 'helper.cancel' })"
      ].join('\n'),
      kinds: [K.I18N_KEY_UNTYPED],
      name: "refuses a key given to a t that is not the seam's translator",
      path: PATH.HELPER
    }),

    // LIT-09 — only the literals a framework reads statically pass.
    refused({
      code: "export const isText = ({ value }) => value === 'string'",
      kinds: [K.COMPARISON],
      name: 'refuses a comparison with no typeof operand',
      path: PATH.HELPER
    }),
    refused({
      code: "export const config = { matcher: ['/((?!_next).*)'] }",
      kinds: [K.ARRAY_ELEMENT],
      name: 'refuses a segment export outside the files its framework reads',
      path: PATH.ROUTING_HELPER
    }),
    refused({
      code: "export const metadata = { title: 'Items' }",
      kinds: [K.OBJECT_VALUE],
      name: 'refuses the values of metadata, which no framework reads statically',
      path: PATH.ROUTE
    }),

    // LIT-11 — a value outside a platform vocabulary, under its name.
    refused({
      code: 'export const Badge = () => <Chip type="warning" />',
      kinds: [K.JSX_PROP],
      name: 'refuses a value outside the platform vocabulary under the same name',
      path: PATH.SCREEN_COMPONENT
    }),
    refused({
      code: [
        "export const ipOf = ({ request }) => request.headers.get('x-forwarded-for')",
        "export const tagOf = ({ headers }) => headers.get('x-request-id')"
      ].join('\n'),
      kinds: [K.HTTP_HEADER_OR_METHOD, K.HTTP_HEADER_OR_METHOD],
      name: 'refuses a header name read from a headers object, at the end of a chain too',
      path: PATH.SEAM_HELPER
    }),
    refused({
      code: 'export const countOf = ({ sql }) => sql`select count(*) from items`',
      kinds: [K.TAGGED_TEMPLATE],
      name: 'refuses the text of a tagged template',
      path: PATH.HELPER
    }),
    refused({
      code: "export const headersOf = ({ policy }) => ({ 'aria-colour': policy, 'Cache-Control': policy })",
      kinds: [K.QUOTED_KEY, K.QUOTED_KEY],
      name: 'refuses a quoted key aria-query does not list',
      path: PATH.HELPER
    }),
    refused({
      code: [
        'const localFont = ({ display }) => ({ display })',
        '',
        "export const inter = localFont({ display: 'swap' })"
      ].join('\n'),
      kinds: [K.CSS_VALUE],
      name: 'refuses the options of a call named like a loader that next/font does not export',
      path: `${WEB}/app/layout.tsx`
    }),

    // LIT-22 — every report names where its literal goes, from the contracts.
    {
      code: "export const isActive = ({ status }) => status === 'active'",
      // The rendered text itself, so a message that drops its file fails.
      errors: [
        {
          message:
            "'active' is compared in place: compare with the member of the enum or `as const` object that names it, in `apps/web/src/services/Items/items.constant.ts` (code-standards §7).",
          suggestions: [
            itemStatus({
              code: "export const isActive = ({ status }) => status === 'active'",
              literal: "'active'",
              member: 'ACTIVE'
            })
          ]
        }
      ],
      filename: join(REPO_ROOT, PATH.ADAPTER),
      name: 'a magic-value report names the owner the layer contract gives'
    },
    refused({
      code: "export const isMissing = ({ code }) => code === 'PGRST116'",
      data: { destination: 'packages/supabase/src/mapSupabaseError.constant.ts', value: 'PGRST116' },
      kinds: [K.COMPARISON],
      name: "a package's value goes to the constant file beside it",
      path: 'packages/supabase/src/mapSupabaseError.adapter.ts'
    }),
    refused({
      code: "export const stop = ({ child }) => child.kill('SIGTERM')",
      data: { destination: 'packages/tooling/src/process-tree.constant.mjs', value: 'SIGTERM' },
      kinds: [K.CALL_ARGUMENT],
      name: "a plain module's value goes to the constant module beside it",
      path: 'packages/tooling/src/process-tree.mjs'
    }),
    refused({
      code: "export const toItems = ({ router }) => router.push('/items')",
      data: { destination: 'apps/web/src/lib/routing/routes.constant.ts', value: '/items' },
      kinds: [K.ROUTE_PATH],
      name: 'a report names the home the literals contract gives its kind',
      path: `${WEB}/screens/Login/Login.screen.tsx`
    }),
    refused({
      code: "export const IDLE = { status: 'idle' }",
      data: { destination: 'apps/web/src/constants/sample.constant.ts', value: 'idle' },
      kinds: [K.OBJECT_VALUE],
      name: "a store's value goes to the contract's layer of constants",
      path: `${WEB}/stores/sample.store.ts`
    }),
    refused({
      code: "export const Eye = ({ open }) => <Icon name={open ? 'eye-off' : 'eye'} />",
      kinds: [K.CONDITIONAL_OR_CONCAT, K.CONDITIONAL_OR_CONCAT],
      name: 'refuses the values a condition chooses for an attribute no vocabulary closes',
      path: PATH.UI_COMPONENT
    }),

    // LIT-12 — the empty string is a value like any other (Q6, decided).
    refused({
      code: "export const strip = ({ text }) => text.replace(PATTERN, '')",
      kinds: [K.CALL_ARGUMENT],
      name: 'refuses the empty string, a value like any other',
      path: PATH.HELPER
    }),

    // LIT-12 — a separator is a format, and gets a name.
    refused({
      code: 'export const join = ({ a, b }) => `${a} / ${b}`',
      kinds: [K.SEPARATOR],
      name: 'refuses a separator',
      path: PATH.HELPER
    }),

    // LIT-18 — a literal no kind-detection set names is still refused.
    refused({
      code: "export const archive = ({ audit }) => audit.record({ event: 'item-archived' })",
      kinds: [K.OBJECT_VALUE],
      name: 'a literal no kind-detection set names is still refused',
      path: PATH.HELPER
    }),

    // LIT-27 — a contract that fails is reported, and nothing else.
    refused({
      code: "export const read = () => ({ kind: 'inbox', size: 28 })",
      kinds: [CONTRACT_MESSAGE_ID],
      name: 'a rule over a contract that fails reports the fault and judges nothing else',
      path: PATH.HELPER,
      settings: { literals: { root: UNKNOWN_KIND_ROOT } }
    }),

    // LIT-29 — a hand-over takes only what its rule's own detector reports.
    refused({
      code: [
        "const ITEMS_ROUTE_PREFIX = '/items'",
        'export const links = ({ id, router }) => {',
        "  router.push('/items')",
        "  return [{ href: '/items' }, `/items/${id}`, '/api/health', ITEMS_ROUTE_PREFIX]",
        '}'
      ].join('\n'),
      kinds: [K.MODULE_CONST, K.ARRAY_ELEMENT],
      name: "hands over exactly what the owner's own detector reports, and nothing it exempts",
      path: PATH.HELPER,
      settings: { literals: { handOver: [{ detector: plantedRouteDetector }] } }
    })
  ],
  valid: [
    // LIT-01 — copy and colours belong to other rules.
    passed({
      code: 'export const Title = () => <Text>Inbox</Text>',
      name: 'leaves copy to local/no-ui-literal',
      path: PATH.UI_COMPONENT
    }),
    passed({
      code: "export const GOOGLE_BLUE = '#4285F4'",
      name: 'leaves a raw colour to local/style-token-values',
      path: PATH.CONSTANT
    }),
    passed({
      code: 'export const Label = ({ label }) => <Text>{label}</Text>',
      name: 'passes a JSX child that is an expression',
      path: PATH.UI_COMPONENT
    }),
    passed({
      code: 'export const pair = ({ a, b }) => `${a}${b}`',
      name: 'passes a template literal made only of substitutions',
      path: PATH.HELPER
    }),
    passed({
      code: 'export const isAnyKey = ({ key }: { key: `${string}` }) => Boolean(key)',
      name: 'passes a template literal type made only of substitutions',
      path: PATH.HELPER
    }),
    passed({
      code: 'export type ItemKeyType = `item-${string}`',
      name: 'passes a template literal type with text in a type file',
      path: PATH.TYPE
    }),

    // LIT-02 — the numbers that pass.
    passed({
      code: [
        'export const pick = ({ count, items, list }) => [items[3], list.at(-1), count + 1]',
        'export type SecondType = PairType[1]'
      ].join('\n'),
      name: 'passes -1 to 2, an array index and a type index',
      path: PATH.HELPER
    }),

    // LIT-03 — every module specifier.
    passed({
      code: [
        "import { Button } from '@/components/ui/Button'",
        "export { Card } from './Card'",
        "export * from './Row'",
        "export const load = () => import('@/lib/auth')",
        "export const read = () => require('node:fs')",
        "vi.mock('@/lib/auth')",
        "export const actual = () => vi.importActual('@/lib/auth')",
        "export type ClientType = import('@/lib/auth').IClient",
        "declare module 'virtual:icons' {}"
      ].join('\n'),
      name: 'passes every module specifier',
      path: PATH.HELPER
    }),

    // LIT-04 to LIT-06 — the files whose literals are the point.
    passed({
      code: [
        "export const BUTTON_VARIANT = { PRIMARY: 'primary' } as const",
        'export const TOAST_DURATION_MS = 4_000'
      ].join('\n'),
      name: 'passes a value inside a constant file',
      path: PATH.CONSTANT
    }),
    passed({
      code: [
        "export type StatusType = 'active' | 'archived'",
        "export type TitleType = Pick<IItem, 'title'>",
        'export type PageSizeType = 10 | 20',
        "export interface IGlassProps { 'aria-label': string }"
      ].join('\n'),
      name: 'passes a literal type inside a type file',
      path: PATH.TYPE
    }),
    passed({
      code: [
        "export const ROOT = 'flex items-center gap-2'",
        'export const DIM = { opacity: 0.7 }'
      ].join('\n'),
      name: 'passes a value inside a style file',
      path: PATH.STYLE
    }),
    passed({
      code: "export const SCRIM = { opacity: 0.5, shade: 'rgba(0, 0, 0, 0.5)' }",
      name: 'passes a value inside the token source',
      path: PATH.TOKENS
    }),

    // LIT-07 — the seam's translator.
    passed({
      code: [
        "import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'",
        'export const useLabel = () => {',
        '  const { t } = useAppTranslator()',
        "  return t({ key: 'helper.cancel' })",
        '}'
      ].join('\n'),
      name: 'passes the key of the one object the seam\'s translator takes',
      path: PATH.HOOK
    }),

    // LIT-08 — a test is not judged.
    passed({
      code: "export const read = () => ({ label: 'Inbox', retries: 3 })",
      name: 'judges no test file',
      path: PATH.TEST
    }),

    // LIT-09 — what the language or the framework reads statically.
    passed({
      code: "'use client'\nexport const Card = () => null",
      name: 'passes a directive prologue',
      path: PATH.SCREEN_COMPONENT
    }),
    passed({
      code: "export const isText = ({ value }) => typeof value === 'string'",
      name: 'passes the operand of a typeof comparison',
      path: PATH.HELPER
    }),
    passed({
      code: "export const dynamic = 'force-static'\nexport const revalidate = 60",
      name: 'passes a Next.js segment config in a route file',
      path: PATH.ROUTE
    }),
    passed({
      code: "export const config = { matcher: ['/((?!_next).*)'] }",
      name: "passes the config of a middleware, a file LINT-06's framework list names",
      path: PATH.MIDDLEWARE
    }),

    // LIT-10 — the closed accessibility vocabulary.
    passed({
      code: [
        'export const Live = () => (',
        '  <>',
        '    <div aria-live="polite" role="status" />',
        '    <Pressable accessibilityRole="button" />',
        '  </>',
        ')'
      ].join('\n'),
      name: 'passes a role and a token aria attribute',
      path: PATH.UI_COMPONENT
    }),
    passed({
      code: [
        'export const Status = ({ isAlert, kind }) => (',
        "  <div aria-live={isAlert ? 'assertive' : undefined} role={kind ?? 'status'} />",
        ')'
      ].join('\n'),
      name: 'passes a role and a token aria attribute a condition chooses',
      path: PATH.UI_COMPONENT
    }),
    // LIT-10 — the ARIA attribute names a block destructures, decided 2026-12-21.
    passed({
      code: [
        "export const Trigger = ({ 'aria-controls': ariaControls, 'aria-pressed': ariaPressed }) => (",
        '  <button aria-controls={ariaControls} aria-pressed={ariaPressed} type="button" />',
        ')'
      ].join('\n'),
      name: 'passes a quoted key that aria-query lists as an ARIA attribute',
      path: PATH.UI_COMPONENT
    }),

    // LIT-09 — the options of a next/font loader, decided 2026-12-21.
    passed({
      code: [
        "import localFont from 'next/font/local'",
        '',
        "const inter = localFont({ display: 'swap', src: './fonts/inter.woff2', variable: '--font-inter', weight: '400 500' })",
        '',
        'export const fontVariables = inter.variable'
      ].join('\n'),
      name: 'passes the options of a call of a next/font loader',
      path: `${WEB}/app/layout.tsx`
    }),

    // LIT-11 — a token of a closed platform vocabulary.
    passed({
      code: [
        'export const Form = () => (',
        '  <>',
        '    <button type="button" />',
        '    <Button type="submit" />',
        '    <a rel="noopener" target="_blank" />',
        '    <TextInput keyboardType="email-address" />',
        '  </>',
        ')'
      ].join('\n'),
      name: 'passes a token of a closed platform vocabulary',
      path: PATH.UI_COMPONENT
    }),

    // LIT-12 — the JSX space.
    passed({
      code: "export const Row = ({ age, name }) => <Text>{name}{' '}{age}</Text>",
      name: 'passes the JSX space',
      path: PATH.UI_COMPONENT
    }),

    // LIT-28 — the layout comes from the layer reader's questions alone.
    passed({
      code: "export const sheet = ({ emptyLabel = 'Nothing here' }) => emptyLabel",
      name: 'runs on a reader that answers only the questions of the family',
      path: `${WEB}/design/ui/Sheet/sheet.helper.ts`,
      settings: { literals: { layout: plantedLayout } }
    })
  ]
}

const TOKEN_RULE = 'style-token-values'
const RAW_COLOR_MESSAGE_ID = 'rawColor'

// LIT-13 — local/style-token-values reads every source file but the tokens.
export const RAW_COLOUR_CASES = {
  invalid: [
    refused({
      code: "export const GOOGLE_BLUE = '#4285F4'",
      kinds: [RAW_COLOR_MESSAGE_ID],
      name: 'refuses a raw colour in a constant file',
      path: PATH.CONSTANT,
      // The token source's brand group holds it (LIT-23).
      suggestions: [
        [
          {
            data: { name: 'BRAND_COLORS.google.blue', specifier: '@app/tokens' },
            messageId: 'useToken',
            output:
              "import { BRAND_COLORS } from '@app/tokens'\n\nexport const GOOGLE_BLUE = BRAND_COLORS.google.blue"
          }
        ]
      ]
    }),
    refused({
      code: "export const scrim = () => ({ shade: 'rgba(0, 0, 0, 0.5)' })",
      kinds: [RAW_COLOR_MESSAGE_ID],
      name: 'refuses a raw colour in any package but the tokens',
      path: 'packages/core/src/utils/scrim.helper.ts'
    }),
    refused({
      code: [
        "export const ACCENT = '#ff0000'",
        'export const Swatch = () => <span style={{ color: ACCENT }} />'
      ].join('\n'),
      kinds: [RAW_COLOR_MESSAGE_ID],
      name: 'refuses a raw colour a view holds outside its styles, once',
      path: PATH.UI_COMPONENT
    }),
    refused({
      code: "export const Dot = () => <span style={{ color: '#ff0000' }} />",
      kinds: [RAW_COLOR_MESSAGE_ID],
      name: 'refuses a raw colour in a view style once, not twice',
      path: PATH.UI_COMPONENT
    }),
    refused({
      code: [
        'export const Swatches = ({ on, paint, Bar, Foo }) => (',
        '  <>',
        '    <Foo tone="#ff0000" />',
        "    <Foo tone={on ? '#ff0000' : null} />",
        "    <Foo options={{ tint: '#ff0000' }} />",
        "    <Foo onPress={() => paint('#ff0000')} />",
        '    <Foo icon={<Bar tone="#ff0000" />} />',
        '    <a href="#add">Add</a>',
        '  </>',
        ')'
      ].join('\n'),
      kinds: Array.from({ length: 5 }, () => RAW_COLOR_MESSAGE_ID),
      name: 'refuses a raw colour in any JSX attribute, and leaves the fragment an href holds',
      path: PATH.UI_COMPONENT
    })
  ],
  valid: [
    passed({
      code: "export const SCRIM = { shade: 'rgba(0, 0, 0, 0.5)' }",
      name: 'passes a raw colour in the token source',
      path: PATH.TOKENS
    }),
    passed({
      code: "export const scrim = () => ({ shade: 'rgba(0, 0, 0, 0.5)' })",
      name: 'judges no test file for a raw colour',
      path: 'packages/core/src/utils/__tests__/scrim.helper.test.ts'
    })
  ]
}

const COPY_RULE = 'no-ui-literal'
const UI_LITERAL_MESSAGE_ID = 'uiLiteral'

// LIT-14 — user-facing copy comes from the catalogs.
// LIT-22: the message of a copy literal names where in the catalogs it goes.
const copyMessage = ({ text, where }) =>
  `User-facing literal "${text}": add it to every catalog of \`packages/i18n/src/locales\` ${where}, and read it through \`useAppTranslator\` with \`t({ key })\` (code-standards §15).`

const copyAt = ({ name, path, where }) => ({
  code: 'export const Title = () => <h2>Inbox</h2>',
  errors: [{ message: copyMessage({ text: 'Inbox', where }) }],
  filename: join(REPO_ROOT, path),
  name
})

export const COPY_CASES = {
  invalid: [
    // LIT-23, Q8: new copy needs a text in every locale, so no copy has a
    // suggestion or a fix, the product's name included.
    {
      code: [
        'export const Brand = () => (',
        '  <>',
        '    <Text>Inbox</Text>',
        '    <Text>App</Text>',
        '  </>',
        ')'
      ].join('\n'),
      errors: [
        { messageId: UI_LITERAL_MESSAGE_ID, suggestions: [] },
        { messageId: UI_LITERAL_MESSAGE_ID, suggestions: [] }
      ],
      filename: join(REPO_ROOT, PATH.UI_COMPONENT),
      name: 'offers no fix for copy',
      output: null
    },
    copyAt({
      name: 'names the key path of the ui block that owns the copy',
      path: PATH.UI_COMPONENT,
      where: 'as `ui.Sample.<name>`, under the key path of the block that owns it'
    }),
    copyAt({
      name: "names the key path of a screen's own block",
      path: PATH.SCREEN_COMPONENT,
      where:
        'as `screens.ItemsDashboard.components.ItemCard.<name>`, under the key path of the block that owns it'
    }),
    copyAt({
      name: 'names the block that renders a route entry, or a shared root',
      path: PATH.ROUTE,
      where:
        'under the key path of the block that renders it, or a shared root (`brand`, `helper`)'
    }),
    refused({
      code: [
        'export const Close = () => (',
        '  <button aria-label="Close">',
        '    <Text>Inbox</Text>',
        '  </button>',
        ')'
      ].join('\n'),
      kinds: [UI_LITERAL_MESSAGE_ID, UI_LITERAL_MESSAGE_ID],
      name: 'refuses a JSX text and a copy attribute as copy',
      path: PATH.UI_COMPONENT
    }),
    refused({
      code: "export const Empty = ({ emptyLabel = 'Nothing here' }) => emptyLabel",
      kinds: [UI_LITERAL_MESSAGE_ID],
      name: 'refuses a copy default in a ui block',
      path: PATH.UI_COMPONENT
    }),
    refused({
      code: "export const SUBMIT_LABEL = 'Save'",
      kinds: [UI_LITERAL_MESSAGE_ID],
      name: 'refuses a copy constant in a ui block',
      path: PATH.CONSTANT
    }),
    // LIT-14, LIT-20: a cast changes no owner; copy is judged where its
    // outermost wrapper stands.
    refused({
      code: [
        "export const SUBMIT_LABEL = 'Save' as const",
        "export const CANCEL_LABEL = ('Cancel' satisfies string)"
      ].join('\n'),
      kinds: [UI_LITERAL_MESSAGE_ID, UI_LITERAL_MESSAGE_ID],
      name: 'refuses a copy constant read through as, satisfies and parentheses',
      path: PATH.CONSTANT
    }),
    refused({
      code: "export const Close = () => <button aria-label={'Close' as const} />",
      kinds: [UI_LITERAL_MESSAGE_ID],
      name: 'refuses a copy attribute read through as',
      path: PATH.UI_COMPONENT
    }),
    refused({
      code: 'export const Brand = () => <Text>App</Text>',
      kinds: [UI_LITERAL_MESSAGE_ID],
      name: "exempts no copy value, the product's name included",
      path: PATH.UI_COMPONENT
    })
  ],
  valid: [
    passed({
      code: 'export const Close = () => <Text>×</Text>',
      name: 'leaves a glyph with no word to local/no-magic-value',
      path: PATH.UI_COMPONENT
    }),
    passed({
      code: "export const tag = () => ({ title: 'Inbox' })",
      name: 'judges no copy default outside the copy layer',
      path: PATH.HELPER
    }),
    passed({
      code: "export const ROOT = 'Inbox items'",
      name: 'judges no style file for copy',
      path: PATH.STYLE
    }),
    passed({
      code: 'export const Title = () => <Text>Inbox</Text>',
      name: 'judges no test file for copy',
      path: PATH.TEST
    })
  ]
}

export const LANGUAGE_OPTIONS = {
  ecmaVersion: 'latest',
  parser: tseslint.parser,
  parserOptions: { ecmaFeatures: { jsx: true } },
  sourceType: 'module'
}

// LIT-22: a literal of each kind no case above plants alone.
const plantedKinds = [
  [`${WEB}/helpers/codes.helper.ts`, "export const codesOf = ({ dto }) => dto['error-codes']"],
  [`${WEB}/helpers/limit.helper.ts`, "const LIMIT_LABEL = 'limit'\nexport const labelOf = () => LIMIT_LABEL"],
  [`${WEB}/helpers/failure.helper.ts`, "export class Failure extends Error {\n  constructor() {\n    super()\n    this.name = 'Failure'\n  }\n}"],
  [`${WEB}/helpers/headers.helper.ts`, "export const headersOf = ({ policy }) => ({ 'Cache-Control': policy })"],
  [`${WEB}/helpers/client.helper.ts`, "export const pointAt = ({ client }) => {\n  client.base = 'https://api.example.com'\n}"]
].map(([path, code]) => ({ code, filename: join(REPO_ROOT, path) }))

// A repository path in backticks, as a message names the file a literal goes to.
const NAMED_FILE = /`[^`]+\.(?:m?[jt]sx?)`/u

// The kinds other rules own: a raw colour and copy.
const OTHER_OWNERS = new Set([LITERAL_KIND.COPY, LITERAL_KIND.RAW_COLOUR])

// LIT-27: a raw colour and a translation key, judged by the paths the
// literals contract names, not the template's.
const ACCENT_CODE = "export const ACCENT = '#ff6a1a'"
const cancelCode = ({ seam }) =>
  [
    `import { useT } from '${seam}useT.hook'`,
    'export const useCancel = () => {',
    '  const { t } = useT()',
    "  return t({ key: 'helper.cancel' })",
    '}'
  ].join('\n')

const readContract = ({ name }) =>
  readFileSync(join(REPO_ROOT, '.agents/contracts', name), 'utf8')

export const registerLiteralCases = () => {
  describe('the literal family (harness/literals LIT-27)', () => {
    test('reads the token source and the translator seam from the literals contract', () => {
      withScratchTree({
        files: {
          '.agents/contracts/architecture.json': readContract({ name: 'architecture.json' }),
          '.agents/contracts/literals.json': JSON.stringify({
            ...JSON.parse(readContract({ name: 'literals.json' })),
            tokenSource: 'packages/design/src',
            translatorSeam: '@/i18n/'
          })
        },
        prefix: 'literals-other-paths-',
        use: ({ root }) => {
          const linter = new Linter({ configType: 'flat', cwd: root })
          const config = [
            {
              files: ['**/*.{ts,tsx}'],
              languageOptions: LANGUAGE_OPTIONS,
              plugins: { local: localRules },
              rules: { 'local/no-magic-value': 'error', 'local/style-token-values': 'error' },
              settings: { literals: { root } }
            }
          ]
          const reported = ({ code, path }) =>
            linter.verify(code, config, { filename: join(root, path) }).map(({ ruleId }) => ruleId)
          const hook = 'apps/web/src/hooks/useCancel.hook.ts'
          assert.deepEqual(reported({ code: ACCENT_CODE, path: 'packages/design/src/colors.ts' }), [])
          assert.deepEqual(reported({ code: ACCENT_CODE, path: 'packages/tokens/src/colors.ts' }), [
            'local/style-token-values'
          ])
          assert.deepEqual(reported({ code: cancelCode({ seam: '@/i18n/' }), path: hook }), [])
          assert.deepEqual(reported({ code: cancelCode({ seam: '@/lib/i18n/' }), path: hook }), [
            'local/no-magic-value'
          ])
        }
      })
    })
  })
  describe('local/no-magic-value (harness/literals LIT-18)', () => {
    test('the literal rules take no option', () => {
      assert.deepEqual(localRules.rules[RULE].meta.schema, [])
    })
  })
  describe('local/no-magic-value (harness/literals LIT-22)', () => {
    test('every refused kind names, in its rendered message, the file it goes to', () => {
      const linter = new Linter({ configType: 'flat', cwd: REPO_ROOT })
      const config = [
        {
          files: ['**/*.{ts,tsx,mjs}'],
          languageOptions: LANGUAGE_OPTIONS,
          plugins: { local: localRules },
          rules: { [`local/${RULE}`]: 'error' }
        }
      ]
      const rendered = new Map(
        [...LITERAL_CASES.invalid.filter(({ settings }) => !settings), ...plantedKinds].flatMap(
          ({ code, filename }) =>
            linter.verify(code, config, { filename }).map(({ message, messageId }) => [messageId, message])
        )
      )
      Object.values(LITERAL_KIND)
        .filter((kind) => !OTHER_OWNERS.has(kind))
        .forEach((kind) => {
          assert.ok(rendered.has(kind), `no message was rendered for ${kind}`)
          assert.match(rendered.get(kind), NAMED_FILE, kind)
        })
    })
  })
  const tester = new RuleTester({ languageOptions: LANGUAGE_OPTIONS })
  tester.run(RULE, localRules.rules[RULE], LITERAL_CASES)
  tester.run(TOKEN_RULE, localRules.rules[TOKEN_RULE], RAW_COLOUR_CASES)
  tester.run(COPY_RULE, localRules.rules[COPY_RULE], COPY_CASES)
}
