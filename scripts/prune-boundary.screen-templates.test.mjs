// ---------------------------------------------------------------------------
// The prune of screen-templates, checked on this repository. The capability
// claims this suite, so its prune deletes it with the preset templates, their
// demo screens and routes (scripts/prune-boundary.repository.mjs), while the
// base ScreenTemplate and AuthTemplate stay in the core.
//
// Run: node --test scripts/prune-boundary.screen-templates.test.mjs
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  listRepositoryFiles,
  ownersOf,
  prunedFilesOf,
  pruneRepository,
  readRepositoryFile
} from './prune-boundary.repository.mjs'

const CAPABILITY = 'screen-templates'
const PRESET_IMPORT =
  /@\/components\/templates\/(?:Info|Status)Template\b/u
const BASE_TEMPLATE =
  /^apps\/[^/]+\/src\/components\/templates\/(?:Auth|Screen)Template\//u

test('screen-templates alone claims this suite, so its prune deletes it', () => {
  assert.deepEqual(ownersOf({ file: import.meta.filename }), [CAPABILITY])
})

test('no kept file imports a preset template once the capability is pruned', () => {
  assert.deepEqual(pruneRepository({ capabilityId: CAPABILITY }), [])

  const pruned = new Set(prunedFilesOf({ capabilityId: CAPABILITY }))
  const importers = listRepositoryFiles()
    .filter((path) => !pruned.has(path) && /\.tsx?$/u.test(path))
    .filter((path) => PRESET_IMPORT.test(readRepositoryFile({ path })))
  assert.deepEqual(importers, [])
})

test('the prune keeps the base templates in the core', () => {
  const pruned = prunedFilesOf({ capabilityId: CAPABILITY })

  assert.ok(pruned.length > 0, 'the prune deletes no file')
  assert.deepEqual(
    pruned.filter((path) => BASE_TEMPLATE.test(path)),
    []
  )
})
