// ---------------------------------------------------------------------------
// i18n-move-key — a catalog key moves in every catalog and at every reader,
// or nothing changes (harness/literals LIT-23). Each test plants a tree of the
// repository's own contracts, catalogs and sources, moves a key in it and
// reads the files back.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'

import { readArchitecture } from '../eslint-local-rules/architecture.detect.mjs'
import { readLiteralsContract } from '../eslint-local-rules/literals-contract.detect.mjs'
import { moveKey } from './i18n-move-key.mjs'
import { REPO_ROOT } from './verify-i18n-keys.constant.mjs'

const architecture = readArchitecture({ root: REPO_ROOT })
const { contract } = readLiteralsContract({ root: REPO_ROOT })

const EN = 'packages/i18n/src/locales/en.json'
const ES = 'packages/i18n/src/locales/es.json'
const SCREEN = 'apps/web/src/screens/ItemsDashboard/ItemsDashboard.screen.tsx'
const SCREEN_TEST = 'apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.test.tsx'
const RESOURCES = 'packages/i18n/src/locales/resources.constant.ts'

const catalogText = ({ shape }) => `${JSON.stringify(shape, null, 2)}\n`

const planted = []

const plant = ({ files }) => {
  const root = mkdtempSync(join(tmpdir(), 'i18n-move-key-'))
  planted.push(root)
  Object.entries({
    '.agents/contracts/architecture.json': JSON.stringify(architecture),
    '.agents/contracts/literals.json': JSON.stringify(contract),
    ...files
  }).forEach(([path, text]) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  })
  return root
}

const read = ({ path, root }) => readFileSync(join(root, path), 'utf8')

const catalogOf = ({ path, root }) => JSON.parse(read({ path, root }))

// The bytes of every planted file, to prove a refused move wrote nothing.
const snapshot = ({ files, root }) =>
  Object.fromEntries(Object.keys(files).map((path) => [path, read({ path, root })]))

after(() => planted.forEach((root) => rmSync(root, { recursive: true })))

const ITEMS = {
  [EN]: catalogText({ shape: { helper: { retry: 'Retry' }, items: { title: 'Items' } } }),
  [ES]: catalogText({ shape: { helper: { retry: 'Reintentar' }, items: { title: 'Elementos' } } }),
  [SCREEN]: "export const title = t({ key: 'items.title' })\n",
  [SCREEN_TEST]: "expect(t({ key: 'items.title' })).toBe('Items')\n"
}

test('moves a key in every catalog and at every literal call site', () => {
  const root = plant({ files: ITEMS })
  const { changed, refused } = moveKey({ from: 'items.title', root, to: 'screens.ItemsDashboard.title' })
  assert.deepEqual(refused, [])
  assert.deepEqual(changed, [SCREEN_TEST, SCREEN, EN, ES].sort())
  assert.deepEqual(catalogOf({ path: EN, root }), {
    helper: { retry: 'Retry' },
    screens: { ItemsDashboard: { title: 'Items' } }
  })
  assert.deepEqual(catalogOf({ path: ES, root }), {
    helper: { retry: 'Reintentar' },
    screens: { ItemsDashboard: { title: 'Elementos' } }
  })
  assert.equal(
    read({ path: SCREEN, root }),
    "export const title = t({ key: 'screens.ItemsDashboard.title' })\n"
  )
  assert.equal(
    read({ path: SCREEN_TEST, root }),
    "expect(t({ key: 'screens.ItemsDashboard.title' })).toBe('Items')\n"
  )
})

const STATUS = {
  [EN]: catalogText({
    shape: { items: { status: { active: 'Active', past_due: 'Past due' } }, zeta: { note: 'Z' } }
  }),
  [ES]: catalogText({
    shape: { items: { status: { active: 'Activo', past_due: 'Vencido' } }, zeta: { note: 'Z' } }
  }),
  [RESOURCES]: "import en from '#src/locales/en.json'\nexport const ACTIVE = en.items.status.active\n",
  [SCREEN]: [
    "const ACTIVE_KEY = 'items.status.active'",
    'export const label = t({ key: `items.status.${status}` })',
    "const other = 'items.statusLine'",
    ''
  ].join('\n')
}

test('moves a node with its leaves, its template head and its catalog reader', () => {
  const root = plant({ files: STATUS })
  const { refused } = moveKey({ from: 'items.status', root, to: 'screens.ItemsDashboard.status' })
  assert.deepEqual(refused, [])
  const en = catalogOf({ path: EN, root })
  assert.deepEqual(en, {
    screens: { ItemsDashboard: { status: { active: 'Active', past_due: 'Past due' } } },
    zeta: { note: 'Z' }
  })
  assert.deepEqual(Object.keys(en), ['screens', 'zeta'])
  assert.equal(
    read({ path: SCREEN, root }),
    [
      "const ACTIVE_KEY = 'screens.ItemsDashboard.status.active'",
      'export const label = t({ key: `screens.ItemsDashboard.status.${status}` })',
      "const other = 'items.statusLine'",
      ''
    ].join('\n')
  )
  assert.equal(
    read({ path: RESOURCES, root }),
    "import en from '#src/locales/en.json'\nexport const ACTIVE = en.screens.ItemsDashboard.status.active\n"
  )
})

test('keeps the line endings of every file it writes', () => {
  const crlf = Object.fromEntries(
    Object.entries(ITEMS).map(([path, text]) => [path, text.replaceAll('\n', '\r\n')])
  )
  const root = plant({ files: crlf })
  moveKey({ from: 'items.title', root, to: 'screens.ItemsDashboard.title' })
  assert.ok(read({ path: EN, root }).endsWith('}\r\n'))
  assert.ok(!read({ path: EN, root }).replaceAll('\r\n', '').includes('\n'))
  assert.ok(read({ path: SCREEN, root }).endsWith('})\r\n'))
})

const refusalOf = ({ files, from, to }) => {
  const root = plant({ files })
  const before = snapshot({ files, root })
  const { changed, refused } = moveKey({ from, root, to })
  assert.deepEqual(changed, [])
  assert.deepEqual(snapshot({ files, root }), before)
  return refused.join('\n')
}

test('refuses a move onto a key that exists, and changes nothing', () => {
  assert.match(
    refusalOf({ files: ITEMS, from: 'items.title', to: 'helper.retry' }),
    /`helper\.retry` already exists in `packages\/i18n\/src\/locales\/en\.json`/u
  )
  assert.match(
    refusalOf({ files: ITEMS, from: 'items.title', to: 'helper.retry.label' }),
    /`helper\.retry` is a key of `packages\/i18n\/src\/locales\/en\.json`/u
  )
  assert.match(
    refusalOf({ files: ITEMS, from: 'items', to: 'items.title.all' }),
    /moves `items` inside itself/u
  )
})

test('refuses a target no owner holds or cased against the contract, and changes nothing', () => {
  assert.match(
    refusalOf({ files: ITEMS, from: 'items.title', to: 'screens.Gone.title' }),
    /no block `Gone` in the layer `screens` of any app/u
  )
  assert.match(
    refusalOf({ files: ITEMS, from: 'items.title', to: 'about.title' }),
    /its root `about` is neither a block layer/u
  )
  assert.match(
    refusalOf({ files: ITEMS, from: 'items.title', to: 'helper.Retry-Title' }),
    /the segment `Retry-Title` is not camelCase/u
  )
})

test('refuses a key one catalog lacks, and changes nothing', () => {
  const files = {
    ...ITEMS,
    [ES]: catalogText({ shape: { helper: { retry: 'Reintentar' } } })
  }
  assert.match(
    refusalOf({ files, from: 'items.title', to: 'screens.ItemsDashboard.title' }),
    /`items\.title` is missing from `packages\/i18n\/src\/locales\/es\.json`/u
  )
  assert.match(
    refusalOf({ files, from: 'items.nothing', to: 'screens.ItemsDashboard.title' }),
    /`items\.nothing` is in no catalog/u
  )
})

test('refuses a move a template head reads beyond the moved node, and changes nothing', () => {
  const files = { ...ITEMS, [SCREEN]: 'export const label = t({ key: `items.${name}` })\n' }
  assert.match(
    refusalOf({ files, from: 'items.title', to: 'screens.ItemsDashboard.title' }),
    /`apps\/web\/src\/screens\/ItemsDashboard\/ItemsDashboard\.screen\.tsx` reads `items\.` with a template, which reaches beyond `items\.title`: move `items` whole/u
  )
})

test('refuses a catalog reader the target cannot be read through, and changes nothing', () => {
  const files = {
    ...ITEMS,
    'apps/web/src/lib/query-cache/index.ts': 'export {}\n',
    [RESOURCES]: "import en from '#src/locales/en.json'\nexport const TITLE = en.items.title\n"
  }
  assert.match(
    refusalOf({ files, from: 'items.title', to: 'lib.query-cache.title' }),
    /`packages\/i18n\/src\/locales\/resources\.constant\.ts` reads `items\.title` as a member chain, and `lib\.query-cache\.title` is no member chain/u
  )
})
