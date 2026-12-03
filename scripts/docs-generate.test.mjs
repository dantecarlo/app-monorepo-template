// ---------------------------------------------------------------------------
// The cases of scripts/docs-generate.mjs and its screen-templates generator
// (TMPL-01, TMPL-07, UIC-02). The repository cases read this repository's
// templates once; the fixture cases build a small workspace of one app and a
// contracts package, so a contract can change without touching the real one.
//
// Run: node --test scripts/docs-generate.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { after, before, test } from 'node:test'

import { applyBlocks, blocksOf, runGenerators } from './docs-generate.mjs'
import { renderTable, renderTree } from './docs-generators/render.mjs'
import { withScratchTree } from './gate/scratch.mjs'
import {
  generateScreenTemplates,
  SCREEN_TEMPLATES_DOCUMENT,
  SCREEN_TEMPLATES_ID,
  screenTemplatesGenerator
} from './docs-generators/screen-templates.mjs'
import { dropRegions } from './manifest.mjs'

const REPO_ROOT = resolve(import.meta.dirname, '..')
const PRESETS = 'screen-templates'
const PRESET_TEMPLATES = ['InfoTemplate', 'StatusTemplate']

let repository = { blocks: new Map(), findings: [] }
before(() => {
  repository = generateScreenTemplates({ root: REPO_ROOT })
})

const readDocument = () =>
  readFileSync(join(REPO_ROOT, SCREEN_TEMPLATES_DOCUMENT), 'utf8')

test('the screen-templates tables match the contracts', () => {
  assert.deepEqual(repository.findings, [])
  const applied = applyBlocks({
    blocks: repository.blocks,
    markdown: readDocument(),
    prefix: SCREEN_TEMPLATES_ID
  })
  assert.deepEqual(
    {
      orphaned: applied.orphaned,
      stale: applied.stale,
      unmarked: applied.unmarked
    },
    { orphaned: [], stale: [], unmarked: [] }
  )
})

test('writes only between the markers', () => {
  const markdown = [
    '# Title',
    '',
    'Prose before.',
    '',
    '<!-- generated:demo/Table -->',
    'an old table',
    '<!-- /generated:demo/Table -->',
    '',
    'Prose after.',
    ''
  ].join('\r\n')
  const applied = applyBlocks({
    blocks: new Map([['demo/Table', '| a |\n| - |']]),
    markdown,
    prefix: 'demo'
  })
  assert.deepEqual(applied.stale, ['demo/Table'])
  assert.equal(
    applied.markdown,
    [
      '# Title',
      '',
      'Prose before.',
      '',
      '<!-- generated:demo/Table -->',
      '',
      '| a |',
      '| - |',
      '',
      '<!-- /generated:demo/Table -->',
      '',
      'Prose after.',
      ''
    ].join('\r\n')
  )
})

test('a table whose markers are gone is skipped', () => {
  const pruned = dropRegions({ owner: PRESETS, text: readDocument() })
  const kept = new Map(
    [...repository.blocks].filter(
      ([id]) => !PRESET_TEMPLATES.some((name) => id.endsWith(`/${name}`))
    )
  )
  const applied = applyBlocks({
    blocks: kept,
    markdown: pruned,
    prefix: SCREEN_TEMPLATES_ID
  })
  assert.deepEqual(
    [
      ...blocksOf({ markdown: pruned.replaceAll('\r\n', '\n') }).keys()
    ].sort(),
    [...kept.keys()].sort()
  )
  assert.deepEqual(
    {
      orphaned: applied.orphaned,
      stale: applied.stale,
      unmarked: applied.unmarked
    },
    { orphaned: [], stale: [], unmarked: [] }
  )
})

// ---------------------------------------------------------------------------
// A workspace of one app and a contracts package
// ---------------------------------------------------------------------------

const FIXTURE_ROOT = mkdtempSync(join(tmpdir(), 'docs-generate-'))
after(() => rmSync(FIXTURE_ROOT, { recursive: true }))

const TEMPLATES = 'apps/web/src/components/templates'
const CONTRACT = 'packages/ui-contracts/src/index.ts'

const writeFixture = ({ path, text }) => {
  const file = join(FIXTURE_ROOT, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text)
}

const FIXTURE = {
  'apps/web/tsconfig.json': JSON.stringify({
    compilerOptions: {
      module: 'ESNext',
      moduleResolution: 'Bundler',
      paths: { '@/*': ['./src/*'], '@app/*': ['../../packages/*/src'] },
      skipLibCheck: true,
      strict: true,
      target: 'ES2022'
    },
    include: ['src/**/*.ts']
  }),
  [CONTRACT]:
    'export interface ICardTemplateContract {\n  title: string\n}\n',
  [`${TEMPLATES}/BareTemplate/index.ts`]:
    "export { BareTemplate } from '@/components/templates/BareTemplate/BareTemplate.component'\n",
  [`${TEMPLATES}/BareTemplate/BareTemplate.component.ts`]: [
    'export interface IBareTemplateProps {',
    '  title: string',
    '}',
    'export const BareTemplate = ({ title }: IBareTemplateProps): string => title',
    ''
  ].join('\n'),
  [`${TEMPLATES}/CardTemplate/index.ts`]:
    "export { CardTemplate } from '@/components/templates/CardTemplate/CardTemplate.component'\n",
  [`${TEMPLATES}/CardTemplate/CardTemplate.component.ts`]: [
    "import type { ICardTemplateContract } from '@app/ui-contracts'",
    'export const CardTemplate = ({ title }: ICardTemplateContract): string => title',
    ''
  ].join('\n'),
  [SCREEN_TEMPLATES_DOCUMENT]: [
    '# Screen templates',
    '',
    '<!-- generated:screen-templates/BareTemplate -->',
    '<!-- /generated:screen-templates/BareTemplate -->',
    '',
    '<!-- generated:screen-templates/CardTemplate -->',
    '<!-- /generated:screen-templates/CardTemplate -->',
    ''
  ].join('\n')
}

before(() => {
  for (const [path, text] of Object.entries(FIXTURE))
    writeFixture({ path, text })
  runGenerators({
    check: false,
    generators: [screenTemplatesGenerator],
    root: FIXTURE_ROOT
  })
})

const checkFixture = () =>
  runGenerators({
    check: true,
    generators: [screenTemplatesGenerator],
    root: FIXTURE_ROOT
  })

test('a template whose type file does not take its contract is named', () => {
  assert.deepEqual(checkFixture(), [
    `${SCREEN_TEMPLATES_ID}: web/BareTemplate.BareTemplate: its props take nothing from a contract of @app/ui-contracts`
  ])
})

test('a stale generated table is named', () => {
  writeFixture({
    path: CONTRACT,
    text: 'export interface ICardTemplateContract {\n  subtitle: string\n  title: string\n}\n'
  })
  assert.ok(
    checkFixture().includes(
      `${SCREEN_TEMPLATES_DOCUMENT}: the block screen-templates/CardTemplate is stale: run \`pnpm docs:generate\` and commit the result`
    )
  )
})

// ---------------------------------------------------------------------------
// The registry: a generator names every document it writes into (DOCDRIFT-05)
// ---------------------------------------------------------------------------

const marked = ({ ids }) =>
  ids
    .map(
      (id) => `<!-- generated:${id} -->\nold\n<!-- /generated:${id} -->\n`
    )
    .join('\n')

const demoGenerator = ({ documents, ids }) => ({
  documents,
  generate: () => ({
    blocks: new Map(ids.map((id) => [id, `text of ${id}`])),
    findings: []
  }),
  id: 'demo'
})

test('one generator writes blocks into each of its documents', () => {
  withScratchTree({
    files: {
      'docs/a.md': `# a\n\nhand text a\n\n${marked({ ids: ['demo/A'] })}`,
      'docs/b.md': `# b\n\n${marked({ ids: ['demo/B'] })}\nhand text b\n`
    },
    prefix: 'docs-generate-registry-',
    use: ({ root }) => {
      const generators = [
        demoGenerator({
          documents: ['docs/a.md', 'docs/b.md'],
          ids: ['demo/A', 'demo/B']
        })
      ]
      assert.deepEqual(
        runGenerators({ check: false, generators, root }),
        []
      )
      const a = readFileSync(join(root, 'docs/a.md'), 'utf8')
      const b = readFileSync(join(root, 'docs/b.md'), 'utf8')
      assert.match(a, /hand text a/u)
      assert.match(a, /text of demo\/A/u)
      assert.doesNotMatch(a, /text of demo\/B/u)
      assert.match(b, /text of demo\/B/u)
      assert.match(b, /hand text b/u)
      assert.deepEqual(
        runGenerators({ check: true, generators, root }),
        []
      )
    }
  })
})

test("a block that none of the generator's documents marks is named", () => {
  withScratchTree({
    files: {
      'docs/a.md': marked({ ids: ['demo/A'] }),
      'docs/b.md': '# b\n'
    },
    prefix: 'docs-generate-registry-',
    use: ({ root }) => {
      const problems = runGenerators({
        check: false,
        generators: [
          demoGenerator({
            documents: ['docs/a.md', 'docs/b.md'],
            ids: ['demo/A', 'demo/Lost']
          })
        ],
        root
      })
      assert.deepEqual(problems, [
        'docs/a.md, docs/b.md: no <!-- generated:demo/Lost --> markers for the block demo/Lost'
      ])
    }
  })
})

test("a generator's document that is not in the tree is skipped", () => {
  withScratchTree({
    files: { 'docs/a.md': marked({ ids: ['demo/A'] }) },
    prefix: 'docs-generate-registry-',
    use: ({ root }) => {
      const generators = [
        demoGenerator({
          documents: ['docs/a.md', 'docs/pruned.md'],
          ids: ['demo/A', 'demo/Pruned']
        }),
        demoGenerator({ documents: ['docs/none.md'], ids: ['demo/X'] })
      ]
      runGenerators({ check: false, generators, root })
      assert.deepEqual(
        runGenerators({ check: true, generators, root }),
        []
      )
    }
  })
})

test('the tree and table renderers are deterministic', () => {
  const entries = [
    { path: 'src/b.ts' },
    { note: 'the app', path: 'src/' },
    { path: 'src/a/' },
    { path: 'src/a/x.ts' }
  ]
  const tree = renderTree({ entries })
  assert.equal(
    tree,
    [
      '└── src/  # the app',
      '    ├── a/',
      '    │   └── x.ts',
      '    └── b.ts'
    ].join('\n')
  )
  assert.equal(renderTree({ entries: [...entries].reverse() }), tree)
  const table = renderTable({
    header: ['a', 'b'],
    rows: [
      ['x | y', 'one\n two'],
      ['z', '']
    ]
  })
  assert.equal(
    table,
    [
      '| a | b |',
      '| --- | --- |',
      `| x ${String.fromCharCode(92, 124)} y | one two |`,
      '| z |  |'
    ].join('\n')
  )
  assert.doesNotMatch(`${tree}\n${table}`, / \n|\r/u)
})
