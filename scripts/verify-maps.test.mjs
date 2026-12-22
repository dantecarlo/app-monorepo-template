// ---------------------------------------------------------------------------
// verify-maps — what the gate leaves to the literal family (harness/literals
// LIT-20): run as a process over a scratch tree in the OS temp directory,
// which `withScratchTree` removes, and with the local plugin and the config
// read as they are.
//
// Usage:
//   node --test scripts/verify-maps.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { createConfig } from '../eslint.config.mjs'
import localRules from '../eslint-local-rules/index.mjs'
import { withScratchTree } from './gate/scratch.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const GATE = join(HERE, 'verify-maps.mjs')
const REPO_ROOT = join(HERE, '..')

// A tree whose map names its one app and whose component holds a colour and
// a number the retired checks (B) and (C) refused.
const TREE = {
  'apps/sample/package.json': '{ "name": "sample" }\n',
  'apps/sample/src/components/Card/Card.component.tsx': [
    "export const Card = ({ run }) => {",
    '  setTimeout(run, 800)',
    "  return <p style={{ color: '#ff0000' }} />",
    '}',
    ''
  ].join('\n'),
  'docs/maps/global-map.md': '# Map\n\n`apps/sample/src/components/Card`\n'
}

test('leaves numbers and colours to the literal rules', () => {
  const run = withScratchTree({
    files: TREE,
    prefix: 'verify-maps-',
    use: ({ root }) =>
      spawnSync(process.execPath, [GATE, '--root', root], { encoding: 'utf8' })
  })
  assert.equal(run.status, 0, run.stderr)
  assert.doesNotMatch(run.stdout + run.stderr, /#ff0000|800/u)

  assert.equal(Object.hasOwn(localRules.rules, 'no-inline-tailwind-classname'), false)
  const selectors = createConfig({ workspaceRoot: REPO_ROOT })
    .flatMap(({ rules }) => [rules?.['no-restricted-syntax'] ?? []].flat())
    .filter((entry) => typeof entry === 'object')
    .map(({ selector }) => selector)
  assert.equal(
    selectors.some((selector) => selector.startsWith('JSXExpressionContainer > Literal')),
    false
  )
})
