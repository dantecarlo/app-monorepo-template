// ---------------------------------------------------------------------------
// The companion of verify-architecture: drives the layer contract's checks
// (harness/architecture ARCH-01) from synthetic contracts and the
// repository's own, including the cases that must NOT fire.
//
// CASES are exported, so scripts/validate.test.mjs re-runs them against the
// blinded gate, where they must fail.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { readArchitecture } from '../eslint-local-rules/architecture.detect.mjs'
import { registerCases } from './gate/cases.mjs'
import { gate } from './verify-architecture.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const REPOSITORY_CONTRACT = readArchitecture({ root: REPO_ROOT })

const layer = ({ block, free, id, imports = [], own = 'any' }) => ({
  ...(block ? { block } : {}),
  ...(free ? { free } : { suffixes: ['.helper.ts'] }),
  folder: id,
  holds: `the ${id} layer`,
  id,
  imports,
  own,
  review: `what review reads of ${id}`
})

const contractOf = ({ layers }) => ({ layers })

const contractContext =
  ({ contract }) =>
  () => ({ apps: [], contract })

export const CASES = [
  {
    context: contractContext({ contract: REPOSITORY_CONTRACT }),
    expected: 0,
    name: 'the layer contract of this repository is well formed'
  },
  {
    context: contractContext({
      contract: contractOf({
        layers: [
          layer({ id: 'ui', imports: ['helpers'] }),
          layer({ id: 'ui', imports: ['helpers'] }),
          layer({ id: 'helpers' })
        ]
      })
    }),
    // the id, and the folder named after it
    expected: 2,
    name: 'a contract that names a layer twice or imports an unknown layer is refused'
  },
  {
    context: contractContext({
      contract: contractOf({
        layers: [
          layer({ id: 'hooks', imports: ['features', 'helpers'] }),
          layer({ id: 'helpers' })
        ]
      })
    }),
    expected: 1,
    name: 'a contract whose hooks import a layer it does not name is refused'
  },
  {
    context: contractContext({
      contract: contractOf({
        layers: [
          layer({ id: 'stores', imports: ['lib'] }),
          layer({ id: 'lib', imports: ['stores'] })
        ]
      })
    }),
    expected: 1,
    name: 'a contract whose layers import each other in a cycle is refused'
  },
  {
    context: contractContext({
      contract: contractOf({
        layers: [
          layer({ id: 'stores', imports: ['stores', 'lib'], own: 'none' }),
          layer({ id: 'lib' }),
          layer({ free: true, id: 'test', imports: ['*'] })
        ]
      })
    }),
    expected: 0,
    name: 'a layer that names itself or every layer is no cycle'
  },
  {
    context: contractContext({ contract: null }),
    expected: 1,
    name: 'a contract that cannot be read is refused'
  }
]

const findingsOf = ({ contract }) =>
  gate.run(contractContext({ contract })())

const CHECKS = [
  {
    name: 'names the duplicate, the unknown target and the cycle',
    run: () => {
      const [duplicate] = findingsOf({
        contract: contractOf({
          layers: [layer({ id: 'ui' }), layer({ id: 'ui' })]
        })
      })
      assert.match(duplicate, /\bui\b.*named twice/u)
      const [unknown] = findingsOf({
        contract: contractOf({
          layers: [layer({ id: 'hooks', imports: ['features'] })]
        })
      })
      assert.match(unknown, /hooks imports features/u)
      const [cycle] = findingsOf({
        contract: contractOf({
          layers: [
            layer({ id: 'stores', imports: ['lib'] }),
            layer({ id: 'lib', imports: ['stores'] })
          ]
        })
      })
      assert.match(cycle, /cycle: stores -> lib -> stores/u)
    }
  },
  {
    name: 'a layer that reaches only its own block must hold blocks',
    run: () => {
      const [finding] = findingsOf({
        contract: contractOf({
          layers: [layer({ id: 'services', own: 'block' })]
        })
      })
      assert.match(finding, /own block but holds no blocks/u)
    }
  }
]

registerCases({ cases: CASES, checks: CHECKS, gate, meta: import.meta })
