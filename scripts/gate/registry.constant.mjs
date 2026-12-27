export const REGISTRY_FILE = '.agents/contracts/gates.json'

export const CORE_CAPABILITY = 'core'

// In run order: a step's stage is never earlier than the stage above it.
export const STAGES = Object.freeze([
  'preflight',
  'workspace',
  'repository'
])

// From the lightest: a profile runs every step whose profile is at or
// before its own.
export const PROFILES = Object.freeze(['standard', 'strict'])

export const COSTS = Object.freeze(['instant', 'seconds', 'minutes'])

export const BLIND = Object.freeze({ exported: 'exported-cases' })

export const REQUIRED_KEYS = ['capability', 'cost', 'id', 'profile', 'stage']

export const KNOWN_KEYS = new Set([...REQUIRED_KEYS, 'blind', 'command'])

// A root script that judges the repository or runs a suite: the registry
// runs it as a step or lists it in `outside` with the reason it does not.
export const GATE_SCRIPT = /^verify:|:test$/u

export const OUTSIDE_KEYS = new Set(['capability', 'reason', 'script'])

// `node <file>.mjs [args]` reaches <file>.mjs; `node --test <file>.test.mjs`
// reaches <file>.mjs, the module its one companion judges. A glob, several
// files or another program reach no module.
export const NODE_MODULE =
  /^node (?:(?<test>--test) )?(?<file>[\w@./-]+?)(?:\.test)?\.mjs(?:\s+(?<rest>.*))?$/u
