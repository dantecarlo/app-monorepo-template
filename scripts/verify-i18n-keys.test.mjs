// ---------------------------------------------------------------------------
// verify-i18n-keys — the catalogs mirror the code (harness/literals LIT-15 to
// LIT-17). The cases drive the gate through `run` on contexts built in memory
// from the repository's own contracts, so scripts/validate.test.mjs can re-run
// them against the blinded gate, where they must fail. The checks read a
// planted tree through `readKeysContext`.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { readArchitecture } from '../eslint-local-rules/architecture.detect.mjs'
import { readLiteralsContract } from '../eslint-local-rules/literals-contract.detect.mjs'
import { registerCases } from './gate/cases.mjs'
import { gate, readKeysContext } from './verify-i18n-keys.mjs'
import { KEY_RULE, REPO_ROOT } from './verify-i18n-keys.constant.mjs'

const GATE_SCRIPT = fileURLToPath(new URL('verify-i18n-keys.mjs', import.meta.url))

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

// The file an in-memory case says names a key or a head, one no block owns,
// and the catalog it says holds every key.
const NAMED_IN = [{ owner: null, path: 'apps/web/src/app/page.tsx' }]
const HELD_IN = ['packages/i18n/src/locales/en.json']

const contextOf = ({ blocks = {}, heads = [], keys, layers = architecture, used = keys }) => ({
  architecture: layers,
  blocks: new Map(
    Object.entries({ ...NO_BLOCKS, ...blocks }).map(([layer, names]) => [layer, new Set(names)])
  ),
  contract,
  contractFindings: [],
  headsBy: new Map(heads.map((head) => [head, NAMED_IN])),
  holders: new Map(keys.map((key) => [key, HELD_IN])),
  keys,
  namedBy: new Map(used.map((key) => [key, NAMED_IN]))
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

// The planted trees: the repository's contracts, a catalog and its sources,
// made only when a check runs, so an import of these cases plants nothing,
// and every one removed after the last test.
const planted = []

const plant = ({ files }) => {
  const root = mkdtempSync(join(tmpdir(), 'verify-i18n-keys-'))
  planted.push(root)
  Object.entries(files).forEach(([path, text]) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  })
  return root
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

// LIT-15's catalog, named by a screen, a ui block, a template, a service and
// a route entry no block owns.
const OWNERLESS = {
  '.agents/contracts/architecture.json': JSON.stringify(architecture),
  '.agents/contracts/literals.json': JSON.stringify(contract),
  'apps/mobile/src/screens/ItemsDashboard/ItemsDashboard.screen.tsx': [
    "t({ key: 'items.title' })",
    "t({ key: 'screens.Gone.title' })"
  ].join('\n'),
  'apps/web/src/app/page.tsx': "t({ key: 'providers.Theme.label' })",
  'apps/web/src/components/ui/ItemCard/ItemCard.component.tsx': "t({ key: 'items.title' })",
  'apps/web/src/screens/ItemsDashboard/ItemsDashboard.screen.tsx': "t({ key: 'items.title' })",
  'apps/web/src/services/Auth/Auth.adapter.ts': "const KEY = 'services.Auth.error.rateLimited'",
  'apps/web/src/templates/AuthTemplate/AuthTemplate.template.tsx':
    "t({ key: 'templates.AuthTemplate.title' })",
  'packages/i18n/src/locales/en.json': JSON.stringify({
    items: { title: 'Items' },
    providers: { Theme: { label: 'Theme' } },
    screens: { Gone: { title: 'Gone' } },
    services: { Auth: { error: { rateLimited: 'Wait' } } },
    templates: { AuthTemplate: { title: 'Sign in' } }
  })
}

// LIT-17's catalog, every key named by a screen.
const MISCASED = {
  '.agents/contracts/architecture.json': JSON.stringify(architecture),
  '.agents/contracts/literals.json': JSON.stringify(contract),
  'apps/web/src/lib/Routing/routing.constant.ts': "const KEY = 'lib.Routing.label'",
  'apps/web/src/screens/itemsDashboard/itemsDashboard.screen.tsx': [
    "t({ key: 'screens.itemsDashboard.title' })",
    "t({ key: 'helper.Retry-Label' })"
  ].join('\n'),
  'packages/i18n/src/locales/en.json': JSON.stringify({
    helper: { 'Retry-Label': 'Retry' },
    lib: { Routing: { label: 'Route' } },
    screens: { itemsDashboard: { title: 'Items' } }
  })
}

// The detail of each key's finding of `rule`, from a planted tree.
const detailsOf = ({ files, rule }) =>
  Object.fromEntries(
    gate
      .run(readKeysContext({ root: plant({ files }) }))
      .filter((finding) => finding.rule === rule)
      .map(({ detail, key }) => [key, detail])
  )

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
      assert.deepEqual(context.namedBy.get('screens.ItemsDashboard.title'), [
        {
          owner: 'screens.ItemsDashboard',
          path: 'apps/web/src/screens/ItemsDashboard/ItemsDashboard.screen.tsx'
        }
      ])
      assert.deepEqual(context.namedBy.get('helper.retry'), [
        { owner: null, path: 'packages/i18n/src/locales/resources.constant.ts' }
      ])
      assert.deepEqual([...context.headsBy.keys()], ['screens.ItemsDashboard.status.'])
      assert.ok(context.blocks.get('screens').has('ItemsDashboard'))
      assert.deepEqual(gate.run(context), [])
    }
  },
  {
    name: 'a catalog finding names the owner path',
    run: () => {
      const details = detailsOf({ files: OWNERLESS, rule: KEY_RULE.OWNER })
      assert.deepEqual(Object.keys(details).sort(), [
        'items.title',
        'providers.Theme.label',
        'screens.Gone.title'
      ])
      assert.match(
        details['items.title'],
        /move it to `screens\.ItemsDashboard\.title` or `ui\.ItemCard\.title`, a key for each block that names it, or under a shared root \(brand, helper\) for text they share$/u
      )
      assert.match(
        details['screens.Gone.title'],
        /move it to `screens\.ItemsDashboard\.title`: `pnpm i18n:move-key screens\.Gone\.title screens\.ItemsDashboard\.title`$/u
      )
      assert.match(
        details['providers.Theme.label'],
        /`apps\/web\/src\/app\/page\.tsx` names it outside any block: move it under the block that renders that text, or a shared root \(brand, helper\)$/u
      )
    }
  },
  {
    name: 'a casing finding names the key recased',
    run: () => {
      const details = detailsOf({ files: MISCASED, rule: KEY_RULE.CASING })
      assert.deepEqual(Object.keys(details).sort(), [
        'helper.Retry-Label',
        'lib.Routing.label',
        'screens.itemsDashboard.title'
      ])
      assert.match(details['screens.itemsDashboard.title'], /recase it to `screens\.ItemsDashboard\.title`/u)
      assert.match(details['lib.Routing.label'], /recase it to `lib\.routing\.label`/u)
      assert.match(
        details['helper.Retry-Label'],
        /recase it to `helper\.retryLabel` in every catalog and at every call site: `pnpm i18n:move-key helper\.Retry-Label helper\.retryLabel`$/u
      )
      assert.doesNotMatch(details['lib.Routing.label'], /pnpm i18n:move-key/u)
    }
  },
  {
    name: '--file reports only the keys that file names or its block owns',
    run: () => {
      const screen = 'apps/web/src/screens/ItemsDashboard/ItemsDashboard.screen.tsx'
      const root = plant({
        files: {
          ...OWNERLESS,
          'packages/i18n/src/locales/en.json': JSON.stringify({
            items: { title: 'Items' },
            providers: { Theme: { label: 'Theme' } },
            screens: { Gone: { title: 'Gone' }, ItemsDashboard: { subtitle: 'Sub' } },
            services: { Auth: { error: { rateLimited: 'Wait' } } },
            templates: { AuthTemplate: { title: 'Sign in' } }
          })
        }
      })
      const run = spawnSync(process.execPath, [GATE_SCRIPT, '--root', root, '--file', screen], {
        encoding: 'utf8'
      })
      assert.equal(run.status, 1)
      const reported = run.stderr
        .split('\n')
        .filter((line) => line.startsWith('  '))
        .map((line) => line.trim().split(':')[0])
      assert.deepEqual(reported, ['items.title', 'screens.ItemsDashboard.subtitle'])
      assert.match(run.stderr, /2 key\(s\) of the catalogs that .*ItemsDashboard\.screen\.tsx names or its block owns/u)
      const missing = spawnSync(
        process.execPath,
        [GATE_SCRIPT, '--root', root, '--file', 'apps/web/src/screens/Nowhere/Nowhere.screen.tsx'],
        { encoding: 'utf8' }
      )
      assert.equal(missing.status, 1)
      assert.match(missing.stderr, /Nowhere\.screen\.tsx: no such file under the root/u)
    }
  },
  {
    name: 'prints the deletion of an unused key and applies nothing',
    run: () => {
      const files = {
        ...PLANTED,
        'packages/i18n/src/locales/es.json': JSON.stringify({
          helper: { retry: 'Reintentar' },
          screens: { ItemsDashboard: { status: { active: 'Activo' }, title: 'Elementos' } }
        }),
        'packages/i18n/src/locales/resources.constant.ts': 'export const NONE = null'
      }
      const root = plant({ files })
      const catalogs = ['packages/i18n/src/locales/en.json', 'packages/i18n/src/locales/es.json']
      const before = catalogs.map((path) => readFileSync(join(root, path), 'utf8'))
      const run = spawnSync(process.execPath, [GATE_SCRIPT, '--root', root], { encoding: 'utf8' })
      assert.equal(run.status, 1)
      assert.match(
        run.stderr,
        /helper\.retry: no source file names it, whole or as a template's leading text: delete it from `packages\/i18n\/src\/locales\/en\.json` and `packages\/i18n\/src\/locales\/es\.json`/u
      )
      assert.deepEqual(
        catalogs.map((path) => readFileSync(join(root, path), 'utf8')),
        before
      )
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
  cleanup: () => planted.forEach((root) => rmSync(root, { recursive: true })),
  gate,
  meta: import.meta
})
