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

import { readArchitecture } from './architecture.detect.mjs'
import { LITERAL_KIND } from './literal.constant.mjs'
import {
  destinationOf,
  ownerFolderOf
} from './literal-destination.detect.mjs'
import { readLiteralsContract } from './literals-contract.detect.mjs'

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))
const architecture = readArchitecture({ root: REPO_ROOT })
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
          ownerFolderOf({ architecture: architecture, parts: path.split('/') }),
          owner,
          path
        )
      )
    })

    test("a store, whose layer holds no constant file, sends its values to the layer of constants", () => {
      assert.equal(
        destinationOf({
          architecture: architecture,
          contract: CONTRACT,
          kind: LITERAL_KIND.OBJECT_VALUE,
          path: 'apps/mobile/src/stores/toast.store.ts'
        }),
        'apps/mobile/src/constants/toast.constant.ts'
      )
    })

    test("a package's value goes to the constant file beside it", () => {
      assert.equal(
        destinationOf({
          architecture: architecture,
          contract: CONTRACT,
          kind: LITERAL_KIND.COMPARISON,
          path: 'packages/supabase/src/mapSupabaseError.adapter.ts'
        }),
        'packages/supabase/src/mapSupabaseError.constant.ts'
      )
    })

    test('a kind the literals contract gives a home goes there, under its app', () => {
      assert.equal(
        destinationOf({
          architecture: architecture,
          contract: CONTRACT,
          kind: LITERAL_KIND.ROUTE_PATH,
          path: 'apps/web/src/screens/Login/Login.screen.tsx'
        }),
        'apps/web/src/lib/routing/routes.constant.ts'
      )
    })

    test('a literal type goes to the type file beside it', () => {
      assert.equal(
        destinationOf({
          architecture: architecture,
          contract: CONTRACT,
          kind: LITERAL_KIND.TYPE_LITERAL_OUTSIDE_TYPE_FILE,
          path: 'apps/web/src/screens/ItemsDashboard/hooks/useItems.hook.ts'
        }),
        'apps/web/src/screens/ItemsDashboard/hooks/useItems.type.ts'
      )
    })
  })
}
