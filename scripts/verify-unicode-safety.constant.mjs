import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NOT_FOUND = -1

export const PATH_SEPARATOR = '\0'

export const GIT_OUTPUT_LIMIT = 64 * 1024 * 1024

export const NUL_BYTE = 0

export const LINE_BREAK = '\n'

export const HEX_RADIX = 16

export const CODE_POINT_DIGITS = 4

export const FIRST_POSITION = 1

export const KIND = Object.freeze({
  direction: 'a direction embedding, override or isolate',
  filler: 'an invisible filler',
  tag: 'a tag character',
  zeroWidth: 'a zero-width character'
})

// The refused characters, as inclusive ranges in the order the claims name
// them; a single character is a range of one.
export const INVISIBLE = [
  { first: 0x200b, kind: KIND.zeroWidth, last: 0x200d },
  { first: 0x2060, kind: KIND.zeroWidth, last: 0x2060 },
  { first: 0xfeff, kind: KIND.zeroWidth, last: 0xfeff },
  { first: 0x202a, kind: KIND.direction, last: 0x202e },
  { first: 0x2066, kind: KIND.direction, last: 0x2069 },
  { first: 0xe0000, kind: KIND.tag, last: 0xe007f },
  { first: 0x115f, kind: KIND.filler, last: 0x1160 },
  { first: 0x3164, kind: KIND.filler, last: 0x3164 },
  { first: 0xffa0, kind: KIND.filler, last: 0xffa0 }
]

// The zero-width joiner builds an emoji sequence, and a translation catalog
// may hold one in its copy.
export const JOINER = 0x200d

export const JOINER_HOME = 'packages/i18n/src/locales/'
