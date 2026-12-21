// The census reads a translation key where the translator takes it: the `key`
// property of the one object `t` takes (packages/i18n ITranslateParams), as
// harness/lint-rules LINT-09 shaped it. Run from the repository root:
//   node --test openspec/changes/2026-12-05-no-magic-strings/census.key.test.mjs

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { classifySource } from './census.mjs'

const kindsOf = ({ source }) =>
  classifySource({ file: 'apps/web/src/components/ui/Sample/Sample.component.tsx', source }).map(({ kind, value }) => [kind, value])

test('a key given to t in its one object is a translation key', () => {
  assert.deepEqual(kindsOf({ source: "t({ key: 'common.loading' })" }), [['allowed:translation-key', 'common.loading']])
})

test('a template key given to t in its one object is a translation key', () => {
  assert.deepEqual(kindsOf({ source: 't({ key: `items.status.${status}` })' }), [['allowed:translation-key', 'items.status.${…}']])
})

test('a key property of an object given to another call is not a translation key', () => {
  assert.notEqual(kindsOf({ source: "track({ key: 'common.loading' })" })[0][0], 'allowed:translation-key')
})
