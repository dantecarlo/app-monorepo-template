// ---------------------------------------------------------------------------
// The companion of verify-architecture: drives the layer contract's checks
// (harness/architecture ARCH-01) from synthetic contracts and the
// repository's own, including the cases that must NOT fire.
//
// CASES are exported, so scripts/validate.test.mjs re-runs them against the
// blinded gate, where they must fail.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  ARCHITECTURE_CONTRACT_FILE,
  readApps,
  readArchitecture
} from '../eslint-local-rules/architecture.detect.mjs'
import { LAYER_TREE_BLOCK } from './docs-generators/layers.mjs'
import { registerCases } from './gate/cases.mjs'
import { gate, readLayerDocuments } from './verify-architecture.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const REPOSITORY_CONTRACT = readArchitecture({ root: REPO_ROOT })

// The skills that place a new file (ARCH-08): each names the contract as the
// source of the file's layer, folder and allowed imports.
const PLACING_SKILLS = [
  'arch',
  'fractal-verify',
  'component',
  'screen',
  'modify'
]

const skillText = ({ skill }) =>
  readFileSync(
    join(REPO_ROOT, '.claude/skills', skill, 'SKILL.md'),
    'utf8'
  )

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

// The entries of an app's src/: every file given, and every folder above it.
const entriesOf = ({ dirs = [], files }) => {
  const folders = new Set(dirs)
  files.forEach((file) => {
    const parts = file.split('/')
    parts.slice(0, -1).forEach((_, index) => {
      folders.add(parts.slice(0, index + 1).join('/'))
    })
  })
  return [
    ...[...folders].map((path) => ({ kind: 'dir', path })),
    ...files.map((path) => ({ kind: 'file', path }))
  ]
}

const treeContext =
  ({ dirs, files }) =>
  () => ({
    apps: [{ app: 'apps/web', entries: entriesOf({ dirs, files }) }],
    contract: REPOSITORY_CONTRACT
  })

const SOUND_TREE = [
  'app/page.tsx',
  'components/ui/Button/Button.component.tsx',
  'components/ui/Button/index.ts',
  'components/ui/Button/__tests__/Button.component.test.tsx',
  'hooks/useOnline.hook.ts',
  'lib/i18n/useAppTranslation.hook.ts',
  'middleware.ts',
  'screens/Login/Login.screen.tsx',
  'screens/Login/components/LoginForm/LoginForm.component.tsx',
  'screens/Login/hooks/useLogin.hook.ts',
  'screens/Login/index.ts',
  'services/Items/index.ts',
  'services/Items/items.service.ts',
  'stores/toast.store.ts',
  'test/mocks/handlers.ts'
]

export const CASES = [
  {
    context: contractContext({ contract: REPOSITORY_CONTRACT }),
    expected: 0,
    name: 'the layer contract of this repository is well formed'
  },
  {
    context: () => ({
      apps: readApps({ root: REPO_ROOT }),
      contract: REPOSITORY_CONTRACT,
      documents: readLayerDocuments({ root: REPO_ROOT })
    }),
    expected: 0,
    name: 'the apps of this repository match the layer contract'
  },
  {
    context: () => ({
      apps: [],
      contract: REPOSITORY_CONTRACT,
      documents: [
        {
          document: 'docs/architecture/web.md',
          markdown: `<!-- generated:${LAYER_TREE_BLOCK} -->\n\nsrc/\n\n<!-- /generated:${LAYER_TREE_BLOCK} -->\n`
        }
      ]
    }),
    expected: 1,
    name: 'an architecture doc whose layer tree differs from the contract is refused'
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
  },
  {
    context: treeContext({ files: SOUND_TREE }),
    expected: 0,
    name: 'a tree of the contract passes'
  },
  {
    context: treeContext({
      dirs: ['features', 'features/Cart', 'components/templates'],
      files: [
        ...SOUND_TREE,
        'components/templates/AuthTemplate/AuthTemplate.component.tsx'
      ]
    }),
    expected: 2,
    name: 'a folder under src that no layer names is refused'
  },
  {
    context: treeContext({
      files: [...SOUND_TREE, 'constants/routes.constant.ts']
    }),
    expected: 0,
    name: 'a shared constant under src/constants passes'
  },
  {
    context: treeContext({
      dirs: ['screens/Login/services', 'components/ui/Button/hooks'],
      files: SOUND_TREE
    }),
    expected: 2,
    name: 'a child folder its block does not allow is refused'
  },
  {
    context: treeContext({
      files: [
        ...SOUND_TREE,
        'screens/Login/components/LoginForm/loadSummary.service.ts',
        'hooks/auth.store.ts'
      ]
    }),
    expected: 2,
    name: 'a file whose suffix its layer does not allow is refused'
  },
  {
    context: treeContext({ files: [...SOUND_TREE, 'setup.ts'] }),
    expected: 1,
    name: 'a file at the root of src that the contract does not name is refused'
  }
]

const findingsOf = ({ contract }) =>
  gate.run(contractContext({ contract })())

const rulesOfTree = ({ dirs, files }) =>
  gate
    .run(treeContext({ dirs, files })())
    .map((line) => line.split(']')[0])

const CHECKS = [
  {
    name: 'the skills that place code cite the layer contract',
    run: () => {
      assert.deepEqual(
        PLACING_SKILLS.filter(
          (skill) =>
            !skillText({ skill }).includes(ARCHITECTURE_CONTRACT_FILE)
        ),
        []
      )
    }
  },
  {
    name: 'names the folder, the child folder and the suffix each refusal breaks',
    run: () => {
      assert.deepEqual(
        rulesOfTree({ dirs: ['features'], files: SOUND_TREE }),
        ['[folder-outside-contract']
      )
      assert.deepEqual(
        rulesOfTree({
          dirs: ['screens/Login/services'],
          files: SOUND_TREE
        }),
        ['[child-folder-not-allowed']
      )
      assert.deepEqual(
        rulesOfTree({ files: [...SOUND_TREE, 'hooks/auth.store.ts'] }),
        ['[suffix-not-allowed']
      )
      const [line] = gate.run(
        treeContext({ dirs: ['features'], files: SOUND_TREE })()
      )
      assert.match(line, /apps\/web\/src\/features\b/u)
    }
  },
  {
    name: 'names the document and the block of a stale layer block',
    run: () => {
      const [line] = gate.run({
        apps: [],
        contract: REPOSITORY_CONTRACT,
        documents: [
          {
            document: 'docs/architecture/web.md',
            markdown: `<!-- generated:${LAYER_TREE_BLOCK} -->\n\nsrc/\n\n<!-- /generated:${LAYER_TREE_BLOCK} -->\n`
          }
        ]
      })
      assert.match(line, /docs\/architecture\/web\.md\b.*layers\/tree/u)
    }
  },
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
