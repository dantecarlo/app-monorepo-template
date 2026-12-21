// ---------------------------------------------------------------------------
// The cases of local/no-jsx-spread (harness/lint-rules LINT-03), run by
// ./index.test.mjs through `registerNoJsxSpreadCases`: each sample is linted
// by the plugin's rule and by ours, which must report the same nodes under
// the same message id, options included, and differ only in the text.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { Linter } from 'eslint'
import react from 'eslint-plugin-react'
import tseslint from 'typescript-eslint'

import localRules from './index.mjs'

const PLUGIN_RULE = 'jsx-props-no-spreading'

const SAMPLES = [
  {
    code: 'const a = <button {...props} />',
    name: 'an HTML tag',
    reported: 1
  },
  {
    code: 'const a = <Card {...props} />',
    name: 'a component',
    reported: 1
  },
  {
    code: 'const a = <Screen.Header {...props} />',
    name: 'a member component',
    reported: 1
  },
  {
    code: 'const a = <Card {...{ title: "x" }} {...rest} id="a" />',
    name: 'two spreads, one of an object literal',
    reported: 2
  },
  {
    code: 'const a = <Card {...props} /> as JSX.Element',
    name: 'a spread in a typed expression',
    reported: 1
  },
  {
    code: 'const a = <Card id="a" style={{ ...base }} />',
    name: 'an object spread inside a prop',
    reported: 0
  },
  {
    code: 'const a = <Card>{...items}</Card>',
    name: 'a spread child',
    reported: 0
  },
  {
    code: 'const a = <><Card {...props} /><button {...props} /></>',
    name: 'the html option of the plugin',
    options: [{ html: 'ignore' }],
    reported: 1
  }
]

const lintWith = ({ code, options = [], rule }) =>
  new Linter().verify(
    code,
    [
      {
        files: ['**/*.tsx'],
        languageOptions: {
          parser: tseslint.parser,
          parserOptions: { ecmaFeatures: { jsx: true } }
        },
        plugins: { judged: { rules: { spread: rule } } },
        rules: { 'judged/spread': ['error', ...options] }
      }
    ],
    { filename: 'sample.tsx' }
  )

// Everything a finding says but its text.
const whereOf = ({ ...finding }) =>
  Object.entries(finding).filter(([key]) => key !== 'message')

export const registerNoJsxSpreadCases = () => {
  describe('no-jsx-spread', () => {
    SAMPLES.forEach(({ name, reported, ...sample }) => {
      test(`reports what the plugin's rule reports: ${name}`, () => {
        const theirs = lintWith({
          ...sample,
          rule: react.rules[PLUGIN_RULE]
        })
        const ours = lintWith({
          ...sample,
          rule: localRules.rules['no-jsx-spread']
        })
        assert.equal(theirs.length, reported)
        assert.deepEqual(ours.map(whereOf), theirs.map(whereOf))
        assert.ok(
          ours.every(({ message }) => message.startsWith('Name each prop'))
        )
      })
    })
  })
}
