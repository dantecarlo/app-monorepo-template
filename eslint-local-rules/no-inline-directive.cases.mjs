// ---------------------------------------------------------------------------
// The cases of local/no-inline-directive (harness/lint-rules LINT-02), run by
// ./index.test.mjs through `registerNoInlineDirectiveCases`. The tester
// counts every message, so it leaves noInlineConfig off, whose warnings it
// would count, and its directives name a rule other than this one; the case
// "an inline directive is refused and silences nothing" of
// ./eslint-config.cases.mjs lints with the repository's config.
// ---------------------------------------------------------------------------

import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import localRules from './index.mjs'

const RULE = 'no-inline-directive'
const MESSAGE_ID = 'inlineDirective'

const refused = ({ code, count, name }) => ({
  code,
  errors: Array.from({ length: count }, () => ({ messageId: MESSAGE_ID })),
  name
})

export const registerNoInlineDirectiveCases = () =>
  new RuleTester({
    languageOptions: {
      ecmaVersion: 'latest',
      parser: tseslint.parser,
      sourceType: 'module'
    },
    linterOptions: { reportUnusedDisableDirectives: 'off' }
  }).run(RULE, localRules.rules[RULE], {
    invalid: [
      refused({
        code: [
          '// eslint-disable-next-line no-console',
          "console.log('a')",
          "console.log('b') // eslint-disable-line no-console",
          '/* eslint-disable no-console */',
          '/* global window */',
          'const total = 1'
        ].join('\n'),
        count: 4,
        name: 'an ESLint directive of any kind is refused'
      }),
      refused({
        code: [
          '// @ts-expect-error',
          "const label: number = 'a'",
          '/* c8 ignore next */',
          'const size = 1',
          '// prettier-ignore',
          'const pair = [1,2]',
          '/** @ts-ignore */',
          'const other = 1',
          '/* istanbul ignore else */',
          'const last = 1',
          '// @ts-nocheck',
          'const unchecked = 1',
          '/* v8 ignore next */',
          'const uncovered = 1',
          '/* node:coverage disable */',
          'const unmeasured = 1',
          '/* node:coverage ignore next 2 */',
          'const alsoUnmeasured = 1'
        ].join('\n'),
        count: 9,
        name: 'a TypeScript, formatter or coverage directive is refused'
      }),
      refused({
        code: [
          '/* vendor types are wrong',
          '   @ts-ignore */',
          "const label: number = 'a'",
          '/**',
          ' * Vendor types are wrong.',
          ' * @ts-expect-error */',
          "const size: number = 'b'",
          '/* vendor types are wrong\r\n** @ts-ignore: until v2 */',
          "const width: number = 'c'",
          '// @ts-ignored, and TypeScript obeys it all the same',
          "const height: number = 'd'"
        ].join('\n'),
        count: 4,
        name: 'a directive on the last line of a block comment is refused, as TypeScript obeys it'
      })
    ],
    valid: [
      {
        code: [
          '// the gate refuses an eslint-disable comment',
          '/** Reads a @ts-expect-error directive written in prose. */',
          '// global state lives in the store',
          '/** eslint-disable is refused here too */',
          '/* The gate refuses this line,',
          '   @ts-ignore',
          '   which TypeScript reads only at the end. */',
          '/* Vendor types are wrong,',
          '   so no @ts-ignore is written here. */',
          'const total = 1'
        ].join('\n'),
        name: 'a comment that only names a directive passes'
      }
    ]
  })
