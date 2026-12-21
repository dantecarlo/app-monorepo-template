export const CORE_OWNER = 'core'

export const REGISTRY_FILE = '.agents/contracts/dependencies.json'

export const CAPABILITY_PATTERN = '[a-z0-9]+(?:-[a-z0-9]+)*'

export const CONDITION_PATTERN = `${CAPABILITY_PATTERN}(?:\\+${CAPABILITY_PATTERN})*`

export const REGION_MARKER = new RegExp(
  `^\\s*(?:(?:#|\\/\\/)\\s*(?<lineKind>region|endregion) (?<lineCondition>${CONDITION_PATTERN})|<!--\\s*(?<blockKind>region|endregion) (?<blockCondition>${CONDITION_PATTERN})\\s*-->)\\s*$`,
  'u'
)

// A comment line that is a marker in all but its spelling: a capitalised or
// malformed condition, a doubled space, a capitalised keyword. It is reported
// rather than read as text, so a misspelled marker cannot leave a region's
// lines behind a prune while the gate passes. A comment of several words
// that only mentions a region is prose and matches neither pattern.
export const NEAR_REGION_MARKER =
  /^\s*(?:#|\/\/|<!--)\s*(?:end)?region\s+\S+\s*(?:-->)?\s*$/iu

export const REGION_OPEN = 'region'

export const CONDITION_JOIN = '+'

export const LINE_BREAK = '\n'

export const CARRIAGE_RETURN = /\r$/u
