import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const PATH_SEPARATOR = '\0'

export const GIT_OUTPUT_LIMIT = 64 * 1024 * 1024

// What a session reads first.
export const ENTRY_FILES = ['AGENTS.md', 'README.md']

export const FINDING_KIND = Object.freeze({
  blocking: 'blocking',
  missing: 'missing'
})

// A file Claude Code reads INSTEAD of AGENTS.md: a CLAUDE.md, in a folder or
// in its .claude/, or a CLAUDE.local.md. Matched by file name in any folder
// and in any case, as a case-insensitive disk answers CLAUDE.md for a
// claude.md.
export const BLOCKING_NAME = /(?:^|\/)claude(?:\.local)?\.md$/iu
