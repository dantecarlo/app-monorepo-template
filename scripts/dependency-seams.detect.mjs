// ---------------------------------------------------------------------------
// dependency-seams.detect — the pure checks behind verify-dependency-seams.
//
// The caller gathers the registry, the package.json files, every file under
// apps/ and packages/, the import sites of their sources and the allowlist;
// these functions only decide. An import site is judged by the detection
// local/dependency-seam runs (eslint-local-rules/dependency-seam.detect.mjs),
// so the gate and the lint cannot disagree on which import breaks the seam.
// ---------------------------------------------------------------------------

import { posix } from 'node:path'

import {
  BUILTIN_ENTRY,
  CATEGORY,
  DEPENDENCY_REGISTRY_FILE,
  indexRegistry,
  judgeImport,
  namesOpenMigration,
  packageNameOf,
  SEAM_ALLOWLIST_FILE,
  TYPES
} from '../eslint-local-rules/dependency-seam.detect.mjs'
import {
  ALLOWLIST_KEYS,
  ENTRY_KEYS,
  FINDING_KIND,
  MIGRATION_KEYS,
  PATTERN_MARK,
  REGISTRY_KEYS,
  VIOLATION_TEXT
} from './dependency-seams.constant.mjs'
export {
  DEPENDENCY_FIELDS,
  FINDING_KIND
} from './dependency-seams.constant.mjs'

const categories = new Set(Object.values(CATEGORY))
const typePolicies = new Set(Object.values(TYPES))

const isText = ({ value }) =>
  typeof value === 'string' && value.trim() !== ''
const isObject = ({ value }) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const unknownKeys = ({ allowed, value }) =>
  Object.keys(value).filter((key) => !allowed.has(key))

const malformed = ({ detail }) => ({
  detail: `${DEPENDENCY_REGISTRY_FILE}: ${detail}`,
  kind: FINDING_KIND.registryMalformed
})

// ---------------------------------------------------------------------------
// The registry's own shape
// ---------------------------------------------------------------------------

// Why the whole registry cannot be read, or null. Nothing else is judged
// against a registry that fails here.
export const registryUnreadable = ({ registry }) => {
  if (registry?.unreadable) return `cannot be read: ${registry.unreadable}`
  if (!isObject({ value: registry })) return 'is not a JSON object'
  if (!Array.isArray(registry.packages)) return 'has no "packages" array'
  return null
}

const globsProblem = ({ field, value }) => {
  if (!Array.isArray(value)) return `${field} is not an array of globs`
  return value.every((value) => isText({ value }))
    ? null
    : `${field} holds a glob that is not text`
}

const entryProblem = ({ entry }) => {
  if (!isObject({ value: entry })) return 'is not an object'
  const extra = unknownKeys({ allowed: ENTRY_KEYS, value: entry })
  if (extra.length > 0) {
    return `has keys the registry does not define: ${extra.join(', ')}`
  }
  if (!isText({ value: entry.name })) return 'has no name'
  const namesPackage =
    entry.name === BUILTIN_ENTRY ||
    (!entry.name.includes(PATTERN_MARK) &&
      packageNameOf({ source: entry.name }) !== null)
  if (!namesPackage) {
    return `names ${JSON.stringify(entry.name)}, which is neither a package, a package subpath nor ${BUILTIN_ENTRY}`
  }
  if (!categories.has(entry.category)) {
    return `has the category ${JSON.stringify(entry.category)}, which is none of ${[...categories].join(', ')}`
  }
  if (entry.category === CATEGORY.CORE) {
    if (Object.hasOwn(entry, 'seam') || Object.hasOwn(entry, 'types')) {
      return 'is core, which is imported anywhere, and so names no seam and no types'
    }
  } else {
    if (!Object.hasOwn(entry, 'seam')) {
      return `is ${entry.category} and names no seam: list the globs of the files that may import it, or [] for none yet`
    }
    const globs = globsProblem({ field: 'its seam', value: entry.seam })
    if (globs) return globs
  }
  if (Object.hasOwn(entry, 'types') && !typePolicies.has(entry.types)) {
    return `has types ${JSON.stringify(entry.types)}, which is neither ${[...typePolicies].join(' nor ')}`
  }
  if (Object.hasOwn(entry, 'note') && !isText({ value: entry.note })) {
    return 'has a note that is not text'
  }
  // Which capability's prune removes the entry is the manifest's question:
  // verify-manifest-coverage holds the owner to template.manifest.json.
  if (Object.hasOwn(entry, 'owner') && !isText({ value: entry.owner })) {
    return 'has an owner that is not text'
  }
  return null
}

const labelOf = ({ entry, index }) =>
  isText({ value: entry?.name }) ? entry.name : `entry ${index}`

const migrationProblem = ({ migration }) => {
  if (!isObject({ value: migration })) return 'is not an object'
  const extra = unknownKeys({ allowed: MIGRATION_KEYS, value: migration })
  if (extra.length > 0) {
    return `has keys a migration does not define: ${extra.join(', ')}`
  }
  if (!isText({ value: migration.id })) return 'has no id'
  if (!isText({ value: migration.note })) {
    return 'has no note: say what the migration moves'
  }
  return null
}

// The open migrations, `{ id, note }` each. The field is optional: a
// registry without it declares none.
const openMigrationFindings = ({ registry }) => {
  if (!Object.hasOwn(registry, 'openMigrations')) return []
  if (!Array.isArray(registry.openMigrations)) {
    return [
      malformed({
        detail:
          '"openMigrations" is not an array: list the open migrations as { id, note }, or [] for none'
      })
    ]
  }
  const seen = new Set()
  return registry.openMigrations.flatMap((migration, index) => {
    const label = isText({ value: migration?.id }) ? migration.id : index
    const problem = migrationProblem({ migration })
    if (problem)
      return [malformed({ detail: `open migration ${label} ${problem}` })]
    if (seen.has(migration.id)) {
      return [
        malformed({ detail: `open migration ${label} is declared twice` })
      ]
    }
    seen.add(migration.id)
    return []
  })
}

export const registryFindings = ({ registry }) => {
  const extra = unknownKeys({ allowed: REGISTRY_KEYS, value: registry })
  const infrastructure = globsProblem({
    field: '"testInfrastructure"',
    value: registry.testInfrastructure
  })
  const seen = new Set()
  return [
    ...(extra.length > 0
      ? [
          malformed({
            detail: `has keys it does not define: ${extra.join(', ')}`
          })
        ]
      : []),
    ...(infrastructure ? [malformed({ detail: infrastructure })] : []),
    ...openMigrationFindings({ registry }),
    ...registry.packages.flatMap((entry, index) => {
      const problem = entryProblem({ entry })
      if (problem) {
        return [
          malformed({ detail: `${labelOf({ entry, index })} ${problem}` })
        ]
      }
      if (seen.has(entry.name)) {
        return [
          malformed({ detail: `${entry.name} is named by two entries` })
        ]
      }
      seen.add(entry.name)
      return []
    })
  ]
}

const validEntries = ({ registry }) =>
  registry.packages.filter((entry) => entryProblem({ entry }) === null)

// ---------------------------------------------------------------------------
// The registry against the workspace
// ---------------------------------------------------------------------------

const declaredBy = ({ manifests }) =>
  new Set(manifests.flatMap(({ names }) => names))

// A manifest that cannot be read declares packages nobody can name, so its
// dependencies go unjudged and every entry it alone declares would read as
// stale: the gate names the file and calls no entry stale until it reads.
export const unreadableManifestFindings = ({ manifests }) =>
  manifests
    .filter(({ problem }) => problem)
    .map(({ path, problem }) => ({
      detail:
        `${path} ${problem}: its dependencies are not judged, and no ` +
        'registry entry is called stale until it reads',
      kind: FINDING_KIND.unreadableManifest,
      path
    }))

export const unregisteredDependencyFindings = ({ index, manifests }) =>
  manifests.flatMap(({ names, path }) =>
    names
      .filter((name) => !index.entries.has(name))
      .map((name) => ({
        detail:
          `${path} declares ${name}, which ${DEPENDENCY_REGISTRY_FILE} ` +
          'does not name: register it with its category and seam',
        kind: FINDING_KIND.unregisteredDependency,
        path
      }))
  )

export const staleEntryFindings = ({ manifests, registry }) => {
  const declared = declaredBy({ manifests })
  return validEntries({ registry })
    .filter(({ name }) => name !== BUILTIN_ENTRY)
    .filter(({ name }) => !declared.has(packageNameOf({ source: name })))
    .map(({ name }) => ({
      detail:
        `${DEPENDENCY_REGISTRY_FILE}: ${name} names a package no ` +
        'package.json declares — remove the entry',
      kind: FINDING_KIND.staleEntry
    }))
}

export const unmatchedGlobFindings = ({ files, registry }) => {
  const matchesAFile = ({ glob }) =>
    files.some((path) => posix.matchesGlob(path, glob))
  const owners = [
    ...validEntries({ registry })
      .filter(({ category }) => category !== CATEGORY.CORE)
      .flatMap(({ name, seam }) =>
        seam.map((glob) => ({ glob, owner: `the seam of ${name}` }))
      ),
    ...(Array.isArray(registry.testInfrastructure)
      ? registry.testInfrastructure
          .filter((value) => isText({ value }))
          .map((glob) => ({ glob, owner: 'testInfrastructure' }))
      : [])
  ]
  return owners
    .filter(({ glob }) => !matchesAFile({ glob }))
    .map(({ glob, owner }) => ({
      detail: `${DEPENDENCY_REGISTRY_FILE}: ${owner} lists ${glob}, which matches no file under apps/ or packages/`,
      kind: FINDING_KIND.unmatchedGlob
    }))
}

// ---------------------------------------------------------------------------
// Violations and the allowlist
// ---------------------------------------------------------------------------

const keyOf = ({ package: name, path }) => `${name} ${path}`

// One row per file and package whose imports break the seam: `{ count,
// kind, linted, package, path }`.
export const collectViolations = ({ index, sites }) => {
  const rows = new Map()
  sites.forEach(({ linted, path, source, typeOnly }) => {
    const finding = judgeImport({ index, path, source, typeOnly })
    if (!finding) return
    const key = keyOf({ package: finding.package, path })
    const row = rows.get(key) ?? {
      count: 0,
      kind: finding.kind,
      linted,
      package: finding.package,
      path
    }
    row.count += 1
    rows.set(key, row)
  })
  return [...rows.values()]
}

export const unlintedFindings = ({ violations }) =>
  violations
    .filter(({ linted }) => !linted)
    .map(({ count, kind, package: name, path }) => ({
      detail:
        `${path}, which ESLint does not lint, imports ${name} ` +
        `${VIOLATION_TEXT[kind]} ${count} time(s): list the file in the ` +
        'seam of its package, or import the project module that wraps it',
      kind: FINDING_KIND.unlinted,
      path
    }))

// An entry counts only while its migration is open, which the rule decides
// with the same predicate (namesOpenMigration).
const allowlistEntryProblem = ({ entry, index }) => {
  if (!isObject({ value: entry })) return 'is not an object'
  const extra = unknownKeys({ allowed: ALLOWLIST_KEYS, value: entry })
  if (extra.length > 0) {
    return `has keys the allowlist does not define: ${extra.join(', ')}`
  }
  if (!isText({ value: entry.path })) return 'has no path'
  if (!isText({ value: entry.package })) return 'names no package'
  if (!isText({ value: entry.migration })) {
    return `names no migration: give the id of the open migration of ${DEPENDENCY_REGISTRY_FILE} that removes it ("migration": "<id>")`
  }
  if (!namesOpenMigration({ entry, index })) {
    return `names the migration ${entry.migration}, which ${DEPENDENCY_REGISTRY_FILE} does not declare open: an entry counts only while its migration is open`
  }
  if (!isText({ value: entry.reason })) return 'has no reason'
  return null
}

export const allowlistUnreadable = ({ allowlist }) =>
  Array.isArray(allowlist)
    ? null
    : `${SEAM_ALLOWLIST_FILE} is not a JSON array${allowlist?.unreadable ? `: ${allowlist.unreadable}` : ''}`

export const allowlistFindings = ({ allowlist, index, violations }) => {
  const unreadable = allowlistUnreadable({ allowlist })
  if (unreadable) {
    return [{ detail: unreadable, kind: FINDING_KIND.allowlistMalformed }]
  }
  const seen = new Set()
  const shape = allowlist.flatMap((entry, position) => {
    const problem = allowlistEntryProblem({ entry, index })
    if (problem) {
      return [
        {
          detail: `${SEAM_ALLOWLIST_FILE} entry ${position} ${problem}`,
          kind: FINDING_KIND.allowlistMalformed
        }
      ]
    }
    if (seen.has(keyOf(entry))) {
      return [
        {
          detail: `${SEAM_ALLOWLIST_FILE}: ${entry.path} is listed twice for ${entry.package}`,
          kind: FINDING_KIND.allowlistDuplicate,
          path: entry.path
        }
      ]
    }
    seen.add(keyOf(entry))
    return []
  })
  const linted = violations.filter(({ linted: isLinted }) => isLinted)
  const breaking = new Set(linted.map(keyOf))
  const stale = [...seen]
    .filter((key) => !breaking.has(key))
    .map((key) => {
      const separator = key.indexOf(' ')
      const name = key.slice(0, separator)
      const path = key.slice(separator + 1)
      return {
        detail:
          `${SEAM_ALLOWLIST_FILE}: ${path} no longer imports ${name} ` +
          'outside its seam but is still exempt — remove the entry, the ' +
          'list only shrinks',
        kind: FINDING_KIND.allowlistStale,
        path
      }
    })
  const unlisted = linted
    .filter((violation) => !seen.has(keyOf(violation)))
    .map(({ count, kind, package: name, path }) => ({
      detail:
        `${path} imports ${name} ${VIOLATION_TEXT[kind]} ${count} ` +
        'time(s) and is not listed — import the project module that wraps ' +
        'it; a frozen import is a hand edit that names the open migration ' +
        'that removes it',
      kind: FINDING_KIND.allowlistUnlisted,
      path
    }))
  return [...shape, ...stale, ...unlisted]
}

// A migration is done once no entry names it, so its declaration is stale.
// An allowlist that cannot be read names nothing anyone can see, so no
// migration is called stale until it reads.
export const staleMigrationFindings = ({ allowlist, index }) => {
  if (allowlistUnreadable({ allowlist })) return []
  const named = new Set(allowlist.map((entry) => entry?.migration))
  return [...index.openMigrations]
    .filter((id) => !named.has(id))
    .map((id) => ({
      detail:
        `${DEPENDENCY_REGISTRY_FILE}: the open migration ${id} is named by ` +
        `no entry of ${SEAM_ALLOWLIST_FILE}, so it is done: close it by ` +
        'removing it from "openMigrations"',
      kind: FINDING_KIND.migrationStale
    }))
}

// ---------------------------------------------------------------------------
// The whole verdict
// ---------------------------------------------------------------------------

// Why the gate refuses the registry, as findings: none for a registry every
// other check may read.
const refusalOf = ({ registry }) => {
  const unreadable = registryUnreadable({ registry })
  return unreadable
    ? [malformed({ detail: unreadable })]
    : registryFindings({ registry })
}

// The registry is the input of every other check, so a registry that cannot
// be read, or holds a malformed entry, is reported alone: nothing else is
// judged against it.
export const judgeSeams = ({
  allowlist,
  files,
  manifests,
  registry,
  sites,
  unparsed = []
}) => {
  const refusal = refusalOf({ registry })
  if (refusal.length > 0) return refusal
  const index = indexRegistry({ registry })
  const violations = collectViolations({ index, sites })
  const read = manifests.filter(({ problem }) => !problem)
  const unreadable = unreadableManifestFindings({ manifests })
  return [
    ...unparsed.map(({ message, path }) => ({
      detail: `${path} cannot be parsed, so its imports are not judged: ${message}`,
      kind: FINDING_KIND.unparsed,
      path
    })),
    ...unreadable,
    ...unregisteredDependencyFindings({ index, manifests: read }),
    ...(unreadable.length > 0
      ? []
      : staleEntryFindings({ manifests: read, registry })),
    ...unmatchedGlobFindings({ files, registry }),
    ...unlintedFindings({ violations }),
    ...allowlistFindings({ allowlist, index, violations }),
    ...staleMigrationFindings({ allowlist, index })
  ]
}

// The file-package pairs outside their seam, or null against a registry the
// gate refuses: a count taken from it would judge what nothing else does.
export const countViolations = ({ registry, sites }) =>
  refusalOf({ registry }).length > 0
    ? null
    : collectViolations({ index: indexRegistry({ registry }), sites })
        .length
