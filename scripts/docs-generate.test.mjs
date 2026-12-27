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

import { readArchitecture } from '../eslint-local-rules/architecture.detect.mjs'
import { applyBlocks, blocksOf, runGenerators } from './docs-generate.mjs'
import {
  agentsGenerator,
  gateStepsGenerator,
  skillsGenerator
} from './docs-generators/inventories.mjs'
import {
  LAYER_MATRIX_BLOCK,
  LAYER_TREE_BLOCK,
  layerBlocks,
  layersGenerator
} from './docs-generators/layers.mjs'
import {
  firstSentence,
  readFrontmatter,
  renderTable,
  renderTree
} from './docs-generators/render.mjs'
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

const repository = { blocks: new Map(), findings: [] }
before(() => {
  Object.assign(repository, generateScreenTemplates({ root: REPO_ROOT }))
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

test('the screen-templates generator reads only the apps it is given', () => {
  const { blocks, findings } = generateScreenTemplates({
    apps: ['web'],
    root: REPO_ROOT
  })
  assert.deepEqual(findings, [])
  assert.deepEqual([...blocks.keys()], [...repository.blocks.keys()])
  blocks.forEach((text) => {
    const [header] = text.split('\n')
    assert.match(header, /Props \(the contract\)/u)
    assert.match(header, /Only on web/u)
    assert.doesNotMatch(header, /mobile/u)
  })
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

const fixtureRoot = mkdtempSync(join(tmpdir(), 'docs-generate-'))
after(() => rmSync(fixtureRoot, { recursive: true }))

const TEMPLATES = 'apps/web/src/templates'
const CONTRACT = 'packages/ui-contracts/src/index.ts'

const writeFixture = ({ path, text }) => {
  const file = join(fixtureRoot, path)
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
    "export { BareTemplate } from '@/templates/BareTemplate/BareTemplate.component'\n",
  [`${TEMPLATES}/BareTemplate/BareTemplate.component.ts`]: [
    'export interface IBareTemplateProps {',
    '  title: string',
    '}',
    'export const BareTemplate = ({ title }: IBareTemplateProps): string => title',
    ''
  ].join('\n'),
  [`${TEMPLATES}/CardTemplate/index.ts`]:
    "export { CardTemplate } from '@/templates/CardTemplate/CardTemplate.component'\n",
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
  Object.entries(FIXTURE).forEach(([path, text]) =>
    writeFixture({ path, text })
  )
  runGenerators({
    check: false,
    generators: [screenTemplatesGenerator],
    root: fixtureRoot
  })
})

const checkFixture = () =>
  runGenerators({
    check: true,
    generators: [screenTemplatesGenerator],
    root: fixtureRoot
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

// ---------------------------------------------------------------------------
// The inventories: the skills, the agents and the gate steps (DOCDRIFT-06)
// ---------------------------------------------------------------------------

const inventoryGenerators = [skillsGenerator, agentsGenerator, gateStepsGenerator]

test('the skill, agent and gate step lists match their sources', () => {
  assert.deepEqual(
    runGenerators({
      check: true,
      generators: inventoryGenerators,
      root: REPO_ROOT
    }),
    []
  )
})

test('a skill missing from the generated skills list is named stale', () => {
  const skill = ({ name }) =>
    `---\nname: ${name}\ndescription: Does ${name}. USE WHEN: x. DO NOT USE: y.\n---\n`
  withScratchTree({
    files: {
      '.claude/skills/one/SKILL.md': skill({ name: 'one' }),
      'docs/maps/global-map.md':
        '<!-- generated:skills/core -->\nold\n<!-- /generated:skills/core -->\n'
    },
    prefix: 'docs-generate-skills-',
    use: ({ root }) => {
      const generators = [skillsGenerator]
      runGenerators({ check: false, generators, root })
      assert.ok(
        readFileSync(
          join(root, 'docs/maps/global-map.md'),
          'utf8'
        ).includes('| `one` | `.claude/skills/one/SKILL.md` | Does one. |')
      )
      mkdirSync(join(root, '.claude/skills/three'), { recursive: true })
      writeFileSync(
        join(root, '.claude/skills/three/SKILL.md'),
        skill({ name: 'three' })
      )
      assert.deepEqual(runGenerators({ check: true, generators, root }), [
        'docs/maps/global-map.md: the block skills/core is stale: run `pnpm docs:generate` and commit the result'
      ])
    }
  })
})

test('the inventories write one block per owner of their entries', () => {
  const skill = ({ name }) =>
    `---\nname: ${name}\ndescription: Does ${name}. USE WHEN: x. DO NOT USE: y.\n---\n`
  const marked = ({ id }) =>
    `<!-- generated:${id} -->\nold\n<!-- /generated:${id} -->\n`
  withScratchTree({
    files: {
      '.claude/skills/one/SKILL.md': skill({ name: 'one' }),
      '.claude/skills/two/SKILL.md': skill({ name: 'two' }),
      'docs/maps/global-map.md': `${marked({ id: 'skills/core' })}\n${marked({ id: 'skills/extra' })}`,
      'template.manifest.json': JSON.stringify({
        capabilities: [{ claims: ['.claude/skills/two/**'], id: 'extra' }],
        core: ['.claude/skills/one/**']
      })
    },
    prefix: 'docs-generate-owners-',
    use: ({ root }) => {
      assert.deepEqual(
        [...skillsGenerator.generate({ root }).blocks.keys()],
        ['skills/core', 'skills/extra']
      )
      const generators = [skillsGenerator]
      assert.deepEqual(
        runGenerators({ check: false, generators, root }),
        []
      )
      const written = readFileSync(
        join(root, 'docs/maps/global-map.md'),
        'utf8'
      )
      assert.ok(written.includes('| `one` |'))
      assert.ok(written.includes('| `two` |'))
      rmSync(join(root, '.claude/skills/two'), { recursive: true })
      const blocks = skillsGenerator.generate({ root }).blocks
      assert.deepEqual([...blocks.keys()], ['skills/core'])
    }
  })
})

test('the frontmatter reader and the summary rule', () => {
  const text =
    '---\nname: sdd\ndescription: >-\n  USE WHEN: "a", "b". Sizes a request. Then more.\n  DO NOT USE: c.\nmodel: "fast"\n---\nbody\n'
  assert.deepEqual(readFrontmatter({ text }), {
    description:
      'USE WHEN: "a", "b". Sizes a request. Then more. DO NOT USE: c.',
    model: 'fast',
    name: 'sdd'
  })
  assert.deepEqual(readFrontmatter({ text: '# no frontmatter' }), {})
  const keys = Array.from({ length: 20_000 }, (_, at) => `k${at}: v`)
  assert.equal(
    Object.keys(readFrontmatter({ text: `---\n${keys.join('\n')}\n---\n` })).length,
    keys.length
  )
  assert.equal(
    firstSentence({ text: 'One thing. Another.' }),
    'One thing.'
  )
  assert.equal(firstSentence({ text: 'No stop' }), 'No stop')
})

// ---------------------------------------------------------------------------
// The layers: the src/ tree and the import matrix (harness/architecture
// ARCH-07)
// ---------------------------------------------------------------------------

test('the layer tree and the import matrix match the contract', () => {
  assert.deepEqual(
    runGenerators({
      check: true,
      generators: [layersGenerator],
      root: REPO_ROOT
    }),
    []
  )
})

test('the src tree lists the one helper of every block layer', () => {
  const contract = readArchitecture({ root: REPO_ROOT })
  const lines = layerBlocks({ contract }).get(LAYER_TREE_BLOCK).split('\n')
  const noteFor = ({ folder }) =>
    lines.find((line) =>
      line.includes(`── ${folder.split('/').at(-1)}/  #`)
    )
  contract.layers
    .filter(({ block }) => Boolean(block?.helper))
    .forEach(({ folder, id }) => {
      assert.match(
        noteFor({ folder }),
        id === 'services'
          ? /<name>Source\.helper\.ts$/u
          : /<Name>\.helper\.ts$/u
      )
    })
  assert.match(noteFor({ folder: 'hooks' }), /<useName>\.helper\.ts$/u)
  assert.doesNotMatch(noteFor({ folder: 'lib' }), /helper/u)
})

test('a layer added to the contract leaves the layer tree stale', () => {
  const layer = ({ id, imports = [], own = 'any' }) => ({
    folder: id,
    holds: `what ${id} holds`,
    id,
    imports,
    own,
    suffixes: ['.helper.ts']
  })
  const contractOf = ({ layers }) =>
    JSON.stringify({ layers, rootFiles: [] })
  const marked = ({ id }) =>
    `<!-- generated:${id} -->\nold\n<!-- /generated:${id} -->\n`
  const stale = ({ document, id }) =>
    `${document}: the block ${id} is stale: run \`pnpm docs:generate\` and commit the result`
  const contractFile = '.agents/contracts/architecture.json'
  const shared = 'docs/architecture/shared.md'
  const web = 'docs/architecture/web.md'
  withScratchTree({
    files: {
      [contractFile]: contractOf({ layers: [layer({ id: 'helpers' })] }),
      [shared]: marked({ id: LAYER_MATRIX_BLOCK }),
      [web]: marked({ id: LAYER_TREE_BLOCK })
    },
    prefix: 'docs-generate-layers-',
    use: ({ root }) => {
      const generators = [layersGenerator]
      runGenerators({ check: false, generators, root })
      assert.ok(
        readFileSync(join(root, web), 'utf8').includes(
          'helpers/  # what helpers holds'
        )
      )
      assert.deepEqual(
        runGenerators({ check: true, generators, root }),
        []
      )
      writeFileSync(
        join(root, contractFile),
        contractOf({
          layers: [
            layer({ id: 'helpers' }),
            layer({ id: 'stores', imports: ['helpers'], own: 'none' })
          ]
        })
      )
      assert.deepEqual(runGenerators({ check: true, generators, root }), [
        stale({ document: web, id: LAYER_TREE_BLOCK }),
        stale({ document: shared, id: LAYER_MATRIX_BLOCK })
      ])
    }
  })
})
