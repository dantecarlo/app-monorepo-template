// ---------------------------------------------------------------------------
// The loop statements local/no-loop refuses (harness/lint-rules LINT-05), each
// with the expression that replaces it.
// ---------------------------------------------------------------------------

export const LOOP_FIXES = Object.freeze({
  DoWhileStatement: {
    fix: 'walk the values with an array method, or a recursive helper that takes one object; an early exit uses `find`, `some` or `every`',
    shape: '`do...while` loop'
  },
  ForInStatement: {
    fix: 'read `Object.entries(object)` or `Object.keys(object)` with an array method (`map`, `filter`, `reduce`)',
    shape: '`for...in` loop'
  },
  ForOfStatement: {
    fix: 'use an array method on the items (`map`, `filter`, `flatMap`, `reduce`, `forEach`); an early exit uses `find`, `some` or `every`',
    shape: '`for...of` loop'
  },
  ForStatement: {
    fix: 'state the intent with an array method: `Array.from({ length }, (_, index) => …)`, `map`, `filter` or `reduce`; a walk that must visit every element, such as a constant-time comparison, uses `reduce`, never `every` or `some`',
    shape: 'counter loop'
  },
  WhileStatement: {
    fix: 'walk the values with an array method, or a recursive helper that takes one object; an early exit uses `find`, `some` or `every`',
    shape: '`while` loop'
  }
})

export const FUNCTION_TYPES = new Set([
  'ArrowFunctionExpression',
  'FunctionDeclaration',
  'FunctionExpression'
])

// The helper's seam is the tests, the Vitest configs and the root tooling
// (.agents/contracts/dependencies.json), so code an app or a package ships
// chains the awaits itself.
export const SEQUENTIAL_FIX =
  'await the items one at a time: in app or package code with `items.reduce(async (previous, item) => { await previous; await load({ item }) }, Promise.resolve())`, and in a test, a Vitest config or the root tooling with `runSequentially({ items, run })` of `@app/tooling/run-sequentially`'

export const SEQUENTIAL_SHAPE = 'loop that awaits in sequence'
