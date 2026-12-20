// ---------------------------------------------------------------------------
// cost.fixtures — what a reader of either agent hook costs, counted and never
// timed: the text its regular expressions match, the elements its array
// methods visit (each step of scan.mjs's `repeat` among them) and the
// elements a spread or an `Array.from` copies. The count is the same on every
// machine, so a suite can compare a command with one twice as long.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'

import {
  COST_UNITS,
  FORCED,
  MAX_COST_RATIO,
  VISITING_METHODS
} from './cost.constant.mjs'

const arrayIterator = Object.getPrototypeOf([][Symbol.iterator]())

// `method` as a function that adds one to `work` at each call.
const countingCalls = ({ method, work }) =>
  new Proxy(method, {
    apply: (target, self, args) => {
      work.count += 1
      return Reflect.apply(target, self, args)
    }
  })

// RegExp's `exec` as a function that adds to `work` one for the read, and the
// characters it matched: a token can be as long as the command.
const countingReads = ({ method, work }) =>
  new Proxy(method, {
    apply: (target, self, args) => {
      const match = Reflect.apply(target, self, args)
      work.count += 1 + (match === null ? 0 : match[0].length)
      return match
    }
  })

// `method` as a function that adds one to `work` at each element it visits.
const countingVisits = ({ method, work }) =>
  new Proxy(method, {
    apply: (target, self, args) =>
      Reflect.apply(
        target,
        self,
        [countingCalls({ method: args[0], work })].concat(args.slice(1))
      )
  })

/** How much work `run` does: the text matched, the elements visited or copied. */
export const workOf = ({ run }) => {
  const work = { count: 0 }
  const patches = [
    { counting: countingReads, holder: RegExp.prototype, name: 'exec' },
    { counting: countingCalls, holder: arrayIterator, name: 'next' },
    ...VISITING_METHODS.map((name) => ({
      counting: countingVisits,
      holder: Array.prototype,
      name
    }))
  ].map(({ counting, holder, name }) => {
    const method = holder[name]
    return { counted: counting({ method, work }), holder, method, name }
  })
  patches.forEach(({ counted, holder, name }) => {
    holder[name] = counted
  })
  try {
    run()
    return work.count
  } finally {
    patches.forEach(({ holder, method, name }) => {
      holder[name] = method
    })
  }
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
  assert.ok(
    twice <= MAX_COST_RATIO * once,
    `${shape.name}: ${once} reads for ${COST_UNITS} units, ${twice} for twice as many`
  )
}
