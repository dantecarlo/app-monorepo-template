// ---------------------------------------------------------------------------
// cost.fixtures — what a reader of either agent hook costs, counted and never
// timed, so the count is the same on every machine and a suite can compare a
// command with one twice as long. It adds up:
//
//   - every call of a function of the hooks, from V8's precise coverage. No
//     source holds a loop statement (local/no-loop), so a walk, a recursion
//     and each step of scan.mjs's `repeat` are all calls;
//   - the text a regular expression reads: up to the end of its match, or to
//     the end of the text when it finds none. One held to its place, by `y`
//     or by `^`, that fails there counts as one read, unless a closing mark
//     after the text would have completed it: then it read to the end;
//   - the text a string's own method searches, splits or copies, and the
//     elements an array's own method visits, searches, joins or copies;
//   - the elements a spread, a destructuring or an `Array.from` takes from an
//     array, a string, a Map or a Set.
//
// Two shapes are not counted. Adding to a string copies nothing by itself: V8
// joins the pieces when the result is read, and that read is counted. And an
// object spread, whose keys no method hands out: a reader that grows an object
// by copying it, `{ ...found, [key]: value }`, is refused in the source by
// `growingObjects`, which cost.test.mjs runs over both folders.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { Session } from 'node:inspector'

import {
  CLOSING_MARKS,
  COST_UNITS,
  COUNTED_SOURCES,
  FORCED,
  GROWING_OBJECT,
  MAX_COST_RATIO,
  UNCOUNTED_SOURCE
} from './cost.constant.mjs'

const { indexOf, lastIndexOf } = String.prototype
const { exec } = RegExp.prototype
const iteratorOf = ({ of }) => Object.getPrototypeOf(of[Symbol.iterator]())

// The characters a search reads: up to the end of what it finds, or all.
const searched = ({ from = 0, self, text }) => {
  const found = Reflect.apply(indexOf, self, [text, from])
  return (found < 0 ? self.length : found + text.length) - Math.min(from, self.length)
}

// `source` with each group, class and escape as one character, so that what
// is left is its top level.
const flattened = ({ source }) => {
  const flat = source
    .replace(/\\[\s\S]/gu, '_')
    .replace(/\[[^\]]*\]/gu, '_')
    .replace(/\([^()]*\)/gu, '_')
  return flat === source ? flat : flattened({ source: flat })
}

// Whether the expression can only match where it starts to read.
const isHeld = ({ expression }) =>
  expression.sticky ||
  (!expression.multiline &&
    flattened({ source: expression.source })
      .split('|')
      .every((choice) => choice.startsWith('^')))

// Whether an expression that failed at `from` read the text to its end: one
// closing mark after it completes a match that goes past it.
const readToTheEnd = ({ expression, from, text }) => {
  const copy = new RegExp(expression.source, expression.flags)
  return CLOSING_MARKS.some((mark) => {
    copy.lastIndex = from
    const match = Reflect.apply(exec, copy, [text + mark])
    return match !== null && match.index + match[0].length > text.length
  })
}

const textRead = ({ args, lastIndex, result, self }) => {
  const text = String(args[0])
  const from = self.global || self.sticky ? lastIndex : 0
  if (result !== null) return result.index + result[0].length - from
  return isHeld({ expression: self }) &&
    !readToTheEnd({ expression: self, from, text })
    ? 0
    : Math.max(text.length - from, 0)
}

const whole = ({ self }) => self.length
const made = ({ result }) => result.length
const oneStep = () => 0
// The elements an array search passes: up to the one it finds, or all.
const passed = ({ args, self }) => {
  const at = self.findIndex((item) => Object.is(item, args[0]))
  return at < 0 ? self.length : at
}

// What one call of a native method reads or copies, past the one it counts
// for being called.
const nativeCosts = [
  { costs: { exec: textRead }, holder: RegExp.prototype },
  {
    costs: {
      includes: ({ args, self }) => searched({ from: args[1], self, text: args[0] }),
      indexOf: ({ args, self }) => searched({ from: args[1], self, text: args[0] }),
      lastIndexOf: ({ args, self }) =>
        self.length - Math.max(Reflect.apply(lastIndexOf, self, [args[0]]), 0),
      padStart: made,
      repeat: made,
      replace: ({ args, self }) =>
        typeof args[0] === 'string' ? searched({ self, text: args[0] }) : 0,
      replaceAll: ({ args, self }) => (typeof args[0] === 'string' ? self.length : 0),
      split: ({ args, self }) => (typeof args[0] === 'string' ? self.length : 0),
      toLowerCase: whole,
      toUpperCase: whole,
      trim: ({ result, self }) => self.length - result.length
    },
    holder: String.prototype
  },
  {
    costs: {
      concat: made,
      every: oneStep,
      filter: whole,
      find: oneStep,
      findIndex: oneStep,
      findLast: oneStep,
      findLastIndex: oneStep,
      flat: made,
      flatMap: made,
      forEach: whole,
      includes: passed,
      indexOf: passed,
      join: made,
      map: whole,
      reduce: whole,
      reduceRight: whole,
      slice: made,
      some: oneStep,
      splice: whole,
      toReversed: whole,
      toSorted: whole,
      unshift: whole
    },
    holder: Array.prototype
  },
  { costs: { assign: () => 0, entries: made, fromEntries: () => 0, keys: made, values: made }, holder: Object },
  { costs: { next: oneStep }, holder: iteratorOf({ of: [] }) },
  { costs: { next: oneStep }, holder: iteratorOf({ of: '' }) },
  { costs: { next: oneStep }, holder: iteratorOf({ of: new Map() }) },
  { costs: { next: oneStep }, holder: iteratorOf({ of: new Set() }) }
].flatMap(({ costs, holder }) =>
  Object.entries(costs).map(([name, costOf]) => ({ costOf, holder, name }))
)

// `method` as a function that adds to `work` one for the call and what it
// reads; what the count itself calls is not counted.
const counting = ({ costOf, method, work }) =>
  new Proxy(method, {
    apply: (target, self, args) => {
      const lastIndex = self?.lastIndex
      const result = Reflect.apply(target, self, args)
      if (!work.isPaused) {
        work.isPaused = true
        work.count += 1 + costOf({ args, lastIndex, result, self })
        work.isPaused = false
      }
      return result
    }
  })

/** @type {import('node:inspector').Session} */
const session = new Session()
session.connect()

// What the in-process session answers to one command, which it does at once.
const ask = ({ command, params }) => {
  const answer = {}
  session.post(command, params, (error, result) => {
    Object.assign(answer, { error, result })
  })
  assert.equal(answer.error ?? null, null, command)
  return answer.result
}

ask({ command: 'Profiler.enable' })
ask({
  command: 'Profiler.startPreciseCoverage',
  params: { callCount: true, detailed: false }
})

// The calls of the hooks' functions since the last time this was asked.
const callsMade = () =>
  ask({ command: 'Profiler.takePreciseCoverage' })
    .result.filter(
      ({ url }) =>
        COUNTED_SOURCES.test(url) && !UNCOUNTED_SOURCE.test(url)
    )
    .flatMap(({ functions }) => functions)
    .reduce((sum, { ranges }) => sum + ranges[0].count, 0)

/** How much work `run` does: the calls, the text read, the elements taken. */
export const workOf = ({ run }) => {
  const work = { count: 0, isPaused: false }
  const patches = nativeCosts.map(({ costOf, holder, name }) => {
    const method = holder[name]
    return { counted: counting({ costOf, method, work }), holder, method, name }
  })
  callsMade()
  patches.forEach(({ counted, holder, name }) => {
    holder[name] = counted
  })
  // Only what `run` does counts, not the putting back.
  work.count = 0
  try {
    run()
  } finally {
    work.isPaused = true
    patches.forEach(({ holder, method, name }) => {
      holder[name] = method
    })
  }
  return work.count + callsMade()
}

/** The command of a shape of cost.constant.mjs, `units` long, then a force. */
export const commandOf = ({ shape, units }) =>
  `${shape.head}${shape.unit.repeat(units)}${shape.tail}${FORCED}`

/** Fails when `judge` costs more than twice as much for twice the command. */
export const assertLinear = ({ judge, shape }) => {
  const cost = ({ units }) => {
    const command = commandOf({ shape, units })
    return workOf({ run: () => judge({ command }) })
  }
  // Once unmeasured: what the first call loads or caches is not counted.
  judge({ command: commandOf({ shape, units: COST_UNITS }) })
  const once = cost({ units: COST_UNITS })
  const twice = cost({ units: 2 * COST_UNITS })
  // A judge that reads the command does at least one thing per unit.
  assert.ok(once >= COST_UNITS, `${shape.name}: only ${once} counted, so the count is blind`)
  assert.ok(
    twice <= MAX_COST_RATIO * once,
    `${shape.name}: ${once} counted for ${COST_UNITS} units, ${twice} for twice as many`
  )
}

/** The places of `source` that grow an object by copying it, as written. */
export const growingObjects = ({ source }) =>
  [...source.matchAll(GROWING_OBJECT)].map(([text]) => text)
