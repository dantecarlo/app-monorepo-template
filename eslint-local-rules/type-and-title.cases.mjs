// ---------------------------------------------------------------------------
// The cases of local/type-placement and local/test-each-title
// (harness/lint-rules LINT-08, LINT-10), run by ./index.test.mjs through
// `registerTypeAndTitleCases`.
// ---------------------------------------------------------------------------

import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import localRules from './index.mjs'

const tester = () =>
  new RuleTester({
    languageOptions: {
      ecmaVersion: 'latest',
      parser: tseslint.parser,
      sourceType: 'module'
    }
  })

const moved = ({ kind, name, target }) => ({
  data: { kind, name, target },
  messageId: 'moveType'
})

const registerTypePlacementCases = () =>
  tester().run('type-placement', localRules.rules['type-placement'], {
    invalid: [
      {
        code: 'export interface ICardProps { title: string }\nexport const Card = ({ title }: ICardProps) => title',
        errors: [moved({ kind: 'interface', name: 'ICardProps', target: 'Card.type.ts' })],
        filename: 'apps/web/src/components/Card/Card.component.tsx',
        name: 'a type outside a type file is refused, a view included'
      },
      {
        code: 'export type ToastStateType = { open: boolean }',
        errors: [moved({ kind: 'type', name: 'ToastStateType', target: 'toast.type.ts' })],
        filename: 'apps/web/src/stores/toast.store.ts',
        name: 'a type in a store is refused'
      },
      {
        code: "export enum StatusEnum { ACTIVE = 'active' }",
        errors: [moved({ kind: 'enum', name: 'StatusEnum', target: 'status.type.ts' })],
        filename: 'apps/web/src/constants/status.constant.ts',
        name: 'an enum in a constant file is refused'
      },
      {
        code: "export const STATUS = { ACTIVE: 'active' } as const\nexport type StatusType = (typeof STATUS)[keyof typeof STATUS]",
        errors: [moved({ kind: 'type', name: 'StatusType', target: 'status.type.ts' })],
        filename: 'apps/web/src/constants/status.constant.ts',
        name: 'a type derived from a constant outside the type file is refused'
      },
      {
        code: 'type RowType = [string, number]\nexport const ROWS: RowType[] = []',
        errors: [moved({ kind: 'type', name: 'RowType', target: 'parse.type.ts' })],
        filename: 'apps/web/src/helpers/__tests__/parse.helper.test.ts',
        name: 'a type in a test is refused'
      }
    ],
    valid: [
      {
        code: "import type { STATUS } from '@/constants/status.constant'\nexport type StatusType = (typeof STATUS)[keyof typeof STATUS]",
        filename: 'apps/web/src/constants/status.type.ts',
        name: 'a type derived from a constant lives in the type file'
      },
      {
        code: "declare module 'x' { interface IAugmented { a: string } }",
        filename: 'apps/web/src/types/x.d.ts',
        name: 'a declaration file holds types'
      }
    ]
  })

const registerTestEachTitleCases = () =>
  tester().run('test-each-title', localRules.rules['test-each-title'], {
    invalid: [
      {
        code: "test.each(ROWS)('parses the row', ({ row }) => use({ row }))",
        errors: [{ data: { callee: 'test' }, messageId: 'unnamedRow' }],
        name: 'a test.each title with no placeholder is refused'
      },
      {
        code: "describe.each(CASES)(`groups`, () => undefined)",
        errors: [{ data: { callee: 'describe' }, messageId: 'unnamedRow' }],
        name: 'a describe.each template title with no placeholder is refused'
      }
    ],
    valid: [
      {
        code: [
          "test.each(ROWS)('%s', (name, value) => use({ name, value }))",
          "test.each(ROWS)('parses %s as %d', (name, value) => use({ name, value }))",
          "test.each(TABLE)('parses $name', ({ name }) => use({ name }))",
          'test.each(ROWS)(TITLE, (name) => use({ name }))',
          "test('a plain test', () => undefined)"
        ].join('\n'),
        name: 'a title with a placeholder, a $name or no literal passes'
      }
    ]
  })

export const registerTypeAndTitleCases = () => {
  registerTypePlacementCases()
  registerTestEachTitleCases()
}
