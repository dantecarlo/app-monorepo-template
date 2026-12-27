import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const DIAGRAM_DIR = resolve(REPO_ROOT, 'docs/diagrams')

export const ARCHIFY = resolve(
  REPO_ROOT,
  '.claude/skills/archify/bin/archify.mjs'
)

export const UPDATE_CHECK_DISABLED = 'ARCHIFY_UPDATE_CHECK_DISABLED'

// The bridge between the renderer's variables and packages/tokens. Keep this
// table small: a variable that is not listed keeps the renderer's own value,
// which is the correct default for anything the design system does not own.
export const TOKEN_BRIDGE = {
  '--accent': 'accent',
  '--bg': 'bgBase',
  '--text': 'textPrimary'
}
