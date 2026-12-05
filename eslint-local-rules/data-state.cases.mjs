// ---------------------------------------------------------------------------
// The cases of local/data-state-contract (./data-state.detect.mjs), run by
// ./index.test.mjs through `registerDataStateCases`.
//
// The rule cases lint paths of this repository's two apps, their files
// absent: their props types are declared in the linted code, or in a scratch
// contracts package passed as the rule's workspaceRoot. The repository case
// lints every real component and screen file with the rule, judged by the
// repository itself.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, describe, test } from 'node:test'

import { Linter, RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import {
  DATA_STATE_FINDING,
  dataStateAppOf
} from './data-state.detect.mjs'
import localRules from './index.mjs'

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))
const { DROPPED, FLAGS } = DATA_STATE_FINDING

const MOBILE = 'apps/mobile/src'
const WEB = 'apps/web/src'
const CONTRACTS = 'packages/ui-contracts/src'
const SCRATCH_ROOT = mkdtempSync(join(tmpdir(), 'data-state-'))
mkdirSync(join(SCRATCH_ROOT, CONTRACTS), { recursive: true })
writeFileSync(
  join(SCRATCH_ROOT, CONTRACTS, 'list.type.ts'),
  [
    "import type { DataStateType } from '#src/dataState.type'",
    'export interface IListContract<TItem> {',
    '  items: TItem[]',
    '  state: DataStateType',
    '}'
  ].join('\n')
)
after(() => rmSync(SCRATCH_ROOT, { recursive: true }))

const at = ({ code, name, path }) => ({
  code,
  filename: join(REPO_ROOT, path),
  name,
  options: [{ workspaceRoot: SCRATCH_ROOT }]
})

const refused = ({ code, kinds, name, path }) => ({
  ...at({ code, name, path }),
  errors: kinds.map((messageId) => ({ messageId }))
})

const CARD = `${MOBILE}/screens/Items/components/ItemsCard/ItemsCard.component.tsx`
const WEB_CARD = `${WEB}/screens/Items/components/ItemsCard/ItemsCard.component.tsx`
const CARD_PROPS = [
  "import type { DataStateType } from '@app/ui-contracts'",
  'interface IItemsCardProps {',
  '  items: string[]',
  '  state: DataStateType',
  '}'
]

const CASES = {
  invalid: [
    refused({
      code: [
        'export interface IInfoTemplateProps {',
        '  isEmpty: boolean',
        '  isLoading: boolean',
        '}'
      ].join('\n'),
      kinds: [FLAGS],
      name: 'a template under src/templates with loading and empty flags is refused',
      path: `${WEB}/templates/InfoTemplate/InfoTemplate.type.ts`
    }),
    refused({
      code: [
        'export interface ISessionValue {',
        '  isError: boolean',
        '  isLoading: boolean',
        '}'
      ].join('\n'),
      kinds: [FLAGS],
      name: 'a provider under src/providers with loading and error flags is refused',
      path: `${MOBILE}/providers/AuthProvider/AuthProvider.type.ts`
    }),
    refused({
      code: [
        'export interface IItemsCardProps {',
        '  isError: boolean',
        '  isLoading: boolean',
        '  items: string[]',
        '}'
      ].join('\n'),
      kinds: [FLAGS],
      name: 'a props interface with loading and error flags is refused',
      path: `${MOBILE}/screens/Items/components/ItemsCard/ItemsCard.type.ts`
    }),
    refused({
      code: [
        ...CARD_PROPS,
        'export const ItemsCard = ({ items, state }: IItemsCardProps) => (',
        '  <ItemsList items={items} />',
        ')'
      ].join('\n'),
      kinds: [DROPPED],
      name: 'a component that drops its data state is refused',
      path: CARD
    }),
    refused({
      code: [
        "import type { IListContract } from '@app/ui-contracts'",
        'interface IItemsCardProps extends IListContract<string> {',
        '  title: string',
        '}',
        'export const ItemsCard = ({ items, title }: IItemsCardProps) => (',
        '  <ItemsList items={items} title={title} />',
        ')'
      ].join('\n'),
      kinds: [DROPPED],
      name: 'a component that drops its data state is refused',
      path: WEB_CARD
    })
  ],
  valid: [
    at({
      code: [
        'export interface IButtonProps {',
        '  isLoading?: boolean',
        '  label: string',
        '}'
      ].join('\n'),
      name: 'a lone loading flag passes',
      path: `${MOBILE}/components/ui/Button/Button.type.ts`
    }),
    at({
      code: [
        ...CARD_PROPS,
        "type ItemsHeaderPropsType = Omit<IItemsCardProps, 'state'>",
        'export const ItemsCard = ({ items, state }: IItemsCardProps) => (',
        '  <AsyncBoundary state={state}>',
        '    <ItemsList items={items} />',
        '  </AsyncBoundary>',
        ')',
        'export const ItemsPanel = (props: IItemsCardProps) => (',
        '  <ScreenList items={props.items} state={props.state} />',
        ')',
        'export const ItemsHeader = ({ items }: ItemsHeaderPropsType) => (',
        '  <ItemsList items={items} />',
        ')'
      ].join('\n'),
      name: 'a component that renders or hands on its data state passes',
      path: CARD
    }),
    at({
      code: [
        "import type { IListContract } from '@app/ui-contracts'",
        'type ItemsCardPropsType = IListContract<string> & { title: string }',
        'export const ItemsCard = ({ state, title }: ItemsCardPropsType) => (',
        '  <ScreenList header={title} state={state} />',
        ')'
      ].join('\n'),
      name: 'a component that renders or hands on its data state passes',
      path: WEB_CARD
    })
  ]
}

// Every file under `dir`, as repository paths with forward slashes.
const filesUnder = (dir) =>
  readdirSync(join(REPO_ROOT, dir), {
    recursive: true,
    withFileTypes: true
  })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      relative(REPO_ROOT, join(entry.parentPath, entry.name))
        .split(sep)
        .join('/')
    )

const registerRepositoryCase = () => {
  describe('data-state-contract on the repository', () => {
    test('the apps hold every data state in one state', () => {
      const linter = new Linter({ configType: 'flat' })
      const config = {
        files: ['**/*.{ts,tsx}'],
        languageOptions: {
          ecmaVersion: 'latest',
          parser: tseslint.parser,
          parserOptions: { ecmaFeatures: { jsx: true } },
          sourceType: 'module'
        },
        plugins: { local: localRules },
        rules: { 'local/data-state-contract': 'error' }
      }
      const judged = ['apps/mobile/src', 'apps/web/src']
        .flatMap(filesUnder)
        .filter((path) => dataStateAppOf({ path }))

      assert.ok(judged.length > 0, 'no component or screen file was found')
      const findings = judged.flatMap((path) =>
        linter
          .verify(readFileSync(join(REPO_ROOT, path), 'utf8'), config, {
            filename: join(REPO_ROOT, path)
          })
          .map(({ message }) => `${path}: ${message}`)
      )
      assert.deepEqual(findings, [])
    })
  })
}

export const registerDataStateCases = () => {
  RuleTester.describe = describe
  RuleTester.it = test
  const tester = new RuleTester({
    languageOptions: {
      ecmaVersion: 'latest',
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
      sourceType: 'module'
    }
  })
  tester.run(
    'data-state-contract',
    localRules.rules['data-state-contract'],
    CASES
  )
  registerRepositoryCase()
}
