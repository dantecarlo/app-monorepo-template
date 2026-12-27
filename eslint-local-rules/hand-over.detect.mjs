// ---------------------------------------------------------------------------
// The hand-over check (harness/literals LIT-29): every config block that turns
// on a rule a hand-over entry may name carries, in its own settings, an entry
// for that rule over the same files, naming the detector the rule exports and
// calls itself.
// ---------------------------------------------------------------------------

import { placedConstantsOf } from './constant-placement.rule.mjs'
import { HAND_OVER_RULE, OFF_SEVERITIES } from './hand-over.constant.mjs'
import { placedTypesOf } from './type-placement.rule.mjs'

// The detector each owner rule exports.
const detectorOf = {
  [HAND_OVER_RULE.CONSTANT_PLACEMENT]: placedConstantsOf,
  [HAND_OVER_RULE.TYPE_PLACEMENT]: placedTypesOf
}

const severityOf = ({ setting }) => (Array.isArray(setting) ? setting[0] : setting)

const blockName = ({ block, index }) => block.name ?? `block ${index}`

// `'<block>: <rule>'` for every block that turns an owner rule on without its
// entry, or with an entry that names another detector.
export const handOverGaps = ({ config }) =>
  config.flatMap((block, index) =>
    Object.entries(block.rules ?? {})
      .filter(([rule, setting]) => Object.hasOwn(detectorOf, rule) && !OFF_SEVERITIES.has(severityOf({ setting })))
      .filter(
        ([rule]) =>
          !(block.settings?.literals?.handOver ?? []).some(
            (entry) => entry.rule === rule && entry.detector === detectorOf[rule]
          )
      )
      .map(([rule]) => `${blockName({ block, index })}: ${rule}`)
  )

// The entries a block that turns both placement rules on carries.
export const placementHandOver = () =>
  Object.entries(detectorOf).map(([rule, detector]) => ({ detector, rule }))
