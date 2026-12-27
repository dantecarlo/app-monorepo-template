// ---------------------------------------------------------------------------
// The companion of verify-structure: drives the block contract
// (harness/architecture ARCH-03, ARCH-11) from synthetic trees, the repository's own
// apps and a contract whose layers moved, including the cases that must NOT
// fire.
//
// cases are exported, so scripts/validate.test.mjs re-runs them against the
// blinded gate, where they must fail.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  readApps,
  readArchitecture
} from '../eslint-local-rules/architecture.detect.mjs'
import { registerCases } from './gate/cases.mjs'
import { gate } from './verify-structure.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const layerContract = readArchitecture({ root: REPO_ROOT })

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
  ({ contract = layerContract, dirs, files }) =>
  () => ({
    apps: [{ app: 'apps/web', entries: entriesOf({ dirs, files }) }],
    contract
  })

const SOUND_TREE = [
  'components/Toast/Toast.component.tsx',
  'components/Toast/index.ts',
  'components/ui/Button/Button.component.tsx',
  'components/ui/Button/index.ts',
  'lib/query/useAppQuery.hook.ts',
  'providers/AuthProvider/AuthProvider.provider.tsx',
  'providers/AuthProvider/index.ts',
  'screens/Login/Login.screen.tsx',
  'screens/Login/components/LoginForm/LoginForm.component.tsx',
  'screens/Login/components/LoginForm/index.ts',
  'screens/Login/index.ts',
  'services/Items/index.ts',
  'templates/AuthTemplate/AuthTemplate.component.tsx',
  'templates/AuthTemplate/index.ts'
]

// Each kind of block with the one helper it may hold, and a lib folder with
// two.
const HELPER_TREE = [
  ...SOUND_TREE,
  'components/Toast/Toast.helper.ts',
  'components/ui/Button/Button.helper.ts',
  'lib/query/omitUndefined.helper.ts',
  'lib/query/queryKey.helper.ts',
  'providers/AuthProvider/AuthProvider.helper.ts',
  'screens/Login/Login.helper.ts',
  'screens/Login/components/LoginForm/LoginForm.helper.ts',
  'services/Items/itemsSource.helper.ts',
  'templates/AuthTemplate/AuthTemplate.helper.ts'
]

const without = ({ files, removed }) =>
  files.filter((file) => !removed.includes(file))

// The repository's contract with its templates layer in another folder.
const MOVED_TEMPLATES = {
  ...layerContract,
  layers: layerContract.layers.map((layer) =>
    layer.id === 'templates' ? { ...layer, folder: 'layouts' } : layer
  )
}

export const cases = [
  {
    context: () => ({
      apps: readApps({ root: REPO_ROOT }),
      contract: layerContract
    }),
    expected: 0,
    name: 'the blocks of this repository have their entries and barrels'
  },
  {
    context: treeContext({ files: SOUND_TREE }),
    expected: 0,
    name: 'blocks with their entries and barrels pass'
  },
  {
    context: treeContext({
      files: without({
        files: SOUND_TREE,
        removed: [
          'components/ui/Button/index.ts',
          'components/Toast/Toast.component.tsx'
        ]
      })
    }),
    expected: 2,
    name: 'a block without its entry or its barrel is refused'
  },
  {
    context: treeContext({
      files: [
        ...without({
          files: SOUND_TREE,
          removed: ['providers/AuthProvider/AuthProvider.provider.tsx']
        }),
        'providers/AuthProvider/AuthProvider.component.tsx'
      ]
    }),
    expected: 1,
    name: 'a provider block without its provider entry is refused'
  },
  {
    context: treeContext({
      files: [
        ...SOUND_TREE,
        'screens/login/login.screen.tsx',
        'screens/login/index.ts'
      ]
    }),
    expected: 1,
    name: 'a block whose folder breaks its casing is refused'
  },
  {
    context: treeContext({
      contract: MOVED_TEMPLATES,
      files: [
        ...SOUND_TREE,
        'layouts/InfoTemplate/InfoTemplate.component.tsx'
      ]
    }),
    expected: 1,
    name: 'the block layers come from the contract'
  },
  {
    context: () => ({
      apps: readApps({ root: REPO_ROOT }),
      contract: layerContract
    }),
    expected: 0,
    name: 'the blocks of this repository hold one helper each at most'
  },
  {
    context: treeContext({ files: HELPER_TREE }),
    expected: 0,
    name: 'the one helper of each block and any helper of a lib folder pass'
  },
  {
    context: treeContext({
      files: [
        ...SOUND_TREE,
        'components/ui/Card/Card.component.tsx',
        'components/ui/Card/Card.helper.ts',
        'components/ui/Card/format.helper.ts',
        'components/ui/Card/index.ts',
        'screens/Home/Home.screen.tsx',
        'screens/Home/index.ts',
        'screens/Home/layout.helper.ts'
      ]
    }),
    expected: 2,
    name: 'a block with two helpers or a helper named after something else is refused'
  },
  {
    context: treeContext({
      files: [
        ...SOUND_TREE,
        'hooks/paging.helper.ts',
        'hooks/useItems.helper.ts',
        'hooks/useItems.hook.ts',
        'screens/Login/hooks/form.helper.ts',
        'screens/Login/hooks/useLogin.helper.ts',
        'screens/Login/hooks/useLogin.hook.ts'
      ]
    }),
    expected: 2,
    name: 'a hook is a block whose one helper is named after it'
  },
  {
    context: treeContext({
      contract: {
        ...layerContract,
        layers: layerContract.layers.map((layer) =>
          layer.id === 'ui'
            ? { ...layer, block: { ...layer.block, helper: undefined } }
            : layer
        )
      },
      files: SOUND_TREE
    }),
    expected: 1,
    name: 'a contract whose block names no helper is refused'
  }
]

const checks = [
  {
    name: 'names the block and the entry it expects',
    run: () => {
      const [line] = gate.run(
        treeContext({
          files: [
            ...without({
              files: SOUND_TREE,
              removed: ['providers/AuthProvider/AuthProvider.provider.tsx']
            }),
            'providers/AuthProvider/AuthProvider.component.tsx'
          ]
        })()
      )
      assert.match(
        line,
        /^\[block-entry-missing\] apps\/web\/src\/providers\/AuthProvider /u
      )
      assert.match(line, /AuthProvider\.provider\.tsx/u)
    }
  },
  {
    name: 'names the block and the one helper it may hold',
    run: () => {
      const [block, hook] = gate.run(
        treeContext({
          files: [
            ...SOUND_TREE,
            'hooks/paging.helper.ts',
            'services/Items/format.helper.ts'
          ]
        })()
      )
      assert.match(
        block,
        /^\[block-helper\] apps\/web\/src\/services\/Items — .*"itemsSource\.helper\.ts", not format\.helper\.ts$/u
      )
      assert.match(
        hook,
        /^\[block-helper\] apps\/web\/src\/hooks\/paging\.helper\.ts — /u
      )
    }
  },
  {
    name: 'a lib folder needs no barrel, and a service domain needs one',
    run: () => {
      const rules = gate
        .run(
          treeContext({
            files: [...SOUND_TREE, 'services/Auth/auth.service.ts']
          })()
        )
        .map((line) => line.split(']')[0])
      assert.deepEqual(rules, ['[block-barrel-missing'])
    }
  }
]

registerCases({ cases, checks: checks, gate, meta: import.meta })
