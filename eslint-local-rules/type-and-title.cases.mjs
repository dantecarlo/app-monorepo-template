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
        errors: [{ data: { callee: 'test.each' }, messageId: 'unnamedRow' }],
        name: 'a test.each title with no placeholder is refused'
      },
      {
        code: "describe.each(CASES)(`groups`, () => undefined)",
        errors: [{ data: { callee: 'describe.each' }, messageId: 'unnamedRow' }],
        name: 'a describe.each template title with no placeholder is refused'
      },
      ...[
        {
          callee: 'test.each',
          code: 'test.each`a | b\n${1} | ${2}`',
          shape: 'a tagged-template table'
        },
        { callee: 'test.for', code: 'test.for(ROWS)', shape: 'test.for' },
        {
          callee: 'test.each',
          code: 'test.concurrent.only.each(ROWS)',
          shape: 'a longer chain'
        },
        {
          callee: 'describe.each',
          code: 'describe.skipIf(IS_CI).each(ROWS)',
          shape: 'a chain through a condition'
        }
      ].map(({ callee, code, shape }) => ({
        code: `${code}('parses the row', ({ row }) => use({ row }))`,
        errors: [{ data: { callee }, messageId: 'unnamedRow' }],
        name: `the table method is read in every shape: ${shape}`
      })),
      ...[
        {
          code: "const TITLE = 'parses the row'\ntest.each(ROWS)(TITLE, run)",
          shape: 'a constant'
        },
        {
          code: "test.each(ROWS)('parses ' + 'the row', run)",
          shape: 'a concatenation'
        },
        {
          code: "const SUBJECT = 'row'\ntest.each(ROWS)(`parses the ${SUBJECT}`, run)",
          shape: 'a template of constants'
        },
        {
          code: "test.each(ROWS)('parses 50%%of it', run)",
          shape: 'an escaped percent sign'
        }
      ].map(({ code, shape }) => ({
        code,
        errors: [{ messageId: 'unnamedRow' }],
        name: `the title is read however it is written: ${shape}`
      }))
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
      },
      {
        code: [
          "import { TITLE } from './title.constant'",
          "const NAMED = 'parses %s'",
          "const SHAPE = '%s'",
          'const LOOP = `${LOOP}`',
          'test.each(ROWS)(LOOP, run)',
          "test.each(ROWS)('case %$', run)",
          "test.each(ROWS)('case $0', run)",
          'test.each(ROWS)(NAMED, run)',
          'test.each(ROWS)(`parses ${SHAPE}`, run)',
          "test.each(ROWS)('parses ' + SHAPE, run)",
          'test.each(ROWS)(TITLE, run)',
          "test.each(ROWS)('parses ' + readName(), run)",
          "rows.each(ROWS)('parses the row', run)"
        ].join('\n'),
        name: 'a row number, a placeholder in a constant and a title no one can read here pass'
      }
    ]
  })

export const registerTypeAndTitleCases = () => {
  registerTypePlacementCases()
  registerTestEachTitleCases()
}
