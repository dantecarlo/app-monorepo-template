// ---------------------------------------------------------------------------
// The cases of local/no-loop (harness/lint-rules LINT-05), run by
// ./index.test.mjs through `registerNoLoopCases`.
// ---------------------------------------------------------------------------

import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import localRules from './index.mjs'
import {
  LOOP_FIXES,
  SEQUENTIAL_FIX,
  SEQUENTIAL_SHAPE
} from './no-loop.constant.mjs'

const RULE = 'no-loop'

const refused = ({ code, type }) => ({
  code,
  errors: [{ data: LOOP_FIXES[type], messageId: 'noLoop', type }],
  name: `a ${LOOP_FIXES[type].shape} is refused`
})

export const registerNoLoopCases = () =>
  new RuleTester({
    languageOptions: {
      ecmaVersion: 'latest',
      parser: tseslint.parser,
      sourceType: 'module'
    }
  }).run(RULE, localRules.rules[RULE], {
    invalid: [
      refused({
        code: 'for (const step = { at: 0 }; step.at < 3; step.at += 1) use({ step })',
        type: 'ForStatement'
      }),
      refused({ code: 'for (const key in record) use({ key })', type: 'ForInStatement' }),
      refused({ code: 'for (const item of items) use({ item })', type: 'ForOfStatement' }),
      refused({ code: 'while (queue.length > 0) queue.pop()', type: 'WhileStatement' }),
      refused({ code: 'do queue.pop()\nwhile (queue.length > 0)', type: 'DoWhileStatement' }),
      {
        code: [
          'export const loadAll = async ({ urls }) => {',
          '  for (const url of urls) await load({ url })',
          '  for await (const chunk of stream) use({ chunk })',
          '}'
        ].join('\n'),
        errors: [
          {
            data: { fix: SEQUENTIAL_FIX, shape: SEQUENTIAL_SHAPE },
            messageId: 'noLoop'
          },
          {
            data: { fix: SEQUENTIAL_FIX, shape: SEQUENTIAL_SHAPE },
            messageId: 'noLoop'
          }
        ],
        name: 'a loop that awaits in sequence names the sequential runner'
      },
      {
        code: 'for (const item of items) items.map(async () => await load({ item }))',
        errors: [{ data: LOOP_FIXES.ForOfStatement, messageId: 'noLoop' }],
        name: 'an await inside a callback of the loop is the callback\'s own'
      }
    ],
    valid: [
      {
        code: [
          'const total = items.reduce((sum, item) => sum + item, 0)',
          'const first = items.find((item) => item > 2)',
          'const slots = Array.from({ length: 3 }, (_, index) => index)',
          "import { runSequentially } from '@app/tooling/run-sequentially'",
          'export const loadAll = ({ urls }) => runSequentially({ items: urls, run: ({ item }) => load({ url: item }) })'
        ].join('\n'),
        name: 'an array method or the sequential runner passes'
      },
      {
        code: [
          'export const loadAll = ({ items }) =>',
          '  items.reduce(async (previous, item) => {',
          '    await previous',
          '    await load({ item })',
          '  }, Promise.resolve())'
        ].join('\n'),
        name: 'awaits chained through a reduce pass, with no import'
      }
    ]
  })
