import { SEAM_FINDING } from '../eslint-local-rules/dependency-seam.detect.mjs'
export const FINDING_KIND = Object.freeze({
  allowlistDuplicate: 'allowlist-duplicate',
  allowlistMalformed: 'allowlist-malformed',
  allowlistStale: 'allowlist-stale',
  allowlistUnlisted: 'allowlist-unlisted',
  migrationStale: 'migration-stale',
  registryMalformed: 'registry-malformed',
  staleEntry: 'stale-entry',
  unlinted: 'unlinted',
  unmatchedGlob: 'unmatched-glob',
  unparsed: 'unparsed',
  unreadableManifest: 'unreadable-manifest',
  unregisteredDependency: 'unregistered-dependency'
})

// The dependency fields of a package.json the registry answers for.
export const DEPENDENCY_FIELDS = Object.freeze([
  'dependencies',
  'devDependencies',
  'optionalDependencies',
  'peerDependencies'
])

export const REGISTRY_KEYS = new Set([
  '$comment',
  'openMigrations',
  'packages',
  'testInfrastructure'
])

export const MIGRATION_KEYS = new Set(['id', 'note'])

export const ENTRY_KEYS = new Set([
  'category',
  'name',
  'note',
  'owner',
  'seam',
  'types'
])

export const ALLOWLIST_KEYS = new Set(['migration', 'package', 'path', 'reason'])

export const PATTERN_MARK = '*'

export const VIOLATION_TEXT = Object.freeze({
  [SEAM_FINDING.OUTSIDE_SEAM]: 'outside its seam',
  [SEAM_FINDING.UNREGISTERED]: 'unregistered'
})
