// What local/test-each-title reads (harness/lint-rules LINT-10): the test
// functions a table hangs from, the methods that take one, and the two ways a
// title names its row, as vitest reads them: a printf placeholder, the row's
// number among them (`%#` from 0, `%$` from 1), or a `$name`.
export const TABLE_FUNCTIONS = new Set(['describe', 'it', 'suite', 'test'])

export const TABLE_METHODS = new Set(['each', 'for'])

export const ROW_PLACEHOLDER = /%[sdifjoO#$]|\$\w/u

// `%%` prints a percent sign and takes nothing from the row.
export const ESCAPED_PERCENT = /%%/gu
