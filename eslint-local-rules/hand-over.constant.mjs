// The rules outside the literal family that take a declaration over
// (harness/literals LIT-29).
export const HAND_OVER_RULE = Object.freeze({
  CONSTANT_PLACEMENT: 'local/constant-placement',
  TYPE_PLACEMENT: 'local/type-placement'
})

// The severities that leave a rule off.
export const OFF_SEVERITIES = new Set([0, 'off'])
