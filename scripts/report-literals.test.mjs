// ---------------------------------------------------------------------------
// report-literals — the backlog of the literal family (harness/literals
// LIT-21), measured on a planted tree that holds the repository's own
// contracts and one literal of a few kinds.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'

import { REPO_ROOT } from './report-literals.constant.mjs'
import { reportLiterals } from './report-literals.mjs'

const CONTRACTS = ['.agents/contracts/architecture.json', '.agents/contracts/literals.json']

const FILES = {
  'apps/web/src/components/ui/Glyph/Glyph.component.tsx':
    'export const Glyph = () => <Text>Inbox</Text>\n',
  'apps/web/src/components/ui/Glyph/Glyph.constant.ts':
    "export const GOOGLE_BLUE = '#4285F4'\n",
  'apps/web/src/components/ui/Glyph/__tests__/Glyph.component.test.tsx':
    "export const read = () => ({ label: 'Inbox', size: 28 })\n",
  'apps/web/src/helpers/pure.helper.ts': [
    "import { THEME } from '@/constants/theme.constant'",
    "export const isText = ({ value }) => typeof value === 'string' && THEME"
  ].join('\n'),
  'apps/web/src/screens/Home/Home.screen.tsx':
    'export const Home = () => <Button size={28} variant="primary" />\n',
  'packages/core/src/errors/codes.helper.ts':
    "export const isGone = ({ code }) => code === 'NOT_FOUND'\n"
}

const plantTree = ({ contracts, files }) => {
  const root = mkdtempSync(join(tmpdir(), 'report-literals-'))
  after(() => rmSync(root, { recursive: true }))
  contracts.forEach((contract) => {
    mkdirSync(dirname(join(root, contract)), { recursive: true })
    copyFileSync(join(REPO_ROOT, contract), join(root, contract))
  })
  Object.entries(files).forEach(([path, text]) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  })
  return root
}

const kindsOf = ({ report }) =>
  Object.fromEntries(report.kinds.map(({ count, kind }) => [kind, count]))

const destinationOf = ({ kind, report }) =>
  report.refused.find((item) => item.kind === kind).destination

test('counts a planted literal of every kind under its destination', () => {
  const root = plantTree({ contracts: CONTRACTS, files: FILES })
  const report = reportLiterals({ root })
  assert.equal(report.files, 5)
  assert.deepEqual(kindsOf({ report }), {
    comparison: 1,
    copy: 1,
    'jsx-prop': 1,
    number: 1,
    'raw-colour': 1
  })
  assert.equal(
    destinationOf({ kind: 'comparison', report }),
    'packages/core/src/errors/codes.constant.ts'
  )
  assert.equal(
    destinationOf({ kind: 'jsx-prop', report }),
    'apps/web/src/screens/Home/Home.constant.ts'
  )
  assert.equal(destinationOf({ kind: 'raw-colour', report }), 'packages/tokens/src')
  assert.equal(destinationOf({ kind: 'copy', report }), 'packages/i18n/src/locales')
})

test('names the fault of a literals contract that fails, and counts nothing', () => {
  const root = plantTree({ contracts: [], files: FILES })
  const report = reportLiterals({ root })
  assert.deepEqual(report.refused, [])
  assert.match(report.contractFindings[0], /literals\.json: cannot be read/u)
})
