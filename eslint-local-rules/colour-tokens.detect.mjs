// @ts-check
// ---------------------------------------------------------------------------
// The colour tokens of a repository's token source (harness/literals LIT-22,
// LIT-23), read by syntax with the reader the suggestion of
// local/no-magic-value uses, never by running the source: every member of a
// module-scope const named `<GROUP>_COLORS` in the token source's
// hand-written files. An exported group is theme-invariant and is read by its
// path (`SHARED_COLORS.accent`); an unexported one holds one theme's colours
// (`DARK_COLORS`, `LIGHT_COLORS`), and one key path in every theme is one
// token, read through its utility. A spread, such as the themes' copy of the
// shared colours, is no token of the theme. A value only another const
// repeats (a shadow's colour, a generated theme variable) is no token.
// ---------------------------------------------------------------------------

import { posix } from 'node:path'

import { declaredValuesOf } from './literal-suggestion.detect.mjs'
import {
  CAPITAL,
  COLOUR_GROUP,
  COLOUR_SPACE,
  LIST_SEPARATOR,
  PACKAGE_MANIFEST,
  PARENT_OF_ROOT,
  PATH_SEPARATOR,
  RAW_COLOUR_FIX,
  THEME_SEPARATOR,
  THEMES_PLURAL,
  TOKEN_NAME,
  TOKEN_SOURCE_FILE,
  UTILITY_SEPARATOR
} from './colour-tokens.constant.mjs'

// One spelling of a colour, letter case and spaces aside.
const normalized = ({ value }) =>
  String(value).toLowerCase().replace(COLOUR_SPACE, '')

const kebab = ({ key }) =>
  key.replace(CAPITAL, (letter) => `${UTILITY_SEPARATOR}${letter.toLowerCase()}`)

const filled = ({ data, text }) =>
  Object.entries(data).reduce(
    (result, [name, value]) => result.replaceAll(`{{${name}}}`, value),
    text
  )

// `{ exported, group, path, value }` of every colour token of the token
// source at the repository path `tokenSource`.
export const colourTokensOf = ({ constantFilesIn, sourceAt, tokenSource }) =>
  constantFilesIn({ folder: tokenSource, pattern: TOKEN_SOURCE_FILE }).flatMap(
    (name) =>
      declaredValuesOf({ path: `${tokenSource}/${name}`, sourceAt }).flatMap(
        ({ binding, exported, name: access, value }) => {
          const group = COLOUR_GROUP.exec(binding)?.groups.group
          return group === undefined || typeof value !== 'string'
            ? []
            : [
                {
                  binding,
                  exported,
                  group,
                  path: access.slice(binding.length + PATH_SEPARATOR.length),
                  value
                }
              ]
        }
      )
  )

// The tokens that hold `value`: `{ exported, name }` of each exported one,
// `{ exported, themes, utility }` of each themed one, with the themes in
// which it holds the value.
export const tokensHolding = ({ tokens, value }) => {
  const wanted = normalized({ value })
  const holding = tokens.filter((token) => normalized({ value: token.value }) === wanted)
  const exported = holding
    .filter((token) => token.exported)
    .map((token) => ({ exported: true, name: `${token.binding}${PATH_SEPARATOR}${token.path}` }))
  const themedPaths = [...new Set(holding.filter((token) => !token.exported).map(({ path }) => path))]
  const themed = themedPaths.map((path) => ({
    exported: false,
    themes: holding
      .filter((token) => !token.exported && token.path === path)
      .map(({ group }) => group.toLowerCase()),
    utility: path.split(PATH_SEPARATOR).map((key) => kebab({ key })).join(UTILITY_SEPARATOR)
  }))
  return [...exported, ...themed]
}

const nameOf = ({ token }) =>
  token.exported
    ? filled({ data: { path: token.name }, text: TOKEN_NAME.EXPORTED })
    : filled({
        data: {
          plural: token.themes.length > 1 ? THEMES_PLURAL : '',
          themes: token.themes.join(THEME_SEPARATOR),
          utility: token.utility
        },
        text: TOKEN_NAME.THEMED
      })

// The name of the package the token source belongs to, from the nearest
// package.json at or above it, or null.
const tokenPackageOf = ({ folder, sourceAt }) => {
  if (folder === PARENT_OF_ROOT) return null
  const manifest = sourceAt({ path: `${folder}/${PACKAGE_MANIFEST}` })
  return manifest === null
    ? tokenPackageOf({ folder: posix.dirname(folder), sourceAt })
    : (JSON.parse(manifest).name ?? null)
}

// harness/literals LIT-23: `{ binding, name, specifier, target }` of the one
// token that holds the raw colour `node` is, when its group is exported and
// so theme-invariant, or null. A themed token gets none, even one every
// theme holds today, which the next change to one theme would break.
export const colourSuggestionOf = ({ constantFilesIn, contract, node, sourceAt, value }) => {
  const whole =
    node.type === 'Literal' &&
    typeof node.value === 'string' &&
    normalized({ value: node.value }) === normalized({ value })
  if (contract === null || !whole) return null
  const holding = tokensHolding({
    tokens: colourTokensOf({ constantFilesIn, sourceAt, tokenSource: contract.tokenSource }),
    value
  })
  const [token] = holding
  if (holding.length !== 1 || !token.exported) return null
  const specifier = tokenPackageOf({ folder: contract.tokenSource, sourceAt })
  return specifier === null
    ? null
    : {
        binding: token.name.split(PATH_SEPARATOR)[0],
        name: token.name,
        specifier,
        target: node
      }
}

// The fix a raw colour's message names: the token or tokens that hold it,
// or that one is added to the token source.
export const rawColourFix = ({ constantFilesIn, contract, sourceAt, value }) => {
  if (contract === null) return RAW_COLOUR_FIX.UNREAD
  const holding = tokensHolding({
    tokens: colourTokensOf({ constantFilesIn, sourceAt, tokenSource: contract.tokenSource }),
    value
  })
  if (holding.length === 0) {
    return filled({ data: { tokenSource: contract.tokenSource }, text: RAW_COLOUR_FIX.NONE })
  }
  return filled({
    data: { tokens: holding.map((token) => nameOf({ token })).join(LIST_SEPARATOR) },
    text: holding.length === 1 ? RAW_COLOUR_FIX.ONE : RAW_COLOUR_FIX.SEVERAL
  })
}
