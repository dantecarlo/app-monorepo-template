import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  observabilityPortContract,
  runObservabilityPortContract
} from '../observability-port-contract.mjs'
import { runSequentially } from '../run-sequentially.mjs'

const REDACTED = '[redacted]'
const PII_KEY = 'email'

const DISABLED_CASE = 'every method is safe while the provider is disabled'
const CLEAR_CASE = 'setUser(null) clears the user'
const SCRUB_CASES = [
  'captureError hands on the context with its PII scrubbed',
  'captureMessage hands on the context with its PII scrubbed',
  'addBreadcrumb hands on the data with its PII scrubbed',
  'setUser hands on the user with its PII scrubbed and its id kept'
]

const scrub = ({ value }) => {
  if (Array.isArray(value)) return value.map((item) => scrub({ value: item }))
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      key === PII_KEY ? REDACTED : scrub({ value: entry })
    ])
  )
}

// An in-memory provider behind an adapter with one flaw switched on at a
// time, so each case can be seen to fail for its own reason.
const createReferenceHarness = ({
  clearsUser = true,
  delivers = true,
  scrubs = true,
  throwsWhileDisabled = false
} = {}) => {
  const state = { delivered: [], user: null }
  const prepare = scrubs ? scrub : ({ value }) => value

  const send = ({ enabled, payload }) => {
    if (!enabled) {
      if (throwsWhileDisabled) throw new Error('provider is disabled')
      return
    }
    if (delivers) state.delivered.push(prepare({ value: payload }))
  }

  return {
    create: ({ enabled }) => {
      state.delivered = []
      state.user = null
      return {
        addBreadcrumb: ({ ...params }) => send({ enabled, payload: params }),
        captureError: ({ ...params }) => send({ enabled, payload: params }),
        captureMessage: ({ ...params }) => send({ enabled, payload: params }),
        setUser: ({ user }) => {
          send({ enabled, payload: { user } })
          if (!enabled || !delivers) return
          if (user === null && !clearsUser) return
          state.user = user === null ? null : prepare({ value: user })
        }
      }
    },
    currentUser: () => state.user,
    delivered: () => state.delivered,
    delivers: true
  }
}

const runCase = ({ harness, title }) =>
  observabilityPortContract.find((entry) => entry.title === title).run({
    harness
  })

test('the contract registers one test per case, by its title', () => {
  const titles = []
  // A stand-in for node:test's test(), whose arguments node:test dictates.
  /** @type {import('node:test').test} */
  const recordTitle = (title) => titles.push(title)
  runObservabilityPortContract({
    harness: createReferenceHarness(),
    test: recordTitle
  })

  assert.deepEqual(titles, [DISABLED_CASE, ...SCRUB_CASES, CLEAR_CASE])
})

test('an adapter that keeps the contract passes every case', async () => {
  await runSequentially({
    items: observabilityPortContract,
    run: ({ item: { run } }) => run({ harness: createReferenceHarness() })
  })
})

test('an adapter that hands nothing on passes as a silent provider', async () => {
  const harness = { ...createReferenceHarness(), delivers: false }
  const silent = {
    ...harness,
    create: () => ({
      addBreadcrumb: () => undefined,
      captureError: () => undefined,
      captureMessage: () => undefined,
      setUser: () => undefined
    })
  }

  await runSequentially({
    items: observabilityPortContract,
    run: ({ item: { run } }) => run({ harness: silent })
  })
})

test('an adapter that throws while disabled fails the disabled case', async () => {
  await assert.rejects(
    runCase({
      harness: createReferenceHarness({ throwsWhileDisabled: true }),
      title: DISABLED_CASE
    }),
    /threw while the provider is disabled/
  )
})

test('an adapter that hands on a raw email fails the scrub cases', async () => {
  await runSequentially({
    items: SCRUB_CASES,
    run: ({ item: title }) =>
      assert.rejects(
        runCase({
          harness: createReferenceHarness({ scrubs: false }),
          title
        }),
        /raw PII/,
        title
      )
  })
})

test('an adapter that drops what it should deliver fails the scrub cases', async () => {
  await runSequentially({
    items: SCRUB_CASES,
    run: ({ item: title }) =>
      assert.rejects(
        runCase({
          harness: createReferenceHarness({ delivers: false }),
          title
        }),
        /did not reach the provider/,
        title
      )
  })
})

test('an adapter that keeps the user after setUser(null) fails the clear case', async () => {
  await assert.rejects(
    runCase({
      harness: createReferenceHarness({ clearsUser: false }),
      title: CLEAR_CASE
    }),
    /still holds a user/
  )
})
