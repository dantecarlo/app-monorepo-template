export const SEED_ENV_VAR = 'VITEST_SEQUENCE_SEED'

// 12 hex digits is 48 bits: a distinct seed per commit, inside the integer
// range a JS number represents exactly.
export const SEED_HEX_DIGITS = 12

export const HEX_RADIX = 16

// A sha1 checkout reports 40 hex digits, a sha256 checkout 64.
export const COMMIT_SHA = /^[0-9a-f]{40,64}$/
