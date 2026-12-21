import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NOT_FOUND = -1

export const FIRST_LINE = 1

export const AGENTS_FILE = 'AGENTS.md'

export const PACKAGE_FILE = 'package.json'

export const SKILLS_ROOT = '.claude/skills'

export const SKILL_FILE = 'SKILL.md'

export const ROUTER_HEADING = /^## Router\b/u

export const SECTION_HEADING = /^## /u

export const PHASE_HEADING = /^### (?<phase>.+)$/u

export const TABLE_LINE = /^\s*\|/u

export const DELIMITER_CELL = /^:?-+:?$/u

export const CELL_SEPARATOR = /(?<!\\)\|/u

export const ESCAPED_PIPE = /\\\|/gu

export const LINE_BREAK = /\r?\n/u

export const CODE_SPAN = /`(?<name>[^`]+)`/gu

export const LOAD_SKILL = 'Load skill'

export const VALIDATED_BY = 'Validated by'

export const NO_GATE = 'review'

export const ROUTER_LABEL = 'Router'

export const FINDING_KIND = Object.freeze({
  agents: 'agents',
  dead: 'dead',
  package: 'package',
  router: 'router',
  script: 'script',
  table: 'table',
  unrouted: 'unrouted'
})
