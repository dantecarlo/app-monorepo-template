// ---------------------------------------------------------------------------
// What scripts/report-literals.mjs reads and prints (harness/literals LIT-21).
// ---------------------------------------------------------------------------

import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// The trees the family judges: the source of every app and every package.
export const WORKSPACE_FOLDERS = ['apps', 'packages']
export const SOURCE_FOLDER = 'src'
export const SOURCE_FILE = /\.(?:[cm]?[jt]sx?)$/u
export const DECLARATION_FILE = /\.d\.[cm]?ts$/u
export const IGNORED_FOLDERS = new Set([
  '.expo',
  '.next',
  '.turbo',
  'coverage',
  'dist',
  'node_modules'
])
export const TEXT_ENCODING = 'utf8'

// The family's rules, and the message id each reports a literal under: the
// kind itself for local/no-magic-value.
export const RULE = Object.freeze({
  COPY: 'local/no-ui-literal',
  MAGIC_VALUE: 'local/no-magic-value',
  TOKEN_VALUES: 'local/style-token-values'
})
export const FAMILY_RULES = Object.freeze({
  [RULE.COPY]: 'error',
  [RULE.MAGIC_VALUE]: 'error',
  [RULE.TOKEN_VALUES]: 'error'
})
export const RAW_COLOR_MESSAGE_ID = 'rawColor'
export const UI_LITERAL_MESSAGE_ID = 'uiLiteral'
export const CONTRACT_MESSAGE_ID = 'contract'

// A prop value or a default belongs to the block that takes it: neither is a
// value two owners share.
export const OWNED_BY_THE_BLOCK = new Set(['default-value', 'jsx-prop'])

// The leading segments of a path that name its app or package.
export const SCOPE_PARTS = 2

export const TOP_DESTINATIONS = 3
export const TOP_REPEATS = 15

// The flat config whose hand-over blocks the report reads (LIT-29).
export const CONFIG_FILE = 'eslint.config.mjs'
