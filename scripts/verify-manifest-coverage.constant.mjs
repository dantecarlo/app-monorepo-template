import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

// The text of every tracked file that may hold a region. A binary file (one
// with a NUL byte) holds none, and a file without the word, in any case,
// cannot: a capitalised near-miss marker is still read, and reported.
export const REGION_WORD = /region/iu

export const NUL_BYTE = 0
