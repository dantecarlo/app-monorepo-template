// ---------------------------------------------------------------------------
// verify-i18n-keys — the catalogs mirror the code (harness/literals LIT-15 to
// LIT-17). The cases drive the gate through `run` on contexts built in memory
// from the repository's own contracts, so scripts/validate.test.mjs can re-run
// them against the blinded gate, where they must fail. The checks read a
// planted tree through `readKeysContext`.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { readArchitecture } from '../eslint-local-rules/architecture.detect.mjs'
import { readLiteralsContract } from '../eslint-local-rules/literals-contract.detect.mjs'
import { registerCases } from './gate/cases.mjs'
import { gate, readKeysContext } from './verify-i18n-keys.mjs'
import { REPO_ROOT } from './verify-i18n-keys.constant.mjs'

const architecture = readArchitecture({ root: REPO_ROOT })
const { contract } = readLiteralsContract({ root: REPO_ROOT })

const NO_BLOCKS = {
  containers: [],
  lib: [],
  providers: [],
  screens: [],
  services: [],
  templates: [],
  ui: []
}

const contextOf = ({ blocks = {}, heads = [], keys, layers = architecture, used = keys }) => ({
  architecture: layers,
  blocks: new Map(
    Object.entries({ ...NO_BLOCKS, ...blocks }).map(([layer, names]) => [layer, new Set(names)])
  ),
  contract,
  contractFindings: [],
  heads,
  keys,
  used: new Set(used)
})

export const cases = [
  {
    context: () =>
      contextOf({
        blocks: { services: ['Auth'], templates: ['AuthTemplate'] },
        keys: [
          'items.title',
          'providers.Theme.label',
          'screens.Gone.title',
          'services.Auth.error.rateLimited',
          'templates.AuthTemplate.title'
        ]
      }),
    expected: 3,
    name: 'refuses a node whose root or block the contract does not hold'
  },
  {
    context: () =>
      contextOf({
        blocks: { features: ['Billing'] },
        keys: ['features.Billing.title'],
        layers: {
          layers: [
            {
              block: { barrel: true, casing: 'PascalCase', children: {}, entry: null },
              folder: 'features',
              id: 'features'
            }
          ]
        }
      }),
    expected: 0,
    name: "reads the roots from the repository's contract"
  },
  {
    context: () =>
      contextOf({
        blocks: { screens: ['ItemsDashboard'] },
        heads: ['screens.ItemsDashboard.status.'],
        keys: ['helper.retry', 'screens.ItemsDashboard.status.active'],
        used: []
      }),
    expected: 1,
    name: 'refuses an unused key and passes one a template literal reaches'
  },
  {
    context: () =>
      contextOf({
        blocks: { lib: ['Routing'], screens: ['itemsDashboard'] },
        keys: [
          'helper.Retry-Label',
          'helper.error.byCode.404',
          'helper.status.past_due',
          'lib.Routing.label',
          'screens.itemsDashboard.title'
        ]
      }),
    expected: 3,
    name: 'refuses a segment cased against the contract and passes the two exceptions'
  },
  {
    context: () =>
      contextOf({
        blocks: { screens: ['ItemsDashboard'] },
        keys: ['helper.error.network', 'screens.ItemsDashboard.components.ItemCard.title']
      }),
    expected: 1,
    name: "refuses a screen-local component the screen's folder does not hold"
  }
]

// A planted tree: the repository's contracts, a catalog and two sources,
// made only when a check runs, so an import of these cases plants nothing.
const planted = { current: null }

const plant = ({ files }) => {
  planted.current = mkdtempSync(join(tmpdir(), 'verify-i18n-keys-'))
  Object.entries(files).forEach(([path, text]) => {
    mkdirSync(dirname(join(planted.current, path)), { recursive: true })
    writeFileSync(join(planted.current, path), text)
  })
  return planted.current
}

const PLANTED = {
  '.agents/contracts/architecture.json': JSON.stringify(architecture),
  '.agents/contracts/literals.json': JSON.stringify(contract),
  'apps/web/src/screens/ItemsDashboard/ItemsDashboard.screen.tsx': [
    "t({ key: 'screens.ItemsDashboard.title' })",
    't({ key: `screens.ItemsDashboard.status.${status}` })'
  ].join('\n'),
  'packages/i18n/src/locales/en.json': JSON.stringify({
    helper: { retry: 'Retry' },
    screens: { ItemsDashboard: { status: { active: 'Active' }, title: 'Items' } }
  }),
  'packages/i18n/src/locales/resources.constant.ts': [
    "import en from '#src/locales/en.json'",
    'export const APP_NAME = en.helper.retry'
  ].join('\n')
}

const checks = [
  {
    name: 'reads the keys, the uses and the blocks of a planted tree',
    run: () => {
      const context = readKeysContext({ root: plant({ files: PLANTED }) })
      assert.deepEqual(context.keys, [
        'helper.retry',
        'screens.ItemsDashboard.status.active',
        'screens.ItemsDashboard.title'
      ])
      assert.ok(context.used.has('screens.ItemsDashboard.title'))
      assert.ok(context.used.has('helper.retry'))
      assert.deepEqual(context.heads, ['screens.ItemsDashboard.status.'])
      assert.ok(context.blocks.get('screens').has('ItemsDashboard'))
      assert.deepEqual(gate.run(context), [])
    }
  },
  {
    name: 'names the fault of a literals contract that fails, and judges no key',
    run: () => {
      const context = readKeysContext({ root: join(tmpdir(), 'verify-i18n-keys-no-such-root') })
      assert.equal(context.keys.length, 0)
      assert.match(gate.run(context)[0], /literals\.json: cannot be read/u)
    }
  }
]

registerCases({
  cases,
  checks,
  cleanup: () => {
    if (planted.current) rmSync(planted.current, { recursive: true })
  },
  gate,
  meta: import.meta
})
