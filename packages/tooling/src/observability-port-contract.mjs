// ---------------------------------------------------------------------------
// observability-port-contract — the cases every adapter of the observability
// port passes, whatever provider stands behind it (PostHog, Sentry, the
// console, none).
//
// The suite imports no test runner and no workspace package: the caller hands
// it its runner's `test` and a harness, so the same cases run under Vitest in
// the apps and packages/core and under node:test here. The harness builds the
// adapter with its provider's SDK replaced at the module boundary and reports
// what reached that SDK:
//
//   create({ enabled })  the adapter, its provider configured or not; it also
//                        forgets everything delivered before
//   delivered()          every payload handed to the provider since create()
//   currentUser()        the user the provider holds now, or null
//   delivers             false for an adapter with no provider behind it (the
//                        no-op one): nothing may ever reach a provider
//
// A raw PII value must reach the provider nowhere, the rest of a payload must
// reach it, and setUser(null) must leave the provider holding no user. A
// method the port leaves optional and the adapter omits has nothing to check.
// ---------------------------------------------------------------------------

import {
  CATEGORY,
  CONTRACT_SUBJECT,
  CONTRACT_TITLE,
  contractError,
  contractFailure,
  ERROR_MESSAGE,
  KEPT_VALUE,
  LEVEL_INFO,
  LEVEL_WARNING,
  MESSAGE,
  PII_PAYLOAD,
  PII_USER,
  RAW_EMAIL,
  STILL_HOLDS_USER_FAILURE,
  USER_ID
} from './observability-port-contract.constant.mjs'

const fail = ({ message }) => {
  throw new Error(contractError({ message }))
}

// Every string a payload holds, an error's message included. Each object is
// walked once, so a cyclic payload ends.
const collectStrings = ({ seen, strings, value }) => {
  if (typeof value === 'string') {
    strings.push(value)
    return strings
  }
  if (value === null || typeof value !== 'object' || seen.has(value)) {
    return strings
  }
  seen.add(value)
  if (value instanceof Error) strings.push(value.message)
  Object.values(value).forEach((entry) =>
    collectStrings({ seen, strings, value: entry })
  )
  return strings
}

const holds = ({ text, value }) =>
  collectStrings({ seen: new Set(), strings: [], value }).some((entry) =>
    entry.includes(text)
  )

const assertNothingDelivered = ({ harness, what }) => {
  if (harness.delivered().length > 0) {
    fail({ message: contractFailure.deliveredPayload({ what }) })
  }
  if (harness.currentUser()) {
    fail({ message: contractFailure.heldUser({ what }) })
  }
}

// What reached the provider holds no raw PII and, when the adapter has a
// provider, holds `kept`: the payload was scrubbed, not dropped.
const assertScrubbedDelivery = ({ harness, kept, what }) => {
  const reached = [harness.delivered(), harness.currentUser()]
  if (holds({ text: RAW_EMAIL, value: reached })) {
    fail({ message: contractFailure.rawPii({ what }) })
  }
  if (!harness.delivers) {
    assertNothingDelivered({ harness, what })
    return
  }
  if (!kept()) {
    fail({ message: contractFailure.scrubbedNotDelivered({ what }) })
  }
}

const keptInDelivery =
  ({ harness }) =>
  () =>
    holds({ text: KEPT_VALUE, value: harness.delivered() })

export const observabilityPortContract = Object.freeze([
  {
    run: async ({ harness }) => {
      const port = await harness.create({ enabled: false })
      try {
        port.captureError({
          context: PII_PAYLOAD,
          error: new Error(ERROR_MESSAGE)
        })
        port.captureMessage?.({
          context: PII_PAYLOAD,
          level: LEVEL_WARNING,
          message: MESSAGE
        })
        port.addBreadcrumb?.({
          category: CATEGORY,
          data: PII_PAYLOAD,
          level: LEVEL_INFO,
          message: MESSAGE
        })
        port.setUser?.({ user: PII_USER })
        port.setUser?.({ user: null })
      } catch (error) {
        fail({
          message: contractFailure.threwWhileDisabled({
            message: error.message
          })
        })
      }
      assertNothingDelivered({
        harness,
        what: CONTRACT_SUBJECT.DISABLED_PROVIDER
      })
    },
    title: CONTRACT_TITLE.DISABLED_SAFE
  },
  {
    run: async ({ harness }) => {
      const port = await harness.create({ enabled: true })
      port.captureError({
        context: PII_PAYLOAD,
        error: new Error(ERROR_MESSAGE)
      })
      assertScrubbedDelivery({
        harness,
        kept: keptInDelivery({ harness }),
        what: CONTRACT_SUBJECT.CAPTURE_ERROR
      })
    },
    title: CONTRACT_TITLE.CAPTURE_ERROR
  },
  {
    run: async ({ harness }) => {
      const port = await harness.create({ enabled: true })
      if (!port.captureMessage) return
      port.captureMessage({
        context: PII_PAYLOAD,
        level: LEVEL_WARNING,
        message: MESSAGE
      })
      assertScrubbedDelivery({
        harness,
        kept: keptInDelivery({ harness }),
        what: CONTRACT_SUBJECT.CAPTURE_MESSAGE
      })
    },
    title: CONTRACT_TITLE.CAPTURE_MESSAGE
  },
  {
    run: async ({ harness }) => {
      const port = await harness.create({ enabled: true })
      if (!port.addBreadcrumb) return
      port.addBreadcrumb({
        category: CATEGORY,
        data: PII_PAYLOAD,
        level: LEVEL_INFO,
        message: MESSAGE
      })
      assertScrubbedDelivery({
        harness,
        kept: keptInDelivery({ harness }),
        what: CONTRACT_SUBJECT.ADD_BREADCRUMB
      })
    },
    title: CONTRACT_TITLE.ADD_BREADCRUMB
  },
  {
    run: async ({ harness }) => {
      const port = await harness.create({ enabled: true })
      if (!port.setUser) return
      port.setUser({ user: PII_USER })
      assertScrubbedDelivery({
        harness,
        kept: () => harness.currentUser()?.id === USER_ID,
        what: CONTRACT_SUBJECT.SET_USER
      })
    },
    title: CONTRACT_TITLE.SET_USER
  },
  {
    run: async ({ harness }) => {
      const port = await harness.create({ enabled: true })
      if (!port.setUser) return
      port.setUser({ user: PII_USER })
      port.setUser({ user: null })
      if (harness.currentUser()) {
        fail({ message: STILL_HOLDS_USER_FAILURE })
      }
    },
    title: CONTRACT_TITLE.SET_USER_NULL
  }
])

/** Registers one test per contract case, through the caller's runner. */
export const runObservabilityPortContract = ({ harness, test }) => {
  observabilityPortContract.forEach(({ run, title }) => {
    test(title, () => run({ harness }))
  })
}
