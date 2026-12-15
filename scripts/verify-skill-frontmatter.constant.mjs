import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NOT_FOUND = -1

export const FIRST_LINE = 1

export const FRONTMATTER_FENCE = '---'

export const LINE_BREAK = /\r?\n/u

export const SKILLS_ROOT = '.claude/skills'

export const SKILL_FILE = 'SKILL.md'

export const LOCK_FILE = '.claude/skills-lock.json'

export const DESCRIPTION_LIMIT = 1024

export const TRIGGERS = ['USE WHEN:', 'DO NOT USE:']

export const KEY_LINE = /^(?<key>[A-Za-z_][\w-]*):(?:[ \t]+(?<raw>.*))?$/u

export const BLOCK_HEADER = /^(?<style>[|>])(?<chomp>[-+]?)(?:\s+#.*)?$/u

export const COMMENT_LINE = /^\s*#/u

export const TRAILING_COMMENT = /\s+#.*$/u

export const INDENT = /^ */u

export const TAB_INDENT = /^ *\t/u

export const PLAIN_FORBIDDEN_START = /^[[\]{}&*!|>'"%@`,]/u

export const MAPPING_INSIDE = /:(?:\s|$)/u

export const DOUBLE_QUOTED = /^"(?<inner>.*)"$/u

export const SINGLE_QUOTED = /^'(?<inner>.*)'$/u

export const FOLDED = '>'

export const STRIP = '-'

export const KEEP = '+'

export const FINDING_KIND = Object.freeze({
  description: 'description',
  frontmatter: 'frontmatter',
  length: 'length',
  lock: 'lock',
  name: 'name',
  parse: 'parse',
  trigger: 'trigger'
})
