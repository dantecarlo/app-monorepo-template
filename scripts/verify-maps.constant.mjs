import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const GLOBAL_MAP = 'docs/maps/global-map.md'

// Directories never walked.
export const IGNORED_DIRS = new Set([
  '.expo',
  '.git',
  '.next',
  '.turbo',
  'coverage',
  'dist',
  'node_modules'
])

// A backtick token is treated as a referenced path ONLY when it is rooted at a
// real top-level repo directory (e.g. `apps/<app>/src/...`, `packages/...`).
// This deliberately ignores: bare suffix descriptors used in table columns
// (`.cjs`, `.helper.ts`), partial folder fragments (`src/`, `hooks/`), aliases
// (`@app/*`), globs, and prose backticks (`yes`, `useAppQuery`) — none of which
// are resolvable repo paths.
export const PATH_TOKEN = /`([^`\n]+)`/g

// Top-level repo dirs a referenced path must start with to be verified.
export const PATH_ROOTS = ['apps/', 'packages/', 'docs/', 'scripts/', '.claude/']

// Markdown link targets like [text](docs/foo.md) are also verified.
export const LINK_TARGET = /\]\(([^)]+)\)/g
