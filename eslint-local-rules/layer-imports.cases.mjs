// ---------------------------------------------------------------------------
// The cases of local/layer-imports (./architecture.detect.mjs; harness/
// architecture ARCH-04 and ARCH-05), run by ./index.test.mjs through
// `registerLayerImportsCases`.
//
// The rule cases lint paths of this repository's apps, judged against the
// repository's own layer contract; their files do not exist, only their
// paths are read.
// The repository case lints every source file of every app as it is.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { Linter, RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import { LAYER_FINDING } from './architecture.detect.mjs'
import localRules from './index.mjs'

const { LAYER, OWN, UNKNOWN } = LAYER_FINDING

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))

const WEB = 'apps/web/src'
const MOBILE = 'apps/mobile/src'

const at = ({ code, name, path }) => ({
  code,
  filename: join(REPO_ROOT, path),
  name
})

const refused = ({ code, kinds, name, path }) => ({
  ...at({ code, name, path }),
  errors: kinds.map((messageId) => ({ messageId }))
})

const TOAST = `${WEB}/components/ui/Toast/Toast.component.tsx`
const QUERY_HOOK = `${MOBILE}/lib/query/useAppMutation.hook.ts`

export const LAYER_IMPORTS_CASES = {
  invalid: [
    refused({
      code: "import { useToastStore } from '@/stores/toast.store'",
      kinds: [LAYER],
      name: 'a ui block that imports a store is refused',
      path: TOAST
    }),
    refused({
      code: [
        "import type { IToast } from '@/stores/toast.store'",
        "export { useToastStore } from '@/stores/toast.store'",
        "export const load = () => import('@/stores/toast.store')"
      ].join('\n'),
      kinds: [LAYER, LAYER, LAYER],
      name: 'a type-only import, a re-export and an import() are judged',
      path: QUERY_HOOK
    }),
    refused({
      code: "import '@/stores/theme.store'",
      kinds: [LAYER],
      name: 'a side-effect import is judged',
      path: `${WEB}/helpers/layout.style.ts`
    }),
    refused({
      code: "import { useAbout } from '@/screens/About/hooks/useAbout.hook'",
      kinds: [OWN],
      name: 'a screen that imports another screen is refused',
      path: `${WEB}/screens/Login/components/LoginForm/LoginForm.component.tsx`
    }),
    refused({
      code: "import type { IItem } from '@/services/Items/items.type'",
      kinds: [OWN],
      name: 'a service domain that imports another domain is refused',
      path: `${WEB}/services/Auth/auth.service.ts`
    }),
    refused({
      code: "import { useThemeStore } from '@/stores/theme.store'",
      kinds: [OWN],
      name: 'a store that imports another store is refused',
      path: `${WEB}/stores/toast.store.ts`
    }),
    refused({
      code: "import { routing } from '@/features/routing'",
      kinds: [UNKNOWN],
      name: 'an import of a folder no layer names is refused',
      path: `${WEB}/hooks/useOnline.hook.ts`
    }),
    refused({
      code: "import { useAuth } from '@/providers/AuthProvider'",
      kinds: [LAYER],
      name: 'a root file imports only what its row lists',
      path: `${WEB}/middleware.ts`
    })
  ],
  valid: [
    at({
      code: [
        "import { itemsService } from '@/services/Items'",
        "import { useAppQuery } from '@/lib/query/useAppQuery.hook'",
        "import { useUiStore } from '@/stores/ui.store'"
      ].join('\n'),
      name: 'an import of a layer its row lists passes',
      path: `${WEB}/screens/ItemsDashboard/hooks/useItemsDashboard.hook.ts`
    }),
    at({
      code: "import { Text } from '@/components/ui/Text/Text.component'",
      name: 'a ui block that renders another ui block passes',
      path: TOAST
    }),
    at({
      code: "import { useToastStore } from '@/stores/toast.store'",
      name: 'a test file is not judged',
      path: `${WEB}/components/ui/Toast/__tests__/Toast.component.test.tsx`
    }),
    at({
      code: "import { useItems } from '@/screens/ItemsDashboard/hooks/useItems.hook'",
      name: 'a screen that imports its own files passes',
      path: `${WEB}/screens/ItemsDashboard/ItemsDashboard.screen.tsx`
    }),
    at({
      code: "import { handlers } from '@/test/mocks/handlers'",
      name: 'the test layer imports every layer',
      path: `${WEB}/test/setup.ts`
    }),
    at({
      code: "import { useToastStore } from '@/stores/toast.store'",
      name: 'a file outside an app is not judged',
      path: 'packages/core/src/errors/AppError.helper.ts'
    }),
    at({
      code: "import { readFileSync } from 'node:fs'",
      name: 'a package import is not judged',
      path: QUERY_HOOK
    })
  ]
}

const SOURCE = /\.tsx?$/u
const TESTS = '/__tests__/'

// Every source file under the src/ of every app, as repository paths with
// forward slashes; a test is left out, since the rule does not judge it.
const appSources = () =>
  readdirSync(join(REPO_ROOT, 'apps'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(REPO_ROOT, 'apps', entry.name, 'src'))
    .filter((src) => existsSync(src))
    .flatMap((src) =>
      readdirSync(src, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && SOURCE.test(entry.name))
        .map((entry) =>
          relative(REPO_ROOT, join(entry.parentPath, entry.name))
            .split(sep)
            .join('/')
        )
    )
    .filter((path) => !path.includes(TESTS))

const registerRepositoryCase = () => {
  describe('layer-imports on the repository', () => {
    test("every file of the repository's apps passes", () => {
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
        rules: { 'local/layer-imports': 'error' }
      }
      const judged = appSources()

      assert.ok(judged.length > 0, 'no app source file was found')
      const findings = judged.flatMap((path) =>
        linter
          .verify(readFileSync(join(REPO_ROOT, path), 'utf8'), config, {
            filename: join(REPO_ROOT, path)
          })
          .map(({ line, message }) => `${path}:${line}: ${message}`)
      )
      assert.deepEqual(findings, [])
    })
  })
}

export const registerLayerImportsCases = () => {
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
    'layer-imports',
    localRules.rules['layer-imports'],
    LAYER_IMPORTS_CASES
  )
  registerRepositoryCase()
}
