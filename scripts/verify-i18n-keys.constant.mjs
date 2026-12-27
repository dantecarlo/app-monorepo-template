// ---------------------------------------------------------------------------
// What scripts/verify-i18n-keys.mjs reads (harness/literals LIT-15 to LIT-17).
// ---------------------------------------------------------------------------

import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const GATE_ID = 'verify-i18n-keys'
export const CATALOG_FILE = /\.json$/u
export const TEXT_ENCODING = 'utf8'
export const APPS_FOLDER = 'apps'
export const SOURCE_FOLDER = 'src'

// The three faults the gate refuses, one rule each.
export const KEY_RULE = Object.freeze({
  CASING: 'casing',
  OWNER: 'owner',
  UNUSED: 'unused'
})

// A key path written whole as a string, and the leading text of a template
// literal that builds one: what counts as a use of a key (LIT-16).
export const KEY_TEXT = /['"`]([a-z][\w-]*(?:\.[\w-]+)+)['"`]/gu
export const KEY_TEMPLATE_HEAD = /`([a-z][\w-]*(?:\.[\w-]+)*\.)\$\{/gu
// A catalog read as data, `en.app.name` in the module that imports it.
export const CATALOG_IMPORT = /import\s+(\w+)\s+from\s+['"][^'"]*\.json['"]/gu
export const MEMBER_CHAIN = '\\.((?:[\\w$]+\\.)*[\\w$]+)'

// A segment that is no block: camelCase, a numeric index (`byCode.404`) or a
// snake_case enum value copied from the database (`status.past_due`), LIT-17.
export const CAMEL_SEGMENT = /^[a-z][A-Za-z0-9]*$/u
export const NUMERIC_SEGMENT = /^\d+$/u
export const SNAKE_SEGMENT = /^[a-z]+(?:_[a-z0-9]+)+$/u

// The casing of a segment that names no block, and the separator of a path.
export const SEGMENT_CASING = 'camelCase'
export const KEY_SEPARATOR = '.'

// The words of a segment, to recase it (LIT-22): split where a lower letter
// or a digit meets a capital, where an acronym meets a word, and at a hyphen,
// an underscore or a space.
export const WORD_BOUNDARY = /([a-z0-9])([A-Z])/gu
export const ACRONYM_BOUNDARY = /([A-Z]+)([A-Z][a-z])/gu
export const WORD_SEPARATOR = /[\s_-]+/u
export const SPLIT_WORDS = '$1 $2'
export const KEBAB_JOINER = '-'

// The command a finding names to move or recase a key (LIT-23).
export const MOVE_COMMAND = 'pnpm i18n:move-key'

// The section of the literal recipes doc that holds the fix of each kind
// (LIT-25), which a failing report names.
export const RECIPES_URL = 'docs/literal-recipes.md#verify-i18n-keys'

export const CLAIMS =
  'every key of every catalog hangs from a block layer of the layer contract and a block of it in some app, or from a root the literals contract shares; every key is named by a source file, whole or as a template literal\'s leading text; and every segment is cased as its owner\'s block or in camelCase.'
export const NOT_COVERED =
  'a key built by concatenation or held in a variable another module fills, which counts as unused; a key a test alone names; whether the text of a key belongs to the block it hangs from, which only review reads.'
