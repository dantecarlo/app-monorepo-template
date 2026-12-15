// What local/test-each-title reads (harness/lint-rules LINT-10): the test
// functions whose `.each` takes a table, and the two ways a title names its
// row, a printf placeholder or a `$name`.
export const EACH_CALLEES = new Set(['describe', 'it', 'test'])

export const ROW_PLACEHOLDER = /%[sdifjo#]|\$[A-Za-z_]/u
