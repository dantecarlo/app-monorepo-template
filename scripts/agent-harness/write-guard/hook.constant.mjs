import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// The checkout the hook runs from: the write guard's folder is three below.
export const OWN_ROOT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..'
)
