// ---------------------------------------------------------------------------
// The companion of verify-pairing: drives the domain contract and the
// placement check from synthetic folders and imports, including the cases
// that must NOT fire. The rule names are asserted beside the counts, so a
// detector that swapped two rules would not pass.
//
// CASES are exported, so scripts/validate.test.mjs re-runs them against the
// blinded gate, where they must fail.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { join } from 'node:path'

import { registerCases } from './gate/cases.mjs'
import {
  classifyDomain,
  findMisplacedDomains,
  gate,
  importsOf,
  servicesRootsOf
} from './verify-pairing.mjs'

const SHARED_DOMAIN = 'apps/web/src/services/Payments'
const SCREEN_DOMAIN = 'apps/web/src/screens/Reports/services/Export'

const PAIRED = ['index.ts', 'payments.service.ts', 'Payments.adapter.ts']

const REPORTS_HOOK = 'apps/web/src/screens/Reports/hooks/useExport.hook.ts'
const REPORTS_SCREEN = 'apps/web/src/screens/Reports/Reports.screen.tsx'
const SETTINGS_HOOK =
  'apps/web/src/screens/Settings/hooks/useProfile.hook.ts'
const APP_HOOK = 'apps/web/src/hooks/useTenant.hook.ts'
const DOMAIN_OWN_FILE = `${SHARED_DOMAIN}/payments.service.ts`

const domainContext =
  ({ domain = 'Payments', files, relDomain = SHARED_DOMAIN }) =>
  () => ({ domains: [{ domain, files, relDomain }], imports: [] })

const importsContext =
  ({ imports }) =>
  () => ({ domains: [], imports })

const rulesOf = ({ findings }) => findings.map(({ rule }) => rule)

export const CASES = [
  {
    context: domainContext({ files: PAIRED }),
    expected: 0,
    name: 'a domain with its barrel, service and adapter passes'
  },
  {
    context: domainContext({ files: ['index.ts', 'payments.service.ts'] }),
    expected: 1,
    name: 'a service with no adapter fails'
  },
  {
    context: domainContext({ files: ['index.ts', 'Payments.adapter.ts'] }),
    expected: 2,
    name: 'an adapter with no service fails, and so does its serviceless domain'
  },
  {
    context: domainContext({
      files: ['payments.service.ts', 'Payments.adapter.ts']
    }),
    expected: 1,
    name: 'a domain with no barrel fails'
  },
  {
    context: domainContext({ domain: 'payments', files: PAIRED }),
    expected: 1,
    name: 'a domain folder that is not PascalCase fails'
  },
  {
    context: domainContext({
      domain: 'Export',
      files: ['index.ts', 'export.service.ts'],
      relDomain: SCREEN_DOMAIN
    }),
    expected: 1,
    name: "a service with no adapter under a screen's services fails"
  },
  {
    context: importsContext({
      imports: [
        { from: REPORTS_HOOK, relDomain: SHARED_DOMAIN },
        { from: REPORTS_SCREEN, relDomain: SHARED_DOMAIN },
        { from: DOMAIN_OWN_FILE, relDomain: SHARED_DOMAIN }
      ]
    }),
    expected: 1,
    name: 'fails a domain under src/services that only one screen imports'
  },
  {
    context: importsContext({
      imports: [
        { from: REPORTS_HOOK, relDomain: SHARED_DOMAIN },
        { from: SETTINGS_HOOK, relDomain: SHARED_DOMAIN }
      ]
    }),
    expected: 0,
    name: 'passes a domain under src/services that two screens import'
  },
  {
    context: importsContext({
      imports: [{ from: APP_HOOK, relDomain: SHARED_DOMAIN }]
    }),
    expected: 0,
    name: 'passes a domain under src/services that a block outside the screens imports'
  }
]

const CHECKS = [
  {
    name: "checks a domain under a screen's services folder with the same contract",
    run: () => {
      const appDir = join('apps', 'web')
      const screens = join(appDir, 'src', 'screens')
      const existing = new Set([
        join(appDir, 'src', 'services'),
        join(screens, 'Reports', 'services')
      ])
      const roots = servicesRootsOf({
        appDir,
        isDirectory: (path) => existing.has(path),
        list: (path) => (path === screens ? ['Reports', 'Settings'] : [])
      })
      assert.deepEqual(roots, [...existing])

      const files = ['index.ts', 'export.service.ts']
      const underScreen = classifyDomain({
        domain: 'Export',
        files,
        relDomain: SCREEN_DOMAIN
      })
      const shared = classifyDomain({
        domain: 'Export',
        files,
        relDomain: 'apps/web/src/services/Export'
      })
      assert.deepEqual(rulesOf({ findings: underScreen }), [
        'missing-adapter'
      ])
      assert.deepEqual(rulesOf({ findings: shared }), ['missing-adapter'])
    }
  },
  {
    name: 'names the rule each broken domain fails',
    run: () => {
      assert.deepEqual(
        rulesOf({
          findings: classifyDomain({
            domain: 'payments',
            files: [],
            relDomain: SHARED_DOMAIN
          })
        }),
        [
          'domain-folder-pascal-case',
          'barrel-missing',
          'no-service-in-domain'
        ]
      )
      assert.deepEqual(
        rulesOf({
          findings: findMisplacedDomains({
            imports: [{ from: REPORTS_HOOK, relDomain: SHARED_DOMAIN }]
          })
        }),
        ['domain-above-its-only-screen']
      )
    }
  },
  {
    name: 'reads the domain an app source imports, and none from a test',
    run: () => {
      const source = [
        "import { getRows } from '@/services/Payments'",
        "const load = () => import('@/services/Ledger/ledger.service')"
      ].join('\n')
      assert.deepEqual(
        importsOf({ path: REPORTS_HOOK, source }).map(
          ({ relDomain }) => relDomain
        ),
        [SHARED_DOMAIN, 'apps/web/src/services/Ledger']
      )
      assert.deepEqual(
        importsOf({
          path: 'apps/web/src/screens/Reports/hooks/__tests__/useExport.hook.test.ts',
          source
        }),
        []
      )
    }
  }
]

registerCases({ cases: CASES, checks: CHECKS, gate, meta: import.meta })
