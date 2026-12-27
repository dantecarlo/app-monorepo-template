import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NOT_FOUND = -1

export const FIRST_LINE = 1

export const LINE_BREAK = /\r?\n/u

export const SKILLS_ROOT = '.claude/skills'

export const CONTRACT = '.agents/contracts/downstream-projects.json'

// A whole word: no letter, digit or underscore on either side, in any
// script, so `@name/`, `name's` and `com.name.app` match and `names` does
// not.
export const WORD_START = '(?<![\\p{L}\\p{N}_])'

export const WORD_END = '(?![\\p{L}\\p{N}_])'
