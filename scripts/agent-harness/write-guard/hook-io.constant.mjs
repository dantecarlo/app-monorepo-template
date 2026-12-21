// What the body of each agent hook reads from stdin and prints to stdout,
// spelled once for both (write-guard/hook.mjs, no-force/hook.mjs).

// The event both hooks answer.
export const EVENT = 'PreToolUse'

// The problems that keep stdin from being a payload.
export const NO_PAYLOAD = 'stdin is empty'
export const NOT_JSON = 'stdin is not JSON'
export const NOT_OBJECT = 'stdin is no JSON object'

// The verdicts of a body's crash path, spelled here because the engine that
// exports its own may be the module that failed to load.
export const CRASH_DENY = 'deny'
export const CRASH_ASK = 'ask'
