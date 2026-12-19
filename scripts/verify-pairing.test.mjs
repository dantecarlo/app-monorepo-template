// ---------------------------------------------------------------------------
// The companion of verify-pairing: drives the domain contract and the
// services-under-a-screen check from synthetic folders, including the cases
// that must NOT fire. The rule names are asserted beside the counts, so a
// detector that swapped two rules would not pass.
//
// cases are exported, so scripts/validate.test.mjs re-runs them against the
// blinded gate, where they must fail.
// ---------------------------------------------------------------------------

import assert from 'node:assert/strict'
import { join } from 'node:path'

import { registerCases } from './gate/cases.mjs'
import {
  classifyDomain,
  findServicesUnderScreens,
  gate,
  servicesUnderScreensOf
} from './verify-pairing.mjs'

const SHARED_DOMAIN = 'apps/web/src/services/Payments'
const SCREEN_SERVICES = 'apps/web/src/screens/Reports/services'
const NESTED_SCREEN_SERVICES =
  'apps/web/src/screens/Reports/components/Chart/services'

const PAIRED = ['index.ts', 'payments.service.ts', 'Payments.adapter.ts']

const domainContext =
  ({ domain = 'Payments', files }) =>
  ({
    domains: [{ domain, files, relDomain: SHARED_DOMAIN }],
    screenServiceFolders: []
  })

const foldersContext =
  ({ folders }) =>
  ({ domains: [], screenServiceFolders: folders })

const rulesOf = ({ findings }) => findings.map(({ rule }) => rule)

export const cases = [
  {
    context: () => domainContext({ files: PAIRED }),
    expected: 0,
    name: 'a domain with its barrel, service and adapter passes'
  },
  {
    context: () => domainContext({ files: ['index.ts', 'payments.service.ts'] }),
    expected: 1,
    name: 'a service with no adapter fails'
  },
  {
    context: () => domainContext({ files: ['index.ts', 'Payments.adapter.ts'] }),
    expected: 2,
    name: 'an adapter with no service fails, and so does its serviceless domain'
  },
  {
    context: () => domainContext({
      files: ['payments.service.ts', 'Payments.adapter.ts']
    }),
    expected: 1,
    name: 'a domain with no barrel fails'
  },
  {
    context: () => domainContext({ domain: 'payments', files: PAIRED }),
    expected: 1,
    name: 'a domain folder that is not PascalCase fails'
  },
  {
    context: () => foldersContext({ folders: [SCREEN_SERVICES] }),
    expected: 1,
    name: 'fails a services folder under a screen'
  },
  {
    context: () => foldersContext({ folders: [NESTED_SCREEN_SERVICES] }),
    expected: 1,
    name: 'fails a services folder nested anywhere under a screen'
  },
  {
    context: () => foldersContext({ folders: [] }),
    expected: 0,
    name: 'passes screens that hold no services folder'
  }
]

const checks = [
  {
    name: 'finds every services folder under the screens of an app',
    run: () => {
      const appDir = join('apps', 'web')
      const screens = join(appDir, 'src', 'screens')
      const tree = new Map([
        [screens, ['Reports', 'Settings']],
        [join(screens, 'Reports'), ['components', 'services']],
        [join(screens, 'Reports', 'components'), ['Chart']],
        [join(screens, 'Reports', 'components', 'Chart'), ['services']],
        [join(screens, 'Settings'), ['hooks', 'Settings.screen.tsx']],
        [join(screens, 'Settings', 'hooks'), []]
      ])
      const directories = new Set([
        ...tree.keys(),
        join(screens, 'Reports', 'services'),
        join(screens, 'Reports', 'components', 'Chart', 'services')
      ])
      assert.deepEqual(
        servicesUnderScreensOf({
          appDir,
          isDirectory: ({ path }) => directories.has(path),
          list: ({ path }) => tree.get(path) ?? []
        }),
        [
          join(screens, 'Reports', 'components', 'Chart', 'services'),
          join(screens, 'Reports', 'services')
        ]
      )
    }
  },
  {
    name: 'names the rule each broken domain and each screen folder fails',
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
          findings: findServicesUnderScreens({ folders: [SCREEN_SERVICES] })
        }),
        ['services-under-screen']
      )
    }
  }
]

registerCases({ cases, checks: checks, gate, meta: import.meta })
