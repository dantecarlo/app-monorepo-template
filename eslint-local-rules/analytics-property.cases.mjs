// ---------------------------------------------------------------------------
// The cases of local/no-analytics-pii-property and
// local/analytics-property-shape (./analytics-property.detect.mjs), run by
// ./index.test.mjs through `registerAnalyticsPropertyCases`.
//
// Both rules read the literal keys of the `properties` object of a `.track(`
// call (docs/analytics.md § Enforcement). The PII list is read at load from
// PII_KEYS of packages/core/src/utils/scrubPII.constant.ts.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import {
  analyticsPiiKeys,
  isPiiPropertyKey,
  readPiiKeys
} from './analytics-property.detect.mjs'
import localRules from './index.mjs'

const PII_RULE = 'no-analytics-pii-property'
const SHAPE_RULE = 'analytics-property-shape'
const FILENAME = 'apps/web/src/lib/x.hook.ts'
const PII_SOURCE_FILE = 'scrubPII.constant.ts'
const PII_SOURCE_NAMED = /scrubPII\.constant\.ts/u

const trackCall = ({ properties }) =>
  [
    "import { ANALYTICS_EVENT } from '@app/core'",
    "import { analytics } from '@/lib/analytics'",
    `analytics.track({ event: ANALYTICS_EVENT.SCREEN_VIEWED, properties: ${properties} })`
  ].join('\n')

const piiKeysSource = ({ list }) =>
  `export const PII_KEYS: ReadonlySet<string> = new Set([${list}])\n`

const reported = ({ messageId }) => ({
  errors: [{ messageId }],
  filename: FILENAME
})

export const registerAnalyticsPropertyCases = () => {
  RuleTester.describe = describe
  RuleTester.it = test
  RuleTester.itOnly = test.only

  const tester = new RuleTester({
    languageOptions: {
      ecmaVersion: 'latest',
      parser: tseslint.parser,
      sourceType: 'module'
    }
  })
  const run = ({ name, cases }) =>
    tester.run(name, localRules.rules[name], {
      invalid: [],
      valid: [],
      ...cases
    })

  test('no-analytics-pii-property refuses a key of the PII list', () => {
    run({
      cases: {
        invalid: [
          {
            ...reported({ messageId: 'piiKey' }),
            code: trackCall({ properties: '{ email }' })
          },
          {
            ...reported({ messageId: 'piiKey' }),
            code: trackCall({ properties: "{ 'payer_name': name }" })
          },
          {
            code: trackCall({
              properties: '{ payerName: name, phoneNumber: phone }'
            }),
            errors: [{ messageId: 'piiKey' }, { messageId: 'piiKey' }],
            filename: FILENAME
          },
          // A cast, a satisfies, a non-null assertion and a conditional
          // still show their literal keys.
          {
            ...reported({ messageId: 'piiKey' }),
            code: trackCall({
              properties: '{ phone } as Record<string, unknown>'
            })
          },
          {
            code: trackCall({ properties: 'ok ? { phone } : { email }' }),
            errors: [{ messageId: 'piiKey' }, { messageId: 'piiKey' }],
            filename: FILENAME
          },
          {
            ...reported({ messageId: 'piiKey' }),
            code: 'analytics.track({ event: E, properties: { phone }! })'
          },
          // `track` reached as a bare name or a string member is still a
          // track call.
          {
            ...reported({ messageId: 'piiKey' }),
            code: 'const { track } = analytics\ntrack({ event: E, properties: { phone } })'
          },
          {
            ...reported({ messageId: 'piiKey' }),
            code: "analytics['track']({ event: E, properties: { phone } })"
          },
          {
            ...reported({ messageId: 'piiKey' }),
            code: 'analytics?.track({ event: E, properties: { phone } })'
          }
        ],
        valid: [
          trackCall({
            properties: '{ screen, amount_range, has_team_member }'
          }),
          trackCall({ properties: '{ name: tenantName }' }),
          // Not a track call: a log's attributes go through the scrub,
          // which this rule does not judge.
          "observability.captureMessage({ context: { phone }, message: 'x' })",
          'form.reset({ properties: { phone } })',
          // A properties value one file cannot read.
          trackCall({ properties: 'buildProperties({ phone })' }),
          trackCall({ properties: '{ ...base }' }),
          trackCall({ properties: '{ [phone]: value }' })
        ].map((code) => ({ code, filename: FILENAME }))
      },
      name: PII_RULE
    })
  })

  test('no-analytics-pii-property refuses a raw amount', () => {
    run({
      cases: {
        invalid: [
          '{ amount }',
          '{ total_amount: total }',
          '{ amount } satisfies Record<string, unknown>'
        ].map((properties) => ({
          ...reported({ messageId: 'piiKey' }),
          code: trackCall({ properties })
        })),
        valid: [
          {
            code: trackCall({ properties: '{ amount_range }' }),
            filename: FILENAME
          }
        ]
      },
      name: PII_RULE
    })
  })

  test('no-analytics-pii-property reads the keys from the PII list source', () => {
    assert.ok(analyticsPiiKeys.includes('email'))
    assert.equal(isPiiPropertyKey({ key: 'iban' }), false)

    const piiKeys = readPiiKeys({
      file: PII_SOURCE_FILE,
      source: piiKeysSource({
        list: "\n  'iban',\n  // a note\n  'payer_name'\n"
      })
    })
    assert.deepEqual(piiKeys, ['iban', 'payer_name'])
    assert.equal(isPiiPropertyKey({ key: 'IBAN', piiKeys }), true)

    // A PII list it cannot read whole throws at load.
    ;[
      'export const PII_KEYS = new Set([])\n',
      'export {}\n',
      piiKeysSource({ list: "...BASE_KEYS, 'phone'" }),
      piiKeysSource({ list: '"phone", \'email\'' }),
      piiKeysSource({ list: "'phone', /* a note */ 'email'" })
    ].forEach((source) =>
      assert.throws(
        () => readPiiKeys({ file: PII_SOURCE_FILE, source }),
        PII_SOURCE_NAMED,
        source
      )
    )
  })

  test('analytics-property-shape refuses a key that is not snake_case', () => {
    run({
      cases: {
        invalid: [
          {
            ...reported({ messageId: 'notSnakeCase' }),
            code: trackCall({ properties: '{ screenName: screen }' })
          },
          {
            ...reported({ messageId: 'notSnakeCase' }),
            code: trackCall({ properties: "{ 'Screen-Name': screen }" })
          },
          {
            code: trackCall({
              properties: '{ _source: source, reason__key: key }'
            }),
            errors: [
              { messageId: 'notSnakeCase' },
              { messageId: 'notSnakeCase' }
            ],
            filename: FILENAME
          }
        ],
        valid: [
          trackCall({
            properties:
              '{ screen, has_team_member: true, reason_key: key }'
          }),
          trackCall({ properties: '{ step2: true }' }),
          // A properties object one file cannot read.
          trackCall({ properties: 'buildProperties()' }),
          trackCall({ properties: 'properties' }),
          trackCall({ properties: '{ ...base }' }),
          trackCall({ properties: '{ [surface]: value }' }),
          'form.reset({ properties: { hasTeamMember: true } })'
        ].map((code) => ({ code, filename: FILENAME }))
      },
      name: SHAPE_RULE
    })
  })

  test('analytics-property-shape refuses an origin key', () => {
    run({
      cases: {
        invalid: [
          "{ surface: 'web' }",
          "{ environment: 'e2e' }",
          "{ distribution: 'local' }",
          '{ is_internal: false }'
        ].map((properties) => ({
          ...reported({ messageId: 'originKey' }),
          code: trackCall({ properties })
        })),
        valid: [
          {
            code: trackCall({ properties: '{ surface_count: 1 }' }),
            filename: FILENAME
          }
        ]
      },
      name: SHAPE_RULE
    })
  })
}
