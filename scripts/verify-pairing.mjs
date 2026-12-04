#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-pairing — service ↔ adapter pairing, the domain-folder contract and
// the one service layer (code-standards §6).
//
// Rules enforced:
//   1. Every *.service.ts inside a domain folder must have a sibling
//      *.adapter.ts in the same folder (and vice-versa).
//   2. Each domain folder must be PascalCase-named.
//   3. Each domain folder must contain a barrel index.ts.
//   4. A domain folder holds at least one *.service.ts.
//   5. No folder under apps/*/src/screens/ is named services: a service
//      domain lives only in src/services/<Domain>/, the one service layer
//      (change 2026-12-03-data-access-layered-queries, ADR 0006). There is
//      no allowlist.
//
// Scanning roots: apps/*/src/services for the domains, and every folder
// under apps/*/src/screens for a services folder that should not be there.
//
// It runs the same in the template and in a derived project: the template
// ships example service/adapter pairs, so the check means something there.
//
// Usage:
//   node scripts/verify-pairing.mjs
// ---------------------------------------------------------------------------

import { readdirSync, statSync } from 'node:fs'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { argv } from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { defineGate, reportGate } from './gate/gate.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(HERE, '..')

const PASCAL_CASE_RE = /^[A-Z][A-Za-z0-9]*$/u

const SERVICES_DIR = 'services'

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
// The services folders under the screens
// ---------------------------------------------------------------------------

// Every folder named services under an app's src/screens/, at any depth, in
// walk order. Takes the filesystem reads so the walk is drivable from
// synthetic input; a services folder is reported, not walked into.
export const servicesUnderScreensOf = ({ appDir, isDirectory, list }) => {
  const walk = ({ dir }) =>
    list(dir)
      .filter((entry) => !IGNORED_DIRS.has(entry))
      .map((entry) => join(dir, entry))
      .filter((path) => isDirectory(path))
      .flatMap((path) =>
        basename(path) === SERVICES_DIR ? [path] : walk({ dir: path })
      )
  const screensDir = join(appDir, 'src', 'screens')
  return isDirectory(screensDir) ? walk({ dir: screensDir }) : []
}

// One finding per services folder under a screen.
export const findServicesUnderScreens = ({ folders }) =>
  folders.map((folder) => ({
    detail:
      'a screen holds no services: a service domain lives in ' +
      'src/services/<Domain>/, the one service layer',
    path: folder,
    rule: 'services-under-screen'
  }))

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
    'every src/services/<Domain>/ folder is PascalCase, carries a barrel ' +
    'index.ts and a service, and pairs each *.service.ts with a sibling ' +
    '*.adapter.ts; and no folder under src/screens/ is named services.',
  id: 'verify-pairing',
  notCovered:
    'what the service and its adapter actually DO — that they exist as a ' +
    'pair says nothing about the adapter mapping what the service asks for; ' +
    'and a service file outside any services folder (a *.service.ts under a ' +
    "screen's components), and whether a service imports only lib and " +
    'helpers, which review reads.',
  run: ({ domains, screenServiceFolders = [] }) =>
    [
      ...domains.flatMap((domain) => classifyDomain(domain)),
      ...findServicesUnderScreens({ folders: screenServiceFolders })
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

// Only when run: the companion imports the gate, and an exit at module scope
// would end the test process on import.
const main = () => {
  const appsRoot = resolve(REPO_ROOT, 'apps')
  const appDirs = readDir(appsRoot)
    .filter((entry) => !IGNORED_DIRS.has(entry))
    .map((entry) => join(appsRoot, entry))
    .filter((appDir) => isDir(appDir))
  const servicesRoots = appDirs
    .map((appDir) => join(appDir, 'src', SERVICES_DIR))
    .filter((path) => isDir(path))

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
  const screenServiceFolders = appDirs
    .flatMap((appDir) =>
      servicesUnderScreensOf({ appDir, isDirectory: isDir, list: readDir })
    )
    .map((path) => toRepoPath({ path }))
  reportGate({
    context: { domains, screenServiceFolders },
    denominator:
      `${domains.length} domain folder(s) across ` +
      `${servicesRoots.length} services root(s), and the screens of ` +
      `${appDirs.length} app(s) walked for a services folder`,
    gate
  })
}

if (import.meta.url === pathToFileURL(argv[1]).href) main()
