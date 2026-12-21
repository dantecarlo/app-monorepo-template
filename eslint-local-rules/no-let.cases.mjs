// ---------------------------------------------------------------------------
// The cases of local/no-let (harness/lint-rules LINT-04), run by
// ./index.test.mjs through `registerNoLetCases`.
// ---------------------------------------------------------------------------

import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import localRules from './index.mjs'

const RULE = 'no-let'
const MESSAGE_ID = 'noLet'

// ./hardening.cases.mjs reads them too, to prove each fix.
export const NO_LET_CASES = {
  invalid: [
    {
      code: [
        'let total = 0',
        'if (ready) total = 1',
        'let label = "a"',
        'export const read = () => label'
      ].join('\n'),
      errors: [{ messageId: MESSAGE_ID }, { messageId: MESSAGE_ID }],
      name: 'a let is refused, and one never reassigned is fixed to const',
      output: [
        'let total = 0',
        'if (ready) total = 1',
        'const label = "a"',
        'export const read = () => label'
      ].join('\n')
    },
    {
      code: 'let pending\nexport const later = () => pending',
      errors: [{ messageId: MESSAGE_ID }],
      name: 'a let with no value is refused and left as it is',
      output: null
    },
    {
      code: 'for (let item of items) use({ item })',
      errors: [{ messageId: MESSAGE_ID }],
      name: 'a loop binding never reassigned is fixed to const',
      output: 'for (const item of items) use({ item })'
    }
  ],
  valid: [
    {
      code: 'const total = ready ? 1 : 0',
      name: 'a const passes'
    }
  ]
}

export const registerNoLetCases = () =>
  new RuleTester({
    languageOptions: {
      ecmaVersion: 'latest',
      parser: tseslint.parser,
      sourceType: 'module'
    }
  }).run(RULE, localRules.rules[RULE], NO_LET_CASES)
