// ---------------------------------------------------------------------------
// The cases of the data-access rules (./data-access.detect.mjs), run by
// ./index.test.mjs through `registerDataAccessCases`: local/service-calls-
// runner, local/adapter-only-in-wrapper, local/no-empty-id-fallback and
// local/seam-type-vendor-free (code-standards §6, §14 and §19).
//
// The first three are scoped by the globs eslint.rules.mjs wires them to, so
// their cases judge only the detection. local/seam-type-vendor-free reads its
// scope from the file's path, against the real registry of this repository,
// so its cases lint paths of the two apps; their files do not exist.
// ---------------------------------------------------------------------------

import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, test } from 'node:test'

import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'

import { DATA_ACCESS_FINDING } from './data-access.detect.mjs'
import localRules from './index.mjs'

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))

const {
  ADAPTER_BY_HAND,
  BRANCH_ON_ERROR,
  EMPTY_ID_FALLBACK,
  ERROR_IN_SERVICE,
  THROW_IN_SERVICE,
  TRY_IN_SERVICE,
  VENDOR_IN_SEAM_TYPE
} = DATA_ACCESS_FINDING

const WEB_SERVICE =
  'apps/web/src/screens/Example/services/Rows/rows.service.ts'
const WEB_HOOK = 'apps/web/src/screens/Example/hooks/useRows.hook.ts'
const WEB_SEAM_TYPE = 'apps/web/src/lib/query/useAppQuery.type.ts'
const WEB_SEAM_HOOK = 'apps/web/src/lib/query/useAppQuery.hook.ts'
const WEB_SEAM_TYPE_TEST =
  'apps/web/src/lib/query/__tests__/useAppQuery.type.ts'
const MOBILE_SEAM_TYPE = 'apps/mobile/src/lib/query/useAppQuery.type.ts'

// The vendor a seam wraps, spelled apart from any import text: the prune
// checks of the capabilities read every `from '…'` of the repository.
const QUERY_VENDOR = ['@tanstack', 'react-query'].join('/')

const at = ({ code, name, path }) => ({
  code,
  filename: join(REPO_ROOT, path),
  name
})

const refused = ({ code, kinds, name, path }) => ({
  ...at({ code, name, path }),
  errors: kinds.map((messageId) => ({ messageId }))
})

const SERVICE_CASES = {
  invalid: [
    refused({
      code: [
        "import { AppError } from '@app/core'",
        'export const getRows = async () => {',
        '  try {',
        '    const { data, error } = await answerRows()',
        "    if (error) throw new AppError({ code: 'ROWS_FETCH_FAILED' })",
        '    return data',
        '  } catch (cause) {',
        "    throw new Error('rows failed')",
        '  }',
        '}',
        "export const fail = () => Error('rows failed')"
      ].join('\n'),
      kinds: [
        TRY_IN_SERVICE,
        BRANCH_ON_ERROR,
        THROW_IN_SERVICE,
        ERROR_IN_SERVICE,
        THROW_IN_SERVICE,
        ERROR_IN_SERVICE,
        ERROR_IN_SERVICE
      ],
      name: 'service-calls-runner refuses an error a service builds itself',
      path: WEB_SERVICE
    }),
    refused({
      code: 'export const pick = (answer) => (answer.error ? null : answer.data)',
      kinds: [BRANCH_ON_ERROR],
      name: 'a service that branches on an answer error in an expression is refused',
      path: WEB_SERVICE
    })
  ],
  valid: [
    at({
      code: [
        "import { runCall, runQuery } from '@app/core'",
        'export const getRows = (params) =>',
        '  runQuery({ error: ROWS_FETCH_ERROR, query: answerRows(params) })',
        'export const signIn = (credentials) =>',
        '  runCall({ call: gateway().signIn(credentials) })'
      ].join('\n'),
      name: 'a service that is one runner call passes',
      path: WEB_SERVICE
    }),
    at({
      code: [
        'export const getSummary = async () => {',
        '  applyCachePolicy({ life: LIFE, tags: [TAG] })',
        '  return adaptSummary({ dto: await getRows({}) })',
        '}'
      ].join('\n'),
      name: 'a service that calls another service passes',
      path: WEB_SERVICE
    })
  ]
}

const ADAPTER_CASES = {
  invalid: [
    refused({
      code: [
        "import { adaptRows, getRows } from '@/screens/Example/services/Rows'",
        'export const useRows = () =>',
        '  useAppQuery({',
        '    key: ROWS_KEY,',
        '    query: async () => adaptRows({ dto: await getRows({}) })',
        '  })'
      ].join('\n'),
      kinds: [ADAPTER_BY_HAND],
      name: 'adapter-only-in-wrapper refuses an adapter a hook calls by hand',
      path: WEB_HOOK
    }),
    refused({
      code: [
        "import { adaptRow } from '@/services/Rows'",
        'export const useNames = ({ rows }) => rows.map(adaptRow)',
        'export const useRows = () =>',
        '  useAppQuery({ key: ROWS_KEY, query: getRows, select: adaptRow })'
      ].join('\n'),
      kinds: [ADAPTER_BY_HAND, ADAPTER_BY_HAND],
      name: 'an adapter handed anywhere but an adapter option is refused',
      path: WEB_HOOK
    })
  ],
  valid: [
    at({
      code: [
        "import { adaptRows, getRows } from '@/screens/Example/services/Rows'",
        'export const useRows = () =>',
        '  useAppQuery({ adapter: adaptRows, key: ROWS_KEY, query: () => getRows({}) })'
      ].join('\n'),
      name: "an adapter handed to a wrapper's adapter option passes",
      path: WEB_HOOK
    }),
    at({
      code: [
        "import { adaptTheme } from '@/lib/theme'",
        'export const useTheme = ({ raw }) => adaptTheme({ raw })'
      ].join('\n'),
      name: 'an adapt function that is no service adapter passes',
      path: WEB_HOOK
    })
  ]
}

const EMPTY_ID_CASES = {
  invalid: [
    refused({
      code: [
        'export const useRow = ({ params, row, rowId }) =>',
        '  useAppQuery({',
        "    key: rowKey({ id: rowId ?? '' }),",
        "    query: () => getRow({ ownerId: row.owner_id || '', id: params.id ?? `` })",
        '  })'
      ].join('\n'),
      kinds: [EMPTY_ID_FALLBACK, EMPTY_ID_FALLBACK, EMPTY_ID_FALLBACK],
      name: 'no-empty-id-fallback refuses an empty string in place of an id',
      path: WEB_HOOK
    })
  ],
  valid: [
    at({
      code: [
        'export const useRow = ({ row, rowId }) =>',
        '  useAppQuery({',
        '    key: rowKey({ id: rowId }),',
        '    query: rowId === undefined ? undefined : () => getRow({ rowId })',
        '  })',
        "export const labelOf = ({ row }) => row.name ?? ''",
        "export const reasonOf = ({ row }) => row.paid || row.valid || ''"
      ].join('\n'),
      name: 'an id held as undefined, or a fallback that is no id, passes',
      path: WEB_HOOK
    })
  ]
}

const SEAM_TYPE_CASES = {
  invalid: [
    refused({
      code: [
        `import type { QueryKey } from '${QUERY_VENDOR}'`,
        'export type AppQueryKeyType = QueryKey'
      ].join('\n'),
      kinds: [VENDOR_IN_SEAM_TYPE],
      name: "seam-type-vendor-free refuses a vendor import in a seam's public type",
      path: WEB_SEAM_TYPE
    }),
    refused({
      code: `export type AppQueryKeyType = import('${QUERY_VENDOR}').QueryKey`,
      kinds: [VENDOR_IN_SEAM_TYPE],
      name: "a vendor type imported inline in a seam's public type is refused",
      path: MOBILE_SEAM_TYPE
    })
  ],
  valid: [
    at({
      code: [
        "import type { ReactNode } from 'react'",
        "import type { AppQueryKeyType } from '@/lib/query/queryKey.type'",
        'export interface IProps { children: ReactNode; key: AppQueryKeyType }'
      ].join('\n'),
      name: "a core package and the seam's own types pass in its public type",
      path: WEB_SEAM_TYPE
    }),
    at({
      code: `import { useQuery } from '${QUERY_VENDOR}'`,
      name: "the vendor passes in the seam's own hook",
      path: WEB_SEAM_HOOK
    }),
    at({
      code: `import type { QueryClient } from '${QUERY_VENDOR}'`,
      name: 'the vendor passes in a test beside the seam',
      path: WEB_SEAM_TYPE_TEST
    })
  ]
}

export const registerDataAccessCases = () => {
  RuleTester.describe = describe
  RuleTester.it = test
  const ruleTester = new RuleTester({
    languageOptions: {
      ecmaVersion: 'latest',
      parser: tseslint.parser,
      sourceType: 'module'
    }
  })
  const { rules } = localRules
  ruleTester.run(
    'service-calls-runner',
    rules['service-calls-runner'],
    SERVICE_CASES
  )
  ruleTester.run(
    'adapter-only-in-wrapper',
    rules['adapter-only-in-wrapper'],
    ADAPTER_CASES
  )
  ruleTester.run(
    'no-empty-id-fallback',
    rules['no-empty-id-fallback'],
    EMPTY_ID_CASES
  )
  ruleTester.run(
    'seam-type-vendor-free',
    rules['seam-type-vendor-free'],
    SEAM_TYPE_CASES
  )
}
