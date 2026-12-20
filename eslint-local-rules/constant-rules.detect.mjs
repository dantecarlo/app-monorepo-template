// ---------------------------------------------------------------------------
// constant-rules.detect — what local/constant-placement and
// local/constant-case read from a file's path, and the names they suggest.
// ---------------------------------------------------------------------------

import {
  CONSTANT_FILE,
  FRAMEWORK_EXPORTS,
  SCRIPT_EXTENSION,
  TEST_FILE
} from './constant-rules.constant.mjs'

const toPosix = ({ path }) => path.replaceAll('\\', '/')

export const isConstantFile = ({ path }) =>
  CONSTANT_FILE.test(toPosix({ path }))

export const isTestFile = ({ path }) => TEST_FILE.test(toPosix({ path }))

// The names `name` is exported under: its own, and any it is renamed to.
const exportedNames = ({ name, program }) =>
  program.body
    .filter(
      ({ source, type }) => type === 'ExportNamedDeclaration' && !source
    )
    .flatMap(({ declaration, specifiers }) => [
      ...(declaration?.declarations ?? [])
        .filter(({ id }) => id.type === 'Identifier' && id.name === name)
        .map(() => name),
      ...specifiers
        .filter(({ local }) => local.name === name)
        .map(({ exported }) => exported.name)
    ])

// Whether a framework reads the binding `name` of `program` by its export: it
// keeps its place, spelling and signature in the route file that framework
// reads it from, exported, and nowhere else.
export const isFrameworkName = ({ name, path, program }) => {
  const read = FRAMEWORK_EXPORTS.filter(({ file }) =>
    file.test(toPosix({ path }))
  ).flatMap(({ names }) => names)
  return (
    read.length > 0 &&
    exportedNames({ name, program }).some((exported) => read.includes(exported))
  )
}

// The constant file beside `path`: `<stem>.constant.mjs` for a script,
// `<stem>.constant.ts` otherwise, the stem being the name before its first dot.
export const constantFileFor = ({ path }) => {
  const base = toPosix({ path }).split('/').at(-1)
  const stem = base.split('.')[0]
  return `${stem}.constant.${SCRIPT_EXTENSION.test(base) ? 'mjs' : 'ts'}`
}

// `defaultTheme` → `DEFAULT_THEME`, `i18nConfig` → `I18N_CONFIG`.
export const toAllCaps = ({ name }) =>
  name
    .replaceAll(/([a-z0-9])([A-Z])/gu, '$1_$2')
    .replaceAll(/([A-Z]+)([A-Z][a-z])/gu, '$1_$2')
    .toUpperCase()

// `QUERY_CLIENT` → `queryClient`.
export const toCamelCase = ({ name }) =>
  name
    .toLowerCase()
    .replaceAll(/_+([a-z0-9])/gu, (_, letter) => letter.toUpperCase())
