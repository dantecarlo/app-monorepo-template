// The owner a literal's constant moves to, resolved from the layer contract
// (.agents/contracts/architecture.json) through its one reader. Run from the
// repository root:
//   node --test openspec/changes/2026-12-05-no-magic-strings/census.owner.test.mjs

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { blocksByLayer, CONTRACT, ownerOf, ROOT } from './census.owner.mjs'

const OWNERS = Object.freeze([
  ['apps/web/src/components/ui/Button/Button.component.tsx', 'apps/web/src/components/ui/Button'],
  ['apps/web/src/templates/ScreenTemplate/ScreenTemplate.component.tsx', 'apps/web/src/templates/ScreenTemplate'],
  ['apps/mobile/src/providers/Theme/Theme.provider.tsx', 'apps/mobile/src/providers/Theme'],
  ['apps/web/src/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx', 'apps/web/src/screens/ItemsDashboard/components/ItemCard'],
  ['apps/web/src/screens/ItemsDashboard/hooks/useItems.hook.ts', 'apps/web/src/screens/ItemsDashboard'],
  ['apps/web/src/services/Items/Items.adapter.ts', 'apps/web/src/services/Items'],
  ['apps/web/src/lib/routing/useAppRouter.hook.ts', 'apps/web/src/lib/routing'],
  ['apps/mobile/src/hooks/useColorScheme.hook.ts', 'apps/mobile/src/hooks'],
  ['apps/web/src/stores/toast.store.ts', 'apps/web/src/constants'],
  ['apps/web/src/middleware.ts', 'apps/web/src'],
  ['packages/core/src/errors/serviceError.type.ts', 'packages/core/src/errors']
])

test('resolves every owner from the layer contract', () => {
  OWNERS.forEach(([file, owner]) => assert.equal(ownerOf({ file }), owner, file))
})

test('a store, whose layer holds no constant file, sends its values to the layer of constants only', () => {
  assert.equal(ownerOf({ file: 'apps/mobile/src/stores/toast.store.ts' }), 'apps/mobile/src/constants')
})

test('lists the blocks of every block layer of the contract, screen-local components under their screen', () => {
  const blocks = blocksByLayer({ contract: CONTRACT, root: ROOT })
  const blockLayers = CONTRACT.layers.filter((layer) => layer.block).map((layer) => layer.id)
  assert.deepEqual([...blocks.keys()].sort(), [...blockLayers].sort())
  assert.ok(blocks.get('templates').size > 0)
  assert.ok(blocks.get('providers').size > 0)
  assert.ok(blocks.get('screens').has('ItemsDashboard'))
  assert.ok(blocks.get('screens').has('ItemsDashboard.components.ItemCard'))
  assert.ok(blocks.get('ui').has('ErrorState'))
  assert.ok(blocks.get('services').has('Auth'))
})
