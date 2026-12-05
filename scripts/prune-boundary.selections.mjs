// ---------------------------------------------------------------------------
// prune-boundary.selections — the selections /init offers over this
// repository, and what the prune of each leaves.
//
// A selection prunes each capability the manifest declares alone, or each
// preset's unchosen capabilities together, every one with
// template-maintainer, which /init always prunes (docs/manifest.md): a
// project the manifest no longer declares it in prunes only what it names.
// What remains is every file the prune keeps, each read for the selection
// with the rule of the manifest engine (MANIFEST-04).
//
// The core suites that judge every selection, the docs one and the skills
// one, read them here, so the selections have one spelling.
// ---------------------------------------------------------------------------

import { selectText } from './manifest.mjs'
import {
  listRepositoryFiles,
  prunedFilesOf,
  readRepositoryFile,
  REPOSITORY_MANIFEST
} from './prune-boundary.repository.mjs'

const ALWAYS_PRUNED = 'template-maintainer'

const DECLARED = REPOSITORY_MANIFEST.capabilities.map(({ id }) => id)

const ALL_FILES = listRepositoryFiles()

// The capabilities one selection prunes: those given and, when the manifest
// declares it, template-maintainer.
export const unchosenWith = ({ ids }) =>
  DECLARED.includes(ALWAYS_PRUNED)
    ? [...new Set([...ids, ALWAYS_PRUNED])]
    : ids

export const SELECTIONS = [
  ...DECLARED.filter((id) => id !== ALWAYS_PRUNED).map((id) => ({
    name: `${id} alone`,
    unchosen: unchosenWith({ ids: [id] })
  })),
  ...REPOSITORY_MANIFEST.presets.map(({ capabilities, id }) => ({
    name: `preset ${id}`,
    unchosen: unchosenWith({
      ids: DECLARED.filter((declared) => !capabilities.includes(declared))
    })
  }))
]

const rawTexts = new Map()
export const rawText = ({ path }) => {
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
export const afterPrune = ({ unchosen }) => {
  const pruned = new Set(
    unchosen.flatMap((capabilityId) => prunedBy({ capabilityId }))
  )
  const chosen = DECLARED.filter((id) => !unchosen.includes(id))
  const kept = ALL_FILES.filter((path) => !pruned.has(path))
  const read = (path) => selectText({ chosen, text: rawText({ path }) })
  return { chosen, kept, read }
}
