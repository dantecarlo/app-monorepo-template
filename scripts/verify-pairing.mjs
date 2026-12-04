#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-pairing — service ↔ adapter pairing, the domain-folder contract and
// where a domain sits (code-standards §6).
//
// Rules enforced:
//   1. Every *.service.ts inside a domain folder must have a sibling
//      *.adapter.ts in the same folder (and vice-versa).
//   2. Each domain folder must be PascalCase-named.
//   3. Each domain folder must contain a barrel index.ts.
//   4. A domain folder holds at least one *.service.ts.
//   5. A domain under src/services/ whose importers, its own files and the
//      tests aside, all sit in one screen belongs under that screen's
//      services/ (change 2026-12-03-data-access-layered-queries). There is
//      no allowlist.
//
// Scanning roots: apps/*/src/services, for a domain two or more blocks use,
// and apps/*/src/screens/*/services, for a domain one screen alone uses,
// with the same contract.
//
// It runs the same in the template and in a derived project: the template
// ships example service/adapter pairs, so the check means something there.
//
// Usage:
//   node scripts/verify-pairing.mjs
// ---------------------------------------------------------------------------

import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { argv } from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { defineGate, reportGate } from './gate/gate.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '..')

const PASCAL_CASE_RE = /^[A-Z][A-Za-z0-9]*$/u

// apps/<app>/src/<layer>/<name>: the path of the block a file belongs to.
const BLOCK_PATH_SEGMENTS = 5

const SERVICE_IMPORT_RE =
  /(?:from\s+|import\(\s*)['"]@\/services\/(?<domain>[A-Za-z0-9]+)(?:\/[^'"]*)?['"]/gu
const APP_SOURCE_RE = /^(?<src>apps\/[^/]+\/src)\/(?<rest>.+)$/u
const TEST_PATH_RE =
  /(?:^|\/)(?:__tests__|__mocks__|test)\/|\.(?:test|spec)\.[cm]?[jt]sx?$/u
const SCREEN_BLOCK_RE = /^apps\/[^/]+\/src\/screens\/[^/]+$/u

const IGNORED_DIRS = new Set([
  '.next',
  '.turbo',
  'node_modules',
  'dist',
  'coverage'
])

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const isDir = (p) => {
  try {
    return statSync(p).isDirectory()
  } catch {
    return false
  }
}

const readDir = (p) => {
  try {
    return readdirSync(p)
  } catch {
    return []
  }
}

const toRepoPath = ({ path }) =>
  relative(REPO_ROOT, path).split(sep).join('/')

// ---------------------------------------------------------------------------
// The services roots and the imports of a domain
// ---------------------------------------------------------------------------

// The services roots of one app: its src/services and the services folder of
// each screen, those that exist. Takes the filesystem reads so the walk is
// drivable from synthetic input.
export const servicesRootsOf = ({ appDir, isDirectory, list }) => {
  const screensDir = join(appDir, 'src', 'screens')
  return [
    join(appDir, 'src', 'services'),
    ...list(screensDir).map((screen) =>
      join(screensDir, screen, 'services')
    )
  ].filter((path) => isDirectory(path))
}

// The domain folders of src/services a source file imports through
// `@/services/<Domain>`, each as { from, relDomain }. A test, a mock or test
// infrastructure is no consumer, so it imports nothing here.
export const importsOf = ({ path, source }) => {
  const match = APP_SOURCE_RE.exec(path)
  if (!match?.groups || TEST_PATH_RE.test(match.groups.rest)) return []
  return [...source.matchAll(SERVICE_IMPORT_RE)].map(({ groups }) => ({
    from: path,
    relDomain: `${match.groups.src}/services/${groups.domain}`
  }))
}

// The block a file belongs to: the first two segments under src/
// (screens/Reports, hooks/useTenant, services/Export).
const blockOf = ({ path }) =>
  path.split('/').slice(0, BLOCK_PATH_SEGMENTS).join('/')

// Every domain of src/services whose importers, its own files aside, all sit
// in one screen.
export const findMisplacedDomains = ({ imports }) => {
  const blocksByDomain = imports.reduce(
    (byDomain, { from, relDomain }) => {
      const block = blockOf({ path: from })
      if (block === relDomain) return byDomain
      const blocks = byDomain.get(relDomain) ?? new Set()
      return new Map(byDomain).set(relDomain, new Set(blocks).add(block))
    },
    new Map()
  )
  return [...blocksByDomain]
    .filter(
      ([, blocks]) =>
        blocks.size === 1 && SCREEN_BLOCK_RE.test([...blocks][0])
    )
    .map(([relDomain, blocks]) => ({
      detail: `${relDomain} is imported only by ${[...blocks][0]}; it belongs under that screen's services/`,
      path: relDomain,
      rule: 'domain-above-its-only-screen'
    }))
}

// ---------------------------------------------------------------------------
// The contract of one domain folder
// ---------------------------------------------------------------------------

// Pure and filesystem-free, so every rule is drivable from synthetic input
// (verify-pairing.test.mjs). Stems are compared case-insensitively: the
// template writes services lowercase (items.service.ts) and adapters
// PascalCase (Items.adapter.ts), and both name the same domain.
export const classifyDomain = ({ domain, files, relDomain }) => {
  const stems = (suffix) =>
    files
      .filter((f) => f.endsWith(suffix) && !f.endsWith('.test.ts'))
      .map((f) => ({
        lower: f.slice(0, -suffix.length).toLowerCase(),
        original: f.slice(0, -suffix.length)
      }))

  const serviceEntries = stems('.service.ts')
  const adapterEntries = stems('.adapter.ts')
  const adapterLowerSet = new Set(adapterEntries.map((a) => a.lower))
  const serviceLowerSet = new Set(serviceEntries.map((s) => s.lower))

  return [
    ...(PASCAL_CASE_RE.test(domain)
      ? []
      : [
          {
            detail: `Folder "${domain}" is not PascalCase`,
            path: relDomain,
            rule: 'domain-folder-pascal-case'
          }
        ]),
    ...(files.includes('index.ts')
      ? []
      : [
          {
            detail: 'No index.ts barrel found in domain folder',
            path: relDomain,
            rule: 'barrel-missing'
          }
        ]),
    ...serviceEntries
      .filter((svc) => !adapterLowerSet.has(svc.lower))
      .map((svc) => ({
        detail: `${svc.original}.service.ts has no sibling adapter (looked for *${svc.lower}.adapter.ts)`,
        path: `${relDomain}/${svc.original}.service.ts`,
        rule: 'missing-adapter'
      })),
    ...adapterEntries
      .filter((adp) => !serviceLowerSet.has(adp.lower))
      .map((adp) => ({
        detail: `${adp.original}.adapter.ts has no sibling service (looked for *${adp.lower}.service.ts)`,
        path: `${relDomain}/${adp.original}.adapter.ts`,
        rule: 'missing-service'
      })),
    // A domain folder with no service is dangling infra.
    ...(serviceEntries.length > 0
      ? []
      : [
          {
            detail: 'Domain folder contains no *.service.ts file',
            path: relDomain,
            rule: 'no-service-in-domain'
          }
        ])
  ]
}

export const gate = defineGate({
  claims:
    'every src/services/<Domain>/ and src/screens/<Screen>/services/<Domain>/ ' +
    'folder is PascalCase, carries a barrel index.ts and a service, and ' +
    'pairs each *.service.ts with a sibling *.adapter.ts; and no domain of ' +
    'src/services/ is imported by one screen alone.',
  id: 'verify-pairing',
  notCovered:
    'what the service and its adapter actually DO — that they exist as a ' +
    'pair says nothing about the adapter mapping what the service asks for; ' +
    'and, for placement, an import not written `@/services/<Domain>` (a ' +
    'relative path), a domain no source file imports, and whether a domain ' +
    "one screen's services hold is used by another screen.",
  run: ({ domains, imports = [] }) =>
    [
      ...domains.flatMap((domain) => classifyDomain(domain)),
      ...findMisplacedDomains({ imports })
    ].map(({ detail, path, rule }) => `[${rule}] ${path} — ${detail}`)
})

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const scanDomains = ({ servicesRoots }) =>
  servicesRoots.flatMap((servicesRoot) =>
    readDir(servicesRoot)
      .map((entry) => ({ domain: entry, full: join(servicesRoot, entry) }))
      .filter(
        ({ domain, full }) => isDir(full) && !IGNORED_DIRS.has(domain)
      )
      .map(({ domain, full }) => ({
        domain,
        files: readDir(full),
        relDomain: toRepoPath({ path: full })
      }))
  )

const sourceImports = () =>
  execFileSync(
    'git',
    ['ls-files', '--', 'apps/*/src/**/*.ts', 'apps/*/src/**/*.tsx'],
    { cwd: REPO_ROOT, encoding: 'utf8' }
  )
    .split('\n')
    .filter(Boolean)
    .flatMap((path) =>
      importsOf({
        path,
        source: readFileSync(join(REPO_ROOT, path), 'utf8')
      })
    )

// Only when run: the companion imports the gate, and an exit at module scope
// would end the test process on import.
const main = () => {
  const appsRoot = resolve(REPO_ROOT, 'apps')
  const servicesRoots = readDir(appsRoot)
    .filter((entry) => !IGNORED_DIRS.has(entry))
    .map((entry) => join(appsRoot, entry))
    .filter((appDir) => isDir(appDir))
    .flatMap((appDir) =>
      servicesRootsOf({ appDir, isDirectory: isDir, list: readDir })
    )

  if (servicesRoots.length === 0) {
    console.error(
      'verify-pairing: no services root found under apps/*/src. The gate ' +
        'would report a green over an empty walk, which reads the same as a ' +
        'clean one.'
    )
    process.exitCode = 1
    return
  }

  const domains = scanDomains({ servicesRoots })
  const imports = sourceImports()
  reportGate({
    context: { domains, imports },
    denominator:
      `${domains.length} domain folder(s) across ` +
      `${servicesRoots.length} services root(s), placement read from ` +
      `${imports.length} import(s) of a src/services domain`,
    gate
  })
}

if (import.meta.url === pathToFileURL(argv[1]).href) main()
