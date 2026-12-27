// ---------------------------------------------------------------------------
// The docs a prune leaves (DOCDRIFT-09), checked on this repository for every
// selection /init offers: each capability the manifest declares pruned alone,
// and each preset's unchosen capabilities pruned together, every one with
// template-maintainer, which /init always prunes (docs/manifest.md). What
// remains, each file read for the selection with the rule of the manifest
// engine (MANIFEST-04), passes four checks: every cited path exists, every
// kept living spec has the format verify:specs reads and its header lines,
// every kept doc in scope keeps its anchor, and every generator runs over it
// with no finding, so that `pnpm docs:generate` there leaves
// `pnpm docs:generate:check` green.
//
// The screen-templates generator reads the apps' TypeScript, which a prune
// does not copy: it runs over this repository for the apps that remain, and
// its tables are written into the document the selection leaves.
//
// Run: node --test scripts/prune-boundary.docs.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

import { inDocScope, readDocAnchor } from './doc-drift.detect.mjs'
import {
  docPathFindings,
  inPathScope,
  treeOfPaths
} from './doc-paths.detect.mjs'
import { runGenerators } from './docs-generate.mjs'
import { docGenerators } from './docs-generators/index.mjs'
import {
  agentsGenerator,
  gateStepsGenerator,
  skillsGenerator
} from './docs-generators/inventories.mjs'
import {
  APPS,
  generateScreenTemplates,
  SCREEN_TEMPLATES_ID
} from './docs-generators/screen-templates.mjs'
import { pruneRegistry } from './gate/registry.mjs'
import { withScratchTree } from './gate/scratch.mjs'
import { dropRegions, selectText } from './manifest.mjs'
import {
  listRepositoryFiles,
  ownersOf,
  prunedFilesOf,
  readRepositoryFile,
  REPO_ROOT,
  repositoryManifest
} from './prune-boundary.repository.mjs'
import { readSpecAnchor } from './spec-drift.detect.mjs'
import { collectSpecFindings } from './specs.detect.mjs'

const ALWAYS_PRUNED = 'template-maintainer'
const ARCHITECTURE_FILE = '.agents/contracts/architecture.json'
const GATES_FILE = '.agents/contracts/gates.json'
const MANIFEST_FILE = 'template.manifest.json'
const TEMPLATES_FOLDER = 'src/templates/'
const LIVING_SPEC = /^openspec\/specs\/.+\/spec\.md$/u
const SKILL_OR_AGENT =
  /^(?:\.claude\/skills\/[^/]+\/SKILL\.md|\.agents\/agents\/[^/]+\.agent\.md)$/u
const inventoryGenerators = [skillsGenerator, agentsGenerator, gateStepsGenerator]
const generatedDocuments = docGenerators.flatMap(
  ({ documents }) => documents
)
const NO_VERIFIED_COMMIT =
  'no "> **Verified against the code:**" line naming its commit'
const NO_ANCHOR =
  'no "Verified against the code" commit or no governed path'

const declared = repositoryManifest.capabilities.map(({ id }) => id)
const allFiles = listRepositoryFiles()

// ---------------------------------------------------------------------------
// The selections /init offers
// ---------------------------------------------------------------------------

// The capabilities one selection prunes: those given and, when the manifest
// declares it, template-maintainer.
const unchosenWith = ({ ids }) =>
  declared.includes(ALWAYS_PRUNED)
    ? [...new Set([...ids, ALWAYS_PRUNED])]
    : ids

const SELECTIONS = [
  ...declared.filter((id) => id !== ALWAYS_PRUNED).map((id) => ({
    name: `${id} alone`,
    unchosen: unchosenWith({ ids: [id] })
  })),
  ...repositoryManifest.presets.map(({ capabilities, id }) => ({
    name: `preset ${id}`,
    unchosen: unchosenWith({
      ids: declared.filter((declared) => !capabilities.includes(declared))
    })
  }))
]

const rawTexts = new Map()
const rawText = ({ path }) => {
  if (!rawTexts.has(path)) {
    rawTexts.set(path, readRepositoryFile({ path }))
  }
  return rawTexts.get(path)
}

const prunedFiles = new Map()
const prunedBy = ({ capabilityId }) => {
  if (!prunedFiles.has(capabilityId)) {
    prunedFiles.set(capabilityId, prunedFilesOf({ capabilityId }))
  }
  return prunedFiles.get(capabilityId)
}

// What the prune of `unchosen` leaves: the capabilities chosen, the paths
// kept, and the text of each read for that selection.
const afterPrune = ({ unchosen }) => {
  const pruned = new Set(
    unchosen.flatMap((capabilityId) => prunedBy({ capabilityId }))
  )
  const chosen = declared.filter((id) => !unchosen.includes(id))
  const kept = allFiles.filter((path) => !pruned.has(path))
  const read = ({ path }) =>
    selectText({ chosen, text: rawText({ path }) })
  return { chosen, kept, read }
}

// ---------------------------------------------------------------------------
// The four checks, each a function of what remains
// ---------------------------------------------------------------------------

const citationFindings = ({ docs, kept, read }) => {
  const tree = treeOfPaths({ paths: kept, read })
  return docPathFindings({ docs, tree }).map(({ detail }) => detail)
}

// The format verify:specs reads of a living spec, and its anchor: the
// governed paths and the commit it was verified at.
const specFindings = ({ specs }) => [
  ...collectSpecFindings({ changes: [], specs, testFiles: null }),
  ...specs
    .filter(({ text }) => readSpecAnchor({ text }).sha === null)
    .map(({ path }) => `${path}: ${NO_VERIFIED_COMMIT}`)
]

const anchorFindings = ({ docs }) =>
  docs
    .filter(({ text }) => {
      const { governed, sha } = readDocAnchor({ text })
      return sha === null || governed.length === 0
    })
    .map(({ path }) => `${path}: ${NO_ANCHOR}`)

const screenTemplatesCache = new Map()
// The blocks of the apps that remain, those of a template the prune
// deleted left out: its folder is gone, so no block of it is written.
const screenTemplatesOf = ({ apps, kept }) => {
  const key = apps.join()
  if (!screenTemplatesCache.has(key)) {
    screenTemplatesCache.set(
      key,
      generateScreenTemplates({ apps, root: REPO_ROOT })
    )
  }
  const { blocks, findings } = screenTemplatesCache.get(key)
  const present = ([id]) =>
    apps.some((app) =>
      kept.some((path) =>
        path.startsWith(
          `apps/${app}/${TEMPLATES_FOLDER}${id.split('/').pop()}/`
        )
      )
    )
  return { blocks: new Map([...blocks].filter(present)), findings }
}

// Every generator of the registry over what remains, in a scratch tree that
// holds the skills, agents, gate registry, manifest, layer contract and
// generated documents the selection keeps. The tables of the screen-templates catalog are read
// from this repository for the apps that remain. The inventory blocks must
// be current as the prune leaves them; then the generators write, and the
// check must pass over what they wrote. Returns the problems and the
// catalog as written.
const generatorRun = ({ chosen, kept, read, unchosen }) => {
  const registry = unchosen.reduce(
    (current, capability) =>
      pruneRegistry({ capability, registry: current }),
    JSON.parse(rawText({ path: GATES_FILE }))
  )
  const manifest = {
    ...repositoryManifest,
    capabilities: repositoryManifest.capabilities.filter(({ id }) =>
      chosen.includes(id)
    )
  }
  const apps = APPS.filter((app) =>
    kept.some((path) => path.startsWith(`apps/${app}/${TEMPLATES_FOLDER}`))
  )
  const generators = docGenerators.filter(({ documents }) =>
    documents.some((document) => kept.includes(document))
  ).map((generator) =>
    generator.id === SCREEN_TEMPLATES_ID
      ? { ...generator, generate: () => screenTemplatesOf({ apps, kept }) }
      : generator
  )
  const files = {
    [ARCHITECTURE_FILE]: read({ path: ARCHITECTURE_FILE }),
    [GATES_FILE]: `${JSON.stringify(registry, null, 2)}\n`,
    [MANIFEST_FILE]: `${JSON.stringify(manifest, null, 2)}\n`,
    ...Object.fromEntries(
      kept
        .filter(
          (path) =>
            SKILL_OR_AGENT.test(path) || generatedDocuments.includes(path)
        )
        .map((path) => [path, read({ path })])
    )
  }
  return withScratchTree({
    files,
    prefix: 'prune-boundary-docs-',
    use: ({ root }) => {
      const inventories = runGenerators({
        check: true,
        generators: generators.filter(({ id }) =>
          inventoryGenerators.some((inventory) => inventory.id === id)
        ),
        root
      })
      const written = runGenerators({ check: false, generators, root })
      const checked = runGenerators({ check: true, generators, root })
      const catalog = generators.some(
        ({ id }) => id === SCREEN_TEMPLATES_ID
      )
        ? readCatalog({ root })
        : ''
      return {
        catalog,
        problems: [...inventories, ...written, ...checked]
      }
    }
  })
}

// The documents of the screen-templates generator, as the scratch tree
// holds them after the generators wrote.
const readCatalog = ({ root }) =>
  docGenerators.find(({ id }) => id === SCREEN_TEMPLATES_ID)
    .documents.filter((document) => existsSync(join(root, document)))
    .map((document) => readFileSync(join(root, document), 'utf8'))
    .join('')

// ---------------------------------------------------------------------------
// One selection, every check
// ---------------------------------------------------------------------------

const selectionProblems = ({ unchosen }) => {
  const { chosen, kept, read } = afterPrune({ unchosen })
  const inScope = kept
    .filter((path) => inPathScope({ path }))
    .map((path) => ({ path, text: read({ path }) }))
  const specs = kept
    .filter((path) => LIVING_SPEC.test(path))
    .map((path) => ({ path, text: read({ path }) }))
  const docs = kept
    .filter((path) => inDocScope({ path }))
    .map((path) => ({ path, text: read({ path }) }))
  const { problems } = generatorRun({ chosen, kept, read, unchosen })
  return [
    ...citationFindings({ docs: inScope, kept, read }),
    ...specFindings({ specs }),
    ...anchorFindings({ docs }),
    ...problems
  ]
}

test('every selection /init offers leaves docs that pass every documentation check', () => {
  assert.ok(SELECTIONS.length > 0, 'the manifest declares no capability')

  const problems = SELECTIONS.flatMap(({ name, unchosen }) =>
    selectionProblems({ unchosen }).map((detail) => `${name}: ${detail}`)
  )
  assert.deepEqual(problems, [])
})

test('a header or anchor that a prune removes is named', () => {
  const spec = [
    '# Spec',
    '',
    '<!-- region cap -->',
    '',
    '> **Governs:** `lib/a.mjs`',
    '> **ID prefix:** `CAP`',
    '> **Verified against the code:** 2026-12-04 at `0123abc`',
    '',
    '<!-- endregion cap -->',
    '',
    '## Purpose',
    '',
    'It does things.',
    '',
    '## Requirements',
    ''
  ].join('\n')
  const doc = [
    '# Doc',
    '',
    '<!-- region cap -->',
    '',
    '> **Governs:** `lib/a.mjs`',
    '> **Verified against the code:** 2026-12-04 at `0123abc`',
    '',
    '<!-- endregion cap -->',
    ''
  ].join('\n')
  const path = 'openspec/specs/x/spec.md'

  assert.deepEqual(
    specFindings({
      specs: [{ path, text: dropRegions({ owner: 'cap', text: spec }) }]
    })
      .filter((finding) => finding.includes('> **'))
      .map((finding) => finding.replace(`${path}: `, '')),
    [
      'no "> **Governs:**" line naming a backticked path',
      'no "> **ID prefix:**" line with an upper-case prefix',
      NO_VERIFIED_COMMIT
    ]
  )
  assert.deepEqual(
    specFindings({ specs: [{ path, text: spec }] }).filter((finding) =>
      finding.includes('> **')
    ),
    []
  )
  assert.deepEqual(
    anchorFindings({
      docs: [
        {
          path: 'docs/x.md',
          text: dropRegions({ owner: 'cap', text: doc })
        }
      ]
    }),
    [`docs/x.md: ${NO_ANCHOR}`]
  )
  assert.deepEqual(
    anchorFindings({ docs: [{ path: 'docs/x.md', text: doc }] }),
    []
  )
})

test("the generators run clean over what an app's prune leaves", () => {
  const unchosen = unchosenWith({ ids: ['mobile-expo'] })
  const { chosen, kept, read } = afterPrune({ unchosen })
  const { catalog, problems } = generatorRun({
    chosen,
    kept,
    read,
    unchosen
  })

  assert.deepEqual(problems, [])
  assert.match(catalog, /Only on web/u)
  assert.doesNotMatch(catalog, /Only on mobile/u)
})

test("a citation outside its capability's region is named after the prune", () => {
  const text = [
    'outside: `lib/gone.mjs`',
    '<!-- region cap -->',
    'inside: `lib/also-gone.mjs`',
    '<!-- endregion cap -->',
    'kept: `lib/stays.mjs`',
    ''
  ].join('\n')
  const tree = treeOfPaths({
    paths: ['lib/stays.mjs'],
    read: () => ''
  })
  const findings = docPathFindings({
    docs: [
      { path: 'docs/x.md', text: dropRegions({ owner: 'cap', text }) }
    ],
    tree
  })

  assert.equal(findings.length, 1)
  assert.match(findings[0].detail, /lib\/gone\.mjs.*does not exist/u)
})

test('the prune of a capability drops its regions and no other', () => {
  const text = [
    'core line',
    '<!-- region first -->',
    'first line',
    '<!-- endregion first -->',
    '<!-- region second -->',
    'second line',
    '<!-- endregion second -->',
    ''
  ].join('\n')

  assert.equal(
    dropRegions({ owner: 'first', text }),
    [
      'core line',
      '<!-- region second -->',
      'second line',
      '<!-- endregion second -->',
      ''
    ].join('\n')
  )
})

test('this suite is claimed by the core, so no prune deletes it', () => {
  assert.deepEqual(ownersOf({ file: import.meta.filename }), ['core'])
})
