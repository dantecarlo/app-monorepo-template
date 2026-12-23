// ---------------------------------------------------------------------------
// The cases of where a refused literal goes (./literal-destination.detect.mjs;
// harness/literals LIT-22), run by ./index.test.mjs through
// `registerLiteralDestinationCases`. They judge the repository's own
// contracts: each owner comes from the layer contract, each home from the
// literals contract.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { LITERAL_KIND } from './literal.constant.mjs'
import {
  destinationOf,
  ownerFolderOf
} from './literal-destination.detect.mjs'
import { readLiteralsContract } from './literals-contract.detect.mjs'
import { constantFilesFor, layoutFor } from './literals-root.detect.mjs'

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))
const layout = layoutFor({ root: REPO_ROOT })
const constantFilesIn = constantFilesFor({ root: REPO_ROOT })
const { contract: CONTRACT } = readLiteralsContract({ root: REPO_ROOT })

const OWNERS = [
  ['apps/web/src/components/ui/Button/Button.component.tsx', 'apps/web/src/components/ui/Button'],
  ['apps/web/src/templates/ScreenTemplate/ScreenTemplate.component.tsx', 'apps/web/src/templates/ScreenTemplate'],
  ['apps/mobile/src/providers/AuthProvider/AuthProvider.provider.tsx', 'apps/mobile/src/providers/AuthProvider'],
  ['apps/web/src/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx', 'apps/web/src/screens/ItemsDashboard/components/ItemCard'],
  ['apps/web/src/screens/ItemsDashboard/hooks/useItems.hook.ts', 'apps/web/src/screens/ItemsDashboard'],
  ['apps/web/src/services/Items/Items.adapter.ts', 'apps/web/src/services/Items'],
  ['apps/web/src/lib/routing/useAppRouter.hook.ts', 'apps/web/src/lib/routing'],
  ['apps/mobile/src/hooks/useSession.hook.ts', 'apps/mobile/src/hooks'],
  ['apps/web/src/stores/toast.store.ts', 'apps/web/src/constants'],
  ['apps/web/src/middleware.ts', 'apps/web/src']
]

export const registerLiteralDestinationCases = () => {
  describe('where a refused literal goes (harness/literals LIT-22)', () => {
    test('resolves every owner from the layer contract', () => {
      OWNERS.forEach(([path, owner]) =>
        assert.equal(
          ownerFolderOf({ layout, parts: path.split('/') }),
          owner,
          path
        )
      )
    })

    test("a store, whose layer holds no constant file, sends its values to the layer of constants", () => {
      assert.equal(
        destinationOf({
          constantFilesIn,
          contract: CONTRACT,
          kind: LITERAL_KIND.OBJECT_VALUE,
          layout,
          path: 'apps/mobile/src/stores/toast.store.ts'
        }),
        'apps/mobile/src/constants/toast.constant.ts'
      )
    })

    test('a value joins the constant file its owner already holds under the file\'s name', () => {
      assert.equal(
        destinationOf({
          constantFilesIn,
          contract: CONTRACT,
          kind: LITERAL_KIND.COMPARISON,
          layout,
          path: 'apps/web/src/services/Items/Items.adapter.ts'
        }),
        'apps/web/src/services/Items/items.constant.ts'
      )
    })

    // A planted listing of each folder, so the order holds whatever the tree holds.
    const listing = ({ files }) => ({ folder, pattern }) =>
      (files[folder] ?? []).filter((name) => pattern.test(name))
    const valueIn = ({ files, kind = LITERAL_KIND.COMPARISON, path }) =>
      destinationOf({
        constantFilesIn: listing({ files }),
        contract: CONTRACT,
        kind,
        layout,
        path
      })

    test('a file beside its own constant file: that one, before its owner\'s', () => {
      assert.equal(
        valueIn({
          files: {
            'apps/web/src/screens/ItemsDashboard': ['ItemsDashboard.constant.ts'],
            'apps/web/src/screens/ItemsDashboard/hooks': ['useItems.constant.ts']
          },
          path: 'apps/web/src/screens/ItemsDashboard/hooks/useItems.hook.ts'
        }),
        'apps/web/src/screens/ItemsDashboard/hooks/useItems.constant.ts'
      )
    })

    test('a class string or a CSS value goes to its block\'s style file', () => {
      assert.equal(
        valueIn({
          files: { 'apps/web/src/components/ui/Button': ['Button.constant.ts', 'Button.style.ts'] },
          kind: LITERAL_KIND.CLASS_STRING,
          path: 'apps/web/src/components/ui/Button/Button.component.tsx'
        }),
        'apps/web/src/components/ui/Button/Button.style.ts'
      )
    })

    test('a value found in a type file goes to a constant file, not to the type file', () => {
      assert.equal(
        valueIn({
          files: { 'apps/web/src/services/Items': ['items.constant.ts', 'items.type.ts'] },
          kind: LITERAL_KIND.RUNTIME_VALUE_IN_TYPE_FILE,
          path: 'apps/web/src/services/Items/items.type.ts'
        }),
        'apps/web/src/services/Items/items.constant.ts'
      )
    })

    test('a block with two constant files: the one under the file\'s name, as spelled on disk', () => {
      assert.equal(
        valueIn({
          files: { 'apps/web/src/services/Items': ['items.constant.ts', 'itemsSummary.constant.ts'] },
          path: 'apps/web/src/services/Items/Items.adapter.ts'
        }),
        'apps/web/src/services/Items/items.constant.ts'
      )
    })

    test('a block with one constant file under another name: that one', () => {
      assert.equal(
        valueIn({
          files: { 'apps/web/src/components/ui/Toast': ['toast.constant.ts'] },
          path: 'apps/web/src/components/ui/Toast/ToastItem.component.tsx'
        }),
        'apps/web/src/components/ui/Toast/toast.constant.ts'
      )
    })

    test('a route entry beside another file\'s constant file: its own, named after it', () => {
      assert.equal(
        valueIn({
          files: { 'apps/web/src/app': ['layout.constant.ts'] },
          path: 'apps/web/src/app/page.tsx'
        }),
        'apps/web/src/app/page.constant.ts'
      )
    })

    test('a block with no constant file: the one named after the file', () => {
      assert.equal(
        valueIn({ files: {}, path: 'apps/web/src/components/ui/Toggle/Toggle.component.tsx' }),
        'apps/web/src/components/ui/Toggle/Toggle.constant.ts'
      )
    })

    test("a package's value goes to the constant file beside it", () => {
      assert.equal(
        destinationOf({
          constantFilesIn,
          contract: CONTRACT,
          kind: LITERAL_KIND.COMPARISON,
          layout,
          path: 'packages/supabase/src/mapSupabaseError.adapter.ts'
        }),
        'packages/supabase/src/mapSupabaseError.constant.ts'
      )
    })

    test('a kind the literals contract gives a home goes there, under its app', () => {
      assert.equal(
        destinationOf({
          constantFilesIn,
          contract: CONTRACT,
          kind: LITERAL_KIND.ROUTE_PATH,
          layout,
          path: 'apps/web/src/screens/Login/Login.screen.tsx'
        }),
        'apps/web/src/lib/routing/routes.constant.ts'
      )
    })

    test('a literal type goes to the type file beside it', () => {
      assert.equal(
        destinationOf({
          constantFilesIn,
          contract: CONTRACT,
          kind: LITERAL_KIND.TYPE_LITERAL_OUTSIDE_TYPE_FILE,
          layout,
          path: 'apps/web/src/screens/ItemsDashboard/hooks/useItems.hook.ts'
        }),
        'apps/web/src/screens/ItemsDashboard/hooks/useItems.type.ts'
      )
    })
  })
}
