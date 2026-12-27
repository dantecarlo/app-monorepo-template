import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const SPEC_ROOT = join('openspec', 'specs')

export const SPEC_FILE = 'spec.md'

export const SAMPLE_SIZE = 5

export const SHORT_SHA = 7

export const ROOT_FLAG = '--root'

export const TRUE = 'true'

// Where a checkout's history starts, as measureDrift reads it.
export const BIRTH = Object.freeze({
  born: 'born',
  lost: 'lost',
  none: 'none',
  unborn: 'unborn'
})
