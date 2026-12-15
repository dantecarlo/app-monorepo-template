import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import {
  STYLE_RULE,
  collectPositioningViolations,
  positionsOnlyScope,
  collectTokenValueViolations,
  tokenValuesScope
} from '../eslint-local-rules/style-positioning.detect.mjs'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const SOURCE_FOLDER = 'src'

export const SKIPPED_DIRS = new Set(['node_modules', '.expo', '.next'])

export const RULES = Object.freeze({
  [STYLE_RULE.POSITIONS_ONLY]: {
    collect: collectPositioningViolations,
    scopeOf: positionsOnlyScope
  },
  [STYLE_RULE.TOKEN_VALUES]: {
    collect: collectTokenValueViolations,
    scopeOf: tokenValuesScope
  }
})

export const FINDING_KIND = Object.freeze({
  duplicate: 'duplicate',
  malformed: 'malformed',
  stale: 'stale',
  unlisted: 'unlisted'
})
