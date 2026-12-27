import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { OUTPUTS, SOURCE } from '../packages/tokens/scripts/generate.mjs'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const REPO_ROOT = resolve(HERE, '..')

export const PACKAGE = 'packages/tokens'

export const END_OF_FILE = '<end of file>'

// The token source and every generated output, repository-relative.
export const SOURCES = Object.freeze({
  ...Object.fromEntries(
    Object.entries(OUTPUTS).map(([id, path]) => [id, `${PACKAGE}/${path}`])
  ),
  tokens: `${PACKAGE}/${SOURCE}`
})
