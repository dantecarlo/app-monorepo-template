import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const GLOBAL_MAP = 'docs/maps/global-map.md'

// Files where literals ARE the point — exempt from the literal audit.
export const LITERAL_EXEMPT_SUFFIXES = ['.constant.ts', '.style.ts']

// Source suffixes scanned for inline literals.
export const SCANNED_SUFFIXES = [
  '.component.tsx',
  '.screen.tsx',
  '.provider.tsx',
  '.hook.ts',
  '.service.ts',
  '.adapter.ts',
  '.store.ts',
  '.helper.ts',
  '.type.ts'
]

// Numeric literals that never count as "magic" — mirrors the ESLint
// MAGIC_NUMBER_ALLOWLIST in eslint.rules.mjs.
export const NUMBER_ALLOWLIST = new Set([-1, 0, 1, 2])

// Color string regex — strict #RGB / #RRGGBB hex literals plus rgb(), rgba(),
// hsl(), and hsla() color-function calls (anchored full match).
export const HEX_COLOR_RE =
  /^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})|rgba?\([^)]+\)|hsla?\([^)]+\))$/

// Path segments that mark hex-exempt paths (tokens are the design source of
// truth; hex inside them is not a leak, it IS the value).
export const HEX_EXEMPT_PATH_SEGMENTS = ['packages/tokens/src']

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

// Path segments that mark test / test-infra files — exempt from the literal
// audit (fixtures and assertions legitimately carry literals).
export const TEST_INFRA_SEGMENTS = ['__tests__', '__mocks__', '/test/']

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
