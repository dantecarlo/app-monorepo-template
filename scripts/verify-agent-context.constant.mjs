import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NOT_FOUND = -1

export const AGENTS_DIRECTORY = '.agents/agents'

export const CONTEXT_FILE = '.agents/agent-context.json'

export const SKILLS_ROOT = '.claude/skills'

export const SKILL_FILE = 'SKILL.md'

export const SELECTION_FILE = 'docs/model-selection.md'

export const SELECTION_HEADING = '## Agents'

export const BACKTICKED = /`([^`]+)`/gu

export const FIRST_BOLD = /\*\*([a-z]+)\*\*/u

export const FINDING_KIND = Object.freeze({
  shape: 'shape',
  stale: 'stale',
  tierMismatch: 'tier-mismatch',
  untiered: 'untiered',
  undeclared: 'undeclared',
  undeclaredWrites: 'undeclared-writes',
  ungraded: 'ungraded',
  unknownKey: 'unknown-key',
  unknownSkill: 'unknown-skill',
  unreadable: 'unreadable'
})

// The keys an entry may hold. The write guard reads `writes` and `surface`,
// so a misspelled key would leave an agent unguarded with nothing to say so.
export const ENTRY_KEYS = ['gradedBy', 'surface', 'writes']

// A surface folder is relative to the repository root: no leading slash or
// backslash, no drive letter, no `..` segment.
export const LEAVES_REPOSITORY = /^[\\/]|^[a-zA-Z]:|(?:^|[\\/])\.\.(?:[\\/]|$)/u
