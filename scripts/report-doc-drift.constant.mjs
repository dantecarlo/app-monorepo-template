import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const DOCS_FOLDER = 'docs'

export const SAMPLE_SIZE = 5

export const ROOT_FLAG = '--root'

export const TOUCHED_FLAG = '--touched-by'

export const SYNC_HINT =
  'read the code it governs, correct what disagrees, and move its ' +
  '"Verified against the code" line to the current commit'
