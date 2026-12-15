// ---------------------------------------------------------------------------
// constant-rules.detect — what local/constant-placement and
// local/constant-case read from a file's path, and the names they suggest.
// ---------------------------------------------------------------------------

import {
  CONSTANT_FILE,
  FRAMEWORK_NAMES,
  ROUTE_FILE,
  SCRIPT_EXTENSION,
  TEST_FILE
} from './constant-rules.constant.mjs'

const toPosix = ({ path }) => path.replaceAll('\\', '/')

export const isConstantFile = ({ path }) =>
  CONSTANT_FILE.test(toPosix({ path }))

export const isTestFile = ({ path }) => TEST_FILE.test(toPosix({ path }))

// A name a framework reads from its route files keeps its place and spelling
// there, and only there.
export const isFrameworkName = ({ name, path }) =>
  FRAMEWORK_NAMES.has(name) && ROUTE_FILE.test(toPosix({ path }))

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
